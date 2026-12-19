import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { ffmpeg } from '../../../../scripts/demos/common.mjs';
import { birthdayFixture, birthdayPreviewDate } from '../../../../scripts/demos/fixtures.mjs';

const origin = new URL(process.env.BIRTHDAY_PREVIEW_ORIGIN);
assert.equal(origin.hostname, '127.0.0.1', 'Use the disposable loopback birthday preview');
assert.equal(origin.protocol, 'http:');
const output = (name) => fileURLToPath(new URL(`../capture/${name}`, import.meta.url));
const fps = 30;
const seconds = 12;
const scale = 3;
const tuesday = '2026-11-24';
const wednesday = '2026-11-25';
const fixture = birthdayFixture()['/api/calendar'];
// Keep the showcase focused on birthdays. The shared test fixture also exercises merged events.
fixture.events = fixture.events.filter(
	({ start, title }) =>
		[tuesday, wednesday].some((date) => start.startsWith(date)) && title !== 'Morgan’s Birthday'
);
fixture.events.push({
	...fixture.events.find(({ title }) => title === 'Neighborhood walk'),
	id: 'showcase-library',
	title: 'Return library books',
	start: '2026-11-23T16:00:00-06:00',
	end: '2026-11-23T16:45:00-06:00'
});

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
	await context.route('**/*', (route) => {
		const url = new URL(route.request().url());
		if (url.origin !== origin.origin) return route.abort();
		if (url.pathname === '/api/calendar') return route.fulfill({ json: fixture });
		return route.continue();
	});
	const page = await context.newPage();
	const errors = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await page.clock.setFixedTime(new Date('2026-11-23T06:30:00Z'));
	await page.goto(new URL(`/?kiosk=1&calendarPreviewDate=${birthdayPreviewDate}`, origin).href);
	assert.equal(await page.title(), 'Daymark');
	const cell = (date) => page.locator(`.day-cell[data-date="${date}"]`);
	const art = cell(tuesday).locator('.birthday-artwork');
	await art.waitFor();
	assert.equal(await cell(birthdayPreviewDate).locator('.birthday-artwork').count(), 0);
	assert.equal(await page.locator('.birthday-artwork').count(), 2);
	assert.equal(await art.locator('img').count(), 4);
	assert.equal(await cell(tuesday).locator('.all-day-chip').count(), 2);
	assert.equal(await cell(wednesday).locator('.birthday-artwork img').count(), 2);
	assert.equal(await cell(wednesday).locator('.time-event').count(), 6);
	await page.locator('.birthday-artwork img').evaluateAll(async (items) => {
		await Promise.all(items.map((item) => item.decode()));
	});
	const images = await art
		.locator('img')
		.evaluateAll((items) => items.map((item) => item.currentSrc));
	assert(
		images.every((url) => url.includes('#birthday-reduced-motion') === (reducedMotion === 'reduce'))
	);
	await page.evaluate(() => document.fonts.ready);
	const [morgan, parker] = await Promise.all(
		['🎂 Morgan’s Birthday', "Parker's Birthday 🎈"].map((title) =>
			cell(tuesday).getByText(title, { exact: true }).boundingBox()
		)
	);
	assert(
		morgan && parker && Math.abs(morgan.x - parker.x) < 1,
		'Birthday titles align at the left'
	);
	return { context, page, cell, art, errors };
};

const geometryFor = async ({ page, cell, art }) => {
	const monday = await cell(birthdayPreviewDate).boundingBox();
	const normal = await cell(tuesday).boundingBox();
	const crowded = await cell(wednesday).boundingBox();
	const heading = await page.locator('.weekday-row').boundingBox();
	const cake = await art.locator('.cake-gifts').boundingBox();
	const right = Math.round(crowded.x + crowded.width);
	const bottom = Math.ceil(crowded.y + crowded.height);
	const x = Math.floor(monday.x);
	const y = Math.floor(heading.y);
	const wide = { x, y, width: right - x, height: bottom - y };
	const column = (box) => ({ x: box.x - x, width: box.width });
	return { wide, normal: column(normal), crowded: column(crowded), cakeY: cake.y - y };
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
	await advance(500);
	let previous = await screenshot(cdp, geometry.wide);
	assert.deepEqual(await screenshot(cdp, geometry.wide), previous, 'Capture clock is paused');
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
