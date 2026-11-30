<script module lang="ts">
	let mounted = 0;

	/** Whether the current page rendered a PageMeta, so the layout knows when to reset the title. */
	export function hasPageMeta() {
		return mounted > 0;
	}
</script>

<script lang="ts">
	import { page } from '$app/state';
	import { SITE_COLOR, SITE_DESCRIPTION, SITE_IMAGE, SITE_NAME, pageTitle } from '$lib/site';

	type Props = {
		title?: string | null;
		description?: string | null;
		image?: string | null;
		largeImage?: boolean;
		color?: string | null;
		type?: 'website' | 'article' | 'profile';
		noindex?: boolean;
	};

	let {
		title = null,
		description = null,
		image = null,
		largeImage = false,
		color = null,
		type = 'website',
		noindex = false
	}: Props = $props();

	const fullTitle = $derived(pageTitle(title));
	const desc = $derived(description || SITE_DESCRIPTION);
	const imageUrl = $derived(new URL(image || SITE_IMAGE, page.url.origin).href);
	const card = $derived(image && largeImage ? 'summary_large_image' : 'summary');

	$effect(() => {
		mounted++;
		return () => {
			mounted--;
		};
	});
</script>

<svelte:head>
	<title>{fullTitle}</title>
	<meta name="description" content={desc} />
	{#if noindex}
		<meta name="robots" content="noindex" />
	{/if}
	<meta name="theme-color" content={color || SITE_COLOR} />
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:type" content={type} />
	<meta property="og:title" content={title || fullTitle} />
	<meta property="og:description" content={desc} />
	<meta property="og:url" content={page.url.href} />
	<meta property="og:image" content={imageUrl} />
	<meta name="twitter:card" content={card} />
	<meta name="twitter:image" content={imageUrl} />
</svelte:head>
