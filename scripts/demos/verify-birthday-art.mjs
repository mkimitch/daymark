import assert from 'node:assert/strict';

export const verifyBirthdayArt = async (page, origin) => {
	const load = async (asset, suffix = '') => {
		await page.goto(`${origin}/assets/holidays/birthday/birthday-${asset}.svg${suffix}`);
		return page.evaluate(() => document.documentElement.localName);
	};

	for (const asset of ['cake-gifts', 'balloons', 'bunting', 'confetti']) {
		assert.equal(await load(asset), 'svg');
		const result = await page.evaluate((asset) => {
			const animations = document.getAnimations();
			for (const animation of animations) animation.pause();
			const point = (node, x, y) => new DOMPoint(x, y).matrixTransform(node.getCTM());
			const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
			const root = document.documentElement;
			const scale = root.getCTM().a;
			const maximum = { attachment: 0, overflow: 0 };
			const particles = [...document.querySelectorAll('.c-fall')];
			const positions = particles.map(() => []);

			// Seek the browser's actual CSS animations, including their delayed phases.
			for (const phase of [0.001, 0.12, 0.28, 0.45, 0.66, 0.88, 0.99]) {
				for (const animation of animations) {
					const { duration, delay } = animation.effect.getTiming();
					animation.currentTime = Number(duration) * (1 + phase) + delay;
				}

				if (asset === 'cake-gifts') {
					const wicks = [...document.querySelectorAll('#cake-candles > line')];
					const flames = document.querySelectorAll('#cake-candles g[class^="flame-"] > use');
					for (const [index, wick] of wicks.entries()) {
						const flame = flames[index];
						const contact = point(
							wick,
							Number(wick.getAttribute('x1')),
							Number(wick.getAttribute('y1'))
						);
						maximum.attachment = Math.max(
							maximum.attachment,
							distance(contact, point(flame, 0, 0)) / scale
						);
					}
					for (const halo of document.querySelectorAll('[class^="halo-"]')) {
						const { y, height } = halo.getBBox();
						const box = root.viewBox.baseVal;
						maximum.overflow = Math.max(
							maximum.overflow,
							box.y - y,
							y + height - (box.y + box.height)
						);
					}
				} else if (asset === 'balloons') {
					for (const path of document.querySelectorAll('g[class^="str-"] > path')) {
						const { x, y } = path.getPointAtLength(0);
						const anchored = point(path.parentElement.parentElement, x, y);
						maximum.attachment = Math.max(
							maximum.attachment,
							distance(anchored, point(path, x, y)) / scale
						);
					}
				} else if (asset === 'bunting') {
					for (const garland of document.querySelectorAll('[class^="garland-"]')) {
						const twine = garland.querySelector(':scope > path');
						const length = twine.getTotalLength();
						const thread = Array.from({ length: 201 }, (_, i) => {
							const { x, y } = twine.getPointAtLength((length * i) / 200);
							return point(twine, x, y);
						});
						for (const flag of garland.querySelectorAll('[class^="flag-"] > polygon:first-child')) {
							const a = flag.points.getItem(0);
							const b = flag.points.getItem(1);
							const hem = point(flag, (a.x + b.x) / 2, (a.y + b.y) / 2);
							const gap = Math.min(...thread.map((sample) => distance(hem, sample)));
							maximum.attachment = Math.max(maximum.attachment, gap / scale);
						}
					}
				} else {
					particles.forEach((particle, index) => {
						const use = particle.querySelector('use');
						const box = use.getBoundingClientRect();
						const opacity = Number(getComputedStyle(particle).opacity);
						positions[index].push({ opacity, y: point(particle, 0, 0).y });
						if (opacity > 0.15) {
							maximum.overflow = Math.max(
								maximum.overflow,
								-box.left,
								box.right - root.clientWidth,
								-box.top,
								box.bottom - root.clientHeight
							);
						}
					});
				}
			}
			return {
				...maximum,
				animations: animations.length,
				falls: positions.every((frames) =>
					frames.slice(1).every((frame, i) => frame.y > frames[i].y)
				),
				fades: positions.every(
					(frames) =>
						frames[0].opacity < 0.02 && frames[2].opacity > 0.6 && frames.at(-1).opacity < 0.05
				)
			};
		}, asset);
		assert(result.animations > 0, `${asset} animates in Chromium`);
		assert(result.attachment < 1.2, `${asset} attachment offset: ${result.attachment} SVG units`);
		assert(result.overflow < 1, `${asset} exceeds its visible bounds by ${result.overflow}px`);
		assert(result.falls, 'Confetti falls throughout the loop');
		assert(result.fades, 'Confetti fades at both ends of the loop');
		assert.equal(await load(asset, '?motion=static#birthday-reduced-motion'), 'svg');
		assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
	}
};
