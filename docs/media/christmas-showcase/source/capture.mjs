import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { ffmpeg } from '../../../../scripts/demos/common.mjs';
import { christmasFixture, christmasPreviewDate } from '../../../../scripts/demos/fixtures.mjs';

const origin = new URL(process.env.CHRISTMAS_PREVIEW_ORIGIN);
assert.equal(origin.hostname, '127.0.0.1', 'Use the disposable loopback christmas preview');
assert.equal(origin.protocol, 'http:');
const output = (name) => fileURLToPath(new URL(`../capture/editorial/${name}`, import.meta.url));
const fps = 30;
const seconds = 34;
const scale = 4;
const eve = '2026-12-24';
const day = '2026-12-25';
// The shared regression fixture intentionally exercises birthday precedence.
const fixture = christmasFixture();
const events = fixture['/api/calendar'].events;
const holiday = events.find((event) => event.start === eve && event.allDay);
holiday.title = 'Christmas Eve';
holiday.calendarId = events.find((event) => event.start === day && event.allDay).calendarId;
assert.deepEqual(
	events
		.filter((event) => [eve, day].includes(event.start.slice(0, 10)))
		.map((event) => [event.start, event.title]),
	[
		[eve, 'Christmas Eve'],
		[eve + 'T14:00:00-06:00', 'Bake Sugar Cookies'],
		[eve + 'T19:00:00-06:00', 'Candlelight Service'],
		[day, 'Christmas Day'],
		[day + 'T08:30:00-06:00', 'Open Presents'],
		[day + 'T17:00:00-06:00', 'Christmas Dinner']
	]
);

await mkdir(output(''), { recursive: true });
const browser = await chromium.launch({
	executablePath: process.env.DEMO_CHROMIUM_PATH || '/usr/bin/google-chrome'
});

const openCalendar = async (reducedMotion = 'no-preference') => {
	const context = await browser.newContext({
		viewport: { width: 1200, height: 1920 },
		deviceScaleFactor: 1,
		timezoneId: 'America/Chicago',
		serviceWorkers: 'block',
		reducedMotion
	});
	const errors = [];
	await context.route('**/*', (route) => {
		const url = new URL(route.request().url());
		if (url.origin === origin.origin && !url.pathname.startsWith('/photos')) {
			if (!url.pathname.startsWith('/api/')) return route.continue();
			if (Object.hasOwn(fixture, url.pathname))
				return route.fulfill({ json: fixture[url.pathname] });
		}
		errors.push(url.origin + url.pathname);
		return route.abort();
	});
	const page = await context.newPage();
	page.on('pageerror', (error) => errors.push(error.name));
	page.on('console', (message) => {
		if (message.type() === 'error') errors.push(message.type());
	});
	page.on('response', (response) => {
		if (response.status() >= 400) errors.push(new URL(response.url()).pathname);
	});
	await page.clock.setFixedTime(new Date('2026-12-23T18:00:00Z'));
	await page.goto(
		new URL(
			`/?kiosk=1&nosnow&calendarPreviewLighting=night&calendarPreviewDate=${christmasPreviewDate}`,
			origin
		).href
	);
	assert.equal(await page.title(), 'Daymark');
	const cell = (date) => page.locator(`.day-cell[data-date="${date}"]`);
	for (const [date, name] of [
		[eve, 'eve'],
		[day, 'day']
	]) {
		const target = cell(date);
		const images = target.locator(
			'.day-decoration[data-decoration="christmas-' + name + '"][data-richness="full"] img'
		);
		await images.first().waitFor();
		assert.equal(await images.count(), 3);
		await images.evaluateAll((items) => Promise.all(items.map((img) => img.decode())));
		assert(
			await images.evaluateAll(
				(items, reduced) =>
					items.every((img) => img.currentSrc.includes('#christmas-reduced-motion') === reduced),
				reducedMotion === 'reduce'
			)
		);
		assert.equal(await target.locator('.all-day-chip').count(), 1);
		assert.equal(await target.locator('.time-event').count(), 2);
		for (const event of fixture['/api/calendar'].events.filter((event) =>
			event.start.startsWith(date)
		))
			assert((await target.innerText()).includes(event.title));
	}
	await page.evaluate(() => document.fonts.ready);
	await page.waitForTimeout(6200);
	assert(
		await page.evaluate(
			() =>
				document.documentElement.scrollWidth <= innerWidth &&
				document.documentElement.scrollHeight <= innerHeight &&
				[...document.querySelectorAll('.event-title,.all-day-chip')].every((el) => {
					const { x, y, width, height } = el.getBoundingClientRect();
					return (
						el.scrollWidth <= el.clientWidth + 1 &&
						el.contains(document.elementFromPoint(x + width / 2, y + height / 2))
					);
				})
		)
	);
	assert.deepEqual(errors, []);
	return { context, page, cell, errors };
};

const geometryFor = async ({ page, cell }) => {
	const left = await cell(eve).boundingBox();
	const right = await cell(day).boundingBox();
	const heading = await page.locator('.weekday-row').boundingBox();
	const x = Math.floor(left.x),
		y = Math.floor(heading.y);
	const wide = {
		x,
		y,
		width: Math.ceil(right.x + right.width) - x,
		height: Math.ceil(right.y + right.height) - y
	};
	const art = await page
		.locator('.day-decoration img')
		.evaluateAll((items) =>
			items.map((img) => [img.className, img.getBoundingClientRect().toJSON()])
		);
	return { wide, left, right, art };
};

const screenshot = async (cdp, wide) => {
	const { data } = await cdp.send('Page.captureScreenshot', {
		format: 'png',
		clip: { ...wide, scale },
		captureBeyondViewport: true,

		optimizeForSpeed: true
	});
	const png = Buffer.from(data, 'base64');
	assert.equal(png.readUInt32BE(16), wide.width * scale);
	assert.equal(png.readUInt32BE(20), wide.height * scale);
	return png;
};

let encoder;
try {
	const reduced = await openCalendar('reduce');
	const geometry = await geometryFor(reduced);
	const reducedCdp = await reduced.context.newCDPSession(reduced.page);
	const still = await screenshot(reducedCdp, geometry.wide);
	await reduced.page.waitForTimeout(400);
	assert.deepEqual(
		await screenshot(reducedCdp, geometry.wide),
		still,
		'Reduced motion holds still'
	);
	assert.deepEqual(reduced.errors, []);
	await reduced.context.close();

	const active = await openCalendar();
	assert.deepEqual(await geometryFor(active), geometry);
	const cdp = await active.context.newCDPSession(active.page);
	await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'pause' });
	const advance = async (budget) => {
		const expired = once(cdp, 'Emulation.virtualTimeBudgetExpired');
		await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance', budget });
		await expired;
	};
	await advance(6700);
	let previous = await screenshot(cdp, geometry.wide);
	assert.deepEqual(await screenshot(cdp, geometry.wide), previous, 'Capture clock is paused');
	console.log(geometry);
	await writeFile(output('fixture.json'), JSON.stringify(fixture, null, 2));
	await writeFile(output('first.png'), previous);
	await writeFile(output('reduced.png'), still);
	const partial = output('calendar.partial.mkv');
	encoder = spawn(
		ffmpeg,
		[
			'-v',
			'error',
			'-y',
			'-f',
			'image2pipe',
			'-framerate',
			String(fps),
			'-c:v',
			'png',
			'-i',
			'pipe:0',
			'-an',
			'-c:v',
			'libx264rgb',
			'-crf',
			'0',
			'-preset',
			'ultrafast',
			'-threads',
			'4',
			partial
		],
		{ stdio: ['pipe', 'ignore', 'inherit'] }
	);
	const done = once(encoder, 'close');
	done.catch(() => {});
	encoder.stdin.on('error', () => {}); // The write callbacks report pipe failures.
	let changed = 0;
	for (let i = 0; i < fps * seconds; i++) {
		const frame = await screenshot(cdp, geometry.wide);
		if (i % 30 === 0) await writeFile(output(`sample-${i / 30}.png`), frame);
		if (!frame.equals(previous)) changed++;
		previous = frame;
		await new Promise((resolve, reject) => {
			encoder.stdin.write(frame, (error) => (error ? reject(error) : resolve()));
		});
		if ((i + 1) % (fps * 4) === 0) console.log(`Captured ${(i + 1) / fps}s of ${seconds}s`);
		await advance(1000 / fps);
	}
	encoder.stdin.end();
	assert.equal((await done)[0], 0);
	assert(changed > fps * seconds * 0.85, `Only ${changed} captured frames changed`);
	assert.deepEqual(active.errors, []);
	await writeFile(output('reduced.png'), still);
	await writeFile(
		output('geometry.json'),
		JSON.stringify({ ...geometry, fps, seconds, scale, changed }, null, 2)
	);
	await rename(partial, output('calendar.mkv'));
	console.log(`Captured ${changed} changing frames of ${fps * seconds} at ${scale}×.`);
} finally {
	if (encoder?.pid && encoder.exitCode === null && encoder.signalCode === null) encoder.kill();
	await browser.close();
}
