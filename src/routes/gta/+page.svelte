<PageMeta
	title="GTA Online Crew"
	description="The Orb crew in GTA Online: roster, crew info and how to join."
/>

<script lang="ts">
	// routes/gta/+page.svelte
	import PageMeta from '$lib/components/PageMeta.svelte';
	import CrewRoster from './CrewRoster.svelte';
	import CrewInfo from './CrewInfo.svelte';

	let { data }: { data: { crewUpdatedAt: string | null } } = $props();
</script>

<div class="grid gap-6" style="grid-template-columns: 1fr 3fr;">
	<CrewInfo crewUpdatedAt={data.crewUpdatedAt} />
	<CrewRoster />
</div>