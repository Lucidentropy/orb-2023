<script lang="ts">
	// routes/tribes/pcrpg/+page.svelte
	import { onMount, untrack } from 'svelte';
	import ServerModal from '../ServerModal.svelte';
	import type {
		LegacyTribesServerDetail,
		TribesEmbedMessage,
		TribesEmbedPageData
	} from '$lib/types/tribes';

	let { data }: { data: TribesEmbedPageData } = $props();

	let server = $state<LegacyTribesServerDetail | null>(untrack(() => data.server));

	/** Tells the embed script on the host page that the frame is ready, failed, or should close. */
	function post(type: TribesEmbedMessage['type']) {
		const message: TribesEmbedMessage = { source: 'orb-tribes', type };
		window.parent.postMessage(message, '*');
	}

	onMount(() => post(server ? 'ready' : 'error'));
</script>

<svelte:head>
	<title>Particle's Custom RPG - Server Browser</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#if server}
	<ServerModal bind:server embedded onClose={() => post('close')} />
{/if}

<style>
	:global(html),
	:global(body),
	:global(.app) {
		background: transparent !important;
		color-scheme: normal !important;
	}
</style>