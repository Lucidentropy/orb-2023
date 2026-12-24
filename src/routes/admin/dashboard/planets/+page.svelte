<PageMeta
	title="Liked planets"
	description="Title screen planets that visitors liked, by seed."
	noindex
/>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import LikedPlanets from './LikedPlanets.svelte';

	let { data } = $props();
</script>

<LikedPlanets {data} />
