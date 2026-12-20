import assert from 'node:assert/strict';

const assets = [
	'xmas-eve-sky-sleigh',
	'xmas-eve-snow-stars',
	'xmas-eve-village',
	'xmas-day-garland',
	'xmas-day-sparkles',
	'xmas-day-tree-presents'
];

export const verifyChristmasArt = async (page, origin) => {
	const load = async (asset, suffix = '') => {
		await page.goto(`${origin}/assets/holidays/christmas/${asset}.svg${suffix}`);
		return page.evaluate(() => document.documentElement.localName);
	};

	for (const asset of assets) {
		assert.equal(await load(asset), 'svg');
		const result = await page.evaluate((asset) => {
			const animations = document.getAnimations();
			for (const animation of animations) animation.pause();
			const point = (node, x, y) => new DOMPoint(x, y).matrixTransform(node.getCTM());
			const root = document.documentElement;
			const scale = root.getCTM()?.a || 1;
			const issues = [];

			// Verify oklab() color attributes parse to valid computed colors in Chromium.
			for (const stop of document.querySelectorAll('stop[stop-color]')) {
				if (!getComputedStyle(stop).stopColor) issues.push('invalid stop-color');
			}

			const flakes = [...document.querySelectorAll('.xe-flake')];
			const motes = [...document.querySelectorAll('.xd-mote-float')];
			const flakeFrames = flakes.map(() => []);
			const moteFrames = motes.map(() => []);
			let maxBellDrift = 0;
			let sleighMinX = Infinity;
			let sleighMaxX = -Infinity;

			for (const phase of [0.001, 0.14, 0.25, 0.37, 0.5, 0.84, 0.99]) {
				for (const animation of animations) {
					const { duration, delay } = animation.effect.getTiming();
					animation.currentTime = Number(duration) * (1 + phase) + delay;
				}

				if (asset === 'xmas-day-garland') {
					const leftBell = document.querySelector('.xd-bell-left');
					const rightBell = document.querySelector('.xd-bell-right');
					const leftPt = point(leftBell, 0, 0);
					const rightPt = point(rightBell, 0, 0);
					const originPt = point(root, 0, 0);
					const lx = (leftPt.x - originPt.x) / scale;
					const ly = (leftPt.y - originPt.y) / scale;
					const rx = (rightPt.x - originPt.x) / scale;
					const ry = (rightPt.y - originPt.y) / scale;
					maxBellDrift = Math.max(
						maxBellDrift,
						Math.hypot(lx - 55, ly - 26),
						Math.hypot(rx - 186, ry - 25)
					);
				} else if (asset === 'xmas-eve-sky-sleigh') {
					const sleigh = document.querySelector('.xe-sleigh-mover');
					const pt = point(sleigh, 0, 0);
					const originPt = point(root, 0, 0);
					const x = (pt.x - originPt.x) / scale;
					sleighMinX = Math.min(sleighMinX, x);
					sleighMaxX = Math.max(sleighMaxX, x);
				} else if (asset === 'xmas-eve-snow-stars') {
					flakes.forEach((flake, index) => {
						flakeFrames[index].push({
							opacity: Number(getComputedStyle(flake).opacity),
							y: point(flake, 0, 0).y
						});
					});
				} else if (asset === 'xmas-day-sparkles') {
					motes.forEach((mote, index) => {
						moteFrames[index].push({
							opacity: Number(getComputedStyle(mote).opacity),
							y: point(mote, 0, 0).y
						});
					});
				}
			}

			return {
				animations: animations.length,
				issues,
				maxBellDrift,
				sleighTravel: sleighMaxX - sleighMinX,
				flakesFall: flakeFrames.every((frames) =>
					frames.slice(1).every((frame, i) => frame.y >= frames[i].y)
				),
				flakesFade: flakeFrames.every(
					(frames) => frames[0].opacity < 0.05 && frames[4].opacity > 0.6 && frames.at(-1).opacity < 0.05
				),
				motesRise: moteFrames.every((frames) =>
					frames.slice(1).every((frame, i) => frame.y <= frames[i].y)
				),
				motesFade: moteFrames.every(
					(frames) => frames[0].opacity < 0.05 && frames[4].opacity > 0.6 && frames.at(-1).opacity < 0.05
				)
			};
		}, asset);

		assert(result.animations > 0, `${asset} animates in Chromium`);
		assert.deepEqual(result.issues, [], `${asset} has valid oklab() colors`);
		if (asset === 'xmas-day-garland') {
			assert(result.maxBellDrift < 2, `Garland bells drifted ${result.maxBellDrift} SVG units`);
		}
		if (asset === 'xmas-eve-sky-sleigh') {
			assert(result.sleighTravel > 250, `Sleigh travel too small: ${result.sleighTravel}`);
		}
		if (asset === 'xmas-eve-snow-stars') {
			assert(result.flakesFall, 'Snowflakes fall downward across the loop');
			assert(result.flakesFade, 'Snowflakes fade cleanly at both ends');
		}
		if (asset === 'xmas-day-sparkles') {
			assert(result.motesRise, 'Sparkle motes rise upward across the loop');
			assert(result.motesFade, 'Sparkle motes fade cleanly at both ends');
		}

		assert.equal(await load(asset, '?motion=static#christmas-reduced-motion'), 'svg');
		assert.equal(
			await page.evaluate(() => document.getAnimations().length),
			0,
			`${asset} stops all animations on static fragment`
		);
	}
};
