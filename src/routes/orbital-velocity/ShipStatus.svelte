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
		/** Pixels per second. */
		speed: number;
		/** The charge energy weapons fire on, 0 to 1, or null with none fitted. */
		power: number | null;
		/** How hot it is, 0 to 1. */
		heat: number;
		overheated: boolean;
		/** Rounds left on each hardpoint, by its index, or null where the weapon doesn't use them. */
		rounds: ({ left: number; most: number } | null)[];
		/** How each escort in the system is doing, by its ID. */
		escorts: Record<string, EscortNow>;
	}

	export type StatusTab =
		| 'ship'
		| 'weapons'
		| 'missions'
		| 'notes'
		| 'crew'
		| 'escorts'
		| 'standing'
		| 'pilot'
		| 'achievements'
		| 'helmet';
</script>

<script lang="ts">
	import type { AmmoId } from '$lib/data/orbitalVelocity/ammo';
	import { dateOf } from '$lib/data/orbitalVelocity/calendar';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { turnsText } from '$lib/data/orbitalVelocity/cargoTraits';
	import { formatCredits, GOODS } from '$lib/data/orbitalVelocity/goods';
	import { shipNameOf } from '$lib/data/orbitalVelocity/hangar';
	import {
		cargoSpaceOf,
		cargoText,
		heldTons,
		MISSIONS,
		passengersAboard
	} from '$lib/data/orbitalVelocity/missions';
	import { CARGO_GROUPS, SPECIALTY_ROOM } from '$lib/data/orbitalVelocity/cargoGroups';
	import {
		fuelCapacityOf,
		jumpDistanceOf,
		JUMP_FUEL,
		massOf,
		OUTFITS,
		passengerRoomOf,
		spareMass,
		spaceOf,
		spaceUsed,
		toughnessOf
	} from '$lib/data/orbitalVelocity/outfits';
	import { crewedStats } from '$lib/data/orbitalVelocity/crew';
	import { statsOf } from '$lib/data/orbitalVelocity/pilotSave';
	import { fishTons } from '$lib/data/orbitalVelocity/fishing';
	import { STANDING_LIMIT, standingName } from '$lib/data/orbitalVelocity/record';
	import { spareName, stacked, storeName } from '$lib/data/orbitalVelocity/spares';
	import { portNamed, tributeOf } from '$lib/data/orbitalVelocity/tribute';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { classLabel, sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import { PART_NAMES, partEffects, SHIP_PARTS, type ShipPart } from '$lib/orbitalVelocity/combat';
	import type {
		CountryId,
		CrewId,
		EscortOrder,
		FireMode,
		GoodId,
		PilotHelmet,
		PilotHoldings,
		SavedEscort,
		SavedShip,
		StarSystem
	} from '$lib/types/orbitalVelocity';
	import AchievementsTab from './AchievementsTab.svelte';
	import CrewTab from './CrewTab.svelte';
	import EscortList from './EscortList.svelte';
	import HelmetTab from './HelmetTab.svelte';
	import MissionLog from './MissionLog.svelte';
	import NotesTab from './NotesTab.svelte';
	import PilotTab from './PilotTab.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import Meter from './ui/Meter.svelte';
	import TuneTabs from './ui/TuneTabs.svelte';
	import WeaponsTab from './WeaponsTab.svelte';

	interface Props {
		/** The pilot's name. */
		pilot: string;
		ship: SavedShip;
		holdings: PilotHoldings;
		now: ShipNow;
		tab: StatusTab;
		/** The system the pilot is in. */
		current: StarSystem;
		/** Why the last thing asked of the server didn't go through. */
		refused: string;
		/** Sets a course to a system. */
		oncourse: (system: string) => void;
		onabandon: (mission: string) => void;
		/** Throws a note away. */
		onforget: (note: string) => void;
		/** How each hardpoint fires, by its index. */
		modes: FireMode[];
		onmode: (indexes: number[], mode: FireMode) => void;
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
		/** Puts on another helmet, or other colors. */
		onhelmet: (helmet: PilotHelmet) => void;
		oncountry: (country: CountryId | null) => void;
		/** Gives one of the crew a seat, or takes them out of it. */
		onseat: (id: CrewId) => void;
		onrest: (id: CrewId) => void;
		onclose: () => void;
	}

	let {
		pilot,
		ship,
		holdings,
		now,
		tab = $bindable(),
		current,
		refused,
		oncourse,
		onabandon,
		onforget,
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
		onhelmet,
		oncountry,
		onseat,
		onrest,
		onclose
	}: Props = $props();

	/** The tab is about the pilot rather than the ship. */
	let personal = $derived(['pilot', 'achievements', 'helmet'].includes(tab));
	let paying = $derived(holdings.dominated.flatMap((id) => portNamed(id) ?? []));

	let tabs = $derived<[StatusTab, string, number?][]>([
		['ship', 'Ship'],
		['weapons', 'Weapons'],
		['missions', 'Missions', holdings.missions.length || undefined],
		['notes', 'Notes', holdings.notes.length || undefined],
		['crew', 'Crew'],
		['escorts', 'Escorts'],
		['standing', 'Standing'],
		['pilot', 'Pilot'],
		['achievements', 'Achievements'],
		['helmet', 'Helmet']
	]);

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
	let stats = $derived(crewedStats(statsOf(ship), holdings.crew, ship.shipClass));
	let effects = $derived(partEffects(now.parts));
	let fuelMost = $derived(fuelCapacityOf(ship));
	let space = $derived({ used: spaceUsed(ship), most: spaceOf(ship.shipClass, ship) });
	let hold = $derived({ used: heldTons(holdings), most: cargoSpaceOf({ ship, ...holdings }) });
	let goods = $derived(
		(Object.entries(holdings.cargo) as [GoodId, number][]).filter(([, tons]) => tons > 0)
	);
	let equipment = $derived(ship.outfits.map((id) => OUTFITS[id].name));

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

	let seats = $derived({ used: passengersAboard(holdings), most: passengerRoomOf(ship) });
	/** The missions whose cargo or passengers are aboard. */
	let loaded = $derived(
		holdings.missions.flatMap((mission) =>
			mission.cargo && mission.loaded ? [{ mission, cargo: mission.cargo }] : []
		)
	);
	let freight = $derived(loaded.filter(({ cargo }) => cargo.kind === 'goods'));
	let travellers = $derived(loaded.filter(({ cargo }) => cargo.kind === 'passengers'));
</script>

{#snippet bar(label: string, value: number, top: number, shown: string, low = false)}
	<dt class="text-orb-muted">{label}</dt>
	<dd class="m-0"><Meter {value} most={top} /></dd>
	<dd class={['m-0 text-right tabular-nums', low ? 'text-(--orb-danger)' : 'text-white']}>
		{shown}
	</dd>
{/snippet}

<GameWindow
	title={personal ? pilot : shipNameOf(ship)}
	kicker={personal ? 'Pilot' : ship.name ? `Ship status · ${shipClass.name}` : 'Ship status'}
	{onclose}
>
	{#snippet status()}
		{#if (tab === 'missions' || tab === 'crew') && refused}
			<span class="text-(--orb-warning)">{refused}</span>
		{:else if tab === 'missions'}
			{dateOf(holdings.day)}, day {holdings.day} · {holdings.missions.length} of {MISSIONS.most} missions
			· Every jump takes a day
		{:else}
			<span class="tabular-nums">{formatCredits(holdings.credits)}</span>
		{/if}
	{/snippet}
	<TuneTabs {tabs} bind:tab label="Ship status" />
	{#if tab === 'weapons'}
		<div class="mt-4">
			<WeaponsTab
				{ship}
				rounds={now.rounds}
				{modes}
				{onmode}
				credits={holdings.credits}
				{landed}
				{onrearm}
			/>
		</div>
	{:else if tab === 'missions'}
		<div class="mt-4">
			<MissionLog
				missions={holdings.missions}
				day={holdings.day}
				{current}
				{oncourse}
				{onabandon}
			/>
		</div>
	{:else if tab === 'notes'}
		<div class="mt-4">
			<NotesTab
				notes={holdings.notes}
				languages={holdings.languages}
				day={holdings.day}
				{current}
				{oncourse}
				{onforget}
			/>
		</div>
	{:else if tab === 'crew'}
		<div class="mt-4">
			<CrewTab {ship} {holdings} {landed} {onseat} {onrest} />
		</div>
	{:else if tab === 'escorts'}
		<div class="mt-4">
			<EscortList {escorts} now={now.escorts} {order} {onorder} {ondismiss} />
		</div>
	{:else if tab === 'standing'}
		<div class="mt-4 flex max-w-2xl flex-col gap-3">
			<p class="m-0 text-sm text-orb-muted">
				How each faction feels about you. Disabling, boarding or destroying their ships lowers it
				with them and their allies, and raises it a little with their enemies. Low enough and a
				faction’s ports turn you away and its warships open fire, and lower still it sends ships
				after you. Most do that at −50 and −80, and the Codex has each faction’s own numbers.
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
			{#if paying.length}
				<h3 class="game-heading m-0">Stations that pay you tribute</h3>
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
	{:else if tab === 'pilot'}
		<div class="mt-4">
			<PilotTab {pilot} {holdings} {oncountry} onchange={() => (tab = 'helmet')} />
		</div>
	{:else if tab === 'achievements'}
		<div class="mt-4">
			<AchievementsTab {pilot} {holdings} />
		</div>
	{:else if tab === 'helmet'}
		<div class="mt-4">
			<HelmetTab {pilot} {holdings} {refused} {onhelmet} />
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
						{#if now.power !== null}
							{@render bar(
								'Weapon power',
								now.power,
								1,
								now.power ? percent(now.power) : 'Stalled',
								now.power < 0.25
							)}
						{/if}
						{@render bar(
							'Heat',
							now.heat,
							1,
							now.overheated ? `Overheated, ${percent(now.heat)}` : percent(now.heat),
							now.overheated || now.heat > 0.85
						)}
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
								`${hold.used.toLocaleString('en-US', { maximumFractionDigits: 1 })} of ${tons(hold.most)}`,
								hold.used > hold.most
							)}
						</dl>
						{#if goods.length || freight.length || holdings.spares.length || holdings.fish}
							<dl class="game-facts">
								{#each goods as [good, amount] (good)}
									{@const turns = turnsText(good, holdings.ages)}
									<dt>
										{GOODS[good].name}{GOODS[good].illegal ? ' · contraband' : ''}{turns
											? ` · ${turns.toLowerCase()}`
											: ''}
									</dt>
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
								{#if holdings.fish}
									<dt>Space fish × {holdings.fish}</dt>
									<dd class="tabular-nums">{fishTons(holdings.fish)} t</dd>
								{/if}
								{#each freight as { mission, cargo } (mission.id)}
									<dt>Mission cargo</dt>
									<dd class="tabular-nums">{cargoText(cargo)} for {mission.title}</dd>
								{/each}
								{#each stacked(holdings.spares) as { spare, count } (`${spare.id}:${spare.edition ?? ''}`)}
									<dt>{spareName(spare)}{count > 1 ? ` × ${count}` : ''}</dt>
									<dd class="tabular-nums">{tons(spareMass(spare) * count)}</dd>
								{/each}
							</dl>
						{:else}
							<p class="m-0 text-orb-muted">The hold is empty.</p>
						{/if}
						{#each holdings.storage as store (store.port)}
							<p class="m-0 text-sm text-orb-muted">
								Stored at {storeName(store)}:
								{stacked(store.spares)
									.map(({ spare, count }) => spareName(spare) + (count > 1 ? ` × ${count}` : ''))
									.join(', ')}
							</p>
						{/each}
						<p class="m-0 text-sm text-orb-muted">
							Specialty: {CARGO_GROUPS[shipClass.specs.specialty].name.toLowerCase()}. It holds {tons(
								shipClass.specs.cargo * SPECIALTY_ROOM
							)} while there’s nothing else in the hold.
						</p>
					{/if}
				</section>

				<section class="m-0 flex flex-col gap-3">
					<h3 class="game-heading m-0">Passengers</h3>
					{#if !seats.most && !seats.used}
						<p class="m-0 text-orb-muted">This ship has no room for passengers.</p>
					{:else}
						<dl class="m-0 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1.5">
							{@render bar(
								'Aboard',
								seats.used,
								seats.most,
								`${round(seats.used)} of ${round(seats.most)}`,
								seats.used > seats.most
							)}
						</dl>
						{#if travellers.length}
							<dl class="game-facts">
								{#each travellers as { mission, cargo } (mission.id)}
									<dt>{cargoText(cargo)}</dt>
									<dd>{mission.title}</dd>
								{/each}
							</dl>
						{/if}
					{/if}
				</section>

				<section class="m-0 flex flex-col gap-3">
					<h3 class="game-heading m-0">Ship</h3>
					<dl class="game-facts">
						<dt>Type</dt>
						<dd>{shipClass.name}</dd>
						<dt>Size</dt>
						<dd>{classLabel(sizeClassOf(shipClass))}</dd>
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
