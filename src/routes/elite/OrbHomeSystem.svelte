<script lang="ts">
	import type { StationData, FactionData } from '$lib/types/elite';

	const {
		stationData = null,
		factions = [],
		factionsUpdated = null
	}: {
		stationData: StationData | null;
		factions: FactionData[];
		factionsUpdated: string | null;
	} = $props();

	const HOME_SYSTEM = 'Gende';
	const INARA_URL = 'https://inara.cz/elite/station/3862/';
	const SUPERCARRIER: string | null = null;

	const controlling = $derived(stationData?.controllingFaction?.name);
</script>

<div class="ed-panel ed-scroll flex h-full flex-col gap-4 overflow-y-auto p-4 sm:p-5">
	<div class="ed-title justify-between">
		<span>Squadron home base</span>
		<a href={INARA_URL} target="_blank" rel="noopener" class="ed-btn text-xs">Inara ↗</a>
	</div>

	{#if !stationData}
		<div class="py-8 text-center text-sm tracking-widest uppercase">Station data unavailable</div>
	{:else}
		<div class="grid gap-5 lg:grid-cols-2">
			<div class="flex flex-col gap-4">
				<div class="flex items-center gap-4 bg-(--ed-fill) p-3">
					<img src="/images/elite/Coriolis.svg" alt="" class="h-12 w-auto shrink-0" />
					<div class="min-w-0">
						<div class="ed-label">Station</div>
						<div class="ed-value truncate text-xl text-(--ed-accent-bright)">{stationData.name}</div>
					</div>
				</div>

				<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
					{#each [
						['System', HOME_SYSTEM],
						['Allegiance', stationData.allegiance ?? '—'],
						['Type', stationData.type?.replace(' Starport', '') ?? '—'],
						['Distance', `${Math.round(stationData.distanceToArrival).toLocaleString()} Ls`],
						['Government', stationData.government ?? '—'],
						['Economy', stationData.economy ?? '—'],
						['Faction', controlling ?? '—']
					] as [label, value] (label)}
						<dt class="ed-label text-right leading-5">{label}</dt>
						<dd class="ed-value min-w-0 leading-5 break-words">{value}</dd>
					{/each}
				</dl>

				<div class="ed-rule"></div>

				<div class="flex flex-wrap gap-x-8 gap-y-3">
					<div class="flex flex-col gap-1.5">
						<div class="ed-label">Facilities</div>
						<div class="flex flex-wrap gap-1.5">
							{#each [
								['Market', stationData.haveMarket],
								['Shipyard', stationData.haveShipyard],
								['Outfitting', stationData.haveOutfitting]
							] as [label, available] (label)}
								<span class="ed-badge {available ? '' : 'off'}">{label}</span>
							{/each}
						</div>
					</div>
					<div class="flex flex-col gap-1.5">
						<div class="ed-label">Fleet carrier</div>
						<div class="ed-value text-sm">{SUPERCARRIER ?? 'Not yet deployed'}</div>
					</div>
				</div>
			</div>

			<div class="flex flex-col gap-2">
				<div class="flex items-baseline justify-between gap-2 border-b border-(--ed-accent-faint) pb-1">
					<div class="ed-label">System factions</div>
					{#if factionsUpdated}
						<div class="text-xs tracking-wider text-(--ed-accent-dim) uppercase">Updated {factionsUpdated}</div>
					{/if}
				</div>

				{#if factions.length > 0}
					{#each factions as faction (faction.id)}
						{@const isControlling = faction.name === controlling}
						<div class="flex flex-col gap-1 bg-(--ed-fill) px-3 py-1.5 {isControlling ? 'border-l-2 border-(--ed-accent)' : ''}">
							<div class="flex items-start justify-between gap-2">
								<div class="ed-value min-w-0 text-sm {isControlling ? 'text-(--ed-accent-bright)' : ''}">
									{faction.name}
								</div>
								<div class="flex shrink-0 items-center gap-2">
									{#if faction.state && faction.state !== 'None'}
										<span class="ed-badge">{faction.state}</span>
									{/if}
									<span class="text-sm text-white tabular-nums">{(faction.influence * 100).toFixed(1)}%</span>
								</div>
							</div>
							<div class="flex h-2 gap-px">
								{#each Array.from({ length: 20 }, (_, i) => i) as i (i)}
									<div
										class="flex-1 {i < Math.round(faction.influence * 20)
											? isControlling
												? 'bg-(--ed-accent)'
												: 'bg-(--ed-accent-dim)'
											: 'bg-(--ed-accent-faint)'}"
									></div>
								{/each}
							</div>
						</div>
					{/each}
				{:else}
					<div class="text-sm tracking-widest uppercase">No faction data available</div>
				{/if}
			</div>
		</div>
	{/if}
</div>
