<script lang="ts">
	let {
		isNight,
		simplified = false,
		motionAllowed = true
	}: { isNight: boolean; simplified?: boolean; motionAllowed?: boolean } = $props();

	const assets = ['sparkles', 'garland', 'tree-presents'] as const;
</script>

<!-- External SVG image documents isolate IDs, keyframes and built-in reduced-motion rules. -->
<div class="xmas-day-artwork" class:is-night={isNight} class:is-simplified={simplified}>
	{#each assets as asset (asset)}
		{#if !simplified || asset !== 'sparkles'}
			{@const source = `/assets/holidays/christmas/xmas-day-${asset}.svg`}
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
	.xmas-day-artwork {
		--day-garland-opacity: 0.8;
		--day-sparkles-opacity: 0.52;
		--day-tree-opacity: 0.86;

		/* Size containment is on the absolute artwork only, never on calendar content. */
		container: xmas-day-artwork / size;
		inset: 0;
		overflow: clip;
		position: absolute;

		&.is-night {
			--day-garland-opacity: 0.94;
			--day-sparkles-opacity: 0.76;
			--day-tree-opacity: 0.96;
		}

		& > picture {
			display: contents;
		}

		& img {
			position: absolute;
			transition: opacity 6s ease;
		}
	}

	.sparkles {
		height: 100%;
		inset: 0;
		mask-image: linear-gradient(
			90deg,
			oklab(0 0 0) 20%,
			oklab(0 0 0 / 0) 38% 62%,
			oklab(0 0 0) 80%
		);
		opacity: var(--day-sparkles-opacity);
		width: 100%;
	}

	.garland {
		aspect-ratio: 240 / 96;
		height: auto;
		inset: 0 0 auto;

		/* The date numeral sits at the upper left; soften the left garland behind it. */
		mask-image: linear-gradient(108deg, oklab(0 0 0 / 0.34) 0% 24%, oklab(0 0 0) 54%);
		max-height: min(28%, 6rem);
		opacity: var(--day-garland-opacity);
		width: 100%;
	}

	.tree-presents {
		bottom: 0;
		height: min(36%, 7.25rem);
		left: 50%;
		opacity: var(--day-tree-opacity);
		transform: translateX(-50%);
		width: min(100%, 20rem);
	}

	.is-simplified {
		& .garland {
			opacity: calc(var(--day-garland-opacity) * 0.55);
		}

		& .tree-presents {
			height: min(25%, 5.25rem);
			opacity: calc(var(--day-tree-opacity) * 0.45);
			width: min(80%, 14rem);
		}
	}

	@container xmas-day-artwork (max-height: 12rem) or (max-width: 7.25rem) {
		.xmas-day-artwork .sparkles {
			display: none;
		}

		.garland {
			opacity: calc(var(--day-garland-opacity) * 0.65);
		}

		.tree-presents {
			height: min(28%, 5.25rem);
			opacity: calc(var(--day-tree-opacity) * 0.68);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.xmas-day-artwork img {
			transition: none;
		}
	}
</style>
