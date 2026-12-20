import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { artifacts, root } from './common.mjs';
import { christmasFixture, christmasPreviewDate } from './fixtures.mjs';
import { prepareFixtureWorkspace } from './workspace.mjs';
import { verifyChristmasArt } from './verify-christmas-art.mjs';

const serve = process.argv.includes('--serve');
const production = process.argv.includes('--production');
const capture = process.argv.includes('--capture');
const output = process.env.DEMO_CHRISTMAS_SCREENSHOTS || join(artifacts, 'christmas');
const portrait = { width: 1200, height: 1920 };
const eveDate = '2026-12-24';
const dayDate = '2026-12-25';
const theme = (id) => `.day-decoration[data-decoration="${id}"]`;
const eveTheme = theme('christmas-eve');
const dayTheme = theme('christmas-day');

await mkdir(artifacts, { recursive: true });
const workspace = await mkdtemp(join(artifacts, '.christmas-'));
const loadFixture = (options = {}) =>
	writeFile(join(workspace, 'fixture.json'), JSON.stringify(christmasFixture(options)));
let server;
let browser;
let cleanup;
const close = () =>
	(cleanup ??= (async () => {
		await browser?.close();
		if (server?.pid && server.exitCode === null && server.signalCode === null) {
			const exited = once(server, 'exit');
			server.kill('SIGTERM');
			await exited;
		}
		await rm(workspace, { recursive: true, force: true });
	})());
for (const signal of ['SIGINT', 'SIGTERM']) {
	process.once(signal, async () => {
		await close();
		process.exit(0);
	});
}

try {
	await prepareFixtureWorkspace(workspace);
	if (production) {
		await writeFile(
			join(workspace, 'vite.config.ts'),
			"import { sveltekit } from '@sveltejs/kit/vite'; export default { plugins: [sveltekit()] };"
		);
	}
	await loadFixture();
	const env = Object.fromEntries(
		['PATH', 'HOME', 'NODE_OPTIONS', 'NODE_EXTRA_CA_CERTS']
			.filter((key) => process.env[key])
			.map((key) => [key, process.env[key]])
	);
	server = fork(join(root, 'scripts/demos/server.mjs'), production ? ['--production'] : [], {
		cwd: workspace,
		env: { ...env, TZ: 'America/Chicago' }
	});
	const [{ origin }] = await Promise.race([
		once(server, 'message'),
		once(server, 'exit').then(([code]) => {
			throw new Error(`Christmas fixture server exited ${code}`);
		})
	]);
	const preview = (query = '', anchor = christmasPreviewDate) =>
		`${origin}/?kiosk=1&nosnow&calendarPreviewDate=${anchor}${query}`;
	if (serve) {
		console.log('Fictional Christmas preview:', preview());
		await once(server, 'exit');
	} else {
		browser = await chromium.launch({
			...(process.env.DEMO_CHROMIUM_PATH ? { executablePath: process.env.DEMO_CHROMIUM_PATH } : {})
		});
		if (capture) await mkdir(output, { recursive: true });
		const snap = (locator, name) =>
			capture ? locator.screenshot({ path: join(output, `${name}.png`) }) : Promise.resolve();

		const createPage = async (options = {}) => {
			const context = await browser.newContext({
				viewport: portrait,
				timezoneId: 'America/Chicago',
				serviceWorkers: 'block',
				...options
			});
			await context.route('**/*', (route) =>
				new URL(route.request().url()).origin === origin ? route.continue() : route.abort()
			);
			const page = await context.newPage();
			const pageErrors = [];
			page.on('pageerror', (error) => pageErrors.push(error.message));
			await page.clock.setFixedTime(new Date('2026-12-23T18:00:00Z'));
			return { page, context, pageErrors };
		};
		const cell = (page, date) => page.locator(`.day-cell[data-date="${date}"]`);
		const ready = async (page, date, selector, imgSelector) => {
			const decoration = cell(page, date).locator(selector);
			await decoration.waitFor();
			await decoration.locator(imgSelector).evaluate((img) => img.decode());
			return decoration;
		};
		const sources = (decoration) =>
			decoration.locator('img').evaluateAll((imgs) => imgs.map((img) => img.currentSrc));

		const { page, pageErrors } = await createPage();
		const grid = page.locator('.cal-grid');
		await page.goto(preview('&calendarPreviewLighting=night'));
		const eveArt = await ready(page, eveDate, eveTheme, 'img.village');
		const dayArt = await ready(page, dayDate, dayTheme, 'img.tree-presents');
		assert.equal(await page.title(), 'Daymark');
		assert.equal(await eveArt.count(), 1);
		assert.equal(await dayArt.count(), 1);
		assert.equal(await eveArt.getAttribute('aria-hidden'), 'true');
		assert.equal(await dayArt.getAttribute('aria-hidden'), 'true');
		assert.equal(await eveArt.getAttribute('data-lighting'), production ? 'day' : 'night');
		assert.equal(await dayArt.getAttribute('data-lighting'), production ? 'day' : 'night');
		// Christmas Eve takes precedence over the birthday event on December 24, and neighbors stay clean.
		assert.equal(await cell(page, eveDate).locator(theme('birthday')).count(), 0);
		assert.equal(await cell(page, '2026-12-23').locator('.day-decoration').count(), 0);
		assert.equal(await cell(page, '2026-12-26').locator('.day-decoration').count(), 0);
		// External SVG documents isolate internal IDs from the page DOM.
		assert.equal(await page.locator('[id^="xe-"], [id^="xd-"]').count(), 0);
		assert.equal(await eveArt.locator('img').count(), 3);
		assert.equal(await dayArt.locator('img').count(), 3);
		assert.equal(await eveArt.locator('.snow-stars').isVisible(), true);
		assert.equal(await dayArt.locator('.sparkles').isVisible(), true);
		assert((await sources(eveArt)).every((url) => url.endsWith('.svg')));
		assert((await sources(dayArt)).every((url) => url.endsWith('.svg')));

		await page.evaluate(() => document.fonts.ready);
		const event = cell(page, dayDate).locator('.event-title').first();
		const position = await event.boundingBox();
		assert(position);
		assert(
			await event.evaluate((element) => {
				const { x, y, width, height } = element.getBoundingClientRect();
				const hit = document.elementFromPoint(x + width / 2, y + height / 2);
				return hit === element || element.contains(hit);
			})
		);
		await dayArt.evaluate((layer) => layer.style.setProperty('display', 'none'));
		assert.deepEqual(await event.boundingBox(), position);
		await dayArt.evaluate((layer) => layer.style.removeProperty('display'));

		await snap(page, 'portrait-kiosk-night');
		await snap(grid, 'week-grid-night');
		await snap(cell(page, eveDate), 'xmas-eve-night');
		await snap(cell(page, dayDate), 'xmas-day-night');

		const eveFrame = await cell(page, eveDate).screenshot();
		await page.waitForTimeout(420);
		assert.notDeepEqual(await cell(page, eveDate).screenshot(), eveFrame);

		await page.goto(preview('&calendarPreviewLighting=day'));
		await ready(page, eveDate, eveTheme, 'img.village');
		await ready(page, dayDate, dayTheme, 'img.tree-presents');
		await snap(grid, 'week-grid-day');

		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.waitForFunction(
			([eve, day]) =>
				[
					...document.querySelectorAll(`.day-cell[data-date="${eve}"] .xmas-eve-artwork img`),
					...document.querySelectorAll(`.day-cell[data-date="${day}"] .xmas-day-artwork img`)
				].every(
					(img) => img.complete && img.currentSrc.endsWith('?motion=static#christmas-reduced-motion')
				),
			[eveDate, dayDate]
		);
		const staticEve = await cell(page, eveDate).screenshot();
		const staticDay = await cell(page, dayDate).screenshot();
		await page.waitForTimeout(420);
		assert.deepEqual(await cell(page, eveDate).screenshot(), staticEve);
		assert.deepEqual(await cell(page, dayDate).screenshot(), staticDay);
		await snap(grid, 'reduced-motion');

		await page.emulateMedia({ reducedMotion: 'no-preference' });
		await page.goto(preview('&seasonMotion=off'));
		assert(
			(await sources(await ready(page, eveDate, eveTheme, 'img.village'))).every((url) =>
				url.endsWith('?motion=static#christmas-reduced-motion')
			)
		);
		assert(
			(await sources(await ready(page, dayDate, dayTheme, 'img.tree-presents'))).every((url) =>
				url.endsWith('?motion=static#christmas-reduced-motion')
			)
		);

		await loadFixture({ crowded: true });
		await page.goto(preview('&calendarPreviewLighting=night'));
		const crowdedEve = await ready(page, eveDate, eveTheme, 'img.village');
		const crowdedDay = await ready(page, dayDate, dayTheme, 'img.tree-presents');
		assert.equal(await crowdedEve.getAttribute('data-richness'), 'reduced');
		assert.equal(await crowdedDay.getAttribute('data-richness'), 'reduced');
		assert.equal(await crowdedEve.locator('img').count(), 2);
		assert.equal(await crowdedDay.locator('img').count(), 2);
		await snap(grid, 'crowded-adaptive');

		await page.goto(preview('&decorationDensity=full&calendarPreviewLighting=night'));
		assert.equal(await (await ready(page, eveDate, eveTheme, 'img.village')).locator('img').count(), 3);
		assert.equal(
			await (await ready(page, dayDate, dayTheme, 'img.tree-presents')).locator('img').count(),
			3
		);

		await loadFixture();
		await page.setViewportSize({ width: 760, height: 1216 });
		await page.goto(preview('&decorationDensity=full&calendarPreviewLighting=night'));
		const narrowEve = await ready(page, eveDate, eveTheme, 'img.village');
		const narrowDay = await ready(page, dayDate, dayTheme, 'img.tree-presents');
		assert.equal(await narrowEve.locator('.snow-stars').isVisible(), false);
		assert.equal(await narrowDay.locator('.sparkles').isVisible(), false);
		await snap(grid, 'narrow-columns');

		await page.setViewportSize({ width: 1440, height: 900 });
		await loadFixture({ weeks: 3 });
		await page.goto(preview('&calendarPreviewLighting=night'));
		const shortEve = await ready(page, eveDate, eveTheme, 'img.village');
		const shortDay = await ready(page, dayDate, dayTheme, 'img.tree-presents');
		assert.equal(await shortEve.locator('.snow-stars').isVisible(), false);
		assert.equal(await shortDay.locator('.sparkles').isVisible(), false);
		await snap(grid, 'short-3week');

		assert.deepEqual(pageErrors, []);

		await page.setViewportSize({ width: 165, height: 320 });
		await verifyChristmasArt(page, origin);

		console.log('Christmas decoration verification passed.');
		if (capture) console.log('Christmas screenshots:', output);
	}
} finally {
	await close();
}
