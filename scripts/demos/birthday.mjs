import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { artifacts, root } from './common.mjs';
import { birthdayFixture, birthdayPreviewDate } from './fixtures.mjs';
import { prepareFixtureWorkspace } from './workspace.mjs';
import { verifyBirthdayArt } from './verify-birthday-art.mjs';

const serve = process.argv.includes('--serve');
const production = process.argv.includes('--production');
const capture = process.argv.includes('--capture');
const output = process.env.DEMO_BIRTHDAY_SCREENSHOTS || join(artifacts, 'birthday');
const portrait = { width: 1200, height: 1920 };
const normal = '2026-11-24';
const crowded = '2026-11-25';
const theme = (id) => `.day-decoration[data-decoration="${id}"]`;
const birthday = theme('birthday');

await mkdir(artifacts, { recursive: true });
const workspace = await mkdtemp(join(artifacts, '.birthday-'));
const loadFixture = (weeks = 1) =>
	writeFile(join(workspace, 'fixture.json'), JSON.stringify(birthdayFixture(weeks)));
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
			throw new Error(`Birthday fixture server exited ${code}`);
		})
	]);
	const preview = (query = '', anchor = birthdayPreviewDate) =>
		`${origin}/?kiosk=1&calendarPreviewDate=${anchor}${query}`;
	if (serve) {
		console.log('Fictional birthday preview:', preview());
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
			await page.clock.setFixedTime(new Date('2026-11-23T06:30:00Z'));
			return { page, context, pageErrors };
		};
		const cell = (page, date) => page.locator(`.day-cell[data-date="${date}"]`);
		const art = (page, date) => cell(page, date).locator(birthday);
		const ready = async (page, date) => {
			const decoration = art(page, date);
			await decoration.waitFor();
			await decoration.locator('img.bunting').evaluate((img) => img.decode());
			await decoration.locator('img.cake-gifts').evaluate((img) => img.decode());
			return decoration;
		};
		const sources = (decoration) =>
			decoration.locator('img').evaluateAll((imgs) => imgs.map((img) => img.currentSrc));
		const findDates = (page) =>
			page
				.locator(`.day-cell:has(${birthday})`)
				.evaluateAll((cells) => cells.map((cell) => cell.dataset.date));

		const { page, pageErrors } = await createPage();
		const grid = page.locator('.cal-grid');
		await page.goto(preview());
		const normalArt = await ready(page, normal);
		const crowdedArt = await ready(page, crowded);
		assert.equal(await page.title(), 'Daymark');
		assert.deepEqual(await findDates(page), [normal, crowded, '2026-11-28']);
		assert.equal(await normalArt.count(), 1);
		assert.equal(await crowdedArt.count(), 1);
		assert.equal(await normalArt.getAttribute('aria-hidden'), 'true');
		assert.equal(await cell(page, normal).locator('.all-day-chip').count(), 2);
		assert.equal(await cell(page, crowded).locator('.time-event').count(), 6);
		assert.equal(await cell(page, '2026-11-26').locator(theme('thanksgiving')).count(), 1);
		assert.equal(await cell(page, '2026-11-27').locator('.all-day-chip').count(), 0);
		assert.equal(await cell(page, '2026-11-23').locator(birthday).count(), 0);
		assert.equal(await cell(page, '2026-11-29').locator(birthday).count(), 0);
		assert.equal(await page.locator('[id^="bd-cake-"]').count(), 0);
		assert.equal(await normalArt.locator('img').count(), 4);
		assert.equal(await crowdedArt.locator('img').count(), 2);
		assert.equal(await normalArt.locator('.balloons').isVisible(), true);
		assert.equal(await normalArt.locator('.confetti').isVisible(), true);
		assert((await sources(normalArt)).every((url) => url.endsWith('.svg')));
		for (const staticArt of [crowdedArt, await ready(page, '2026-11-28')]) {
			assert((await sources(staticArt)).every((url) => url.endsWith('#birthday-reduced-motion')));
		}
		await page.evaluate(() => document.fonts.ready);
		const event = cell(page, normal).locator('.event-title').first();
		const position = await event.boundingBox();
		assert(position);
		assert(
			await event.evaluate((element) => {
				const { x, y, width, height } = element.getBoundingClientRect();
				const hit = document.elementFromPoint(x + width / 2, y + height / 2);
				return hit === element || element.contains(hit);
			})
		);
		await normalArt.evaluate((layer) => layer.style.setProperty('display', 'none'));
		assert.deepEqual(await event.boundingBox(), position);
		await cell(page, normal)
			.locator(birthday)
			.evaluate((layer) => layer.style.removeProperty('display'));

		await snap(page, 'portrait-kiosk');
		await snap(grid, 'multiple-columns');
		await snap(cell(page, normal), 'normal-column');
		await snap(cell(page, crowded), 'crowded-column');
		const activeFrame = await cell(page, normal).screenshot();
		await page.waitForTimeout(420);
		assert.notDeepEqual(await cell(page, normal).screenshot(), activeFrame);

		if (capture) {
			const frames = await page.evaluate(
				() =>
					new Promise((resolve) => {
						const times = [];
						const record = (time) => {
							times.push(time);
							if (time - times[0] < 12_000) requestAnimationFrame(record);
							else resolve(times);
						};
						requestAnimationFrame(record);
					})
			);
			const intervals = frames
				.slice(1)
				.map((time, i) => time - frames[i])
				.sort((a, b) => a - b);
			const p95 = intervals[Math.floor(intervals.length * 0.95)];
			console.log(
				`Headless Chromium, 12s across three birthday columns: ${intervals.length} frames, ${p95.toFixed(1)}ms p95 frame interval.`
			);
		}

		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.waitForFunction(
			(normal) =>
				[
					...document.querySelectorAll(`.day-cell[data-date="${normal}"] .birthday-artwork img`)
				].every(
					(img) => img.complete && img.currentSrc.endsWith('?motion=static#birthday-reduced-motion')
				),
			normal
		);
		const staticFrame = await cell(page, normal).screenshot();
		await page.waitForTimeout(420);
		assert.deepEqual(await cell(page, normal).screenshot(), staticFrame);
		await snap(grid, 'reduced-motion');

		await page.emulateMedia({ reducedMotion: 'no-preference' });
		await page.goto(preview('&seasonMotion=off'));
		const motionOff = await ready(page, normal);
		assert(
			(await sources(motionOff)).every((url) =>
				url.endsWith('?motion=static#birthday-reduced-motion')
			)
		);
		await page.goto(preview('&decorationDensity=full'));
		assert.equal(await (await ready(page, crowded)).locator('img').count(), 4);
		await page.goto(preview('&decorationDensity=reduced'));
		assert.equal(await (await ready(page, normal)).locator('img').count(), 2);

		await page.setViewportSize({ width: 760, height: 1216 });
		await page.goto(preview('&decorationDensity=full'));
		const narrowArt = await ready(page, normal);
		assert.equal(await narrowArt.locator('.balloons').isVisible(), false);
		assert.equal(await narrowArt.locator('.confetti').isVisible(), false);
		await snap(grid, 'narrow-columns');

		await page.setViewportSize({ width: 1440, height: 900 });
		await loadFixture(3);
		await page.goto(preview());
		const shortArt = await ready(page, '2026-11-30');
		assert.equal(await shortArt.locator('.balloons').isVisible(), false);
		assert.equal(await shortArt.locator('.confetti').isVisible(), false);
		assert.equal(await page.locator('.day-cell').count(), 21);
		assert.deepEqual(await findDates(page), [normal, crowded, '2026-11-28', '2026-11-30']);
		await page.goto(preview('', '2026-11-29'));
		await ready(page, '2026-11-30');
		assert.equal(await art(page, normal).count(), 0);
		assert.equal(await art(page, '2026-12-01').count(), 0);

		await loadFixture();
		const differentZone = await createPage({ timezoneId: 'America/Los_Angeles' });
		await differentZone.page.goto(preview());
		await ready(differentZone.page, normal);
		const zoneDates = await differentZone.page
			.locator(`.day-cell:has(${birthday}) time`)
			.evaluateAll((times) =>
				times.map((time) => time.querySelector('[aria-hidden]')?.textContent?.trim())
			);
		assert.deepEqual(zoneDates, ['24', '25', '28']);
		assert.match(await cell(differentZone.page, crowded).innerText(), /Avery's Birthday/);
		assert.match(await cell(differentZone.page, '2026-11-28').innerText(), /Remy/);
		assert.deepEqual(differentZone.pageErrors, []);
		await differentZone.context.close();
		assert.deepEqual(pageErrors, []);

		await page.setViewportSize({ width: 156, height: 300 });
		await verifyBirthdayArt(page, origin);

		console.log('Birthday decoration verification passed.');
		if (capture) console.log('Birthday screenshots:', output);
	}
} finally {
	await close();
}
