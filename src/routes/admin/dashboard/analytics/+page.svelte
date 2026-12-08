<PageMeta title="Analytics" description="Page views, visitors, referrers and browsers recorded by the site." noindex />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Analytics from './Analytics.svelte';

	let { data } = $props();
</script>

<Analytics data={data.analytics} />
