<PageMeta title="API settings" description="Cache times, timeouts and polling for every outside API the site calls." noindex />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import ApiSettings from './ApiSettings.svelte';

	let { data } = $props();
</script>

<ApiSettings groups={data.groups} userAgent={data.userAgent} />
