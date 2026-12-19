import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { ffprobe, inspectWebP, run } from '../../../../scripts/demos/common.mjs';

const showcase = fileURLToPath(new URL('../', import.meta.url));
const exports = join(showcase, 'exports');
const demos = join(showcase, '..', 'demos');
const review = join(showcase, 'capture', 'mobile');
const runtime = 36;
const assets = [
	{ name: 'linkedin', height: 1350, cover: 'png', viewport: { width: 360, height: 660 } },
	{ name: 'vertical', height: 1920, cover: 'jpg', viewport: { width: 430, height: 860 } }
];
const loop = await inspectWebP(join(demos, 'birthday.webp'));
assert.equal(loop.width, 960);
assert.equal(loop.frames, 198);
assert.equal(loop.loop, 0);
assert(Math.abs(loop.durationMs - 11_000) <= 60);
assert(loop.bytes < 5_000_000, 'The README loop stays below 5 MB');
console.log('README loop:', loop);

for (const { name, height } of assets) {
	const { streams, format } = JSON.parse(
		await run(ffprobe, [
			'-v',
			'error',
			'-show_streams',
			'-show_format',
			'-of',
			'json',
			join(exports, `daymark-birthday-${name}.mp4`)
		])
	);
	assert.equal(streams.length, 1, 'The film is silent');
	const [video] = streams;
	assert.equal(video.codec_name, 'h264');
	assert.equal(video.pix_fmt, 'yuv420p');
	assert.equal(video.width, 1080);
	assert.equal(video.height, height);
	assert.equal(video.sample_aspect_ratio, '1:1');
	assert.equal(video.avg_frame_rate, '30/1');
	assert.equal(Number(video.nb_frames), runtime * 30);
	assert.equal(Number(format.duration), runtime);
	console.log(`${name}: ${video.width}×${video.height}, 30 fps, ${runtime}s, ${format.size} bytes`);
}

await mkdir(review, { recursive: true });
const browser = await chromium.launch({
	executablePath: process.env.DEMO_CHROMIUM_PATH || '/usr/bin/google-chrome'
});
const origin = 'http://birthday-showcase.test';
try {
	const readme = await browser.newPage({ viewport: { width: 980, height: 740 } });
	await readme.route(`${origin}/loop`, (route) =>
		route.fulfill({ path: join(demos, 'birthday.webp'), contentType: 'image/webp' })
	);
	await readme.goto(`${origin}/loop`);
	const animation = readme.locator('img');
	await animation.evaluate((img) => img.decode());
	const first = await animation.screenshot();
	await readme.waitForTimeout(600);
	assert.notDeepEqual(await animation.screenshot(), first, 'The README WebP animates in Chromium');
	await readme.close();

	await Promise.all(
		assets.map(async ({ name, height, cover, viewport }) => {
			const page = await browser.newPage({ viewport });
			const errors = [];
			page.on('pageerror', (error) => errors.push(error.message));
			await page.route('**/*', async (route) => {
				const url = new URL(route.request().url());
				if (url.origin !== origin) return route.abort();
				switch (url.pathname) {
					case '/':
						return route.fulfill({
							contentType: 'text/html',
							body: `
						<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
						<style>
							body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #07060b }
							main { position: relative; }
							video, img { display: block; max-width: 100vw; max-height: 100vh; }
							[hidden] { display: none; }
							.bar { position: absolute; inset: auto 0 0; height: 40px; background: #07060bd9; }
							video[hidden] + .bar { display: none; }
						</style>
						<main>
							<video muted playsinline preload="auto" src="/film"></video>
							<div class="bar" aria-hidden="true"></div>
							<img src="/cover" alt="Birthday decorations in Daymark" hidden>
						</main>
					`
						});
					case '/film':
						return route.fulfill({
							path: join(exports, `daymark-birthday-${name}.mp4`),
							contentType: 'video/mp4'
						});
					case '/cover':
						return route.fulfill({
							path: join(exports, `daymark-birthday-${name}-cover.${cover}`),
							contentType: cover === 'jpg' ? 'image/jpeg' : 'image/png'
						});
					default:
						return route.abort();
				}
			});
			await page.goto(origin);
			const coverImage = page.locator('img');
			const film = page.locator('video');
			assert.deepEqual(
				await coverImage.evaluate(async (img) => {
					await img.decode();
					return [img.naturalWidth, img.naturalHeight];
				}),
				[1080, height]
			);
			await page.evaluate(() => {
				document.querySelector('img').hidden = false;
				document.querySelector('video').hidden = true;
			});
			await page.screenshot({ path: join(review, `${name}-cover.png`) });
			await page.evaluate(() => {
				document.querySelector('img').hidden = true;
				document.querySelector('video').hidden = false;
			});
			await film.evaluate(async (video, seconds) => {
				await video.play();
				if (video.muted !== true || video.duration !== seconds)
					throw new Error('Unexpected playback');
			}, runtime);
			for (let second = 1; second < runtime; second++) {
				await page.waitForFunction(
					(time) => document.querySelector('video').currentTime >= time,
					second
				);
				await page.screenshot({ path: join(review, `${name}-${second}s.png`), timeout: 5000 });
			}
			await page.waitForFunction(() => document.querySelector('video').ended);
			assert.deepEqual(errors, []);
			await page.close();
			console.log(`${name}: played muted through the last frame at ${viewport.width}px`);
		})
	);
} finally {
	await browser.close();
}
