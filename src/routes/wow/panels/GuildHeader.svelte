<script lang="ts">
	import { max_level } from '$lib/data/wow/editions';
	import { factionName, realmName } from '$lib/wow/format';
	import { guildHeaderStats } from '$lib/wow/stats';
	import type { WowApiResponse } from '$lib/types/wow';

	let { data }: { data: WowApiResponse } = $props();

	const banners = [
		'/images/wow/World_of_Warcraft_Midnight_Supremacy_(1).jpg',
		'/images/wow/World_of_Warcraft_Midnight_Supremacy_(2).jpg',
		'/images/wow/World_of_Warcraft_Midnight_Supremacy_(3).jpg',
		'/images/wow/World_of_Warcraft_Midnight_Supremacy_(5).jpg',
		'/images/wow/World_of_Warcraft_Midnight_Supremacy_(6).jpg',
		'/images/wow/World_of_Warcraft_Midnight_Supremacy_(9).jpg',
		'/images/wow/World_of_Warcraft_Midnight_Supremacy_(10).jpg'
	];
	const banner = banners[Math.floor(Math.random() * banners.length)];

	const stats = $derived(guildHeaderStats(data.roster?.members ?? [], data.roster?.total));
</script>

<header
	class="relative mb-2 min-h-[260px] overflow-hidden rounded border border-border-faint/60 bg-bg-deep/50 shadow-panel"
>
	<img
		src={banner}
		alt=""
		aria-hidden="true"
		class="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover object-center opacity-65 blur-[0.75px] brightness-[0.8] saturate-125"
	/>

	<div
		class="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.92)_0%,rgba(4,20,40,0.74)_42%,rgba(0,0,0,0.5)_100%)]"
	></div>
	<div
		class="absolute inset-0 bg-[radial-gradient(circle_at_18%_28%,rgba(102,204,255,0.16),transparent_34%),radial-gradient(circle_at_84%_16%,rgba(255,208,123,0.1),transparent_30%)]"
	></div>
	<div class="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 to-transparent"></div>
	<div
		class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-orb-highlight/70 to-transparent"
	></div>

	<div
		class="relative grid min-h-[260px] grid-cols-1 gap-6 px-5 py-6 md:px-7 lg:grid-cols-[154px_minmax(0,1fr)_390px] lg:items-center"
	>
		<div class="flex justify-center lg:justify-start">
			<div class="relative h-[132px] w-[132px] shrink-0">
				<div class="absolute -inset-5 rounded-full bg-orb-highlight/10 blur-xl"></div>

				<div
					class="relative h-full w-full overflow-hidden rounded-full border border-orb-highlight/30 bg-black/60 shadow-panel"
				>
					<img
						src="/images/wow/orb-emblem.jpg"
						alt="Guild Crest"
						class="h-full w-full object-cover"
					/>
				</div>

				<img
					src="/images/wow/border_circle_118.png"
					alt=""
					class="pointer-events-none absolute inset-0 h-full w-full scale-125"
				/>
			</div>
		</div>

		<div class="space-y-4 text-center lg:text-left">
			<div class="space-y-2">
				<p
					class="mb-0 font-mono text-sm font-medium uppercase tracking-[0.32em] text-orb-highlight/75"
				>
					World of Warcraft Guild
				</p>

				<h2
					class="bg-transparent p-0 text-5xl sm:text-6xl xl:text-7xl"
					style="text-shadow: 0 2px 10px rgba(0,0,0,0.95), 0 0 18px rgba(102,204,255,0.18);"
				>
					{data.guild?.name || 'Orb'}
				</h2>
			</div>

			<div
				class="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm font-medium uppercase tracking-[0.16em] text-white/55 lg:justify-start"
			>
				<span>Founded Nov 2004</span>
				<span class="text-orb-highlight/35">/</span>
				<span>{factionName(data.guild?.faction)}</span>
				<span class="text-orb-highlight/35">/</span>
				<span>{realmName(data.guild?.realm)}</span>
			</div>
		</div>
		<div
			class="grid grid-cols-2 gap-2 rounded border border-border-faint/60 bg-black/42 p-3 backdrop-blur-sm sm:grid-cols-3 lg:grid-cols-2"
		>
			<div class="rounded border border-border-faint/50 bg-bg-deep/40 px-3 py-2">
				<p
					class="mb-1 font-mono text-sm font-medium uppercase tracking-widest text-orb-highlight/55"
				>
					Members
				</p>
				<p class="mb-0 text-base font-normal text-white">{stats.total}</p>
			</div>

			<div class="rounded border border-border-faint/50 bg-bg-deep/40 px-3 py-2">
				<p
					class="mb-1 font-mono text-sm font-medium uppercase tracking-widest text-orb-highlight/55"
				>
					Active Mains
				</p>
				<p class="mb-0 text-base font-normal text-white">{stats.activeMains}</p>
			</div>

			<div class="rounded border border-border-faint/50 bg-bg-deep/40 px-3 py-2">
				<p
					class="mb-1 font-mono text-sm font-medium uppercase tracking-widest text-orb-highlight/55"
				>
					Active Chars
				</p>
				<p class="mb-0 text-base font-normal text-white">{stats.activeCharacters}</p>
			</div>

			<div class="rounded border border-border-faint/50 bg-bg-deep/40 px-3 py-2">
				<p
					class="mb-1 font-mono text-sm font-medium uppercase tracking-widest text-orb-highlight/55"
				>
					Level {max_level}s
				</p>
				<p class="mb-0 text-base font-normal text-white">{stats.maxLevels}</p>
			</div>

			<div class="rounded border border-border-faint/50 bg-bg-deep/40 px-3 py-2">
				<p
					class="mb-1 font-mono text-sm font-medium uppercase tracking-widest text-orb-highlight/55"
				>
					Highest iLvl
				</p>
				<p class="mb-0 text-base font-normal text-white">{stats.highestIlvl}</p>
			</div>

			<div class="rounded border border-border-faint/50 bg-bg-deep/40 px-3 py-2">
				<p
					class="mb-1 font-mono text-sm font-medium uppercase tracking-widest text-orb-highlight/55"
				>
					Avg Main iLvl
				</p>
				<p class="mb-0 text-base font-normal text-white">{stats.averageIlvl}</p>
			</div>
		</div>
	</div>
</header>
