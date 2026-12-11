<PageMeta title="About Orb" description="Learn about the Orb community and our origins." />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { onMount } from 'svelte';
	import GameAccordion from './GameAccordion.svelte';

	let { data } = $props();

	const intro = [
		'Orb is a constantly growing community of long term online friends, founded in the summer of 2000, who all share an interest in gaming. We are a laid back multi-game community that groups together for a variety of games and caters to all non-competitive skill and activity levels.',
		"We have a strong focus on a culture of having fun, not taking things too seriously, and having no tolerance for toxicity. We believe that playing games with good people leads to good experiences and good stories. We feel that online friends should be held to the same standards as your real life friends."
	];

	const rules = ['Be a nice person', "Don't talk politics"];

	const ethos = [
		'Online friends should be held to the same standards as IRL friends',
		'You should expect the best from your own community',
		'Completionists share their resources, not flex their wealth',
		'Progression in multiplayer games should be about being more capable to help others',
		"We're okay with players of all skill levels, everyone was new at one point",
		'Mistakes are always okay, just try to not repeat them',
		'Not everyone enjoys a challenge, play the difficulty you find most fun',
		'Take it only as serious as you need to not have to take it seriously',
		"Comparison is the thief of joy - you're not behind and you do not need to catch up, play the game the way you like",
		'Being a nice person should not require a rule list'
	];

	const mentalHealth =
		'Many gamers find respite from the challenges of mental illness in online gaming and their communities, often even serving as a support group. Orb is a welcoming and accepting community for those who are looking for online friends they can trust to be reliably friendly, welcoming, and non-judgemental.';

	const origins = [
		"It was the summer of 2000, the peak of my FPS gaming career. Counter-Strike, Unreal Tournament, Diablo II, Starcraft, and Quake III were the big names of the time, until one day I discovered Starsiege: Tribes, and I was hooked. It had many elements other games didn't have at the time, like outdoor environments, jetpacks, vehicles, dynamic objectives, and custom maps and mods that didn't need to be downloaded first. Because of the co-op nature of the game, the players I ran into were far more teamwork oriented than most other deathmatch games.",
		'Before high-speed internet was broadly available, it was important that you found servers with the lowest ping. Unfortunately for me, I was playing from Hawaii: every server had a high ping (400-800ms latency was normal). Since every server was slow, I chose servers based on the people instead of the ping. I eventually became a regular on a Tribes server called Oklahoma RR Tribes. Many of the early members of Orb happen to be clustered geographically around Oklahoma because of this.',
		'I finally decided it was time to join my first clan and was immediately disappointed at how uncool everyone was with each other. I thought it over for a few days and decided I could do better on my own. With a few server regulars in tow, we created Orb and quickly started gaining new players. There were 4 founding members: Myself, Lucid (at the time known as Raven); Cells; Doom Train; and Vorax-1.',
		"In the late '90s, clan tags were filled with 3 letter acronyms, often resulting in some being, for lack of better words, lame things (i.e. x-=SPK=-x for Super Pro Killers). I wanted something that sounded cool, was short, and didn't have a 'l33t' meaning. While trying to buck the trend of silly acronym guild names, I also wanted something simple and symbolic, so I went with {-o-}. It looks a little cooler in the font used by Tribes. It eventually evolved into people calling us the Tie Fighter clan, due to the tag looking like an ASCII Tie Fighter (from Star Wars.)"
	];

	const historySlides = [
		'082210WoWGruul.jpg',
		'082210WoWGuild_First_-_Hydross.jpg',
		'FirstMoroes.jpg',
		'ddddddd.jpg',
		'FirstVoidReaver.jpg',
		'WoWScrnShot_060308_025140.jpg',
		'WoWScrnShot_061008_001757.jpg',
		'drg1.jpg',
		'WoWScrnShot_081408_231149.jpg',
		'wow_orbzg.png',
		'359320_screenshots_20210921223112_1.jpg',
		'SyllaullahLegendary.png',
		'darkmooon.png',
		'HowOrbGetsDown.jpg',
		'wow_hist_135.png',
		'wow_hist_378.png',
		'WoWScrnShot_021015_223507.jpg',
		'WoWScrnShot_110914_124353.jpg',
		'092410WoWturkey.jpg',
		'wow_hist_813.jpg',
		'WoWScrnShot_011008_202101.jpg',
		'WoWScrnShot_031308_000436.jpg',
		'WoWScrnShot_032008_005144.jpg',
		'WoWScrnShot_051109_221621.jpg',
		'WoWScrnShot_053108_142223.jpg',
		'WoWScrnShot_053108_143126.jpg',
		'WoWScrnShot_060308_024337.jpg',
		'WoWScrnShot_080708_214841.jpg',
		'WoWScrnShot_090508_005432.jpg',
		'WoWScrnShot_110208_194338.jpg'
	];


	type TimelineEntry = {
		year: number;
		label: string;
	};

	const timeline: TimelineEntry[] = [
		{ year: 2000, label: 'Orb Founded' },
		{ year: 2000, label: 'Tribes' },
		{ year: 2001, label: 'Diablo II' },
		{ year: 2003, label: 'Day of Defeat' },
		{ year: 2004, label: 'World of Warcraft' },
		{ year: 2005, label: 'Battlefield 2' },
		{ year: 2005, label: 'Guild Wars' },
		{ year: 2007, label: 'Dungeon Runners' },
		{ year: 2007, label: 'Team Fortress 2' },
		{ year: 2011, label: 'Minecraft' },
		{ year: 2012, label: 'Diablo III' },
		{ year: 2014, label: 'Firefall' },
		{ year: 2014, label: 'Wildstar' },
		{ year: 2015, label: 'GTA Online' },
		{ year: 2016, label: 'Astroneer' },
		{ year: 2016, label: "No Man's Sky" },
		{ year: 2017, label: 'The Crew' },
		{ year: 2018, label: 'Warframe' },
		{ year: 2019, label: 'Fishing Planet' },
		{ year: 2019, label: 'Lost Ark' },
		{ year: 2021, label: 'Elite Dangerous' },
		{ year: 2021, label: 'Forza Horizon 5' },
		{ year: 2022, label: 'Valheim' },
		{ year: 2023, label: 'Diablo IV' },
		{ year: 2022, label: 'Deep Rock Galactic' },
		{ year: 2024, label: 'Palia' },
		{ year: 2024, label: 'Helldivers 2' },
		{ year: 2025, label: 'Monster Hunter Wilds' },
		{ year: 2025, label: 'Valheim' }
	];

	const yearsActive = new Date().getFullYear() - 2000;
	const sortedTimeline = [...timeline].sort((a, b) => a.year - b.year);

	const startYear = 2000;
	const endYear = new Date().getFullYear() + 1;
	const range = endYear - startYear;

	const width = 1200;
	const height = 260;
	const midY = height / 2;

	let shuffledSlides = $state<string[]>([]);
	let activeHistorySlide = $state(0);

	function shuffle(arr: string[]) {
		return [...arr]
			.map((v) => ({ v, sort: Math.random() }))
			.sort((a, b) => a.sort - b.sort)
			.map(({ v }) => v);
	}

	onMount(() => {
		shuffledSlides = shuffle([...new Set(historySlides)]);

		const interval = window.setInterval(nextSlide, 6000);
		return () => window.clearInterval(interval);
	});

	function xForYear(year: number) {
		return ((year - startYear) / range) * (width - 40) + 50;
	}

	function laneOffset(index: number) {
		const pattern = [1, 1, 2.25, 2.25];
		return pattern[index % pattern.length];
	}

	function nextSlide() {
		activeHistorySlide = (activeHistorySlide + 1) % shuffledSlides.length;
	}

	function prevSlide() {
		activeHistorySlide = (activeHistorySlide - 1 + shuffledSlides.length) % shuffledSlides.length;
	}
</script>

<PageMeta title="About Orb" description="Learn about the Orb community and our origins." />

<Container>
	<PageHeader title="About the Orb Community" subtitle="{yearsActive} years of good times" />

	<section>
		<h2>Who we are</h2>
		<div class="space-y-4 px-2 text-base leading-relaxed">
			{#each intro as paragraph (paragraph)}
				<p>{paragraph}</p>
			{/each}
		</div>

		<div class="pt-8 pb-2 text-center">
			<p class="subsection-label">Our only rules</p>
			<p
				class="mt-8 flex flex-col items-center gap-x-12 gap-y-1 font-display text-3xl leading-none text-white sm:flex-row sm:justify-center"
			>
				{#each rules as rule, index (rule)}
					{#if index > 0}<span class="hidden text-orb-subtle opacity-40 sm:inline">{'{-o-}'}</span>{/if}
					<span>{rule}</span>
				{/each}
			</p>
		</div>

		<div>
			<p class="subsection-label">Some online games you'll find us in</p>
			<div class="mt-3">
				<GameAccordion games={data.games} />
			</div>
		</div>
	</section>

	<section>
		<h2>Orb Games Timeline</h2>
		<p class="body-secondary px-2">
			A look back at some of the games and when we established a presence in those games as a group.
			Because this timeline only indicates when we started playing a game, we've added a helpful
			indicator to show the empty period where we were primarily raiding in WoW. Indicator graphic
			provided on license from Murrdyn.
		</p>
		<div class="overflow-x-auto">
			<svg
				viewBox={`0 0 ${width} ${height}`}
				class="mx-auto h-[260px] min-w-[900px] rounded border border-border-faint bg-gradient-to-b from-bg-deep/60 via-bg-mid/40 to-black/60"
			>
				<line
					x1="10"
					y1={midY}
					x2={width}
					y2={midY}
					stroke="rgba(255,255,255,0.2)"
					stroke-width="1"
				/>

				<image
					href="/images/history/raiding.png"
					x={(xForYear(2007) + xForYear(2011)) / 2 - 69}
					y={midY - 72}
					width="138"
					height="144"
				>
					<title>Raiding in WoW</title>
				</image>

				{#each sortedTimeline as item, index (item.year + '-' + item.label)}
					{@const x = xForYear(item.year)}
					{@const connectorLen = 18 + laneOffset(index) * 22}
					{@const up = index % 2 === 0}

					<circle cx={x} cy={midY} r="4" fill="var(--orb-highlight)" />
					<line
						x1={x}
						y1={midY}
						x2={x}
						y2={up ? midY - connectorLen + 10 : midY + connectorLen - 10}
						stroke="rgba(255,255,255,0.25)"
					/>
					<text
						{x}
						y={up ? midY - connectorLen - 10 : midY + connectorLen + 2}
						text-anchor="middle"
						font-size="10"
						fill="rgba(255,255,255,0.7)"
					>
						{item.year}
					</text>
					<text
						{x}
						y={up ? midY - connectorLen + 4 : midY + connectorLen + 16}
						text-anchor="middle"
						font-size="12"
						fill="white"
					>
						{item.label}
					</text>
				{/each}
			</svg>
		</div>
	</section>

	<section>
		<h2>The Orb Gaming Ethos</h2>
		<img
			src="/images/tribes/calvinhobbesctf.jpg"
			alt="Calvin and Hobbes stealing the flag."
			class="w-full rounded border border-border-faint shadow-panel"
		/>
		<ol class="grid list-none gap-2 pl-0 md:grid-cols-2">
			{#each ethos as line, index (line)}
				<li class="flex gap-3 rounded border border-border-faint/60 bg-bg-deep/40 px-3 py-2.5">
					<span class="font-mono text-sm text-orb-subtle">{String(index + 1).padStart(2, '0')}</span
					>
					<span class="text-sm">{line}</span>
				</li>
			{/each}
		</ol>
	</section>

	<section>
		<h2>Origins</h2>
		<div class="grid items-start gap-6 lg:grid-cols-[1.1fr_1fr]">
			<div class="space-y-4 px-2 leading-relaxed">
				{#each origins as paragraph (paragraph)}
					<p>{paragraph}</p>
				{/each}
			</div>

			<figure class="lg:sticky lg:top-4">
				<div
					class="relative aspect-[4/3] overflow-hidden rounded border border-border-faint bg-black shadow-panel"
				>
					{#each shuffledSlides as slide, index (slide)}
						<img
							src={`/images/history/${slide}`}
							alt="Orb history screenshot"
							class={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
								index === activeHistorySlide
									? 'animate-[kenburns_15s_ease-in] opacity-100'
									: 'opacity-0'
							}`}
						/>
					{/each}
				</div>
				<figcaption
					class="flex items-center justify-between gap-4 px-1 pt-2 font-mono text-xs tracking-widest text-orb-subtle uppercase"
				>
					<span>From the archives</span>
					<span class="flex items-center gap-3">
						<button class="btn-link text-xs uppercase" onclick={prevSlide}>prev</button>
						<span class="min-w-[50px] text-center">
							{activeHistorySlide + 1} / {shuffledSlides.length}
						</span>
						<button class="btn-link text-xs uppercase" onclick={nextSlide}>next</button>
					</span>
				</figcaption>
			</figure>
		</div>
	</section>

	<div class="grid items-start gap-x-4 lg:grid-cols-[3fr_2fr]">
		<section>
			<h2>Real Life Connections</h2>
			<img
				src="/images/history/touch-da-butt.jpg"
				alt="A bunch of buffoons at an Orb wedding"
				class="aspect-[3/2] w-full rounded border border-border-faint object-cover shadow-panel"
			/>
		</section>
		<section>
			<h2>Mental health matters</h2>
			<p class="px-2 leading-relaxed">{mentalHealth}</p>
		</section>
	</div>
</Container>
