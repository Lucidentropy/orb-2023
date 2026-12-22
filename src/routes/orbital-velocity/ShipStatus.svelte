<script module lang="ts">
	import type { PartHealth } from '$lib/orbitalVelocity/combat';
	import type { EscortNow } from './npcCombat';

	/** How the own ship is doing at the moment, taken a few times a second while the window is open. */
	export interface ShipNow {
		shield: number;
		health: number;
		parts: PartHealth;
		fuel: number;
		/** Seconds the shield is kept from recharging. */
		stalled: number;
		derelict: boolean;
		breaking: boolean;
		/** The afterburner's charge, 0 to 1, or null with none fitted. */
		afterburner: number | null;
		/** Pixels per second. */
		speed: number;
		/** The charge energy weapons fire on, 0 to 1, or null with none fitted. */
		power: number | null;
		/** Rounds left on each hardpoint, by its index, or null where the weapon doesn't use them. */
		rounds: ({ left: number; most: number } | null)[];
		/** How each escort in the system is doing, by its ID. */
		escorts: Record<string, EscortNow>;
	}
</script>

<script lang="ts">
	import type { AmmoId } from '$lib/data/orbitalVelocity/ammo';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { formatCredits, GOODS } from '$lib/data/orbitalVelocity/goods';
	import {
		cargoSpaceOf,
		cargoText,
		heldTons,
		isLate,
		nextStep,
		timeLeft
	} from '$lib/data/orbitalVelocity/missions';
	import {
		effectsOf,
		fuelCapacityOf,
		hardpointsOf,
		jumpDistanceOf,
		JUMP_FUEL,
		massOf,
		MOUNTS,
		mountName,
		OUTFITS,
		spaceOf,
		spaceUsed,
		toughnessOf,
		weaponsOn
	} from '$lib/data/orbitalVelocity/outfits';
	import { statsOf } from '$lib/data/orbitalVelocity/pilotSave';
	import {
		CREDIT_COUNTS,
		RECORD_GROUPS,
		STANDING_LIMIT,
		standingName
	} from '$lib/data/orbitalVelocity/record';
	import { surveyCounts } from '$lib/data/orbitalVelocity/survey';
	import { RATINGS, ratingOf, ranksOf, salaryOf } from '$lib/data/orbitalVelocity/law';
	import { LICENSES } from '$lib/data/orbitalVelocity/prices';
	import { portNamed, tributeOf } from '$lib/data/orbitalVelocity/tribute';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import { damageRate, rangeOf } from '$lib/data/orbitalVelocity/weapons';
	import { PART_NAMES, partEffects, SHIP_PARTS, type ShipPart } from '$lib/orbitalVelocity/combat';
	import type {
		EscortOrder,
		FireMode,
		GoodId,
		PilotHoldings,
		SavedEscort,
		SavedShip
	} from '$lib/types/orbitalVelocity';
	import Ammunition from './Ammunition.svelte';
	import EscortList from './EscortList.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import Meter from './ui/Meter.svelte';
	import Segmented from './ui/Segmented.svelte';
	import TuneTabs from './ui/TuneTabs.svelte';
	import { drawsPower } from './npcWeapons';

	interface Props {
		ship: SavedShip;
		holdings: PilotHoldings;
		now: ShipNow;
		/** How each hardpoint fires, by its index. */
		modes: FireMode[];
		onmode: (index: number, mode: FireMode) => void;
		/** Landed at a port, where rounds can be bought. */
		landed: boolean;
		onrearm: (ammo: AmmoId | null) => void;
		/** The ships that fly with the pilot, and what they've been told to do. */
		escorts: SavedEscort[];
		order: EscortOrder;
		onorder: (order: EscortOrder) => void;
		ondismiss: (id: string) => void;
		/** Puts every ton of a good out of the hold. */
		onjettison: (good: GoodId) => void;
		/** Lets a port off paying tribute. */
		onrelease: (port: string) => void;
		onclose: () => void;
	}

	let {
		ship,
		holdings,
		now,
		modes,
		onmode,
		landed,
		onrearm,
		escorts,
		order,
		onorder,
		ondismiss,
		onjettison,
		onrelease,
		onclose
	}: Props = $props();

	let rating = $derived(ratingOf(holdings.record));
	let ranks = $derived(ranksOf(holdings.standing));
	let salary = $derived(salaryOf(holdings));
	let paying = $derived(holdings.dominated.flatMap((id) => portNamed(id) ?? []));

	const TABS = [
		['ship', 'Ship'],
		['ammo', 'Ammunition'],
		['escorts', 'Escorts'],
		['standing', 'Standing'],
		['record', 'Record']
	] as const;
	let tab = $state<(typeof TABS)[number][0]>('ship');

	let rounds = $derived(now.rounds.map((held) => held?.left ?? null));
	let standings = $derived(
		Object.values(FACTIONS).map((faction) => ({
			...faction,
			level: Math.round(holdings.standing[faction.id] ?? 0)
		}))
	);

	/** A part under this share is failing rather than only damaged. */
	const FAILING = 0.4;

	let shipClass = $derived(SHIPS[ship.shipClass]);
	let most = $derived(toughnessOf(ship));
	let stats = $derived(statsOf(ship));
	let effects = $derived(partEffects(now.parts));
	let fuelMost = $derived(fuelCapacityOf(ship));
	let space = $derived({ used: spaceUsed(ship), most: spaceOf(ship.shipClass, ship) });
	let hold = $derived({ used: heldTons(holdings), most: cargoSpaceOf({ ship }) });
	let goods = $derived(
		(Object.entries(holdings.cargo) as [GoodId, number][]).filter(([, tons]) => tons > 0)
	);
	let fitted = $derived(weaponsOn(ship));
	let hardpoints = $derived(
		hardpointsOf(ship.shipClass).map((hardpoint, index) => ({
			...hardpoint,
			index,
			name: mountName(ship, index),
			weapon: fitted.find((mounted) => mounted.index === index)?.weapon ?? null
		}))
	);
	let equipment = $derived(ship.outfits.map((id) => OUTFITS[id].name));
	let afterburnerFitted = $derived(effectsOf(ship).afterburner);

	const round = (value: number) => Math.round(value).toLocaleString('en-US');
	const percent = (share: number) => `${Math.round(share * 100)}%`;
	const tons = (amount: number) => `${round(amount)} t`;

	/** What a part's damage does to the ship, or null while it's whole. */
	function effectOf(part: ShipPart): string | null {
		if (now.parts[part] >= 0.995) return null;
		if (part === 'engines') return `Thrust at ${percent(effects.drive)}`;
		if (part === 'steering') return `Turning at ${percent(effects.turn)}`;
		if (part === 'weapons') return `Reloading ${percent(effects.reload - 1)} slower`;
		if (part === 'generator') return `Recharging at ${percent(effects.recharge)}`;
		return now.parts.internals < FAILING
			? 'The radar, scanners, afterburner and jump drive keep cutting out'
			: 'Instruments flicker now and then';
	}

	let damaged = $derived(SHIP_PARTS.filter((part) => now.parts[part] < 0.995));

	/** The missions whose cargo or passengers are aboard. */
	let aboard = $derived(
		holdings.missions.flatMap((mission) =>
			mission.cargo && mission.loaded ? [{ mission, cargo: mission.cargo }] : []
		)
	);

	/** The choices a hardpoint has. Weapons that fire by themselves can only be held. */
	function modesFor({
		mount,
		weapon
	}: (typeof hardpoints)[number]): { id: FireMode; label: string }[] {
		if (weapon?.auto)
			return [
				{ id: 'auto', label: 'Auto' },
				{ id: 'hold', label: 'Hold' }
			];
		return [
			{ id: 'manual', label: 'Manual' },
			...(mount === 'gun' ? [] : [{ id: 'auto' as const, label: 'Auto' }]),
			{ id: 'hold', label: 'Hold' }
		];
	}

	function modeOf({ index, weapon }: (typeof hardpoints)[number]): FireMode {
		const mode = modes[index] ?? 'manual';
		return weapon?.auto && mode === 'manual' ? 'auto' : mode;
	}

	function describe(weapon: NonNullable<(typeof hardpoints)[number]['weapon']>): string {
		const rate = damageRate(weapon);
		const damage = `${round(rate.shield)} shield and ${round(rate.hull)} hull a second`;
		return `Range ${round(rangeOf(weapon))} px · ${damage}`;
	}

	/** What a weapon fires on: rounds, the ship's power, or nothing that runs out. */
	function supplyOf({ index, weapon }: (typeof hardpoints)[number]): string | null {
		const rounds = now.rounds[index];
		if (rounds) return rounds.left ? `${rounds.left} of ${rounds.most} rounds` : 'Out of rounds';
		return weapon && drawsPower(weapon) ? 'Fires on power' : null;
	}
</script>

{#snippet bar(label: string, value: number, top: number, shown: string, low = false)}
	<dt class="text-orb-muted">{label}</dt>
	<dd class="m-0"><Meter {value} most={top} /></dd>
	<dd class={['m-0 text-right tabular-nums', low ? 'text-(--orb-danger)' : 'text-white']}>
		{shown}
	</dd>
{/snippet}

<GameWindow title={shipClass.name} kicker="Ship status" size="wide" {onclose}>
	{#snippet status()}
		<span class="tabular-nums">{formatCredits(holdings.credits)}</span>
	{/snippet}
	<TuneTabs tabs={TABS} bind:tab label="Ship status" sticky={false} />
	{#if tab === 'ammo'}
		<div class="mt-4 max-w-2xl">
			<Ammunition {ship} {rounds} credits={holdings.credits} {landed} {onrearm} />
		</div>
	{:else if tab === 'escorts'}
		<div class="mt-4">
			<EscortList {escorts} now={now.escorts} {order} {onorder} {ondismiss} />
		</div>
	{:else if tab === 'standing'}
		<div class="mt-4 flex max-w-2xl flex-col gap-3">
			<p class="m-0 text-sm text-orb-muted">
				How each faction feels about you. Disabling, boarding or destroying their ships lowers it
				with them and their allies, and raises it a little with their enemies. At −50 a faction’s
				ports turn you away and its warships open fire, and at −80 it sends ships after you.
			</p>
			<dl class="m-0 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2">
				{#each standings as { id, name, level } (id)}
					<dt class="game-text text-white">{name}</dt>
					<dd class="m-0">
						<Meter value={level + STANDING_LIMIT} most={STANDING_LIMIT * 2} was={STANDING_LIMIT} />
					</dd>
					<dd
						class={[
							'm-0 text-right tabular-nums',
							level <= -50
								? 'text-(--orb-danger)'
								: level < -10
									? 'text-(--orb-warning)'
									: 'text-white'
						]}
					>
						{standingName(level)}, {level > 0 ? '+' : ''}{level}
					</dd>
				{/each}
			</dl>
			<dl class="game-facts">
				<dt>Combat rating</dt>
				<dd>
					{rating.name}
					{#if RATINGS[rating.level + 1]}
						<span class="text-orb-muted tabular-nums">
							· {rating.points} of {RATINGS[rating.level + 1].from} to {RATINGS[rating.level + 1]
								.name}
						</span>
					{/if}
				</dd>
				<dt>Ranks</dt>
				<dd>{ranks.length ? ranks.map(({ name }) => name).join(', ') : 'None'}</dd>
				{#if salary}
					<dt>Pay from ranks</dt>
					<dd class="tabular-nums">{formatCredits(salary)} a day</dd>
				{/if}
				<dt>Licenses</dt>
				<dd>
					{holdings.licenses.length
						? holdings.licenses.map((id) => LICENSES[id].name).join(', ')
						: 'None'}
				</dd>
			</dl>
			{#if paying.length}
				<h3 class="game-heading m-0">Ports that pay you tribute</h3>
				<ul class="m-0 flex list-none flex-col gap-1.5 p-0">
					{#each paying as port (port.id)}
						<li class="game-item m-0 flex items-center gap-3">
							<span class="flex-1 text-white">{port.name}</span>
							<span class="tabular-nums">{formatCredits(tributeOf(port))} a day</span>
							<button class="game-btn-secondary game-btn-small" onclick={() => onrelease(port.id)}>
								Let it go
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	{:else if tab === 'record'}
		<div class="mt-4 grid gap-6 md:grid-cols-3">
			{#each RECORD_GROUPS as { heading, counts } (heading)}
				<section class="m-0 flex flex-col gap-3">
					<h3 class="game-heading m-0">{heading}</h3>
					<dl class="game-facts">
						{#each counts as [id, label] (id)}
							{@const amount = holdings.record[id] ?? 0}
							<dt>{label}</dt>
							<dd class="tabular-nums">
								{CREDIT_COUNTS.has(id) ? formatCredits(amount) : round(amount)}
							</dd>
						{/each}
						{#if heading === 'Exploration'}
							{#each surveyCounts(holdings.surveys) as { name, count } (name)}
								<dt>{name}</dt>
								<dd class="tabular-nums">{count}</dd>
							{/each}
						{/if}
					</dl>
				</section>
			{/each}
		</div>
	{:else}
		<div class="mt-4 grid gap-6 lg:grid-cols-2">
			<div class="flex min-w-0 flex-col gap-4">
				<section class="m-0 flex flex-col gap-3">
					<h3 class="game-heading m-0">Condition</h3>
					{#if now.breaking}
						<p class="game-error m-0">The ship is breaking up.</p>
					{:else if now.derelict}
						<p class="game-error m-0">
							No power. The hull is gone and the ship is drifting until the power comes back.
						</p>
					{/if}
					<dl class="m-0 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1.5">
						{@render bar(
							'Shield',
							now.shield,
							most.shield,
							`${round(now.shield)} of ${round(most.shield)}`,
							now.shield < most.shield / 4
						)}
						{@render bar(
							'Hull',
							now.health,
							most.health,
							`${round(Math.max(0, now.health))} of ${round(most.health)}`,
							now.health < most.health / 4
						)}
						{@render bar(
							'Fuel',
							now.fuel,
							fuelMost,
							`${Math.floor(now.fuel / JUMP_FUEL)} of ${Math.floor(fuelMost / JUMP_FUEL)} jumps`,
							now.fuel < JUMP_FUEL
						)}
						{#if afterburnerFitted && now.afterburner !== null}
							{@render bar(
								'Afterburner',
								now.afterburner,
								1,
								now.afterburner === 1 ? 'Ready' : percent(now.afterburner)
							)}
						{/if}
						{#if now.power !== null}
							{@render bar('Weapon power', now.power, 1, percent(now.power), now.power < 0.25)}
						{/if}
						{@render bar(
							'Speed',
							now.speed,
							stats.maxSpeed,
							`${round(now.speed)} of ${round(stats.maxSpeed)} px/s`
						)}
					</dl>
					{#if now.stalled > 0}
						<p class="m-0 text-sm text-(--orb-warning)">
							The shield can't recharge for {Math.ceil(now.stalled)} s.
						</p>
					{/if}
				</section>

				<section class="m-0 flex flex-col gap-3">
					<h3 class="game-heading m-0">Systems</h3>
					<dl class="m-0 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1.5">
						{#each SHIP_PARTS as part (part)}
							{@render bar(
								PART_NAMES[part],
								now.parts[part],
								1,
								now.parts[part] < FAILING
									? `Failing, ${percent(now.parts[part])}`
									: percent(now.parts[part]),
								now.parts[part] < FAILING
							)}
						{/each}
					</dl>
					{#if damaged.length}
						<ul class="m-0 flex list-none flex-col gap-0.5 p-0 text-sm">
							{#each damaged as part (part)}
								<li class="m-0 text-orb-muted">
									<span class="text-white">{PART_NAMES[part]}:</span>
									{effectOf(part)?.toLowerCase()}
								</li>
							{/each}
						</ul>
						<p class="m-0 text-sm text-orb-subtle">
							Parts mend along with the hull, apart from the internals, which only get fixed in
							port.
						</p>
					{:else}
						<p class="m-0 text-sm text-orb-muted">Everything is working.</p>
					{/if}
				</section>

				<section class="m-0 flex flex-col gap-3">
					<h3 class="game-heading m-0">Weapons</h3>
					{#if !hardpoints.length}
						<p class="m-0 text-orb-muted">This ship has nowhere to put a weapon.</p>
					{:else}
						<p class="m-0 text-sm text-orb-muted">
							Auto turrets fire by themselves at missiles and at ships fighting you, and mining
							turrets at rocks. Held weapons don't fire at all. Rounds are bought in port, on the
							Ammunition tab.
						</p>
						<ul class="m-0 flex list-none flex-col gap-2 p-0">
							{#each hardpoints as hardpoint (hardpoint.index)}
								<li class="m-0 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
									<div class="min-w-0">
										<div class="game-text text-white">
											<span class="text-orb-subtle tabular-nums">{hardpoint.index + 1}</span>
											{hardpoint.name ?? 'Empty'}
										</div>
										<div class="text-sm text-orb-muted">
											{MOUNTS[hardpoint.mount]}{hardpoint.weapon
												? ` · ${describe(hardpoint.weapon)}`
												: ''}
										</div>
										{#if supplyOf(hardpoint)}
											{@const supply = supplyOf(hardpoint)}
											<div
												class={[
													'text-sm tabular-nums',
													supply === 'Out of rounds' ? 'text-(--orb-danger)' : 'text-orb-subtle'
												]}
											>
												{supply}
											</div>
										{/if}
									</div>
									{#if hardpoint.weapon}
										<Segmented
											label={`How hardpoint ${hardpoint.index + 1} fires`}
											options={modesFor(hardpoint)}
											value={modeOf(hardpoint)}
											onpick={(mode) => onmode(hardpoint.index, mode)}
										/>
									{/if}
								</li>
							{/each}
						</ul>
					{/if}
				</section>
			</div>

			<div class="flex min-w-0 flex-col gap-4">
				<section class="m-0 flex flex-col gap-3">
					<h3 class="game-heading m-0">Cargo</h3>
					{#if !hold.most}
						<p class="m-0 text-orb-muted">This ship has no hold.</p>
					{:else}
						<dl class="m-0 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1.5">
							{@render bar(
								'Hold',
								hold.used,
								hold.most,
								`${round(hold.used)} of ${tons(hold.most)}`,
								hold.used > hold.most
							)}
						</dl>
						{#if goods.length || aboard.length}
							<dl class="game-facts">
								{#each goods as [good, amount] (good)}
									<dt>{GOODS[good].name}{GOODS[good].illegal ? ' · contraband' : ''}</dt>
									<dd class="flex items-center justify-end gap-2 tabular-nums">
										{tons(amount)}
										{#if !landed}
											<button
												class="game-btn-secondary game-btn-small"
												title="Puts all of it out of the hold, to drift where you are."
												onclick={() => onjettison(good)}
											>
												Jettison
											</button>
										{/if}
									</dd>
								{/each}
								{#each aboard as { mission, cargo } (mission.id)}
									<dt>{cargo.kind === 'passengers' ? 'Passengers' : 'Mission cargo'}</dt>
									<dd class="tabular-nums">{cargoText(cargo)} for {mission.title}</dd>
								{/each}
							</dl>
						{:else}
							<p class="m-0 text-orb-muted">The hold is empty.</p>
						{/if}
					{/if}
				</section>

				<section class="m-0 flex flex-col gap-3">
					<h3 class="game-heading m-0">Missions</h3>
					{#if !holdings.missions.length}
						<p class="m-0 text-orb-muted">No missions. Mission boards and bars are in port.</p>
					{:else}
						<ul class="m-0 flex list-none flex-col gap-2 p-0">
							{#each holdings.missions as mission (mission.id)}
								<li class="m-0">
									<div class="game-text text-white">{mission.title}</div>
									<div class="text-sm text-orb-muted">
										{nextStep(mission).text} · {formatCredits(mission.pay)}{#if mission.deadline !== null}
											·
											<span class={isLate(mission, holdings.day) ? 'text-(--orb-danger)' : ''}
												>{timeLeft(mission, holdings.day)}</span
											>{/if}
									</div>
								</li>
							{/each}
						</ul>
					{/if}
				</section>

				<section class="m-0 flex flex-col gap-3">
					<h3 class="game-heading m-0">Ship</h3>
					<dl class="game-facts">
						<dt>Class</dt>
						<dd>{shipClass.name}, {sizeClassOf(shipClass).name.toLowerCase()}</dd>
						<dt>Mass</dt>
						<dd class="tabular-nums">{tons(massOf(ship))}</dd>
						<dt>Top speed</dt>
						<dd class="tabular-nums">{round(stats.maxSpeed)} px/s</dd>
						<dt>Acceleration</dt>
						<dd class="tabular-nums">{round(stats.acceleration)} px/s²</dd>
						<dt>Turning</dt>
						<dd class="tabular-nums">{round((stats.turnRate * 180) / Math.PI)}° a second</dd>
						<dt>Jumps from</dt>
						<dd class="tabular-nums">{round(jumpDistanceOf(ship))} px out</dd>
						<dt>Outfit space</dt>
						<dd class="tabular-nums">{round(space.used)} of {tons(space.most)} used</dd>
						<dt>Equipment</dt>
						<dd>{equipment.length ? equipment.join(', ') : 'None'}</dd>
					</dl>
				</section>
			</div>
		</div>
	{/if}
</GameWindow>
