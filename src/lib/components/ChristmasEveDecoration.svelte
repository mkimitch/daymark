<script lang="ts">
	let {
		isNight,
		simplified = false,
		motionAllowed = true
	}: { isNight: boolean; simplified?: boolean; motionAllowed?: boolean } = $props();

	const assets = ['snow-stars', 'sky-sleigh', 'village'] as const;
</script>

<!-- External SVG image documents isolate IDs, keyframes and built-in reduced-motion rules. -->
<div class="xmas-eve-artwork" class:is-night={isNight} class:is-simplified={simplified}>
	{#each assets as asset (asset)}
		{#if !simplified || asset !== 'snow-stars'}
			{@const source = `/assets/holidays/christmas/xmas-eve-${asset}.svg`}
			{@const staticSource = `${source}?motion=static#christmas-reduced-motion`}
			<picture>
				<!-- Explicit SVG targets also work with Chromium's cached motion preferences. -->
				<source media="(prefers-reduced-motion: reduce)" srcset={staticSource} />
				<img class={asset} src={motionAllowed ? source : staticSource} alt="" />
			</picture>
		{/if}
	{/each}
</div>

<style>
	.xmas-eve-artwork {
		--eve-sky-opacity: 0.78;
		--eve-snow-opacity: 0.56;
		--eve-village-opacity: 0.84;

		/* Size containment is on the absolute artwork only, never on calendar content. */
		container: xmas-eve-artwork / size;
		inset: 0;
		overflow: clip;
		position: absolute;

		&.is-night {
			--eve-sky-opacity: 0.94;
			--eve-snow-opacity: 0.78;
			--eve-village-opacity: 0.96;
		}

		& > picture {
			display: contents;
		}

		& img {
			position: absolute;
			transition: opacity 6s ease;
		}
	}

	.snow-stars {
		height: 100%;
		inset: 0;
		mask-image: linear-gradient(
			90deg,
			oklab(0 0 0) 20%,
			oklab(0 0 0 / 0) 38% 62%,
			oklab(0 0 0) 80%
		);
		opacity: var(--eve-snow-opacity);
		width: 100%;
	}

	.sky-sleigh {
		aspect-ratio: 240 / 118;
		height: auto;
		inset: 0 0 auto;

		/* The date numeral sits at the upper left; soften the crescent moon behind it. */
		mask-image: linear-gradient(115deg, oklab(0 0 0 / 0.32) 0% 24%, oklab(0 0 0) 52%);
		max-height: min(32%, 6.5rem);
		opacity: var(--eve-sky-opacity);
		width: 100%;
	}

	.village {
		bottom: 0;
		height: min(34%, 6.5rem);
		left: 50%;
		opacity: var(--eve-village-opacity);
		transform: translateX(-50%);
		width: min(100%, 20rem);
	}

	.is-simplified {
		& .sky-sleigh {
			opacity: calc(var(--eve-sky-opacity) * 0.52);
		}

		& .village {
			height: min(24%, 4.75rem);
			opacity: calc(var(--eve-village-opacity) * 0.48);
			width: min(82%, 14rem);
		}
	}

	@container xmas-eve-artwork (max-height: 12rem) or (max-width: 7.25rem) {
		.xmas-eve-artwork .snow-stars {
			display: none;
		}

		.sky-sleigh {
			opacity: calc(var(--eve-sky-opacity) * 0.65);
		}

		.village {
			height: min(28%, 5rem);
			opacity: calc(var(--eve-village-opacity) * 0.65);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.xmas-eve-artwork img {
			transition: none;
		}
	}
</style>
