<script lang="ts">
	import {
		canCarry,
		fuelCapacityOf,
		hardpointsOf,
		jumpDistanceOf,
		massOf,
		MOUNTS,
		mountName,
		OUTFIT_GROUPS,
		OUTFITS,
		passengerRoomOf,
		spaceOf,
		spaceUsed,
		toughnessOf
	} from '$lib/data/orbitalVelocity/outfits';
	import { AMMO, ammoOf, fullRounds } from '$lib/data/orbitalVelocity/ammo';
	import { weaponFacts } from '$lib/data/orbitalVelocity/codex';
	import { formatCredits, systemOf } from '$lib/data/orbitalVelocity/goods';
	import { discountAt } from '$lib/data/orbitalVelocity/law';
	import { passengersAboard } from '$lib/data/orbitalVelocity/missions';
	import { outfitIcon } from '$lib/data/orbitalVelocity/outfitIcons';
	import { statsOf } from '$lib/data/orbitalVelocity/pilotSave';
	import { weaponPicture } from '$lib/data/orbitalVelocity/pictures';
	import { comesOff } from '$lib/data/orbitalVelocity/spares';
	import {
		cantBuyOutfit,
		fitValue,
		refitCost,
		sellsOutfit,
		techOf
	} from '$lib/data/orbitalVelocity/prices';
	import { classTag, shortClassTag, sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { classesNamed, outfitClass } from '$lib/data/orbitalVelocity/systemClasses';
	import { damageRate, rangeOf, WEAPONS, withEdition } from '$lib/data/orbitalVelocity/weapons';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import { mendsOf } from '$lib/orbitalVelocity/combat';
	import type {
		MountKind,
		Outfit,
		OutfitGroup,
		OutfitId,
		PilotHoldings,
		SavedShip,
		ShipClass,
		ShipFit,
		SpareChange,
		SystemObject,
		Weapon
	} from '$lib/types/orbitalVelocity';
	import Spares from './Spares.svelte';
	import { SHAPES } from './ui/AmmoIcon.svelte';
	import Blocks from './ui/Blocks.svelte';
	import Credits from './ui/Credits.svelte';
	import Gauges, { type Gauge } from './ui/Gauges.svelte';
	import ShowRail from './ui/ShowRail.svelte';
	import ShowStage from './ui/ShowStage.svelte';
	import SlotTile from './ui/SlotTile.svelte';

	/** Size of the picture of the ship, in CSS pixels. */
	const SIZE = 220;
	/** The share of its square that a drawing of equipment fills, and how thick it is next to that. */
	const ICON = { fills: 0.3, thick: 0.12, layers: 10 };
	/** The same for the pictures in the row. */
	const SMALL_ICON = 0.6;
	/** How far to each side a drawing swings, in radians, so it never turns edge-on. */
	const SWING = 0.9;
	const GROUPS = Object.keys(OUTFIT_GROUPS) as OutfitGroup[];
	/** Blocks in the bars for upgrade space and for what the pilot can pay. */
	const BLOCKS = 20;
	const degrees = (radians: number) => Math.round((radians * 180) / Math.PI);
	const highest = (read: (ship: ShipClass) => number) =>
		Math.max(...Object.values(SHIPS).map(read));
	/** The most any ship has of each number that gets a bar, as it's sold. */
	const MOST = {
		shield: highest(({ specs }) => specs.shield),
		hull: highest(({ specs }) => specs.health),
		speed: highest(({ stats }) => stats.maxSpeed),
		acceleration: highest(({ stats }) => stats.acceleration),
		turning: highest(({ stats }) => degrees(stats.turnRate))
	};

	/** One of a ship's numbers. With a `most` it's shown as a bar. */
	type Reading = Omit<Gauge, 'most'> & { most?: number };

	interface Props {
		ship: SavedShip;
		/** The port, whose tech level decides what's for sale. Null where everything is there for free. */
		port: SystemObject | null;
		holdings: PilotHoldings;
		/** The pilot can buy what they can’t afford. */
		freeShops?: boolean;
		/** Draws the ship from above in a square canvas, and returns where its hardpoints are, in the same order. */
		diagram: (ctx: CanvasRenderingContext2D, size: number) => [number, number][];
		/** Draws a weapon in the middle of a square canvas `size` CSS pixels wide, or straight onto the game's canvas without one. */
		previewWeapon: (
			ctx: CanvasRenderingContext2D | null,
			weapon: Weapon,
			size: number,
			angle: number,
			tilt?: number
		) => void;
		onfit: (fit: ShipFit) => void;
		/** Moves equipment to or from the pilot's storage and hold. Left out where nothing can be stored. */
		onspares?: (change: SpareChange) => void;
	}

	let {
		ship,
		port,
		holdings,
		freeShops = false,
		diagram,
		previewWeapon,
		onfit,
		onspares
	}: Props = $props();

	let discount = $derived(port ? discountAt(port, holdings.standing) : 0);
	/** The classes outfitters in this system stock, unless that's all of them. */
	let stocks = $derived(port && classesNamed(systemOf(port), 'outfits'));
	let takeOff = $derived(port ? 'Sell' : 'Take off');

	/** What the port sells today, and equipment on the ship, which it buys back. */
	let stock = $derived(
		Object.values(OUTFITS)
			.filter(
				(outfit) =>
					!port || sellsOutfit(port, outfit, holdings.day) || ship.outfits.includes(outfit.id)
			)
			.toSorted((a, b) => a.price - b.price)
	);
	let groups = $derived(GROUPS.filter((id) => stock.some(({ group }) => group === id)));
	let chosenGroup = $state<OutfitGroup>('guns');
	let group = $derived(groups.includes(chosenGroup) ? chosenGroup : groups[0]);
	let items = $derived(stock.filter((outfit) => outfit.group === group));
	let chosen = $state<OutfitId | null>(null);
	let item = $derived(items.find(({ id }) => id === chosen) ?? items[0]);

	const classOf = (id: OutfitId) => shortClassTag(outfitClass(OUTFITS[id]));
	let ownClass = $derived(sizeClassOf(SHIPS[ship.shipClass]).letter);

	let spots = $state.raw<[number, number][]>([]);
	/** The hardpoint that's picked. */
	let slot = $state(0);

	let hardpoints = $derived(
		hardpointsOf(ship.shipClass).map(({ mount }, index, all) => ({
			index,
			mount,
			name: `${mount === 'secondary' ? 'Slot' : MOUNTS[mount]} ${all.slice(0, index + 1).filter((other) => other.mount === mount).length}`
		}))
	);
	/** The ones on the outside of the ship, and the slots inside it that number keys fire. */
	let outside = $derived(hardpoints.filter(({ mount }) => mount !== 'secondary'));
	let slots = $derived(hardpoints.filter(({ mount }) => mount === 'secondary'));
	let slotsForSale = $derived(stock.some(({ mount }) => mount === 'secondary'));
	let space = $derived(spaceOf(ship.shipClass, ship));
	let used = $derived(spaceUsed(ship));

	let owned = $derived(!!item && !item.mount && ship.outfits.includes(item.id));
	let blocked = $derived(item ? (owned ? needed(item) : problem(item)) : null);
	/** The ship with the shown item on it, or without it if it's already on. Null where it can't go on at all. */
	let next = $derived(item ? changed(item) : null);
	let changes = $derived(next ? compare(ship, { ...ship, ...next }) : []);
	let bars = $derived(changes.filter((change): change is Gauge => change.most !== undefined));
	let readouts = $derived(changes.filter(({ most }) => most === undefined));
	/** How much upgrade space is taken with the shown item on, or off if it's already on. */
	let after = $derived(next ? spaceUsed({ ...ship, ...next }) : used);
	const spaceBlocks = (taken: number) =>
		space ? Math.min(BLOCKS, Math.ceil((taken / space) * BLOCKS)) : 0;
	let place = $derived(item?.mount ? placeFor(item) : -1);
	let weapon = $derived(item?.weapon ? WEAPONS[item.weapon] : null);
	/** What the shown item carries, if it goes in a slot. */
	let carried = $derived(item?.mount === 'secondary' && weapon ? stores(item) : null);
	let replaced = $derived(place >= 0 ? ship.mounts[place] : null);

	/** A number with the highest among all weapons, and what the one it would replace has. */
	function row(label: string, read: (weapon: Weapon) => number, more?: Partial<Gauge>): Gauge {
		const old = replaced && OUTFITS[replaced].weapon;
		return {
			label,
			value: Math.round(read(weapon!)),
			most: Math.max(
				...Object.values(OUTFITS).map(({ weapon }) => (weapon ? read(WEAPONS[weapon]) : 0))
			),
			was: old ? Math.round(read(withEdition(WEAPONS[old], ship.editions?.[place]))) : undefined,
			...more
		};
	}
	let stats = $derived(
		weapon && !weapon.repairs
			? [
					row('Shield damage', (shown) => damageRate(shown).shield, {
						unit: '/s',
						tone: 'var(--game-shield)',
						scale: 'wide'
					}),
					row('Hull damage', (shown) => damageRate(shown).hull, {
						unit: '/s',
						tone: 'var(--game-hull)',
						scale: 'wide'
					}),
					row('Range', rangeOf, { unit: ' m' })
				]
			: []
	);
	let facts = $derived(
		weapon
			? weaponFacts(weapon).filter(
					([label]) =>
						!['Damage', 'Range', ...(weapon.repairs ? ['Damage type'] : [])].includes(label)
				)
			: []
	);

	/** What a secondary fires, and how many of them this ship has room for. */
	function stores({ weapon: id }: Outfit) {
		const weapon = WEAPONS[id!];
		const ammo = AMMO[ammoOf(weapon)!];
		return { ammo, count: fullRounds(ship.shipClass, weapon) ?? 0, tone: toHex(weapon.color) };
	}

	function picture(canvas: HTMLCanvasElement) {
		void ship;
		const dpr = window.devicePixelRatio || 1;
		canvas.width = canvas.height = Math.round(SIZE * dpr);
		const ctx = canvas.getContext('2d')!;
		ctx.scale(dpr, dpr);
		spots = diagram(ctx, SIZE);
	}

	/** Equipment has no model, so its drawing swings as a flat sign with some thickness to it. */
	function drawIcon(
		ctx: CanvasRenderingContext2D,
		outfit: Outfit,
		size: number,
		angle: number,
		fills = ICON.fills
	) {
		const held = outfit.mount === 'secondary' ? stores(outfit) : null;
		const shape = new Path2D(held ? SHAPES[held.ammo.shape] : outfitIcon(outfit));
		const scale = (size * fills) / 24;
		const [c, s] = [Math.cos(angle), Math.sin(angle)];
		ctx.save();
		ctx.fillStyle = held?.tone ?? getComputedStyle(ctx.canvas).getPropertyValue('--orb-highlight');
		ctx.translate(size / 2, size / 2);
		ctx.scale(scale, scale);
		for (let layer = 0; layer <= ICON.layers; layer++) {
			const depth = (layer / ICON.layers - 0.5) * 24 * ICON.thick;
			ctx.save();
			ctx.translate(s * depth, 0);
			ctx.scale(c, 1);
			ctx.translate(-12, -12);
			ctx.globalAlpha = layer === ICON.layers ? 1 : 0.25;
			ctx.fill(shape, 'evenodd');
			ctx.restore();
		}
		ctx.restore();
	}

	function show(
		ctx: CanvasRenderingContext2D,
		outfit: Outfit,
		size: number,
		angle: number,
		tilt: number
	) {
		const model = outfit.weapon && WEAPONS[outfit.weapon];
		if (model && !model.repairs) previewWeapon(ctx, model, size, angle, tilt);
		else drawIcon(ctx, outfit, size, Math.sin(angle) * SWING);
	}

	/** Draws one weapon on the game's own canvas, whatever is picked by the time it's drawn. */
	const turning = (weapon: Weapon) => (size: number, angle: number, tilt: number) =>
		previewWeapon(null, weapon, size, angle, tilt);

	/** Where a weapon would go: the picked hardpoint if it fits there, or else the first empty one. */
	function placeFor({ mount }: Outfit): number {
		if (hardpoints[slot]?.mount === mount) return slot;
		const empty = hardpoints.findIndex(
			(point) => point.mount === mount && !ship.mounts[point.index]
		);
		return empty >= 0 ? empty : hardpoints.findIndex((point) => point.mount === mount);
	}

	/** Why an outfit can't go on this ship, or null if it can. */
	function problem(outfit: Outfit): string | null {
		const unsold =
			port && cantBuyOutfit(port, outfit, holdings.licenses, holdings.day, holdings.standing);
		if (unsold) return unsold;
		if (!canCarry(ship.shipClass, outfit)) return 'Doesn’t fit this ship';
		let freed = 0;
		if (outfit.mount) {
			const at = placeFor(outfit);
			if (at < 0)
				return outfit.mount === 'secondary'
					? 'This ship has no slots for secondaries'
					: `This ship has no ${MOUNTS[outfit.mount].toLowerCase()} hardpoint`;
			const old = ship.mounts[at];
			if (old === outfit.id && !ship.editions?.[at])
				return `Already ${outfit.mount === 'secondary' ? 'in' : 'on'} ${hardpoints[at].name.toLowerCase()}`;
			if (old) freed = OUTFITS[old].mass;
		}
		return used - freed + outfit.mass <= space
			? null
			: `Needs ${outfit.mass} t of space, and ${Math.max(0, space - used + freed)} t is free`;
	}

	/** Why an outfit can't come off, or null if it can. */
	function needed({ id }: Outfit): string | null {
		const without = { ...ship, outfits: ship.outfits.filter((other) => other !== id) };
		const over = spaceUsed(without) - spaceOf(ship.shipClass, without);
		if (over > 0) return `Take off ${over} t of other upgrades first`;
		const using = Math.min(passengersAboard(holdings), passengerRoomOf(ship));
		return passengerRoomOf(without) < using ? 'Passengers are using it' : null;
	}

	/** What the ship is fitted with once a hardpoint has something else on it. */
	function mounted(index: number, id: OutfitId | null): ShipFit {
		const mounts = ship.mounts.map((old, i) => (i === index ? id : old));
		// A weapon that's swapped out takes whatever was special about it along.
		const editions = ship.editions?.map((old, i) => (i === index ? null : old));
		return { mounts, outfits: ship.outfits, editions };
	}

	/** The ship with what's in two slots swapped, so each is on the other's key. */
	function swapped(a: number, b: number): ShipFit {
		const swap = <T,>(list: T[]) =>
			list.map((one, i) => (i === a ? list[b] : i === b ? list[a] : one));
		const { mounts, outfits, editions } = ship;
		return {
			mounts: swap(mounts),
			outfits,
			editions: editions && swap(mounts.map((_, i) => editions[i] ?? null))
		};
	}

	function move(from: number, to: number) {
		onfit(swapped(from, to));
		slot = to;
	}

	/** The slots an outfit is in, such as "Slot 1, 3". */
	function slotsWith(id: OutfitId): string {
		const on = slots.flatMap(({ index }, at) => (ship.mounts[index] === id ? [at + 1] : []));
		return `In slot ${on.join(', ')}`;
	}

	function changed(outfit: Outfit): ShipFit | null {
		const { id, mount } = outfit;
		if (mount) {
			const at = placeFor(outfit);
			return at < 0 ? null : mounted(at, id);
		}
		if (!canCarry(ship.shipClass, outfit)) return null;
		const outfits = ship.outfits.includes(id)
			? ship.outfits.filter((other) => other !== id)
			: [...ship.outfits, id];
		return { mounts: ship.mounts, outfits, editions: ship.editions };
	}

	/** The numbers of a ship that something could change. */
	function numbersOf(of: SavedShip): Reading[] {
		const { maxSpeed, acceleration, turnRate } = statsOf(of);
		const { shield, shieldRecharge, health, healthRepair } = toughnessOf(of);
		return [
			{
				label: 'Shield',
				value: shield,
				most: MOST.shield,
				tone: 'var(--game-shield)',
				scale: 'wide'
			},
			{ label: 'Hull', value: health, most: MOST.hull, tone: 'var(--game-hull)', scale: 'wide' },
			{ label: 'Top speed', value: Math.round(maxSpeed), most: MOST.speed, unit: ' m/s' },
			{
				label: 'Acceleration',
				value: Math.round(acceleration),
				most: MOST.acceleration,
				unit: ' m/s²'
			},
			{ label: 'Turning', value: degrees(turnRate), most: MOST.turning, unit: '°/s' },
			{ label: 'Shield recharge', value: shieldRecharge, unit: '/s' },
			{ label: 'Hull repair', value: healthRepair, unit: '/s' },
			{ label: 'Fuel', value: fuelCapacityOf(of) },
			{ label: 'Passengers', value: passengerRoomOf(of) },
			{ label: 'Mass', value: massOf(of), unit: 't' },
			{ label: 'Jumps from', value: jumpDistanceOf(of), unit: 'm' },
			{ label: 'Free space', value: spaceOf(of.shipClass, of) - spaceUsed(of), unit: 't' }
		];
	}

	/** Only the numbers that differ between two ships, each with what it was before. */
	function compare(before: SavedShip, after: SavedShip): Reading[] {
		const old = numbersOf(before);
		return numbersOf(after).flatMap((now, at) =>
			now.value === old[at].value ? [] : [{ ...now, was: old[at].value }]
		);
	}

	const store = (id: OutfitId, index?: number) => onspares?.({ do: 'stow', id, index, to: 'port' });

	const amount = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 1 });

	function lookAt({ id, group: its }: Outfit) {
		chosenGroup = its;
		chosen = id;
	}

	/** Picks a hardpoint, and shows something that goes on it: what's there now if it's for sale. */
	function pickSlot(index: number, mount: MountKind) {
		slot = index;
		const fitted = stock.find(({ id }) => id === ship.mounts[index]);
		const other =
			item?.mount === mount
				? item
				: (stock.find((outfit) => outfit.mount === mount && !ship.mounts.includes(outfit.id)) ??
					stock.find((outfit) => outfit.mount === mount));
		const shown = fitted ?? other;
		if (shown) lookAt(shown);
	}

	function pickGroup(id: OutfitGroup) {
		chosenGroup = id;
		chosen = null;
	}

	function step(by: number) {
		const at = items.indexOf(item);
		chosen = items[(at + by + items.length) % items.length].id;
	}

	function onkeydown(event: KeyboardEvent) {
		// In the Sandbox the arrows still fly the ship.
		if (!port || !items.length || event.ctrlKey || event.altKey || event.metaKey) return;
		if (event.key === 'ArrowLeft') step(-1);
		else if (event.key === 'ArrowRight') step(1);
	}
</script>

<svelte:window {onkeydown} />

{#snippet slotTiles(target: number, onpick: (index: number, mount: MountKind) => void)}
	{#each slots as { index, mount }, at (index)}
		{@const fitted = ship.mounts[index]}
		{@const held = fitted && OUTFITS[fitted].weapon ? stores(OUTFITS[fitted]) : null}
		<SlotTile
			key={at + 1}
			shape={held?.ammo.shape ?? null}
			label={held ? (held.ammo.one ?? held.ammo.name) : 'Empty'}
			tone={held?.tone}
			count={held ? String(held.count) : ''}
			aria-pressed={index === target}
			title="Slot {at + 1}: {mountName(ship, index) ?? 'empty'}"
			onclick={() => onpick(index, mount)}
		/>
	{/each}
{/snippet}

{#snippet storeButton(id: OutfitId, index?: number)}
	{#if port && onspares && comesOff(OUTFITS[id])}
		<button
			class="game-btn-secondary game-btn-icon"
			aria-label="Store the {OUTFITS[id].name.toLowerCase()}{index === undefined
				? ''
				: ` from ${hardpoints[index].name.toLowerCase()}`}"
			title="Take off and store here"
			onclick={() => store(id, index)}>⤓</button
		>
	{/if}
{/snippet}

<div
	class="flex min-h-0 flex-1 flex-col gap-4 px-4 pb-4 max-xl:overflow-y-auto sm:px-5 xl:grid xl:grid-cols-[17rem_minmax(0,1fr)_22rem] xl:grid-rows-[minmax(0,1fr)]"
>
	<div class="flex flex-col gap-3 max-xl:order-last xl:min-h-0 xl:overflow-y-auto xl:pr-2">
		<div class="game-well relative mx-auto size-[220px] shrink-0">
			<canvas class="size-full" aria-hidden="true" {@attach picture}></canvas>
			{#each outside as { index, name, mount } (index)}
				{#if spots[index]}
					<button
						class={['game-pin absolute! -translate-1/2', !ship.mounts[index] && 'game-pin-empty']}
						style:left="{spots[index][0]}px"
						style:top="{spots[index][1]}px"
						aria-pressed={index === slot}
						aria-label={name}
						onclick={() => pickSlot(index, mount)}>{index + 1}</button
					>
				{/if}
			{/each}
		</div>
		{#if slots.length}
			{@const at = slots.findIndex(({ index }) => index === slot)}
			{@const fitted = at < 0 ? null : ship.mounts[slot]}
			<h3 class="game-heading">Secondaries</h3>
			<div class="game-slots" role="group" aria-label="Secondaries">
				{@render slotTiles(slot, pickSlot)}
			</div>
			{#if fitted}
				<div class="flex items-center gap-1.5">
					<span class="min-w-0 flex-1 truncate text-white">{mountName(ship, slot)}</span>
					{#if slots.length > 1}
						<button
							class="game-btn-secondary game-btn-icon"
							aria-label="Move to slot {at}"
							title="Move to slot {at}"
							disabled={!at}
							onclick={() => move(slot, slots[at - 1].index)}>◀</button
						>
						<button
							class="game-btn-secondary game-btn-icon"
							aria-label="Move to slot {at + 2}"
							title="Move to slot {at + 2}"
							disabled={at === slots.length - 1}
							onclick={() => move(slot, slots[at + 1].index)}>▶</button
						>
					{/if}
					{@render storeButton(fitted, slot)}
					<button
						class="game-btn-secondary game-btn-icon"
						aria-label="{takeOff} what’s in slot {at + 1}"
						title={port
							? `Sell for ${formatCredits(-refitCost(ship, mounted(slot, null)))}`
							: 'Take out'}
						onclick={() => onfit(mounted(slot, null))}>×</button
					>
				</div>
			{:else}
				<p class="m-0 text-sm text-orb-muted">
					{slotsForSale
						? 'Pick a slot to see what goes in it. In flight, its number key uses it.'
						: 'Nothing for these slots is for sale here today.'}
				</p>
			{/if}
		{/if}
		<div>
			<div class="mb-1 flex items-baseline justify-between">
				<span class="game-label">Upgrade space</span>
				<span class="text-white tabular-nums">{used} of {space} t</span>
			</div>
			<Blocks lit={spaceBlocks(after)} was={spaceBlocks(used)} of={BLOCKS} />
			{#if after !== used}
				<p class="m-0 mt-1.5 text-sm text-orb-muted tabular-nums">
					{after} t with this {owned ? 'off' : 'on'}
				</p>
			{/if}
		</div>
		{#if outside.length}
			<h3 class="game-heading">Hardpoints</h3>
			<ul class="m-0 flex list-none flex-col gap-1.5 p-0" aria-label="Hardpoints">
				{#each outside as { index, name, mount } (index)}
					{@const fitted = ship.mounts[index]}
					<li class="m-0 flex gap-1.5">
						<button
							class="game-tile"
							aria-pressed={index === slot}
							aria-label="{name}: {mountName(ship, index) ?? 'empty'}{fitted
								? `, ${classOf(fitted)}`
								: ''}"
							onclick={() => pickSlot(index, mount)}
						>
							<span class="w-4 text-orb-muted">{index + 1}</span>
							<span class={['min-w-0 flex-1', fitted ? 'text-white' : 'text-orb-muted']}>
								{mountName(ship, index) ?? `Empty ${MOUNTS[mount].toLowerCase()}`}
							</span>
							{#if fitted}
								<span class="shrink-0 text-sm text-orb-muted">{classOf(fitted)}</span>
							{/if}
						</button>
						{#if fitted}
							{@render storeButton(fitted, index)}
							<button
								class="game-btn-secondary game-btn-icon"
								aria-label="{takeOff} the {OUTFITS[
									fitted
								].name.toLowerCase()} from {name.toLowerCase()}"
								title={port
									? `Sell for ${formatCredits(-refitCost(ship, mounted(index, null)))}`
									: 'Take off'}
								onclick={() => onfit(mounted(index, null))}>×</button
							>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
		{#if ship.outfits.length}
			<h3 class="game-heading">Inside</h3>
			<ul class="m-0 flex list-none flex-col gap-1.5 p-0" aria-label="Equipment on the ship">
				{#each ship.outfits as id (id)}
					<li class="m-0 flex gap-1.5">
						<button
							class="game-tile"
							aria-pressed={id === item?.id}
							onclick={() => lookAt(OUTFITS[id])}
						>
							<span class="min-w-0 flex-1">{OUTFITS[id].name}</span>
							<span class="shrink-0 text-sm text-orb-muted">{classOf(id)}</span>
						</button>
						{@render storeButton(id)}
					</li>
				{/each}
			</ul>
		{/if}
		{#if port && onspares}
			<Spares
				{port}
				{holdings}
				placeFor={(spare) => placeFor(OUTFITS[spare.id])}
				onchange={onspares}
			/>
		{/if}
	</div>
	{#if !item}
		<p class="game-empty xl:col-span-2">
			<span>Nothing is for sale here today.</span>
			<span>What’s in stock changes from day to day.</span>
		</p>
	{:else}
		<div class="flex min-w-0 flex-col gap-3 xl:min-h-0">
			<ShowStage
				id={item.id}
				label="{item.name}, turning"
				wall={OUTFIT_GROUPS[item.group]}
				light={weapon ? toHex(weapon.color) : undefined}
				draw={(ctx, size, angle, tilt) => show(ctx, item, size, angle, tilt)}
				live={weapon && !weapon.repairs ? turning(weapon) : null}
				class="h-72 shrink-0 sm:h-96 xl:h-auto xl:min-h-0 xl:flex-1"
			>
				<div class="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-2 p-4">
					<p class="game-kicker m-0">{OUTFIT_GROUPS[item.group]}</p>
					<h3 class="game-title">{item.name}</h3>
					<div class="flex flex-wrap gap-2">
						<span class="game-tag">{classTag(outfitClass(item))}</span>
						{#if carried}
							<span class="game-tag">Your ship carries {carried.count}</span>
						{:else}
							<span class="game-tag">{item.mass} t</span>
							{#if item.mount}<span class="game-tag">{MOUNTS[item.mount]}</span>{/if}
						{/if}
						{#if owned}<span class="game-tag">On your ship</span>{/if}
					</div>
				</div>
				{#if items.length > 1}
					<button
						class="game-btn-secondary game-btn-icon absolute! top-1/2 left-3"
						aria-label="Previous item"
						onclick={() => step(-1)}>◀</button
					>
					<button
						class="game-btn-secondary game-btn-icon absolute! top-1/2 right-3"
						aria-label="Next item"
						onclick={() => step(1)}>▶</button
					>
				{/if}
			</ShowStage>
			<div
				class="flex shrink-0 gap-1.5 max-xl:overflow-x-auto max-xl:pb-2 max-xl:*:shrink-0 xl:flex-wrap"
				role="group"
				aria-label="Kind"
			>
				{#each groups as id (id)}
					<button
						class="game-btn-secondary game-btn-small"
						aria-pressed={id === group}
						onclick={() => pickGroup(id)}>{OUTFIT_GROUPS[id]}</button
					>
				{/each}
			</div>
			<ShowRail
				{items}
				picked={item.id}
				label={OUTFIT_GROUPS[group]}
				onpick={({ id }) => (chosen = id)}
				tag={(outfit) => shortClassTag(outfitClass(outfit))}
				image={({ weapon, mount }) =>
					weapon && mount !== 'secondary' ? weaponPicture(weapon) : undefined}
				picture={(ctx, outfit, size) => drawIcon(ctx, outfit, size, 0, SMALL_ICON)}
			>
				{#snippet note(outfit)}
					{#if outfit.mount === 'secondary' && ship.mounts.includes(outfit.id)}
						{slotsWith(outfit.id)}
					{:else if ship.outfits.includes(outfit.id) || ship.mounts.includes(outfit.id)}
						On your ship
					{:else if !changed(outfit)}
						Doesn’t fit
					{:else if port}
						{formatCredits(Math.round(outfit.price * (1 - discount)))}
					{:else if outfit.mount === 'secondary'}
						Carries {stores(outfit).count}
					{:else}
						{outfit.mass} t
					{/if}
				{/snippet}
			</ShowRail>
		</div>
		<div class="flex flex-col gap-3 xl:min-h-0">
			<div class="flex flex-col gap-3 xl:min-h-0 xl:flex-1 xl:overflow-y-auto xl:pr-2">
				<p class="m-0 text-orb-highlight">{item.description}</p>
				<p class="m-0 text-orb-muted">
					{outfitClass(item)
						? `The class is the size of ship it’s made for. Yours is class ${ownClass}, but it can take any class that fits.`
						: 'This has no class, as it’s the same on a ship of any size.'}
				</p>
				{#if carried && weapon}
					<p class="m-0 text-white">
						{carried.ammo.name}: {carried.count} on your ship, {formatCredits(carried.ammo.price)} each
						to replace in port.
						{#if weapon.repairs}
							{@const { health } = toughnessOf(ship)}
							{@const mends = mendsOf(weapon, health, SHIPS[ship.shipClass].stats.length)}
							Each one mends about {Math.round(mends?.hull ?? 0).toLocaleString('en-US')} of your
							{health.toLocaleString('en-US')} hull.
						{/if}
					</p>
				{/if}
				{#if stats.length}
					<h4 class="game-heading">
						{replaced && replaced !== item.id
							? `Next to your ${OUTFITS[replaced].name.toLowerCase()}`
							: 'Numbers'}
					</h4>
					<Gauges gauges={stats} />
				{/if}
				{#if changes.length}
					<h4 class="game-heading">{owned ? 'Your ship without it' : 'Your ship with it'}</h4>
					{#if bars.length}<Gauges gauges={bars} />{/if}
					{#if readouts.length}
						<div class="grid grid-cols-2 gap-2">
							{#each readouts as { label, value, unit, was } (label)}
								<div class="game-readout">
									<span class="game-label">{label}</span>
									<span class="flex items-baseline gap-1.5">
										<span class="game-text text-2xl leading-none text-white tabular-nums">
											{amount(value)}
										</span>
										{#if unit}<span class="text-sm text-orb-subtle">{unit}</span>{/if}
										{#if was !== undefined}
											<span
												class={['ml-auto text-xs', value > was ? 'text-white' : 'text-orb-subtle']}
												title="It’s {amount(was)}{unit ? ` ${unit}` : ''} now"
											>
												{value > was ? '▲' : '▼'}
												<span class="sr-only">
													{value > was ? 'up' : 'down'} from {amount(was)}
												</span>
											</span>
										{/if}
									</span>
								</div>
							{/each}
						</div>
					{/if}
				{/if}
				{#if bars.length || stats.some(({ was, value }) => was !== undefined && was !== value)}
					<p class="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-orb-subtle">
						Next to what you have now:
						<span class="inline-flex items-center gap-2">
							<span class="w-3"><Blocks lit={1} was={0} of={1} /></span> more
						</span>
						<span class="inline-flex items-center gap-2">
							<span class="w-3"><Blocks lit={0} was={1} of={1} /></span> less
						</span>
					</p>
				{/if}
				{#if facts.length}
					<h4 class="game-heading">How it works</h4>
					<dl class="game-facts">
						{#each facts as [label, value] (label)}
							<dt>{label}</dt>
							<dd>{value}</dd>
						{/each}
					</dl>
				{/if}
				{#if port}
					<p class="m-0 text-orb-muted">
						This is a tech {techOf(port)} outfitter. Anything you take off sells for what it costs.
						{#if stocks}
							Outfitters in this system only sell class {stocks}, and equipment for any ship.
						{/if}
					</p>
				{/if}
			</div>
			<div class="game-rule flex shrink-0 flex-col gap-3">
				{#if item.mount === 'secondary' && slots.length}
					<div class="flex flex-col gap-1.5">
						<span class="game-label">Which slot?</span>
						<div class="game-slots" role="group" aria-label="Which slot?">
							{@render slotTiles(place, (index) => (slot = index))}
						</div>
					</div>
				{/if}
				{#if port && next}
					{@const cost = refitCost(ship, next, discount)}
					{@const sold = item.price - (fitValue(next) - fitValue(ship))}
					{@const share = cost > 0 ? 1 - discount : 1}
					{@const short = cost - holdings.credits}
					<div class="flex items-end justify-between gap-4">
						<div class="flex min-w-0 flex-col gap-1">
							<span class="game-label">{cost < 0 ? 'They pay you' : 'You pay'}</span>
							{#if !owned && replaced && replaced !== item.id}
								<span class="text-sm text-orb-muted tabular-nums">
									{formatCredits(Math.round(item.price * share))} less
									{formatCredits(Math.round(sold * share))} for your
									{OUTFITS[replaced].name.toLowerCase()}
								</span>
							{/if}
						</div>
						<span class="game-text text-3xl leading-none whitespace-nowrap text-white tabular-nums">
							{formatCredits(Math.abs(cost))}
						</span>
					</div>
					{#if cost > 0}
						<div class="flex flex-col gap-1.5">
							<Blocks
								lit={Math.min(BLOCKS, Math.floor((holdings.credits / cost) * BLOCKS))}
								of={BLOCKS}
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
				{/if}
				{#if blocked}<p class="m-0 text-(--orb-warning)">{blocked}.</p>{/if}
				<button
					class="game-btn-primary"
					disabled={!!blocked ||
						!next ||
						(!!port && !freeShops && refitCost(ship, next, discount) > holdings.credits)}
					onclick={() => next && onfit(next)}
				>
					{#if owned}
						{port ? 'Sell it' : 'Take it off'}
					{:else if place >= 0}
						{item.mount === 'secondary'
							? port
								? 'Buy and put in'
								: 'Put in'
							: port
								? 'Buy and fit to'
								: 'Fit to'}
						{hardpoints[place].name.toLowerCase()}
					{:else}
						{port ? 'Buy it' : 'Fit it'}
					{/if}
				</button>
			</div>
		</div>
	{/if}
</div>
