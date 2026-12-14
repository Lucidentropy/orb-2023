<!-- routes/gta/CrewRoster.svelte -->
<script lang="ts">
	import type { CrewData } from '$lib/types/gta';

	let { crew }: { crew: CrewData } = $props();

	const RANK_LABELS: Record<string, string> = {
		Leader: 'Leader',
		Rank1: 'Commissioner',
		Rank2: 'Lieutenant',
		Rank3: 'Representative',
		Rank4: 'Muscle'
	};

	const RANK_COLORS: Record<string, string> = {
		Leader: '#ff8a3d',
		Rank1: '#ff4f9a',
		Rank2: '#b388ff',
		Rank3: '#ffffff',
		Rank4: 'rgba(255,255,255,0.45)'
	};

	const ranks = $derived(crew.crewRanks.filter(r => r.memberCount > 0));
	const totalMembers = $derived(ranks.reduce((n, r) => n + r.memberCount, 0));

	function label(rankName: string): string {
		return RANK_LABELS[rankName] ?? rankName;
	}

	function rankColor(rankName: string): string {
		return RANK_COLORS[rankName] ?? 'rgba(255,255,255,0.45)';
	}

	function joinYear(dateStr: string): string {
		return new Date(dateStr).getFullYear().toString();
	}
</script>

<section>
	<div class="flex items-center justify-between gap-4 flex-wrap mb-4">
		<div class="section-label flex-1">GTA 5 Online — Crew Roster</div>
		<span class="font-mono text-xs uppercase tracking-widest text-orb-subtle">{totalMembers} members</span>
	</div>

	<div class="flex flex-wrap gap-x-2 gap-y-8">
		{#each ranks as rank (rank.rankOrder)}
			{@const isLeadership = rank.name === 'Leader' || rank.name === 'Rank1'}
			<div
				class:w-full={!isLeadership}
				class:min-w-[min(100%,300px)]={isLeadership}
				class:flex-1={isLeadership && rank.memberCount === 1}
				class:flex-[2_1_0px]={isLeadership && rank.memberCount > 1}
			>
				<div class="flex items-center justify-between px-3 py-1.5 mb-3 bg-black/70" style="border-left: 3px solid {rankColor(rank.name)};">
					<span class="font-display text-sm uppercase tracking-widest" style="color: {rankColor(rank.name)};">{label(rank.name)}</span>
					<span class="font-mono text-xs tracking-widest text-orb-subtle">{rank.memberCount}</span>
				</div>

				<div class="grid gap-2" style="grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));">
					{#each rank.rankMembers as member (member.rockstarId)}
						<a
							href="https://socialclub.rockstargames.com/member/{member.nickname}"
							target="_blank"
							rel="noopener"
							class="flex items-center gap-3 p-3 no-underline bg-black/55 border border-border-faint hover:bg-black/75 hover:border-border-default transition-colors duration-150"
						>
							<img
								class="object-cover block shrink-0"
								width="128"
								height="128"
								src={member.avatarUrl}
								alt={member.nickname}
							/>

							<div class="flex flex-col gap-0.5 min-w-0">
								<span class="font-display text-base text-white truncate leading-tight tracking-wide">{member.nickname}</span>
								<span class="font-mono text-xs uppercase tracking-widest leading-none" style="color: {rankColor(rank.name)}; opacity: 0.85;">{label(rank.name)}</span>
								<span class="font-mono text-xs text-orb-subtle tracking-wide mt-0.5">since {joinYear(member.dateJoined)}</span>
							</div>
						</a>
					{/each}
				</div>
			</div>
		{/each}
	</div>
</section>
