<PageMeta title="Cache" description="Cached API responses, their age and size, and clearing them." noindex />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import CachePanel from './CachePanel.svelte';

	let { data, form } = $props();
</script>

<CachePanel {data} {form} />
