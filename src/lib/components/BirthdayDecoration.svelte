<script lang="ts">
	let {
		simplified = false,
		motionAllowed = true
	}: { simplified?: boolean; motionAllowed?: boolean } = $props();

	const assets = ['confetti', 'bunting', 'balloons', 'cake-gifts'] as const;
</script>

<!-- External SVG image documents isolate IDs and animation names across columns. -->
<div class="birthday-artwork" class:is-simplified={simplified}>
	{#each assets as asset (asset)}
		{#if !simplified || asset === 'bunting' || asset === 'cake-gifts'}
			{@const source = `/assets/holidays/birthday/birthday-${asset}.svg`}
			{@const staticSource = `${source}?motion=static#birthday-reduced-motion`}
			<picture>
				<source media="(prefers-reduced-motion: reduce)" srcset={staticSource} />
				<img class={asset} src={motionAllowed ? source : staticSource} alt="" />
			</picture>
		{/if}
	{/each}
</div>

<style>
	.birthday-artwork {
		container: birthday-artwork / size;
		inset: 0;
		position: absolute;

		& > picture {
			display: contents;
		}

		& img {
			position: absolute;
		}
	}

	.confetti {
		height: 100%;
		inset: 0;
		mask-image: linear-gradient(90deg, #000 12%, transparent 34% 66%, #000 88%);
		opacity: 0.61;
		width: 100%;
	}

	.bunting {
		aspect-ratio: 240 / 88;
		height: auto;
		mask-image: linear-gradient(112deg, transparent, #000 52%);
		opacity: 0.75;
		right: 0;
		top: 0;
		width: min(100%, 16rem);
	}

	.balloons {
		height: min(48%, 8.75rem);
		mask-image: linear-gradient(#000 64%, transparent 100%);
		opacity: 0.61;
		right: 1%;
		top: min(36%, 6.5rem);
		width: min(43%, 4.75rem);
	}

	.cake-gifts {
		bottom: 0.15rem;
		height: min(33%, 7.5rem);
		left: 50%;
		opacity: 0.9;
		transform: translateX(-50%);
		width: min(100%, 19rem);
	}

	.is-simplified {
		& .bunting {
			opacity: 0.56;
			width: min(85%, 12rem);
		}

		& .cake-gifts {
			height: min(24%, 5.5rem);
			opacity: 0.38;
			width: min(76%, 13rem);
		}
	}

	@container birthday-artwork (max-height: 12rem) or (max-width: 7.25rem) {
		.confetti,
		.balloons {
			display: none;
		}

		.bunting {
			opacity: 0.6;
		}

		.cake-gifts {
			height: min(27%, 5.5rem);
			opacity: 0.56;
		}
	}
</style>
