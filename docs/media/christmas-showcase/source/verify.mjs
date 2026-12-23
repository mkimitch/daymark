import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { ffprobe, inspectWebP, run } from '../../../../scripts/demos/common.mjs';

const showcase = fileURLToPath(new URL('../capture/editorial/', import.meta.url));
const exports = join(showcase, 'exports');
const demos = join(showcase, 'demos');
const review = join(showcase, 'mobile');
const fullDuration = 40;
const assets = [
	{ name: 'linkedin', height: 1350, cover: 'png', viewport: { width: 360, height: 660 } },
	{ name: 'vertical', height: 1920, cover: 'png', viewport: { width: 430, height: 860 } }
];
for (const format of assets.slice()) {
	for (const holiday of ['eve', 'day'])
		assets.push({ ...format, name: holiday + '-' + format.name, runtime: 20 });
}
const loops = [
	['eve', 14],
	['day', 9.5]
];
for (const [name, duration] of loops) {
	const loop = await inspectWebP(join(demos, 'christmas-' + name + '.webp'));
	assert.equal(loop.width, name === 'eve' ? 960 : 686);
	assert.equal(loop.height, name === 'eve' ? 1730 : 1236);
	assert.equal(loop.frames, duration * 18);
	assert.equal(loop.loop, 0);
	assert(loop.bytes < 5_000_000);
	assert(Math.abs(loop.durationMs - duration * 1000) < 65);
	console.log(name, loop);
}

for (const { name, height, runtime = fullDuration } of assets) {
	const { streams, format } = JSON.parse(
		await run(ffprobe, [
			'-v',
			'error',
			'-show_streams',
			'-show_format',
			'-of',
			'json',
			join(exports, `daymark-christmas-${name}.mp4`)
		])
	);
	assert.equal(streams.length, 1, 'The film is silent');
	const [video] = streams;
	for (const field of ['color_space', 'color_transfer', 'color_primaries'])
		assert.equal(video[field], 'bt709');
	assert.equal(video.color_range, 'tv');
	assert.equal(video.profile, 'High');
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
const origin = 'http://christmas-showcase.test';
try {
	const playLoop = async ([name, duration]) => {
		const page = await browser.newPage({
			viewport: { width: 390, height: 820 },
			serviceWorkers: 'block'
		});
		await page.route('**/*', (route) => {
			const url = new URL(route.request().url());
			if (url.origin !== origin) return route.abort();
			if (url.pathname === '/')
				return route.fulfill({
					contentType: 'text/html',
					body: '<style>body{margin:0}img{width:100%}</style><img src="/loop">'
				});
			if (url.pathname === '/loop')
				return route.fulfill({
					path: join(demos, 'christmas-' + name + '.webp'),
					contentType: 'image/webp'
				});
			return route.abort();
		});
		await page.goto(origin);
		await page.locator('img').evaluate((img) => img.decode());
		const first = await page.screenshot();
		for (const second of [1, duration - 1.25, duration - 0.55, duration, duration + 0.7]) {
			await page.waitForFunction((t) => performance.now() >= t, second * 1000);
			const shot = await page.screenshot({ path: join(review, name + '-' + second + '.png') });
			assert(!shot.equals(first));
		}
		await page.close();
		console.log(name, 'played across wrap');
	};
	const serial = process.argv.includes('--serial');
	const batch = serial ? 1 : 2;
	if (!serial) await Promise.all(loops.map(playLoop));
	for (let offset = 0; offset < assets.length; offset += batch) {
		await Promise.all(
			assets
				.slice(offset, offset + batch)
				.map(async ({ name, height, cover, viewport, runtime = fullDuration }) => {
					const page = await browser.newPage({ viewport, serviceWorkers: 'block' });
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
							.rail {position:absolute;right:4px;top:48%;width:42px;height:33%;background:#fff3;border-radius:24px}
							.caption {position:absolute;bottom:40px;width:90%;height:15%;background:#0008}
							video[hidden] ~ div { display: none; }
						</style>
						<main>
							<video muted playsinline preload="auto" src="/film"></video>
							${name.endsWith('vertical') ? '<div class="rail"></div><div class="caption"></div>' : ''}
							<div class="bar" aria-hidden="true"></div>
							<img src="/cover" alt="Christmas decorations in Daymark" hidden>
						</main>
					`
								});
							case '/film':
								return route.fulfill({
									path: join(exports, `daymark-christmas-${name}.mp4`),
									contentType: 'video/mp4'
								});
							case '/cover':
								return route.fulfill({
									path: join(exports, `daymark-christmas-${name}-cover.${cover}`),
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
					if (!serial) await page.screenshot({ path: join(review, `${name}-cover.png`) });
					await page.evaluate(() => {
						document.querySelector('img').hidden = true;
						document.querySelector('video').hidden = false;
					});
					await film.evaluate(async (video, seconds) => {
						await video.play();
						if (video.playbackRate !== 1 || video.muted !== true || video.duration !== seconds)
							throw new Error('Unexpected playback');
					}, runtime);
					for (let second = 1; !serial && second < runtime; second++) {
						await page.waitForFunction(
							(time) => document.querySelector('video').currentTime >= time,
							second
						);
						await page.screenshot({ path: join(review, `${name}-${second}s.png`), timeout: 5000 });
					}
					await page.waitForFunction(() => document.querySelector('video').ended, null, {
						timeout: (runtime + 10) * 1000
					});
					assert.deepEqual(errors, []);
					console.log(
						name,
						await film.evaluate((video) => {
							const { totalVideoFrames, droppedVideoFrames } = video.getVideoPlaybackQuality();
							return { totalVideoFrames, droppedVideoFrames };
						})
					);
					await page.close();
					console.log(`${name}: played muted through the last frame at ${viewport.width}px`);
				})
		);
	}
} finally {
	await browser.close();
}
