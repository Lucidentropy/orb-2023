<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	// Weapons with the Gun Van as their only regular GTA Online vendor.
	const gunVanExclusives = new Set([
		'railgun',
		'tactical smg',
		'widowmaker',
		'el strickler',
		'el strickler military rifle'
	]);
	const days = ['Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday'];
	const date = new Intl.DateTimeFormat('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	let clock = $state(0);
	const now = $derived(clock || data.now);
	const remaining = $derived(Math.max(0, (data.week?.reset ?? now) - now));
	const mins = $derived(Math.ceil(remaining / 60000));
	const today = $derived(new Date(now - 6 * 3600000).getUTCDay());
	onMount(() => {
		const timer = setInterval(() => {
			const prev = now;
			clock = Date.now();
			if ([data.daily.reset, data.week?.reset ?? 0].some((reset) => prev < reset && clock >= reset))
				void invalidateAll();
		}, 60000);
		return () => clearInterval(timer);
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
			...(data.week?.bonuses.map((b) => b.cash) ?? []).filter(
				(m) => m && /^[0-9.]+x$/.test(m) && m !== '1x'
			)
		])
	]);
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
			'Showroom prices, Simeon’s inventory and extra bonuses'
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
		Weekly reset on Thursdays at 10:00 UTC{data.week && remaining
			? ' · Next reset ' + date.format(data.week.reset)
			: ''}
	</p>
	{#if data.week}
		{@const week = data.week}
		<div class="space-y-1">
			<div class="flex justify-between text-xs text-orb-muted tabular-nums">
				<span>Week {data.weekNumber}</span>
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
				aria-label="Week elapsed"
				aria-valuenow={Math.round(100 * (1 - remaining / 604800000))}
			>
				<div class="progress-bar" style:width={100 * (1 - remaining / 604800000) + '%'}></div>
			</div>
		</div>
		{#if !remaining}
			<p class="alert-warning">
				Previous rotation. These offers ended on {date.format(week.reset)} at 10:00 UTC. The new update
				is pending.
			</p>
		{:else if data.stale}
			<p class="alert-warning">
				The latest refresh failed. Showing the copy saved on {date.format(week.fetched)}.
			</p>
		{/if}
		<section>
			<h2 class="mb-3 font-display text-2xl text-white">GTA$ Bonuses</h2>
			<div class="grid gap-4 md:grid-cols-3">
				{#each multipliers as rate (rate)}
					{@const rewards = week.bonuses.filter((b) => b.cash === rate)}
					<div class="orb-card flex items-stretch p-0!">
						<div
							class="flex w-14 shrink-0 items-center justify-center border-r border-border-faint font-display text-2xl text-emerald-300"
						>
							{rate.replace('x', '×')}
						</div>
						<div class="min-w-0 flex-1 self-center p-3">
							{#each rewards as bonus (bonus)}
								{#if bonus.missions.length > 4}
									<details>
										<summary class="cursor-pointer text-sm"
											>{[
												...new Set(
													bonus.missions.map((m) => m.split(': ')[0].replace(/ [IVX]+$/, ''))
												)
											]
												.slice(0, 2)
												.join(' · ')} · {bonus.missions.length} missions</summary
										>
										<ul class="text-sm space-y-1 pt-2">
											{#each bonus.missions as mission (mission)}<li>{mission}</li>{/each}
										</ul>
									</details>
								{:else}<div class="text-sm">{bonus.missions.join(' · ')}</div>{/if}
							{:else}<div class="text-sm text-orb-muted">
									No {rate.replace('x', '×')} bonuses listed this week.
								</div>{/each}
						</div>
					</div>
				{/each}
			</div>
		</section>
		<div class="grid gap-4 md:grid-cols-3">
			<div class="orb-card vehicle-panel feature">
				<h2 class="section-label vehicle-panel-title">Weekly challenge</h2>
				<div
					class="flex flex-1 items-center justify-center p-3 text-center font-display text-xl text-white"
				>
					{week.challenge}
				</div>
			</div>
			{#each [['Casino podium', week.podium, '', week.podiumImage], ['LS Car Meet prize ride', week.prize, week.objective, week.prizeImage]] as [title, vehicle, objective, image] (title)}
				{@render vehicleCard(title, vehicle, image, objective)}{/each}
		</div>

		<section>
			<h2 class="mb-3 font-display text-2xl text-white">Property &amp; business discounts</h2>
			<div class="orb-card">
				<ul class="grid gap-3 m-0! pl-5! sm:grid-cols-2">
					{#each week.business as sale (sale)}
						<li>
							<span class="font-semibold text-emerald-300"
								>{sale.discount === 100 ? 'Free' : sale.discount + '% off'}</span
							>
							· {sale.label}
							<div class="text-xs text-orb-muted">
								{sale.category}{sale.memberOnly ? ' · GTA+ only' : ''}{sale.value > 0 &&
								sale.discount !== 100
									? ' · $' + sale.value.toLocaleString('en-US')
									: ''}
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
		<section>
			<h2 class="mb-3 font-display text-2xl text-white">Salvage Yard robberies</h2>
			<div class="grid gap-4 md:grid-cols-3">
				{#each week.salvage as job (job.mission)}
					{@render vehicleCard(
						job.mission,
						job.vehicle,
						job.image,
						job.claimable ? 'Claimable' : 'Not claimable',
						job.claimable
					)}{:else}<p class="text-sm text-orb-muted">No robberies listed.</p>{/each}
			</div>
		</section>
		{#if week.showrooms.length}
			{@const meet = week.showrooms.find((room) => room.title === 'LS Car Meet test rides')}
			{@const luxury = week.showrooms.find((room) => room.title === 'Luxury Autos')}
			<section>
				<h2 class="mb-3 font-display text-2xl text-white">Showrooms and test rides</h2>
				<div class="grid gap-4">
					{#if meet || luxury}
						<div class="grid gap-4 lg:grid-cols-[3fr_2fr]">
							{#if meet}{@render showroom(meet, 3)}{/if}
							{#if luxury}{@render showroom(luxury, 2)}{/if}
						</div>
					{/if}
					{#each week.showrooms.filter((room) => room !== meet && room !== luxury) as room (room.title)}
						{@render showroom(room)}
					{/each}
				</div>
			</section>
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
							<li class="flex flex-wrap items-center gap-2 border-b border-border-faint py-2">
								<span class="text-white">{item.name}</span>
								{#if gunVanExclusives.has(item.name.trim().toLowerCase())}
									<span class="badge-warning" title="Sold only by the Gun Van">Exclusive</span>
								{/if}
								<span class="ml-auto text-emerald-300"
									>{item.discount ? item.discount + '% off' : ''}</span
								>
								{#if item.plusDiscount}<span class="text-xs">GTA+ {item.plusDiscount}% off</span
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
				<section>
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
				</section>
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
{#snippet showroom(
	room: NonNullable<PageProps['data']['week']>['showrooms'][number],
	columns = 0
)}<div class="orb-card vehicle-panel">
		<h2 class="section-label vehicle-panel-title">{room.title}</h2>
		<div class="car-grid" class:meet={columns === 3} class:luxury={columns === 2}>
			{#each room.cars as car (car.name)}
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
					{#if car.price !== null}
						<div class="text-sm text-orb-muted">
							{#if car.priceLabel}{car.priceLabel}
							{/if}
							${car.price.toLocaleString('en-US')}
						</div>
					{/if}
					{#if car.removed}<div class="text-xs text-orange-300">
							Removed from in-game websites
						</div>{/if}
				</div>
			{:else}<div class="text-sm text-orb-muted">This week's lineup is unavailable.</div>{/each}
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
					<span class="text-emerald-300"
						>{sale.discount === 100 ? 'Free' : sale.discount + '% off'}</span
					>
					{#if sale.value > 0 && sale.discount !== 100}<div>
							${sale.value.toLocaleString('en-US')}
						</div>{/if}
				</div>
			</li>
		{:else}<li class="p-3">No discounts listed.</li>{/each}
	</ul>{/snippet}
{#snippet vehicleCard(
	title: string,
	vehicle: string,
	image: string,
	objective: string,
	claimable = false
)}<div class="orb-card vehicle-panel feature">
		<h2 class="section-label vehicle-panel-title">{title}</h2>
		<div class="relative flex-1 flex flex-col justify-end px-3 pb-3 text-center">
			{#if image}<img
					class="absolute inset-0 h-full w-full object-contain p-3"
					src={image}
					alt=""
					referrerpolicy="no-referrer"
					onerror={(e) => e.currentTarget.setAttribute('style', 'visibility:hidden')}
				/>{/if}
			<div class="caption relative text-lg font-semibold text-white">
				{vehicle || 'Not listed'}
			</div>
			{#if objective}<div
					class="caption relative text-sm"
					class:text-emerald-300={claimable}
					class:text-white={!claimable}
				>
					{objective}
				</div>{/if}
		</div>
	</div>
{/snippet}
{#snippet credits()}
	<section class="mt-6">
		<h2 class="mb-3 font-display text-2xl text-white">Credits and sources</h2>
		<dl class="orb-card divide-y divide-border-faint text-sm">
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
		.car-grid.meet {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.car-grid.luxury {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
