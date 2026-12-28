<script module lang="ts">
	import type { ShipPathId } from '$lib/data/orbitalVelocity/shipPaths';
	import type { ShipClassId, ShipFit, TestShip } from '$lib/types/orbitalVelocity';

	/** Something to do with the pilot's ships at a yard. */
	export type HangarChange =
		| { keep: ShipClassId }
		| { fly: string }
		| { sell: string }
		| { rename: string; name: string };

	/** What testers can do beyond picking a ship of any class. */
	export interface ShipTests {
		onpick: (test: TestShip, fit: ShipFit) => void;
		/** Whether Space fires every weapon in the game in turn, one each time it's held. */
		cycling: boolean;
		oncycle: (on: boolean) => void;
		/** Whether they may show the special ships too. */
		specials: boolean;
	}

	/** Which ships were shown last, kept while the window is closed. */
	const last = $state<{ tests: boolean; kind: ShipPathId | 'all'; specials: boolean }>({
		tests: true,
		kind: 'all',
		specials: false
	});
</script>

<script lang="ts">
	import { tick } from 'svelte';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { CARGO_GROUPS, specialtyTons } from '$lib/data/orbitalVelocity/cargoGroups';
	import { SHIP_MAKERS } from '$lib/data/orbitalVelocity/makers';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import {
		cantCarry,
		FLEET,
		fleetFull,
		SHIP_NAME_MOST,
		shipNameOf,
		whereStored
	} from '$lib/data/orbitalVelocity/hangar';
	import { OUTFITS } from '$lib/data/orbitalVelocity/outfits';
	import { newShip } from '$lib/data/orbitalVelocity/pilotSave';
	import { PICTURES, shipPicture } from '$lib/data/orbitalVelocity/pictures';
	import { shipDiscountAt } from '$lib/data/orbitalVelocity/law';
	import {
		cantBuyShip,
		sellsShip,
		shipPrice,
		SHOP,
		swapCost,
		techOf,
		tradeInOf
	} from '$lib/data/orbitalVelocity/prices';
	import { humanHeight, metersLong } from '$lib/data/orbitalVelocity/humanHeight';
	import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import { systemOf } from '$lib/data/orbitalVelocity/goods';
	import { classesNamed } from '$lib/data/orbitalVelocity/systemClasses';
	import { SHIP_KINDS } from '$lib/data/orbitalVelocity/shipKinds';
	import { SHIP_PATHS } from '$lib/data/orbitalVelocity/shipPaths';
	import { TEST_SHIPS, testShipFit } from '$lib/data/orbitalVelocity/testShips';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import type {
		PilotHoldings,
		SavedShip,
		ShipClass,
		ShipMakerId,
		StoredShip,
		SystemObject
	} from '$lib/types/orbitalVelocity';
	import HumanHeight from './HumanHeight.svelte';
	import { reachOfPicture, type Pose, type Reach } from './shipReach';
	import Blocks from './ui/Blocks.svelte';
	import Credits from './ui/Credits.svelte';
	import Gauges, { type Gauge } from './ui/Gauges.svelte';
	import Human from './ui/Human.svelte';
	import MakerMark from './ui/MakerMark.svelte';
	import Segmented from './ui/Segmented.svelte';
	import ShowRail from './ui/ShowRail.svelte';
	import ShowStage from './ui/ShowStage.svelte';
	import Toggle from './ui/Toggle.svelte';
	import TuneTabs from './ui/TuneTabs.svelte';

	/** The share of its picture's size that `preview` makes a ship's length. */
	const FILLS = 0.8;
	/** Blocks in the bar that shows how much of the price the pilot has. */
	const WALLET = 20;
	const PAGES = [
		['specs', 'Specs'],
		['background', 'Background']
	] as const;

	interface Props {
		current: ShipClassId;
		/** The port, whose tech level decides what's for sale, or null where every ship is there for free. */
		port: SystemObject | null;
		/** The pilot's own ship, which is taken in against a new one. */
		own: SavedShip;
		holdings: PilotHoldings;
		/** The pilot can buy what they can’t afford. */
		freeShops?: boolean;
		/** Draws a ship in the middle of a square canvas `size` CSS pixels wide, or straight onto the game's canvas without one. */
		preview: (
			ctx: CanvasRenderingContext2D | null,
			ship: ShipClass,
			size: number,
			angle?: number,
			id?: string,
			tilt?: number
		) => void;
		onswap: (id: ShipClassId) => void;
		/** Buys a ship and keeps the pilot's own at this yard, flies or sells one that's kept here, or names one. */
		onhangar?: (change: HangarChange) => void;
		/** Adds the test ships, for those who may fly them. */
		tests?: ShipTests;
	}

	let {
		current,
		port,
		own,
		holdings,
		freeShops = false,
		preview,
		onswap,
		onhangar,
		tests
	}: Props = $props();

	const every = Object.values(SHIPS);
	const tiers = Math.max(...every.map(({ tier }) => tier));
	const colorOf = (id: ShipMakerId) => toHex(SHIP_MAKERS[id].drive.color);

	let tech = $derived(port ? techOf(port) : Infinity);
	let discount = $derived(port ? shipDiscountAt(port, holdings) : 0);
	/** The classes yards in this system build, unless that's all of them. */
	let builds = $derived(port && classesNamed(systemOf(port), 'ships'));
	let sold = $derived(
		every
			.filter((ship) =>
				port
					? sellsShip(port, ship, holdings.day)
					: !ship.special || (tests?.specials && last.specials)
			)
			.toSorted((a, b) => shipPrice(a.id) - shipPrice(b.id))
	);
	let makers = $derived([...new Set(sold.map(({ maker }) => maker))]);

	/** The maker whose ships are shown, whatever kind they are, or null for everyone's. */
	let from = $state<ShipMakerId | null>(null);
	let classes = $derived(
		tests && last.tests ? TEST_SHIPS.map(({ shipClass }) => shipClass) : sold.map(({ id }) => id)
	);
	function showSpecials(on: boolean) {
		last.specials = on;
		if (on) last.tests = false;
		if (from && !makers.includes(from)) from = null;
	}
	/** The kinds of ship there are to pick from here. */
	let kinds = $derived(
		SHIP_PATHS.filter(({ id }) => classes.some((ship) => SHIP_KINDS[ship].includes(id)))
	);
	let kind = $derived(kinds.some(({ id }) => id === last.kind) ? last.kind : 'all');
	const ofKind = (ship: ShipClassId) => kind === 'all' || SHIP_KINDS[ship].includes(kind);
	let ships = $derived(sold.filter(({ id, maker }) => (from ? maker === from : ofKind(id))));

	/** One of the pilot's ships: the one they fly, or one `stored` at a yard. */
	interface Owned {
		id: string;
		name: string;
		ship: SavedShip;
		stored: StoredShip | null;
	}

	let hangar = $derived(port ? holdings.hangar : []);
	let full = $derived(fleetFull(hangar));
	let owned = $derived<Owned[]>([
		{ id: 'flown', name: shipNameOf(own), ship: own, stored: null },
		...hangar.map((stored) => ({
			id: stored.id,
			name: shipNameOf(stored.ship),
			ship: stored.ship,
			stored
		}))
	]);
	/** Whether the yard's ships are shown, or the pilot's own. */
	let showing = $state<'sale' | 'yours'>('sale');
	let keptId = $state('flown');
	/** The one of the pilot's ships that's shown, or null while the yard's are. */
	let kept = $derived(
		showing === 'yours' ? (owned.find(({ id }) => id === keptId) ?? owned[0]) : null
	);
	const testShips = TEST_SHIPS.map((test) => ({ ...test, fit: testShipFit(test) }));
	let testShipsShown = $derived(testShips.filter(({ shipClass }) => ofKind(shipClass)));
	const flying = ({ shipClass, fit }: (typeof testShips)[number]) =>
		!!fit &&
		own.shipClass === shipClass &&
		JSON.stringify([own.mounts, own.outfits]) === JSON.stringify([fit.mounts, fit.outfits]);
	let testId = $state(testShips.find(flying)?.id);
	/** The test ship that's shown, or null while other ships are. */
	let tested = $derived(
		tests && last.tests
			? (testShipsShown.find(({ id }) => id === testId) ?? testShipsShown[0])
			: null
	);
	/** The kept ship that the pilot has asked to sell, until they say they mean it. */
	let selling = $state<string | null>(null);

	/** The ship the pilot has asked to trade theirs in for, until they say they mean it. */
	let trading = $state<ShipClassId | null>(null);

	let chosen = $state<ShipClassId | null>(null);
	let ship = $derived(
		kept || tested
			? SHIPS[kept?.ship.shipClass ?? tested!.shipClass]
			: (ships.find(({ id }) => id === chosen) ??
					ships.find(({ id }) => id !== current && shipPrice(id) >= shipPrice(current)) ??
					ships.find(({ id }) => id !== current) ??
					ships[0])
	);

	/** The pilot's own ship that's shown, which can be renamed. */
	let yoursShown = $derived(kept ?? (port && ship?.id === current ? owned[0] : null));
	/** The new name being typed, and the ID of the ship it's for. */
	let renaming = $state<{ id: string; name: string } | null>(null);
	let nameButton = $state<HTMLButtonElement>();

	/** Closes the name field, and goes back to the name it was opened from. */
	async function stopRenaming() {
		renaming = null;
		await tick();
		nameButton?.focus();
	}

	function rename(event: SubmitEvent) {
		event.preventDefault();
		if (renaming) onhangar?.({ rename: renaming.id, name: renaming.name });
		void stopRenaming();
	}

	/** Whether a ship was left at this yard. */
	const isHere = (stored: StoredShip) =>
		!!port && stored.port === port.id && stored.system === systemOf(port)?.id;

	/** What a ship is fitted with, each thing once with how many there are. */
	function fittings({ mounts, outfits }: ShipFit): string {
		const counts = new Map<string, number>();
		for (const id of [...mounts, ...outfits])
			if (id) counts.set(OUTFITS[id].name, (counts.get(OUTFITS[id].name) ?? 0) + 1);
		return [...counts].map(([name, count]) => (count > 1 ? `${count} × ${name}` : name)).join(', ');
	}

	/** Whether the ship is being compared to a person. */
	let measuring = $state(false);
	let reach = $derived(ship && PICTURES.ships[ship.id]?.stand);

	/** Draws the ship posed `as` onto a canvas cut to its `reach`, at `scale` pixels a unit. */
	function print(canvas: HTMLCanvasElement, reach: Reach, scale: number, as: Pose) {
		canvas.width = Math.ceil((reach.left + reach.right) * scale);
		canvas.height = Math.ceil((reach.top + reach.bottom) * scale);
		const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
		const size = (ship.stats.length * scale) / FILLS;
		ctx.setTransform(1, 0, 0, 1, reach.left * scale - size / 2, reach.top * scale - size / 2);
		preview(ctx, ship, size, as.angle, 'measured', as.tilt);
		return ctx;
	}

	/** How far the ship reaches when it's posed `as`, drawn with `detail` pixels to its length. */
	function measure(as: Pose, detail: number): Reach {
		const { length } = ship.stats;
		const half = length * 0.75;
		const canvas = document.createElement('canvas');
		const all = { left: half, right: half, top: half, bottom: half };
		return reachOfPicture(print(canvas, all, detail / length, as), half, detail / length);
	}

	/** Draws one ship on the game's own canvas, whatever is picked by the time it's drawn. */
	const turning = (ship: ShipClass) => (size: number, angle: number, tilt: number) =>
		preview(null, ship, size, angle, 'showroom', tilt);

	const askingPrice = (id: ShipClassId) => Math.round(shipPrice(id) * (1 - discount));

	function focused(field: HTMLInputElement) {
		field.focus();
		field.select();
	}

	const degrees = (radians: number) => Math.round((radians * 180) / Math.PI);

	let mine = $derived(kept ? !kept.stored : tested ? flying(tested) : ship?.id === current);
	let page = $state<(typeof PAGES)[number][0]>('specs');
	/** The description's paragraphs. The first is all the specs page has room for. */
	let story = $derived(ship ? ship.description.split(/\n{2,}/) : []);

	/** A number with the highest among all ships, and what the pilot's own ship has. */
	const gauge = (
		label: string,
		read: (ship: ShipClass) => number,
		more?: Partial<Gauge>
	): Gauge => ({
		label,
		value: read(ship),
		most: Math.max(...every.filter(({ special }) => !port || !special).map(read)),
		was: read(SHIPS[current]),
		...more
	});
	let flight = $derived([
		gauge('Top speed', ({ stats }) => stats.maxSpeed, { unit: ' m/s' }),
		gauge('Acceleration', ({ stats }) => stats.acceleration, { unit: ' m/s²' }),
		gauge('Turning', ({ stats }) => degrees(stats.turnRate), { unit: '°/s' })
	]);
	let protection = $derived([
		gauge('Shield', ({ specs }) => specs.shield, { tone: 'var(--game-shield)', scale: 'wide' }),
		gauge('Hull', ({ specs }) => specs.health, { tone: 'var(--game-hull)', scale: 'wide' })
	]);
	let weapons = $derived([
		gauge('Guns', ({ specs }) => specs.guns, { scale: 'count' }),
		gauge('Turrets', ({ specs }) => specs.turrets, { scale: 'count' }),
		gauge('Secondaries', ({ specs }) => specs.secondaries)
	]);
	let room = $derived([
		gauge('Cargo', ({ specs }) => specs.cargo, { unit: 't' }),
		gauge('Passengers', ({ specs }) => specs.passengers),
		gauge('Upgrades', ({ specs }) => specs.upgradeSpace, { unit: 't' })
	]);

	function step(by: number) {
		renaming = null;
		if (kept) {
			keptId = owned[(owned.indexOf(kept) + by + owned.length) % owned.length].id;
			return;
		}
		if (tested) {
			const at = testShipsShown.indexOf(tested) + by + testShipsShown.length;
			testId = testShipsShown[at % testShipsShown.length].id;
			return;
		}
		const at = ships.indexOf(ship);
		chosen = ships[(at + by + ships.length) % ships.length].id;
	}

	function buy() {
		trading = null;
		chosen = ship.id;
		onswap(ship.id);
	}

	/** Buys the ship, and leaves the one the pilot flies at this yard. */
	function buyToo() {
		chosen = ship.id;
		onhangar?.({ keep: ship.id });
	}

	function fly(id: string) {
		keptId = 'flown';
		onhangar?.({ fly: id });
	}

	function sell(id: string) {
		selling = null;
		onhangar?.({ sell: id });
	}

	/** Esc closes the name field or the comparison first, before the game hears it. */
	function onkeydowncapture(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !(measuring || renaming)) return;
		event.preventDefault();
		event.stopPropagation();
		if (renaming) void stopRenaming();
		else measuring = false;
	}

	function onkeydown(event: KeyboardEvent) {
		if (measuring || event.target instanceof HTMLInputElement) return;
		// In the Sandbox the arrows still fly the ship.
		if (!port || !ship || event.ctrlKey || event.altKey || event.metaKey) return;
		if (event.key === 'ArrowLeft') step(-1);
		else if (event.key === 'ArrowRight') step(1);
	}
</script>

<svelte:window {onkeydown} {onkeydowncapture} />

{#snippet brands()}
	<div class="flex flex-wrap items-center gap-1" role="group" aria-label="Maker">
		<button
			class="game-btn-secondary game-btn-small"
			aria-pressed={!from}
			onclick={() => (from = null)}>All {sold.length}</button
		>
		{#each makers as id (id)}
			<button
				class="game-btn-secondary game-btn-small game-btn-icon"
				title={SHIP_MAKERS[id].name}
				aria-label={SHIP_MAKERS[id].name}
				aria-pressed={from === id}
				onclick={() => (from = id)}
			>
				<MakerMark maker={id} class="size-4.5" />
			</button>
		{/each}
		{#if from}
			<span class="game-label ml-1 max-sm:hidden" aria-hidden="true">
				{SHIP_MAKERS[from].name} · {ships.length}
			</span>
		{/if}
	</div>
{/snippet}

{#snippet modes()}
	{#if port}
		<div class="shrink-0">
			<Segmented
				label="Which ships"
				options={[
					{ id: 'sale', label: 'For sale' },
					{ id: 'yours', label: `Your ships · ${owned.length} of ${FLEET.most}` }
				]}
				value={showing}
				onpick={(id) => (showing = id)}
			/>
		</div>
	{:else if tests}
		<div class="shrink-0">
			<Segmented
				label="Which ships"
				options={[
					{ id: 'tests', label: 'Test ships' },
					{ id: 'all', label: 'All ships' }
				]}
				value={last.tests ? 'tests' : 'all'}
				onpick={(id) => (last.tests = id === 'tests')}
			/>
		</div>
	{/if}
{/snippet}

{#if !ship}
	<div class="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 sm:px-5">
		{@render modes()}
		<p class="game-empty">
			<span>The yard has no ships for sale today.</span>
			<span>What it has changes from day to day.</span>
		</p>
	</div>
{:else}
	{@const maker = SHIP_MAKERS[ship.maker]}
	{@const size = sizeClassOf(ship)}
	{@const yours = SHIPS[current].name.toLowerCase()}
	<div
		class="flex min-h-0 flex-1 flex-col gap-4 px-4 pb-4 max-lg:overflow-y-auto sm:px-5 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[minmax(0,1fr)]"
	>
		<div class="flex min-w-0 flex-col gap-3 lg:min-h-0">
			{#if port || tests || makers.length > 1}
				<div class="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2">
					{@render modes()}
					{#if !kept && !tested && from}
						{@render brands()}
					{:else if !kept && kinds.length > 1}
						<Segmented
							label="Kind of ship"
							options={[
								{ id: 'all', label: `All ${classes.length}` },
								...kinds.map(({ id, name }) => ({ id, label: name }))
							]}
							value={kind}
							onpick={(id) => (last.kind = id)}
						/>
					{/if}
					{#if tests?.specials}
						<div class="game-tone-admin contents">
							<Toggle
								kind="switch"
								label="Special ships"
								checked={last.specials && !tested}
								onchange={showSpecials}
							/>
						</div>
					{/if}
				</div>
			{/if}
			<ShowStage
				id={ship.id}
				label="The {ship.name}, turning"
				light={colorOf(ship.maker)}
				length={ship.stats.length}
				meters={ship.meters}
				{reach}
				paused={measuring}
				draw={(ctx, size, angle, tilt) => preview(ctx, ship, size, angle, 'showroom', tilt)}
				live={turning(ship)}
				class="h-72 shrink-0 sm:h-96 lg:h-auto lg:min-h-0 lg:flex-1"
			>
				<div class="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-3 p-4">
					<div class="flex items-start gap-3">
						<div class="emblem">
							<span class="game-label">Class</span>
							<span class="game-text text-3xl leading-none text-white">{size.letter}</span>
						</div>
						<div class="min-w-0">
							<p class="game-kicker m-0 flex items-center gap-2">
								<MakerMark maker={ship.maker} />
								{#if !kept && !tested && makers.length > 1}
									<button
										class="ship-name maker-name"
										title={from ? 'Show every maker’s ships' : 'Show only their ships'}
										aria-pressed={!!from}
										onclick={() => {
											chosen = ship.id;
											from = from ? null : ship.maker;
										}}>{maker.name}</button
									>
								{:else}
									{maker.name}
								{/if}
								{yoursShown?.ship.name || tested ? ship.name : ''}
							</p>
							{#if yoursShown && renaming?.id === yoursShown.id}
								<form class="pointer-events-auto flex flex-wrap gap-2" onsubmit={rename}>
									<input
										class="game-field w-64!"
										aria-label="Name of your {ship.name.toLowerCase()}"
										maxlength={SHIP_NAME_MOST}
										placeholder={ship.name}
										autocomplete="off"
										bind:value={renaming.name}
										{@attach focused}
									/>
									<button class="game-btn-primary game-btn-small">Save</button>
									<button
										type="button"
										class="game-btn-secondary game-btn-small"
										onclick={stopRenaming}>Cancel</button
									>
								</form>
							{:else if yoursShown && onhangar}
								{@const { id, name, ship: named } = yoursShown}
								<h3 class="game-title">
									<button
										class="ship-name"
										title="Rename"
										aria-label="{name}, rename"
										bind:this={nameButton}
										onclick={() => (renaming = { id, name: named.name ?? '' })}
									>
										{name}
									</button>
								</h3>
							{:else}
								<h3 class="game-title">{tested?.name ?? ship.name}</h3>
							{/if}
						</div>
					</div>
					<div class="flex flex-wrap gap-2">
						<span class="game-tag">{size.name}</span>
						<div class="game-tag gap-2">
							Tier {ship.tier}
							<div class="w-14"><Blocks lit={ship.tier} of={tiers} /></div>
						</div>
						<span class="game-tag">{metersLong(ship)} long</span>
						{#if mine}
							<span class="game-tag">Your ship</span>
						{:else if kept?.stored}
							<span class="game-tag">
								{isHere(kept.stored) ? 'Kept here' : `At ${whereStored(kept.stored).port}`}
							</span>
						{/if}
					</div>
				</div>
				{#if (kept ? owned : tested ? testShipsShown : ships).length > 1}
					<button
						class="game-btn-secondary game-btn-icon absolute! top-1/2 left-3"
						aria-label="Previous ship"
						onclick={() => step(-1)}>◀</button
					>
					<button
						class="game-btn-secondary game-btn-icon absolute! top-1/2 right-3"
						aria-label="Next ship"
						onclick={() => step(1)}>▶</button
					>
				{/if}
				<button
					class="game-btn-secondary game-btn-small absolute! right-3 bottom-3 inline-flex items-center gap-2"
					aria-haspopup="dialog"
					onclick={() => (measuring = true)}
				>
					<Human class="h-5 text-white" />
					Human Height
				</button>
				{#if measuring}
					<HumanHeight
						inset
						name={ship.name}
						human={humanHeight(ship)}
						{measure}
						{print}
						onclose={() => (measuring = false)}
					/>
				{/if}
			</ShowStage>
			{#if kept}
				<ShowRail
					items={owned}
					picked={kept.id}
					label="Your ships"
					tag={({ ship: { name, shipClass } }) =>
						name ? SHIPS[shipClass].name : `Class ${sizeClassOf(SHIPS[shipClass]).letter}`}
					onpick={({ id }) => (keptId = id)}
					image={({ ship: { shipClass } }) => shipPicture(shipClass)}
				>
					{#snippet note(option)}
						{#if !option.stored}
							Flying it
						{:else if isHere(option.stored)}
							Kept here
						{:else}
							{whereStored(option.stored).port}
						{/if}
					{/snippet}
				</ShowRail>
			{:else if tested}
				<ShowRail
					items={testShipsShown}
					picked={tested.id}
					label="Test ships"
					tag={({ shipClass }) => `Class ${sizeClassOf(SHIPS[shipClass]).letter}`}
					onpick={({ id }) => (testId = id)}
					image={({ shipClass }) => shipPicture(shipClass)}
				>
					{#snippet note(option)}
						{flying(option) ? 'Your ship' : SHIPS[option.shipClass].name}
					{/snippet}
				</ShowRail>
			{:else}
				<ShowRail
					items={ships}
					picked={ship.id}
					label={port ? 'Ships for sale' : 'Ships'}
					tag={(option) => `Class ${sizeClassOf(option).letter}`}
					onpick={({ id }) => (chosen = id)}
					image={({ id }) => shipPicture(id)}
				>
					{#snippet note(option)}
						{#if option.id === current}
							Your ship
						{:else if port}
							{formatCredits(askingPrice(option.id))}
						{:else}
							{sizeClassOf(option).name}
						{/if}
					{/snippet}
				</ShowRail>
			{/if}
		</div>
		<div class="flex flex-col gap-3 lg:min-h-0">
			<TuneTabs tabs={PAGES} bind:tab={page} label="About the {ship.name}" sticky={false} />
			<div class="flex flex-col gap-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-2">
				{#if page === 'specs'}
					<p class="m-0 line-clamp-3 shrink-0 text-orb-highlight">
						{tested?.purpose ?? story[0]}
					</p>
					{#if tested?.fit}
						<h4 class="game-heading">Fitted with</h4>
						<p class="m-0 text-orb-muted">{fittings(tested.fit)}</p>
					{/if}
					<h4 class="game-heading">Flight</h4>
					<Gauges gauges={flight} />
					<h4 class="game-heading">Protection</h4>
					<Gauges gauges={protection} />
					<h4 class="game-heading">Weapons</h4>
					<Gauges gauges={weapons} />
					<h4 class="game-heading">Room</h4>
					<div class="grid grid-cols-3 gap-2">
						{#each room as { label, value, unit, was } (label)}
							<div class="game-readout">
								<span class="game-label">{label}</span>
								<span class="flex items-baseline gap-1.5">
									<span class="game-text text-2xl leading-none text-white tabular-nums">
										{value.toLocaleString('en-US')}
									</span>
									{#if unit}<span class="text-sm text-orb-subtle">{unit}</span>{/if}
									{#if was !== undefined && value !== was}
										<span
											class={['ml-auto text-xs', value > was ? 'text-white' : 'text-orb-subtle']}
											title="Your {yours} has {was.toLocaleString('en-US')}{unit ? ` ${unit}` : ''}"
										>
											{value > was ? '▲' : '▼'}
										</span>
									{/if}
								</span>
							</div>
						{/each}
					</div>
					<p class="m-0 text-sm text-orb-muted">
						{ship.specs.mass.toLocaleString('en-US')} t empty.
						{#if ship.specs.cargo}
							Built for {CARGO_GROUPS[ship.specs.specialty].name.toLowerCase()}: {ship.specs
								.specialtyRoom} t takes 1 t of space, so it holds up to {specialtyTons(
								ship.specs
							).toLocaleString('en-US')} t.
						{/if}
					</p>
					{#if !mine}
						<p class="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-orb-subtle">
							Next to your {yours}:
							<span class="inline-flex items-center gap-2">
								<span class="w-3"><Blocks lit={1} was={0} of={1} /></span> more
							</span>
							<span class="inline-flex items-center gap-2">
								<span class="w-3"><Blocks lit={0} was={1} of={1} /></span> less
							</span>
						</p>
					{/if}
				{:else}
					{#each story as paragraph, at (at)}
						<p class="m-0 text-orb-highlight">{paragraph}</p>
					{/each}
					<h4 class="game-heading">
						<MakerMark maker={ship.maker} />
						{maker.name}
					</h4>
					<p class="m-0 text-orb-highlight">“{maker.slogan}”</p>
					<p class="m-0 text-orb-muted">{maker.description}</p>
					<p class="m-0 text-orb-muted">{maker.background}</p>
					<h4 class="game-heading">{size.name}</h4>
					<p class="m-0 text-orb-muted">{size.description}</p>
					{#if port}
						<h4 class="game-heading">This yard</h4>
						<p class="m-0 text-orb-muted">
							This is a tech {tech} yard, so it sells ships up to tier {tech}. What’s right at its
							level is only in stock some days.
							{#if builds}Yards in this system only sell class {builds}.{/if}
						</p>
					{/if}
				{/if}
			</div>
			<div class="game-rule flex shrink-0 flex-col gap-3">
				{#if mine}
					<p class="m-0 text-orb-muted">This is the ship you’re flying.</p>
				{:else if kept?.stored}
					{@const { id, stored } = kept}
					{@const place = whereStored(stored)}
					{@const fitted = fittings(stored.ship)}
					{#if fitted}
						<p class="m-0 text-sm text-orb-muted">Fitted with {fitted}.</p>
					{/if}
					{#if !isHere(stored)}
						<p class="m-0 text-orb-muted">
							It’s at {place.port} in the {place.system} system. Land there to fly it or sell it.
						</p>
					{:else if selling === id}
						<p class="m-0 text-orb-highlight">
							Sell the {ship.name.toLowerCase()} and everything on it for
							{formatCredits(tradeInOf(stored.ship))}?
						</p>
						<div class="flex gap-2">
							<button class="game-btn-primary flex-1" onclick={() => sell(id)}>Sell it</button>
							<button class="game-btn-secondary flex-1" onclick={() => (selling = null)}>
								Keep it
							</button>
						</div>
					{:else}
						{@const cant = cantCarry(holdings, stored.ship)}
						{#if cant}
							<p class="m-0 text-(--orb-warning)">{cant}.</p>
						{/if}
						<button class="game-btn-primary" disabled={!!cant} onclick={() => fly(id)}>
							Fly the {ship.name.toLowerCase()}
						</button>
						<button class="game-btn-secondary" onclick={() => (selling = id)}>
							Sell it for {formatCredits(tradeInOf(stored.ship))}
						</button>
						<p class="m-0 text-sm text-orb-muted">
							Your {yours} stays at this yard, and what’s in its hold comes with you.
						</p>
					{/if}
				{:else if tests && tested}
					{@const { fit } = tested}
					<p class="m-0 text-orb-muted">
						{fit
							? 'It replaces your ship and everything on it.'
							: 'What it’s fitted with doesn’t fit on its ship.'}
					</p>
					<button
						class="game-btn-primary"
						disabled={!fit}
						onclick={() => fit && tests.onpick(tested, fit)}
						>Fly the {tested.name.toLowerCase()}</button
					>
				{:else if !port}
					<p class="m-0 text-orb-muted">It replaces your ship and everything on it.</p>
					<button class="game-btn-primary" onclick={buy}>Fly the {ship.name.toLowerCase()}</button>
				{:else}
					{@const cost = swapCost(own, ship.id, discount)}
					{@const blocked = cantBuyShip(port, ship, holdings.licenses, holdings.day)}
					{@const short = cost - holdings.credits}
					<div class="flex items-end justify-between gap-4">
						<div class="flex min-w-0 flex-col gap-1">
							<span class="game-label">{cost < 0 ? 'They pay you' : 'You pay'}</span>
							<span class="text-sm text-orb-muted tabular-nums">
								{formatCredits(askingPrice(ship.id))} less {formatCredits(tradeInOf(own))} for your
								{yours}
							</span>
						</div>
						<span class="game-text text-3xl leading-none whitespace-nowrap text-white tabular-nums">
							{formatCredits(Math.abs(cost))}
						</span>
					</div>
					{#if cost > 0}
						<div class="flex flex-col gap-1.5">
							<Blocks
								lit={Math.min(WALLET, Math.floor((holdings.credits / cost) * WALLET))}
								of={WALLET}
								tone={short > 0 ? 'var(--orb-warning)' : undefined}
							/>
							<p class="m-0 flex justify-between gap-3 text-sm text-orb-muted tabular-nums">
								<span>You have <Credits /></span>
								{#if short > 0}
									<span class="text-(--orb-warning)">{formatCredits(short)} short</span>
								{/if}
							</p>
						</div>
					{/if}
					{#if blocked}
						<p class="m-0 text-(--orb-warning)">{blocked}.</p>
					{/if}
					{@const cant = full
						? `You own ${FLEET.most} ships, and can’t own more`
						: cantCarry(holdings, newShip(ship.id))}
					{#if trading === ship.id && !blocked}
						<p class="m-0 text-orb-highlight">
							Trade in your {yours} and everything on it for the {ship.name.toLowerCase()}?
						</p>
						<div class="flex gap-2">
							<button class="game-btn-primary flex-1" onclick={buy}>Trade it in</button>
							<button class="game-btn-secondary flex-1" onclick={() => (trading = null)}>
								Keep it
							</button>
						</div>
					{:else}
						<button
							class="game-btn-primary"
							disabled={!!blocked || (short > 0 && !freeShops)}
							onclick={() => (trading = ship.id)}
						>
							Buy the {ship.name.toLowerCase()}
						</button>
						{#if onhangar}
							<button
								class="game-btn-secondary"
								disabled={!!blocked ||
									!!cant ||
									(askingPrice(ship.id) > holdings.credits && !freeShops)}
								onclick={buyToo}
							>
								Buy it for {formatCredits(askingPrice(ship.id))} and keep your {yours}
							</button>
						{/if}
					{/if}
					<p class="m-0 text-sm text-orb-muted">
						It comes with its own weapons. Yours go with the old ship, which the yard takes in for
						{Math.round(SHOP.tradeIn * 100)}% of what it and everything on it cost.
						{#if onhangar && cant}
							<span class="text-(--orb-warning)">{cant}.</span>
						{:else if onhangar}
							Or keep your {yours}, which stays at this yard until you come back for it. You own
							{owned.length} of {FLEET.most} ships.
						{/if}
					</p>
				{/if}
				{#if tests && tested}
					<div>
						<Toggle
							kind="switch"
							label="Weapon cycler"
							checked={tests.cycling}
							onchange={tests.oncycle}
						/>
						<p class="m-0 text-sm text-orb-subtle">
							Space fires one weapon from your first gun, and letting go puts on the next, through
							every weapon and launcher in the game.
						</p>
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}

<style>
	.ship-name {
		pointer-events: auto;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		letter-spacing: inherit;
		text-align: left;
		text-transform: inherit;
		overflow-wrap: anywhere;
		color: inherit;
		text-shadow: inherit;
		cursor: text;
	}

	.maker-name {
		cursor: pointer;
	}

	.ship-name:hover,
	.ship-name:focus-visible {
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.2em;
	}

	.emblem {
		display: flex;
		width: 3.5rem;
		height: 3.5rem;
		flex-shrink: 0;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.125rem;
		border: 1px solid var(--orb-border-strong);
		background: var(--game-well);
	}
</style>
