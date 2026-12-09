<!-- routes/gta/CrewRoster.svelte -->
<script lang="ts">
	import type { CrewData, CrewMember } from '$lib/types/gta';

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

	function isOrbPrimary(member: CrewMember): boolean {
		return member.primaryClan.id === crew.crewId;
	}
</script>

<section>
	<div class="flex items-center justify-between gap-4 flex-wrap mb-4">
		<div class="section-label flex-1">Crew Roster</div>
		<span class="font-mono text-xs uppercase tracking-widest text-orb-subtle">{totalMembers} members</span>
	</div>

	<div class="flex flex-col gap-8">
		{#each ranks as rank (rank.rankOrder)}
			<div>
				<div class="flex items-center justify-between px-3 py-1.5 mb-3 bg-black/70" style="border-left: 3px solid {rankColor(rank.name)};">
					<span class="font-display text-sm uppercase tracking-widest" style="color: {rankColor(rank.name)};">{label(rank.name)}</span>
					<span class="font-mono text-xs tracking-widest text-orb-subtle">{rank.memberCount}</span>
				</div>

				<div class="grid gap-2" style="grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));">
					{#each rank.rankMembers as member (member.rockstarId)}
						<a
							href="https://socialclub.rockstargames.com/member/{member.nickname}"
							target="_blank"
							rel="noopener"
							class="flex items-center gap-3 p-3 no-underline bg-black/55 border border-border-faint hover:bg-black/75 hover:border-border-default transition-colors duration-150"
							style="border-left: 2px solid {isOrbPrimary(member) ? 'var(--gta-pink)' : 'rgba(255,255,255,0.08)'};"
						>
							<div class="relative shrink-0">
								<img
									class="w-12 h-12 object-cover block"
									src={member.avatarUrl}
									alt={member.nickname}
								/>
								{#if isOrbPrimary(member)}
									<span class="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-orb-highlight border border-black shadow-[0_0_4px_var(--orb-highlight)]"></span>
								{/if}
							</div>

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