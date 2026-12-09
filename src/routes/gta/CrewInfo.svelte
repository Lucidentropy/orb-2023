<!-- routes/gta/CrewInfo.svelte -->
<script lang="ts">
	import type { CrewData } from '$lib/types/gta';

	let { crew }: { crew: CrewData } = $props();

	const totalMembers = $derived(crew.crewRanks.reduce((n, r) => n + r.memberCount, 0));
	const founded = $derived(crew.crewRanks
		.flatMap(r => r.rankMembers)
		.reduce((earliest, m) => {
			const d = new Date(m.dateJoined);
			return d < earliest ? d : earliest;
		}, new Date()));
</script>

<section class="flex flex-col gap-4">
	<div class="grid grid-cols-2 md:grid-cols-[auto_repeat(5,1fr)] gap-px bg-border-faint border border-border-faint">
		<div class="col-span-2 md:col-span-1 flex items-center justify-center p-3 bg-bg-deep">
			<img src="/images/gta_crew_emblem.png" alt="Orb crew emblem" class="h-20 w-20 object-contain" />
		</div>
		{#each [['Crew Tag', '[orbs]'], ['Members', String(totalMembers)], ['Founded', String(founded.getFullYear())], ['Platform', 'PC']] as [label, value] (label)}
			<div class="flex flex-col justify-center gap-1 p-4 bg-bg-deep">
				<span class="field-label">{label}</span>
				<span class="font-display text-3xl font-bold uppercase text-white leading-none">{value}</span>
			</div>
		{/each}
		<a
			href="https://socialclub.rockstargames.com/crew/clan_orb"
			target="_blank"
			rel="noopener"
			class="sc-link col-span-2 md:col-span-1 flex flex-col justify-center gap-1 p-4 no-underline"
		>
			<span class="field-label">Social Club</span>
			<span class="font-display text-2xl font-bold uppercase text-white leading-none">clan_orb <span aria-hidden="true">↗</span></span>
		</a>
	</div>

	<div class="flex items-start gap-3 p-4 border border-border-faint border-l-4 border-l-orb-accent bg-bg-deep/60 text-sm">
		<p class="text-orb-highlight m-0">
			For PvP-safe, rules-based lobbies we play with
			<a href="https://socialclub.rockstargames.com/crew/the_zodiac_herd" target="_blank" rel="noopener" class="text-orb-link hover:text-white transition-colors">The Zodiac Herd</a>
			<span class="font-mono text-xs text-orb-subtle">[HERD]</span>. Ask an Orb officer how to join.
		</p>
	</div>
</section>

<style>
	.sc-link {
		background: linear-gradient(135deg, rgba(123, 63, 228, 0.35), rgba(255, 79, 154, 0.3) 60%, rgba(255, 138, 61, 0.3));
		transition: filter 0.15s ease;
	}
	.sc-link:hover {
		filter: brightness(1.3);
	}
</style>
