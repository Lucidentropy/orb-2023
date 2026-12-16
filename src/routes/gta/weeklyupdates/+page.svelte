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
			<div class="orb-card feature">
				<h2 class="section-label mb-0!">Weekly challenge</h2>
				<div
					class="flex flex-1 items-center justify-center text-center font-display text-xl text-white"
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
	<section>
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
				Daily reset 06:00 UTC · Schematic map
			</span>
		</h2>
		{#if maps.length}
			{#key data.daily.reset}
				<LocationMap groups={maps} />{/key}
		{/if}
		{#if data.week?.edition === 'PC Legacy' || data.trials.some((trial) => trial.title === 'HSW' && (!trial.course || trial.course.x === null || trial.course.y === null))}
			<p class="mt-2 text-xs text-orb-muted">
				HSW Time Trials are available on Enhanced. This rotation’s HSW location is unavailable on
				this map.
			</p>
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
			<section>
				<h2 class="mb-3 font-display text-2xl text-white">Showrooms and test rides</h2>
				<div class="grid gap-4">
					{#each week.showrooms as room (room.title)}
						<div class="orb-card p-4!">
							<div class="section-label mb-2!">{room.title}</div>
							<div class="car-grid">
								{#each room.cars as car (car.name)}
									<div class="text-center">
										<div class="h-28 flex items-center justify-center">
											{#if car.image}<img
													src={car.image}
													alt=""
													class="h-full w-full object-contain"
													loading="lazy"
													referrerpolicy="no-referrer"
													onerror={(e) =>
														e.currentTarget.setAttribute('style', 'visibility:hidden')}
												/>{/if}
										</div>
										<div class="font-semibold text-white">{car.name}</div>
										{#if car.removed}<div class="text-xs text-orange-300">
												Removed from in-game websites
											</div>{/if}
									</div>
								{:else}<div class="text-sm text-orb-muted">
										This week's lineup is unavailable.
									</div>{/each}
							</div>
						</div>
					{/each}
				</div>
			</section>
		{/if}
		{#if week.stock.length}
			<section>
				<h2 class="mb-3 font-display text-2xl text-white">Gun Van inventory</h2>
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
				<h2 class="mb-3 font-display text-2xl text-white">Vehicle &amp; weapon discounts</h2>
				<p class="text-xs text-orb-muted mb-3">Prices include the discount.</p>
				<ul class="orb-card divide-y divide-border-faint text-sm">
					{#each week.sales as sale (sale)}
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
								<div class="text-xs text-orb-muted">
									{sale.category}{sale.memberOnly ? ' · GTA+ only' : ''}
								</div>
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
				</ul>
			</section>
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
				{@render credits()}
			</section>
		</div>
	{:else}
		<p class="orb-card p-3! text-center">
			Weekly data is unavailable. Check <a class="underline" href="https://thegta.page/gta/updates"
				>The GTA Page</a
			> for the latest rotation.
		</p>
		{@render credits()}{/if}
</div>
{#snippet vehicleCard(
	title: string,
	vehicle: string,
	image: string,
	objective: string,
	claimable = false
)}<div class="orb-card feature">
		<h2 class="section-label mb-0!">{title}</h2>
		<div class="relative flex-1 flex flex-col justify-end text-center">
			{#if image}<img
					class="absolute inset-0 h-full w-full object-contain"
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
			{#each [['The GTA Page', 'https://thegta.page/gta/updates', 'Weekly events, sales and courses' + (data.week ? ' (' + data.week.edition + ')' : '')], ['Rockstar Actu', data.week?.extrasUrl ?? 'https://rockstaractu.com/', 'Simeon’s showroom and additional weekly bonuses'], ['GTADB', 'https://gtadb.net/gta-online-map/interactive/', 'Daily rotations and map markers'], ['GTA V world grid', 'https://github.com/Max1382/gta-v-world-grid', 'Land and water samples for the mainland shoreline'], ['VIRUXE', 'https://github.com/VIRUXE/gtav-coordinate-lookup', 'San Andreas road coordinates'], ['GTA Base', 'https://www.gtabase.com/grand-theft-auto-v/weapons/', 'Gun Van weapon availability'], ['FiveM', 'https://docs.fivem.net/docs/game-references/vehicle-references/vehicle-models/', 'Vehicle images'], ['FiveM Blips', 'https://docs.fivem.net/docs/game-references/blips/', 'Original activity blips'], ['GTA Wiki', 'https://thegta.wiki/wiki/haos-special-works/', 'HSW Time Trial blip']] as [title, href, detail] (title)}
				<div class="flex gap-3 p-3">
					<dt class="w-24 shrink-0 text-white">
						<a class="underline underline-offset-2" {href}>{title}</a>
					</dt>
					<dd>{detail}</dd>
				</div>
			{/each}
		</dl>
	</section>
{/snippet}

<style>
	.feature {
		display: flex;
		flex-direction: column;
		min-height: clamp(13.5rem, 17vw, 17rem);
		padding: 0.75rem !important;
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
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr));
	}
</style>
