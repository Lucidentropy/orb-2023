<PageMeta
	title={pageTitle}
	description={pageDescription}
	image={shareImageUrl}
	largeImage
	type="article"
/>

<script lang="ts">
	// src/routes/gallery/viewer/+page.svelte
	import PageMeta from '$lib/components/PageMeta.svelte';
	import { goto } from '$app/navigation';
	import { browser } from '$app/environment';
	import ScreenshotViewer from '$lib/components/gallery/ScreenshotViewer.svelte';
	import { galleryGameUrl } from '$lib/gallerySlug';
	import type { ViewerData } from '$lib/types/steam';

	let { data } = $props();

	const viewer = $derived(data as ViewerData);
	const shot = $derived(viewer.shot);

	const backUrl = $derived.by(() => {
		const u = new URLSearchParams();
		if (viewer.member) u.set('member', viewer.member);
		const page = browser ? new URLSearchParams(window.location.search).get('p') : null;
		if (page) u.set('p', page);
		const qs = u.toString();
		return `${galleryGameUrl(viewer.app ? shot?.app_name : null)}${qs ? `?${qs}` : ''}`;
	});

	const author = $derived(shot?.steam_name ? ` by ${shot.steam_name}` : '');
	const pageTitle = $derived(
		shot ? `${shot.app_name ?? 'Steam'} Screenshot${author}` : 'Screenshot'
	);
	const pageDescription = $derived(
		`${shot?.app_name ? `${shot.app_name} screenshot` : 'Steam screenshot'}${author} from Clan Orb.`
	);
	const shareImageUrl = $derived(shot?.image_url ?? shot?.preview_url ?? '');
</script>

{#if shot}
	<ScreenshotViewer
		data={viewer}
		closeHref={backUrl}
		onNavigate={(url) => goto(url, { replaceState: true, noScroll: true, keepFocus: true })}
		onClose={() => goto(backUrl)}
	/>
{:else}
	<orb-viewer-missing class="block p-8">
		<p class="body-secondary">Screenshot not found. <a href="/gallery">Back to the gallery</a>.</p>
	</orb-viewer-missing>
{/if}
