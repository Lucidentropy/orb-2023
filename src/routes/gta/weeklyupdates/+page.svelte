<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	// Regular purchase locations: https://www.gtaboss.gg/gta-5-online/gun-van#gun-van-exclusive-weapons
	const gunVanExclusives = new Set([
		'railgun',
		'tactical smg',
		'widowmaker',
		'unholy hellbringer',
		'up n atomizer',
		'el strickler',
		'el stricker',
		'el strickler military rifle'
	]);
	const holidayGunVanItems = new Set(['candy cane', 'snowball launcher', 'firework launcher']);

	function gunVanBadge(name: string, discount: number | null) {
		const key = name
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, ' ')
			.trim();
		if (gunVanExclusives.has(key)) {
			return { label: 'Exclusive', description: 'The Gun Van is its only regular vendor' };
		}
		if (discount === 100 && holidayGunVanItems.has(key)) {
			return { label: 'Holiday item', description: 'Free at the Gun Van during the event' };
		}
	}
	const days = ['Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday'];
	const date = new Intl.DateTimeFormat('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});
	const shortDate = new Intl.DateTimeFormat('en-US', {
		month: 'short',
		day: 'numeric',
		timeZone: 'UTC'
	});
	function dateRange(opening: number, reset: number) {
		return shortDate.formatRange(opening, reset - 86400000);
	}
	import { onMount } from 'svelte';
	import { invalidate } from '$app/navigation';
	let clock = $state(0);
	const now = $derived(Math.max(clock, data.now));
	const remaining = $derived(Math.max(0, (data.week?.reset ?? now) - now));
	const elapsed = $derived(
		data.week ? Math.max(0, 1 - remaining / (data.week.reset - data.week.opening)) : 0
	);
	const mins = $derived(Math.ceil(remaining / 60000));
	const today = $derived(new Date(now - 6 * 3600000).getUTCDay());
	onMount(() => {
		let lastRefresh = data.now;
		let refreshing = false;
		async function refresh(force = false) {
			clock = Date.now();
			if (document.hidden || refreshing) return;
			const pending = !data.week || clock >= data.week.reset || clock >= data.daily.reset;
			if (!force && clock - lastRefresh < (pending ? 60_000 : 15 * 60_000)) return;
			lastRefresh = clock;
			refreshing = true;
			try {
				await invalidate('gta:weeklyupdates');
			} catch {
				// Keep the displayed snapshot and retry on the next refresh.
			} finally {
				refreshing = false;
			}
		}
		const timer = setInterval(() => void refresh(), 60_000);
		const onVisible = () => void refresh();
		const onRestore = (event: PageTransitionEvent) => {
			if (event.persisted) void refresh(true);
		};
		document.addEventListener('visibilitychange', onVisible);
		window.addEventListener('pageshow', onRestore);
		return () => {
			clearInterval(timer);
			document.removeEventListener('visibilitychange', onVisible);
			window.removeEventListener('pageshow', onRestore);
		};
	});
	import LocationMap from './LocationMap.svelte';
	let activityMap = $state<LocationMap>();
	let activitySection: HTMLElement;
	function seeGunVan() {
		activitySection.scrollIntoView({ block: 'start' });
		activityMap?.focusLocation('gun-van');
	}
	const maps = $derived.by(() => {
		const groups = now < data.daily.reset ? data.daily.groups.filter((g) => g.spots.length) : [];
		const spots = data.trials.flatMap(({ name, course, title }) =>
			course && course.x !== null && course.y !== null
				? [
						{
							name:
								title +
								' · ' +
								name +
								(course.parTime
									? ' · Par ' +
										Math.floor(course.parTime / 60000) +
										':' +
										((course.parTime % 60000) / 1000).toFixed(2).padStart(5, '0')
									: ''),
							x: course.x,
							y: course.y,
							z: null
						}
					]
				: []
		);
		return remaining && spots.length
			? [...groups, { id: 'trial', title: 'Time trials', spots }]
			: groups;
	});
	const multipliers = $derived([
		...new Set([
			'2x',
			'3x',
			'4x',
			'5x',
			...(data.week?.bonuses.map((b) => b.cash) ?? []).filter(
				(m) => m && /^[0-9.]+x$/.test(m) && m !== '1x'
			)
		])
	]);

	function groupMissions(missions: string[]) {
		const groups = new Map<string, string[]>();
		for (const mission of missions) {
			const series = mission.split(/: | - /)[0].replace(/ [IVX]+$/, '');
			const group = groups.get(series) ?? [];
			group.push(mission);
			groups.set(series, group);
		}
		const related = [...groups].filter(([, group]) => group.length > 1);
		return {
			titles: related.map(([series]) => series),
			missions: related.flatMap(([, group]) => group),
			standalone: [...groups.values()].filter((group) => group.length === 1).flat()
		};
	}

	const gunVanAvailable = $derived(maps.some((group) => group.id === 'gun-van'));
	const sourceCredits = $derived<[string, [string, string][], string, [string, string]?][]>([
		[
			'The GTA Page',
			[['The GTA Page', 'https://thegta.page/gta/updates']],
			'Main weekly feed and location catalog'
		],
		[
			'Rockstar Actu',
			[['Rockstar Actu', data.week?.extrasUrl ?? 'https://rockstaractu.com/']],
			'Showroom and test ride lineups and prices, plus extra bonuses'
		],
		[
			'GTADB',
			[['GTADB', 'https://gtadb.net/gta-online-map/interactive/']],
			'Daily activity locations'
		],
		[
			'HSW',
			[
				['RDO.GG', 'https://tunables.rdo.gg/'],
				['GTAMap', 'https://gtamap.io/gta-online/daily/time-trials/']
			],
			'Weekly trial rotation and start locations'
		],
		[
			'Basemap',
			[
				[
					'GTADB.ORG',
					'https://github.com/rolux/gtadb.org/tree/4fc16ba57df849f5a1cd925a482d1b46dd8ea573/maps/tiles/5/radar'
				]
			],
			'San Andreas radar tiles by GTADB.ORG and contributors, cropped and combined for this map',
			['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/']
		],
		[
			'Cayo basemap',
			[
				[
					'Abdel',
					'https://github.com/AbdeLhere/Cayo-Maps/tree/3a5b3d63c1d83bf66aabffaba767b4ca45425fb7'
				]
			],
			'Cayo Perico artwork, color-adjusted and aligned to world coordinates',
			['MIT', '/images/gta/cayo-radar-LICENSE.txt']
		],
		[
			'FiveM',
			[['FiveM', 'https://docs.fivem.net/docs/game-references/vehicle-references/vehicle-models/']],
			'Vehicle images'
		]
	]);
</script>

<PageMeta
	title="GTA Online Weekly Updates"
	description="Check this week's GTA Online bonuses, challenges, prize ride, casino podium vehicle and discounts on PC."
/>

<div class="flex flex-col gap-6 text-orb-highlight">
	<h3>GTA 5 Online — Weekly Updates</h3>
	<p class="body-secondary -mt-4">
		{#if data.report && data.week}
			{data.report.title} · {dateRange(data.report.opening, data.report.reset)}
			{#if remaining}
				· Next rotation {date.format(data.week.reset)} at 10:00 UTC{/if}
		{:else}
			{data.week && remaining
				? 'Next reset ' + date.format(data.week.reset) + ' at 10:00 UTC'
				: 'Weekly reset is usually Thursday at 10:00 UTC'}
		{/if}
	</p>
	{#if data.week}
		{@const week = data.week}
		<div class="space-y-1">
			<div class="flex justify-between text-xs text-orb-muted tabular-nums">
				<span>{dateRange(week.opening, week.reset)}</span>
				<span
					>{remaining
						? Math.floor(mins / 1440) +
							'd ' +
							(Math.floor(mins / 60) % 24) +
							'h ' +
							(mins % 60) +
							'm left'
						: 'Reset pending'}</span
				>
			</div>
			<div
				class="progress"
				role="progressbar"
				aria-label="Rotation elapsed"
				aria-valuenow={Math.round(100 * elapsed)}
			>
				<div class="progress-bar" style:width={100 * elapsed + '%'}></div>
			</div>
		</div>
		{#if !remaining}
			<p class="alert-warning">
				These offers ended on {date.format(week.reset)} at 10:00 UTC. This page will refresh when the
				new rotation is available.
			</p>
		{:else if data.stale}
			<p class="alert-warning">
				The latest refresh failed. Showing the copy saved on {date.format(week.fetched)}.
			</p>
		{/if}
		{#if data.report?.highlights.length}
			<section>
				<h2 class="mb-3 font-display text-2xl text-white">Event highlights</h2>
				<ul class="grid list-none! gap-4 p-0! md:grid-cols-3">
					{#each data.report.highlights as highlight (highlight)}
						<li class="orb-card text-sm">{highlight}</li>
					{/each}
				</ul>
			</section>
		{/if}
		<section>
			<h2 class="mb-3 font-display text-2xl text-white">GTA$ Bonuses</h2>
			<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				{#each multipliers as rate (rate)}
					{@const rewards = week.bonuses.filter((b) => b.cash === rate)}
					<div class="orb-card flex items-stretch p-0!">
						<div
							class="flex w-14 shrink-0 items-center justify-center border-r border-border-faint font-display text-2xl text-emerald-300"
						>
							{rate.replace('x', '×')}
						</div>
						<div class="min-w-0 flex-1 self-center space-y-2 p-3">
							{#each rewards as bonus (bonus.cash)}
								{@const groups = groupMissions(bonus.missions)}
								{#if groups.standalone.length}
									<div class="text-sm">{groups.standalone.join(' · ')}</div>
								{/if}
								{#if groups.missions.length}
									<details>
										<summary class="cursor-pointer text-sm">
											{groups.titles.slice(0, 2).join(' · ')} · {groups.missions.length} missions
										</summary>
										<ul class="text-sm space-y-1 pt-2">
											{#each groups.missions as mission (mission)}<li>{mission}</li>{/each}
										</ul>
									</details>
								{/if}
							{:else}<div class="text-sm text-orb-muted">
									No {rate.replace('x', '×')} bonuses listed this week.
								</div>{/each}
						</div>
					</div>
				{/each}
			</div>
		</section>
		{#if data.report?.rotations.length}
			<section>
				<h2 class="mb-3 font-display text-2xl text-white">Rotation schedule</h2>
				<div class="grid gap-3">
					{#each data.report.rotations as rotation (rotation.opening)}
						{@const active = rotation.opening === week.opening}
						<details class="orb-card" open={active}>
							<summary class="cursor-pointer font-semibold text-white">
								{dateRange(rotation.opening, rotation.reset)}
								{#if active && remaining}<span class="ml-2 text-xs text-emerald-300"
										>Current rotation</span
									>{/if}
							</summary>
							<dl class="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
								{@render rotationDetail('Weekly challenge', rotation.challenge, rotation.reward)}
								{@render rotationDetail('FIB Priority File', rotation.fibFile)}
								{@render rotationDetail(
									'Kortz Center Heist primary targets',
									rotation.kortzTargets.join(' · ')
								)}
								{@render rotationDetail('Premium race', rotation.premiumRace)}
								{@render rotationDetail('Time trial', rotation.timeTrial)}
								{@render rotationDetail('HSW time trial', rotation.hswTimeTrial)}
							</dl>
							{#if !active && rotation.salvage.length}
								<h3 class="mt-4 text-sm font-semibold text-white">Salvage Yard robberies</h3>
								<ul class="text-sm">
									{#each rotation.salvage as job (job.mission)}
										<li>
											{job.mission} · {job.vehicle}{#if job.claimable}
												· Claimable{/if}{#if job.plate}
												· {job.plate} plate{/if}
										</li>
									{/each}
								</ul>
							{/if}
						</details>
					{/each}
				</div>
			</section>
		{:else if week.challenge || data.fibFile}
			<section>
				<h2 class="mb-3 font-display text-2xl text-white">Weekly activities</h2>
				<dl class="orb-card grid gap-3 text-sm sm:grid-cols-2">
					{@render rotationDetail('Weekly challenge', week.challenge)}
					{@render rotationDetail('FIB Priority File', data.fibFile ?? '')}
				</dl>
			</section>
		{/if}
		<section>
			<h2 class="mb-3 font-display text-2xl text-white">
				Property, business &amp; upgrade discounts
			</h2>
			<div class="orb-card">
				<ul class="grid gap-3 m-0! pl-5! sm:grid-cols-2">
					{#each week.business as sale (sale)}
						<li>
							<span class="font-semibold text-sky-300"
								>{sale.discount === 100 ? 'Free' : sale.discount + '% off'}</span
							>
							· {sale.label}
							<div class="text-xs text-orb-muted">
								{sale.category}{sale.memberOnly
									? ' · GTA+ only'
									: ''}{#if sale.value > 0 && sale.discount !== 100}
									&nbsp;· {@render cashAmount(sale.value)}
								{/if}
							</div>
						</li>
					{:else}<li class="text-sm text-orb-muted col-span-full">
							No property or business discounts listed for this rotation.
						</li>{/each}
				</ul>
			</div>
		</section>{/if}
	<section bind:this={activitySection} class="scroll-mt-20">
		<h2
			class="mb-3 flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 font-display text-2xl text-white"
			aria-labelledby="activity-map-title"
			aria-describedby="activity-map-reset"
		>
			<span id="activity-map-title">Activity map</span>
			<span
				id="activity-map-reset"
				class="font-sans text-xs font-normal tracking-normal normal-case text-orb-muted"
			>
				Daily reset 06:00 UTC
			</span>
		</h2>
		{#if maps.length}
			{#key data.daily.reset}
				<LocationMap bind:this={activityMap} groups={maps} />{/key}
		{/if}

		{#if now >= data.daily.reset || data.daily.groups.some((g) => !g.spots.length)}
			<p class="text-sm text-orb-muted mt-2">
				Awaiting updated locations for {data.daily.groups
					.filter((g) => now >= data.daily.reset || !g.spots.length)
					.map((g) => g.title)
					.join(', ')}.
			</p>
		{/if}
	</section>
	{#if data.week}
		{@const week = data.week}
		{@const rooms = new Map(week.showrooms.map((room) => [room.title, room]))}
		<section>
			<h2 class="mb-3 font-display text-2xl text-white">Showrooms and test rides</h2>
			<div class="grid gap-4">
				{@render showroom(
					'Premium Deluxe Motorsport · Simeon',
					rooms.get('Premium Deluxe Motorsport · Simeon')?.cars ?? [],
					5
				)}
				<div class="grid gap-4 lg:grid-cols-[minmax(0,3fr)_repeat(2,minmax(0,1fr))]">
					{@render showroom(
						'LS Car Meet test rides',
						rooms.get('LS Car Meet test rides')?.cars ?? [],
						3
					)}
					{@render showroom('Premium test ride', rooms.get('Premium test ride')?.cars ?? [], 1)}
					{@render showroom(
						'LS Car Meet prize ride',
						week.prize
							? [
									{
										name: week.prize,
										image: week.prizeImage,
										price: null,
										removed: false,
										livery: undefined
									}
								]
							: [],
						1,
						week.objective
					)}
				</div>
				<div class="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
					{@render showroom('Luxury Autos', rooms.get('Luxury Autos')?.cars ?? [], 2)}
					{@render showroom(
						'Casino podium',
						week.podium
							? [
									{
										name: week.podium,
										image: week.podiumImage,
										price: null,
										removed: false,
										livery: undefined
									}
								]
							: [],
						1
					)}
				</div>
			</div>
		</section>
		<section>
			<h2 class="mb-3 font-display text-2xl text-white">Salvage Yard robberies</h2>
			{#if week.salvage.some((job) => job.listPrice !== null)}
				<p class="mb-3 text-xs text-orb-muted">Vehicle list prices shown.</p>
			{/if}
			<div class="grid gap-4 md:grid-cols-3">
				{#each week.salvage as job (job.mission)}
					{@render salvageCard(job)}
				{:else}
					<p class="text-sm text-orb-muted">No robberies listed.</p>
				{/each}
			</div>
		</section>
		{#if rooms.get('Vinewood Car Club · GTA+')?.cars.length}
			{@render showroom(
				'Vinewood Car Club · GTA+',
				rooms.get('Vinewood Car Club · GTA+')?.cars ?? []
			)}
		{/if}
		{#if week.stock.length}
			<section>
				<h2
					class="mb-3 flex flex-wrap items-center justify-between gap-2 font-display text-2xl text-white"
				>
					<span>Gun Van inventory</span>
					{#if gunVanAvailable}<button
							class="btn-secondary font-sans normal-case"
							onclick={seeGunVan}>See location</button
						>{/if}
				</h2>
				<div class="orb-card grid gap-5 lg:grid-cols-[1fr_3fr]">
					<div class="relative aspect-video overflow-hidden rounded lg:aspect-auto">
						<img
							src="/images/gta/gun-van.webp"
							width="560"
							height="315"
							alt="Gun Van with its rear doors open"
							class="absolute inset-0 h-full w-full object-cover"
							loading="lazy"
						/>
					</div>
					<ul class="grid sm:grid-cols-2 gap-x-6 text-sm list-none! m-0! p-0!">
						{#each week.stock as item (item)}
							{@const badge = gunVanBadge(item.name, item.discount)}
							<li class="flex flex-wrap items-center gap-2 border-b border-border-faint py-2">
								<span class="text-white">{item.name}</span>
								{#if badge}
									<span class="badge-warning" title={badge.description}>{badge.label}</span>
								{/if}
								<span class="ml-auto text-sky-300"
									>{item.discount === 100
										? 'Free'
										: item.discount
											? item.discount + '% off'
											: ''}</span
								>
								{#if item.plusDiscount}<span class="text-xs text-sky-300"
										>{item.plusDiscount === 100
											? 'Free with GTA+'
											: 'GTA+ ' + item.plusDiscount + '% off'}</span
									>{/if}
							</li>
						{/each}
					</ul>
				</div>
			</section>
		{/if}
		<div class="grid items-start gap-6 lg:grid-cols-2">
			<section>
				<h2 class="mb-3 font-display text-2xl text-white">Vehicle discounts</h2>
				<p class="text-xs text-orb-muted mb-3">
					Discounted purchase prices. Trade prices require an unlock.
				</p>
				{@render discounts(week.sales)}
			</section>
			<div>
				{#if Object.keys(week.daily).length}<section>
						<h2 class="mb-3 font-display text-2xl text-white">Daily objectives</h2>
						<dl class="orb-card divide-y divide-border-faint text-sm">
							{#each days as day (day)}
								<div class="flex gap-3 p-3">
									<dt class="w-24 shrink-0 text-white">
										{day}{#if remaining && days[(today + 3) % 7] === day}<span
												class="block text-xs text-emerald-300">Today</span
											>{/if}
									</dt>
									<dd>{week.daily[day.slice(0, 3).toUpperCase()] || 'Not listed'}</dd>
								</div>
							{/each}
						</dl>
					</section>{/if}
				{@render credits()}
			</div>
		</div>
		{#if week.weaponSales.length}<section>
				<h2 class="mb-3 font-display text-2xl text-white">Weapon discounts</h2>
				{@render discounts(week.weaponSales)}
			</section>{/if}
	{:else}
		<p class="orb-card p-3! text-center">
			Weekly data is unavailable. Check <a class="underline" href="https://thegta.page/gta/updates"
				>The GTA Page</a
			> for the latest rotation.
		</p>
		{@render credits()}
	{/if}
</div>
{#snippet cashAmount(amount: number)}
	<span class="text-emerald-300 tabular-nums">${amount.toLocaleString('en-US')}</span>
{/snippet}
{#snippet rotationDetail(label: string, value: string, reward?: number | null)}
	{#if value}
		<div>
			<dt class="font-semibold text-white">{label}</dt>
			<dd class="m-0">
				{value}{#if reward}
					· {@render cashAmount(reward)}{/if}
			</dd>
		</div>
	{/if}
{/snippet}
{#snippet showroom(
	title: string,
	cars: NonNullable<PageProps['data']['week']>['showrooms'][number]['cars'],
	columns = 0,
	objective = ''
)}<div class="orb-card vehicle-panel">
		<h2 class="section-label vehicle-panel-title">{title}</h2>
		<div
			class="car-grid"
			style:--desktop-columns={columns ? `repeat(${columns}, minmax(0, 1fr))` : undefined}
		>
			{#each cars as car (car.name)}
				<div class="text-center">
					<div class="h-28 flex items-center justify-center">
						{#if car.image}<img
								src={car.image}
								alt=""
								class="h-full w-full object-contain p-2"
								loading="lazy"
								referrerpolicy="no-referrer"
								onerror={(e) => e.currentTarget.setAttribute('style', 'visibility:hidden')}
							/>{/if}
					</div>
					<div class="font-semibold text-white">{car.name}</div>
					{#if car.livery}<div class="text-xs text-orb-muted">{car.livery} livery</div>{/if}
					{#if car.price !== null}
						<div class="text-sm">
							{@render cashAmount(car.price)}
						</div>
					{/if}
					{#if objective}<div class="text-sm text-orb-muted">{objective}</div>{/if}
					{#if car.removed}<div class="text-xs text-orange-300">
							Removed from in-game websites
						</div>{/if}
				</div>
			{:else}<div class="col-span-full text-sm text-orb-muted">
					This week's lineup is unavailable.
				</div>{/each}
		</div>
	</div>
{/snippet}
{#snippet discounts(sales: NonNullable<PageProps['data']['week']>['sales'])}<ul
		class="orb-card divide-y divide-border-faint text-sm"
	>
		{#each sales as sale (sale)}
			<li class="flex items-center gap-3 p-3">
				{#if sale.image}<img
						src={sale.image}
						alt=""
						loading="lazy"
						class="hidden sm:block w-20 h-12 object-contain"
						referrerpolicy="no-referrer"
						onerror={(e) => e.currentTarget.setAttribute('style', 'display:none')}
					/>{/if}
				<div>
					<span class="text-white">{sale.label}</span>
					{#if sale.category.includes('TRADE PRICE') || sale.memberOnly}<div
							class="text-xs text-orb-muted"
						>
							{[
								sale.category.includes('TRADE PRICE') && 'Trade price',
								sale.memberOnly && 'GTA+ only'
							]
								.filter(Boolean)
								.join(' · ')}
						</div>{/if}
				</div>
				<div class="ml-auto shrink-0 text-right tabular-nums">
					<span class="text-sky-300"
						>{sale.discount === 100 ? 'Free' : sale.discount + '% off'}</span
					>
					{#if sale.value > 0 && sale.discount !== 100}<div>
							{@render cashAmount(sale.value)}
						</div>{/if}
				</div>
			</li>
		{:else}<li class="p-3">No discounts listed.</li>{/each}
	</ul>{/snippet}
{#snippet salvageCard(job: NonNullable<PageProps['data']['week']>['salvage'][number])}<div
		class="orb-card vehicle-panel feature"
	>
		<h2 class="section-label vehicle-panel-title">{job.mission}</h2>
		<div class="relative flex-1 flex flex-col justify-end px-3 pb-3 text-center">
			{#if job.image}<img
					class="absolute inset-0 h-full w-full object-contain p-3"
					src={job.image}
					alt=""
					referrerpolicy="no-referrer"
					onerror={(e) => e.currentTarget.setAttribute('style', 'visibility:hidden')}
				/>{/if}
			<div class="caption relative text-lg font-semibold text-white">
				{job.vehicle || 'Not listed'}
			</div>
			<div class="caption relative min-h-5 text-sm text-white">
				{#if job.claimable}
					Claimable{#if job.listPrice !== null}
						&nbsp;· {@render cashAmount(job.listPrice)}
					{/if}
				{/if}
				{#if job.plate}<div>{job.plate} plate</div>{/if}
			</div>
		</div>
	</div>
{/snippet}
{#snippet credits()}
	<section class="mt-6">
		<h2 class="mb-3 font-display text-2xl text-white">Credits and sources</h2>
		<dl class="orb-card divide-y divide-border-faint text-sm">
			{#if data.report || data.bulletinUrl}
				<div class="grid grid-cols-[min(38%,7rem)_minmax(0,1fr)] items-start gap-3 p-3">
					<dt class="text-white">Weekly reports</dt>
					<dd class="m-0 flex flex-wrap gap-x-3 gap-y-1">
						{#if data.report}<a class="underline underline-offset-2" href={data.report.url}
								>GTABase</a
							>{/if}
						{#if data.bulletinUrl}<a class="underline underline-offset-2" href={data.bulletinUrl}
								>RockstarINTEL</a
							>{/if}
					</dd>
				</div>
			{/if}
			{#each sourceCredits as [key, links, detail, license] (key)}
				<div class="grid grid-cols-[min(38%,7rem)_minmax(0,1fr)] items-start gap-3 p-3">
					<dt class="grid min-w-0 gap-1 text-white wrap-anywhere">
						{#each links as [label, href] (href)}
							<a
								class="justify-self-start underline underline-offset-2"
								{href}
								target="_blank"
								rel="noopener noreferrer">{label}</a
							>
						{/each}
					</dt>
					<dd class="min-w-0 wrap-anywhere">
						{detail + (license ? ' ' : '')}{#if license}
							(<a
								class="underline underline-offset-2"
								href={license[1]}
								target="_blank"
								rel="noopener noreferrer">{license[0]}</a
							>)
						{/if}
					</dd>
				</div>
			{/each}
		</dl>
	</section>
{/snippet}

<style>
	.vehicle-panel {
		overflow: hidden;
		padding: 0 !important;
	}
	.vehicle-panel-title {
		margin: 0 !important;
		border-radius: 0;
	}
	.feature {
		display: flex;
		flex-direction: column;
		min-height: clamp(13.5rem, 17vw, 17rem);
		transition: none;
	}
	.caption {
		text-shadow:
			0 1px 3px #000,
			0 0 6px #000,
			0 0 12px #000;
	}
	.car-grid {
		display: grid;
		gap: 1rem;
		padding: 0.75rem;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr));
	}
	@media (min-width: 64rem) {
		.car-grid {
			grid-template-columns: var(
				--desktop-columns,
				repeat(auto-fit, minmax(min(100%, 11rem), 1fr))
			);
		}
	}
</style>
