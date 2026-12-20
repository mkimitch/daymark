<script lang="ts">
	import '../app.css';
	import favicon from '$lib/assets/favicon.svg';
	import { page, updated } from '$app/state';
	import SnowOverlay from '$lib/components/SnowOverlay.svelte';
	import Wallpaper from '$lib/components/Wallpaper.svelte';
	import { resolveSettings } from '$lib/config/daymarkSettings';
	import { provideSettings } from '$lib/settingsContext';
	import { onMount } from 'svelte';

	let { children, data } = $props();

	provideSettings((id) => resolveSettings(data.installationSettings, id, page.url.searchParams));

	onMount(() => {
		const params = new URLSearchParams(window.location.search);

		if (params.has('kiosk')) {
			document.documentElement.dataset.kiosk = 'true';
		}
	});

	$effect(() => {
		if (updated.current) {
			window.location.reload();
		}
	});
</script>

<svelte:head>
	<title>Daymark</title>
	<meta
		name="description"
		content="A glanceable family information board for calendars, weather, school menus, countdowns, and home-system status."
	/>
	<meta name="application-name" content="Daymark" />
	<meta name="color-scheme" content="light dark" />
	<link rel="manifest" href="/manifest.webmanifest" />
	<link rel="icon" type="image/svg+xml" href={favicon} />
</svelte:head>

<div
	class="app-root"
	class:no-backdrop-filter={page.url.searchParams.get('backdropFilter') === 'off'}
>
	<Wallpaper initialPhotos={data.photos} />
	<SnowOverlay />
	<div class="app-content">{@render children()}</div>
</div>
