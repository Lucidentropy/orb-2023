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
	import { weaponFacts } from '$lib/data/orbitalVelocity/codex';
	import { formatCredits, systemOf } from '$lib/data/orbitalVelocity/goods';
	import { discountAt } from '$lib/data/orbitalVelocity/law';
	import { passengersAboard } from '$lib/data/orbitalVelocity/missions';
	import { outfitIcon } from '$lib/data/orbitalVelocity/outfitIcons';
	import { statsOf } from '$lib/data/orbitalVelocity/pilotSave';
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
	import type {
		MountKind,
		Outfit,
		OutfitGroup,
		OutfitId,
		PilotHoldings,
		SavedShip,
		ShipFit,
		SystemObject,
		Weapon
	} from '$lib/types/orbitalVelocity';
	import Meter from './ui/Meter.svelte';
	import ShowRail from './ui/ShowRail.svelte';
	import ShowStage from './ui/ShowStage.svelte';
	import StatBars from './ui/StatBars.svelte';

	/** Size of the picture of the ship, in CSS pixels. */
	const SIZE = 220;
	/** The heading and camera lean of the pictures in the row. */
	const THREE_QUARTER = { angle: 2.3, tilt: 1.0 };
	/** The share of its square that a drawing of equipment fills, and how thick it is next to that. */
	const ICON = { fills: 0.3, thick: 0.12, layers: 10 };
	/** The same for the pictures in the row. */
	const SMALL_ICON = 0.6;
	/** How far to each side a drawing swings, in radians, so it never turns edge-on. */
	const SWING = 0.9;
	const GROUPS = Object.keys(OUTFIT_GROUPS) as OutfitGroup[];

	interface Props {
		ship: SavedShip;
		/** The port, whose tech level decides what's for sale. Null where everything is there for free. */
		port: SystemObject | null;
		holdings: PilotHoldings;
		/** Draws the ship from above in a square canvas, and returns where its hardpoints are, in the same order. */
		diagram: (ctx: CanvasRenderingContext2D, size: number) => [number, number][];
		/** Draws a weapon in the middle of a square canvas `size` CSS pixels wide. */
		previewWeapon: (
			ctx: CanvasRenderingContext2D,
			weapon: Weapon,
			size: number,
			angle: number,
			tilt?: number
		) => void;
		onfit: (fit: ShipFit) => void;
	}

	let { ship, port, holdings, diagram, previewWeapon, onfit }: Props = $props();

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
			name: `${MOUNTS[mount]} ${all.slice(0, index + 1).filter((other) => other.mount === mount).length}`
		}))
	);
	let space = $derived(spaceOf(ship.shipClass, ship));
	let used = $derived(spaceUsed(ship));

	let owned = $derived(!!item && !item.mount && ship.outfits.includes(item.id));
	let blocked = $derived(item ? (owned ? needed(item) : problem(item)) : null);
	/** The ship with the shown item on it, or without it if it's already on. Null where it can't go on at all. */
	let next = $derived(item ? changed(item) : null);
	let changes = $derived(next ? compare(ship, { ...ship, ...next }) : []);
	let place = $derived(item?.mount ? placeFor(item) : -1);
	let weapon = $derived(item?.weapon ? WEAPONS[item.weapon] : null);
	let replaced = $derived(place >= 0 ? ship.mounts[place] : null);

	const ofWeapon = (read: (weapon: Weapon) => number) => Math.round(read(weapon!));
	/** A number with the highest among all weapons, and what the one it would replace has. */
	function row(label: string, read: (weapon: Weapon) => number) {
		const old = replaced && OUTFITS[replaced].weapon;
		return {
			label,
			value: ofWeapon(read),
			most: Math.max(
				...Object.values(OUTFITS).map(({ weapon }) => (weapon ? read(WEAPONS[weapon]) : 0))
			),
			was: old ? Math.round(read(withEdition(WEAPONS[old], ship.editions?.[place]))) : undefined
		};
	}
	let stats = $derived(
		weapon
			? [
					row('Shield damage a second', (shown) => damageRate(shown).shield),
					row('Hull damage a second', (shown) => damageRate(shown).hull),
					row('Range', rangeOf)
				]
			: []
	);
	let facts = $derived(
		weapon ? weaponFacts(weapon).filter(([label]) => !['Damage', 'Range'].includes(label)) : []
	);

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
		const shape = new Path2D(outfitIcon(outfit));
		const scale = (size * fills) / 24;
		const [c, s] = [Math.cos(angle), Math.sin(angle)];
		ctx.save();
		ctx.fillStyle = getComputedStyle(ctx.canvas).getPropertyValue('--orb-highlight');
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
		if (outfit.weapon) previewWeapon(ctx, WEAPONS[outfit.weapon], size, angle, tilt);
		else drawIcon(ctx, outfit, size, Math.sin(angle) * SWING);
	}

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
		const unsold = port && cantBuyOutfit(port, outfit, holdings.licenses, holdings.day);
		if (unsold) return unsold;
		if (!canCarry(ship.shipClass, outfit)) return 'Doesn’t fit this ship';
		let freed = 0;
		if (outfit.mount) {
			const at = placeFor(outfit);
			if (at < 0) return `This ship has no ${MOUNTS[outfit.mount].toLowerCase()} hardpoint`;
			const old = ship.mounts[at];
			if (old === outfit.id && !ship.editions?.[at])
				return `Already on ${hardpoints[at].name.toLowerCase()}`;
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
	function numbersOf(of: SavedShip): [string, number, string?][] {
		const { maxSpeed, acceleration, turnRate } = statsOf(of);
		const { shield, shieldRecharge, health, healthRepair } = toughnessOf(of);
		return [
			['Shield', shield],
			['Shield recharge', shieldRecharge, ' a second'],
			['Hull', health],
			['Hull repair', healthRepair, ' a second'],
			['Top speed', Math.round(maxSpeed)],
			['Acceleration', Math.round(acceleration)],
			['Turning', Math.round((turnRate * 180) / Math.PI), '°/s'],
			['Fuel', fuelCapacityOf(of)],
			['Passengers', passengerRoomOf(of)],
			['Mass', massOf(of), ' t'],
			['Jumps from', jumpDistanceOf(of)],
			['Free space', spaceOf(of.shipClass, of) - spaceUsed(of), ' t']
		];
	}

	/** Only the numbers that differ between two ships, before and after. */
	function compare(before: SavedShip, after: SavedShip) {
		const old = numbersOf(before);
		const text = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 1 });
		return numbersOf(after).flatMap(([label, value, unit = ''], at) =>
			value === old[at][1] ? [] : [{ label, from: text(old[at][1]), to: text(value) + unit }]
		);
	}

	function lookAt({ id, group: its }: Outfit) {
		chosenGroup = its;
		chosen = id;
	}

	/** Picks a hardpoint, and shows something that goes on it: what's there now if it's for sale. */
	function pickSlot(index: number, mount: MountKind) {
		slot = index;
		const fitted = stock.find(({ id }) => id === ship.mounts[index]);
		const other = item?.mount === mount ? item : stock.find((outfit) => outfit.mount === mount);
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
		// In the Arena the arrows still fly the ship.
		if (!port || !items.length || event.ctrlKey || event.altKey || event.metaKey) return;
		if (event.key === 'ArrowLeft') step(-1);
		else if (event.key === 'ArrowRight') step(1);
	}
</script>

<svelte:window {onkeydown} />

<div
	class="flex min-h-0 flex-1 flex-col gap-4 px-4 pb-4 max-xl:overflow-y-auto sm:px-5 xl:grid xl:grid-cols-[17rem_minmax(0,1fr)_22rem] xl:grid-rows-[minmax(0,1fr)]"
>
	<div class="flex flex-col gap-3 max-xl:order-last xl:min-h-0 xl:overflow-y-auto xl:pr-2">
		<div class="game-well relative mx-auto size-[220px] shrink-0">
			<canvas class="size-full" aria-hidden="true" {@attach picture}></canvas>
			{#each hardpoints as { index, name, mount } (index)}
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
		<div>
			<div class="mb-1 flex items-baseline justify-between">
				<span class="game-label">Upgrade space</span>
				<span class="text-white tabular-nums">{used} of {space} t</span>
			</div>
			<Meter value={used} most={space} />
		</div>
		{#if hardpoints.length}
			<h3 class="game-heading">Hardpoints</h3>
			<ul class="m-0 flex list-none flex-col gap-1.5 p-0" aria-label="Hardpoints">
				{#each hardpoints as { index, name, mount } (index)}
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
					<li class="m-0">
						<button
							class="game-tile"
							aria-pressed={id === item?.id}
							onclick={() => lookAt(OUTFITS[id])}
						>
							<span class="min-w-0 flex-1">{OUTFITS[id].name}</span>
							<span class="shrink-0 text-sm text-orb-muted">{classOf(id)}</span>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
	{#if !item}
		<p class="m-0 text-orb-muted">
			Nothing is for sale here today. What’s in stock changes from day to day.
		</p>
	{:else}
		<div class="flex min-w-0 flex-col gap-3 xl:min-h-0">
			<ShowStage
				id={item.id}
				label="{item.name}, turning"
				wall={OUTFIT_GROUPS[item.group]}
				light={weapon ? toHex(weapon.color) : undefined}
				draw={(ctx, size, angle, tilt) => show(ctx, item, size, angle, tilt)}
				class="h-72 shrink-0 sm:h-96 xl:h-auto xl:min-h-0 xl:flex-1"
			>
				<div class="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-2 p-4">
					<p class="game-kicker m-0">{OUTFIT_GROUPS[item.group]}</p>
					<h3 class="game-title">{item.name}</h3>
					<div class="flex flex-wrap gap-2">
						<span class="game-tag">{classTag(outfitClass(item))}</span>
						<span class="game-tag">{item.mass} t</span>
						{#if item.mount}<span class="game-tag">{MOUNTS[item.mount]}</span>{/if}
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
				picture={(ctx, outfit, size) =>
					outfit.weapon
						? show(ctx, outfit, size, THREE_QUARTER.angle, THREE_QUARTER.tilt)
						: drawIcon(ctx, outfit, size, 0, SMALL_ICON)}
			>
				{#snippet note(outfit)}
					{#if ship.outfits.includes(outfit.id) || ship.mounts.includes(outfit.id)}
						On your ship
					{:else if !changed(outfit)}
						Doesn’t fit
					{:else if port}
						{formatCredits(Math.round(outfit.price * (1 - discount)))}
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
				{#if weapon}
					<h4 class="game-heading">
						{replaced && replaced !== item.id
							? `Next to your ${OUTFITS[replaced].name.toLowerCase()}`
							: 'Numbers'}
					</h4>
					<StatBars {stats} />
				{/if}
				{#if changes.length}
					<h4 class="game-heading">{owned ? 'Without it' : 'On your ship'}</h4>
					<dl class="numbers">
						{#each changes as { label, from, to } (label)}
							<dt>{label}</dt>
							<dd>{from} → <span class="text-white">{to}</span></dd>
						{/each}
					</dl>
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
				{#if port && next}
					{@const cost = refitCost(ship, next, discount)}
					{@const sold = item.price - (fitValue(next) - fitValue(ship))}
					{@const share = cost > 0 ? 1 - discount : 1}
					<dl class="numbers">
						{#if !owned}
							<dt>Price</dt>
							<dd>{formatCredits(Math.round(item.price * share))}</dd>
							{#if replaced && replaced !== item.id}
								<dt>For your {OUTFITS[replaced].name.toLowerCase()}</dt>
								<dd>−{formatCredits(Math.round(sold * share))}</dd>
							{/if}
						{/if}
						<dt class="self-center text-white">{cost < 0 ? 'They pay you' : 'You pay'}</dt>
						<dd class="text-2xl text-white">{formatCredits(Math.abs(cost))}</dd>
					</dl>
					{#if !blocked && cost > holdings.credits}
						<p class="m-0 text-(--orb-warning)">
							That’s {formatCredits(cost - holdings.credits)} more than you have.
						</p>
					{/if}
				{/if}
				{#if blocked}<p class="m-0 text-(--orb-warning)">{blocked}.</p>{/if}
				<button
					class="game-btn-primary"
					disabled={!!blocked || !next}
					onclick={() => next && onfit(next)}
				>
					{#if owned}
						{port ? 'Sell it' : 'Take it off'}
					{:else if place >= 0}
						{port ? 'Buy and fit to' : 'Fit to'} {hardpoints[place].name.toLowerCase()}
					{:else}
						{port ? 'Buy it' : 'Fit it'}
					{/if}
				</button>
			</div>
		</div>
	{/if}
</div>

<style>
	.numbers {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: var(--game-gap-xs) var(--game-gap-lg);
		margin: 0;
		color: var(--orb-muted);
	}

	.numbers dd {
		margin: 0;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
</style>
