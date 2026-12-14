<PageMeta
	title="GTA 5 Online — Crew Roster"
	description="The Orb crew in GTA Online: roster, crew info and how to join."
/>

<script lang="ts">
	// routes/gta/+page.svelte
	import PageMeta from '$lib/components/PageMeta.svelte';
	import CrewRoster from './CrewRoster.svelte';
	import CrewInfo from './CrewInfo.svelte';

	let { data } = $props();
</script>

<div class="flex flex-col gap-8">
	<CrewInfo crew={data.crew} />
	<CrewRoster crew={data.crew} />
	{#if data.updatedAt}
		<p class="font-mono text-xs text-orb-subtle text-right m-0">
			Roster updated {new Date(data.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
		</p>
	{/if}
</div>