<PageMeta title="Site map" description="Every page route on the site, with nav and link usage." noindex />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import SiteMap from './SiteMap.svelte';

	let { data } = $props();
</script>

<SiteMap routes={data.routes} tree={data.tree} />
