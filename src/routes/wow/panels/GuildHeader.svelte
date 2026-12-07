<script lang="ts">
	import { max_level } from '$lib/data/wow/editions';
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
	const statList = $derived([
		{ label: 'Members', value: stats.total },
		{ label: 'Active Mains', value: stats.activeMains },
		{ label: 'Active Chars', value: stats.activeCharacters },
		{ label: `Level ${max_level}s`, value: stats.maxLevels },
		{ label: 'Highest iLvl', value: stats.highestIlvl },
		{ label: 'Avg Main iLvl', value: stats.averageIlvl }
	]);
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

		<div class="space-y-3 text-center lg:text-left">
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

		<dl class="stat-strip mb-0 grid grid-cols-3 lg:grid-cols-3">
			{#each statList as stat (stat.label)}
				<div class="stat px-4 py-3 text-center lg:text-left">
					<dt class="mt-1.5 text-xs uppercase tracking-wider text-orb-muted">{stat.label}</dt>
					<dd class="mb-0 text-2xl leading-none font-bold text-white tabular-nums">
						{stat.value}
					</dd>
				</div>
			{/each}
		</dl>
	</div>
</header>

<style>
	/* Open figures split by hairlines, like the character panel's stats */
	.stat-strip {
		border-top: 1px solid color-mix(in srgb, var(--orb-highlight) 18%, transparent);
		border-bottom: 1px solid color-mix(in srgb, var(--orb-highlight) 18%, transparent);
		background: linear-gradient(to bottom, rgba(0, 0, 0, 0.35), rgba(0, 0, 0, 0.55));
	}

	.stat {
		display: flex;
		flex-direction: column-reverse;
		justify-content: flex-end;
		text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
	}

	.stat:not(:nth-child(3n + 1)) {
		border-left: 1px solid color-mix(in srgb, var(--orb-highlight) 12%, transparent);
	}

	.stat:nth-child(n + 4) {
		border-top: 1px solid color-mix(in srgb, var(--orb-highlight) 12%, transparent);
	}
</style>
