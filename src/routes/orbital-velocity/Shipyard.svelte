<script lang="ts">
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { CARGO_GROUPS, SPECIALTY_ROOM } from '$lib/data/orbitalVelocity/cargoGroups';
	import { SHIP_MAKERS } from '$lib/data/orbitalVelocity/makers';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { discountAt } from '$lib/data/orbitalVelocity/law';
	import {
		cantBuyShip,
		sellsShip,
		shipPrice,
		SHOP,
		swapCost,
		techOf,
		tradeInOf
	} from '$lib/data/orbitalVelocity/prices';
	import { METER } from '$lib/data/orbitalVelocity/humanHeight';
	import { classLabel, sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import { systemOf } from '$lib/data/orbitalVelocity/goods';
	import { classesNamed } from '$lib/data/orbitalVelocity/systemClasses';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import type {
		PilotHoldings,
		SavedShip,
		ShipClass,
		ShipClassId,
		ShipMakerId,
		SystemObject
	} from '$lib/types/orbitalVelocity';
	import HumanHeight from './HumanHeight.svelte';
	import { reachOfPicture, type Pose, type Reach } from './shipReach';
	import Human from './ui/Human.svelte';
	import ShowRail from './ui/ShowRail.svelte';
	import ShowStage from './ui/ShowStage.svelte';
	import StatBars from './ui/StatBars.svelte';

	/** The heading and camera lean of the pictures in the row. */
	const THREE_QUARTER = { angle: 2.3, tilt: 1.0 };
	/** Level with a ship, looking at its side. */
	const SIDE: Pose = { angle: Math.PI / 2, tilt: Math.PI / 2 };
	/** The share of its picture's size that `preview` makes a ship's length. */
	const FILLS = 0.8;

	interface Props {
		current: ShipClassId;
		/** The port, whose tech level decides what's for sale, or null where every ship is there for free. */
		port: SystemObject | null;
		/** The pilot's own ship, which is taken in against a new one. */
		own: SavedShip;
		holdings: PilotHoldings;
		/** Draws a ship in the middle of a square canvas `size` CSS pixels wide. */
		preview: (
			ctx: CanvasRenderingContext2D,
			ship: ShipClass,
			size: number,
			angle?: number,
			id?: string,
			tilt?: number
		) => void;
		onswap: (id: ShipClassId) => void;
	}

	let { current, port, own, holdings, preview, onswap }: Props = $props();

	const every = Object.values(SHIPS);
	const colorOf = (id: ShipMakerId) => toHex(SHIP_MAKERS[id].drive.color);

	let tech = $derived(port ? techOf(port) : Infinity);
	let discount = $derived(port ? discountAt(port, holdings.standing) : 0);
	/** The classes yards in this system build, unless that's all of them. */
	let builds = $derived(port && classesNamed(systemOf(port), 'ships'));
	let sold = $derived(
		(port ? every.filter((ship) => sellsShip(port, ship, holdings.day)) : every).toSorted(
			(a, b) => shipPrice(a.id) - shipPrice(b.id)
		)
	);
	let makers = $derived([...new Set(sold.map(({ maker }) => maker))]);

	/** The maker whose ships are shown, or null for everyone's. */
	let from = $state<ShipMakerId | null>(null);
	let ships = $derived(sold.filter(({ maker }) => !from || maker === from));

	let chosen = $state<ShipClassId | null>(null);
	let ship = $derived(
		ships.find(({ id }) => id === chosen) ?? ships.find(({ id }) => id !== current) ?? ships[0]
	);

	/** Whether the ship is being compared to a person. */
	let measuring = $state(false);
	let sides = $derived(ship ? measure(SIDE, 160) : null);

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

	const askingPrice = (id: ShipClassId) => Math.round(shipPrice(id) * (1 - discount));

	const degrees = (radians: number) => Math.round((radians * 180) / Math.PI);

	/** A number with the highest among all ships, and what the pilot's own ship has. */
	const row = (label: string, read: (ship: ShipClass) => number, unit?: string) => ({
		label,
		value: read(ship),
		most: Math.max(...every.filter(({ special }) => !port || !special).map(read)),
		was: read(SHIPS[current]),
		unit
	});
	let stats = $derived(
		ship
			? [
					row('Top speed', ({ stats }) => stats.maxSpeed),
					row('Acceleration', ({ stats }) => stats.acceleration),
					row('Turning', ({ stats }) => degrees(stats.turnRate), '°/s'),
					row('Shield', ({ specs }) => specs.shield),
					row('Hull', ({ specs }) => specs.health),
					row('Cargo', ({ specs }) => specs.cargo, ' t'),
					row('Passengers', ({ specs }) => specs.passengers),
					row('Mass', ({ specs }) => specs.mass, ' t'),
					row('Upgrade space', ({ specs }) => specs.upgradeSpace, ' t'),
					row('Guns', ({ specs }) => specs.guns),
					row('Turrets', ({ specs }) => specs.turrets)
				]
			: []
	);

	function step(by: number) {
		const at = ships.indexOf(ship);
		chosen = ships[(at + by + ships.length) % ships.length].id;
	}

	function buy() {
		chosen = ship.id;
		onswap(ship.id);
	}

	/** Esc closes the comparison first, before the game hears it. */
	function onkeydowncapture(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !measuring) return;
		event.preventDefault();
		event.stopPropagation();
		measuring = false;
	}

	function onkeydown(event: KeyboardEvent) {
		if (measuring) return;
		// In the Arena the arrows still fly the ship.
		if (!port || !ships.length || event.ctrlKey || event.altKey || event.metaKey) return;
		if (event.key === 'ArrowLeft') step(-1);
		else if (event.key === 'ArrowRight') step(1);
	}
</script>

<svelte:window {onkeydown} {onkeydowncapture} />

{#if !ship}
	<p class="m-0 px-4 text-orb-muted sm:px-5">
		The yard has no ships for sale today. What it has changes from day to day.
	</p>
{:else}
	{@const maker = SHIP_MAKERS[ship.maker]}
	{@const mine = ship.id === current}
	<div
		class="flex min-h-0 flex-1 flex-col gap-4 px-4 pb-4 max-lg:overflow-y-auto sm:px-5 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[minmax(0,1fr)]"
	>
		<div class="flex min-w-0 flex-col gap-3 lg:min-h-0">
			<ShowStage
				id={ship.id}
				label="The {ship.name}, turning"
				wall={maker.name}
				light={colorOf(ship.maker)}
				length={ship.stats.length}
				height={sides ? { above: sides.top, below: sides.bottom } : undefined}
				draw={(ctx, size, angle, tilt) => preview(ctx, ship, size, angle, 'showroom', tilt)}
				class="h-72 shrink-0 sm:h-96 lg:h-auto lg:min-h-0 lg:flex-1"
			>
				<div class="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-2 p-4">
					<p class="game-kicker m-0 flex items-center gap-2">
						<span class="size-3 shrink-0" style:background={colorOf(ship.maker)} aria-hidden="true"
						></span>
						{maker.name}
					</p>
					<h3 class="game-title">{ship.name}</h3>
					<div class="flex flex-wrap gap-2">
						<span class="game-tag">{classLabel(sizeClassOf(ship))}</span>
						<span class="game-tag">Tier {ship.tier}</span>
						<span class="game-tag">{Math.round(ship.stats.length / METER)} m long</span>
						{#if mine}<span class="game-tag">Your ship</span>{/if}
					</div>
				</div>
				{#if ships.length > 1}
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
			</ShowStage>
			{#if makers.length > 1}
				<div
					class="flex shrink-0 gap-1.5 max-lg:overflow-x-auto max-lg:pb-2 max-lg:*:shrink-0 lg:flex-wrap"
					role="group"
					aria-label="Maker"
				>
					<button
						class="game-btn-secondary game-btn-small"
						aria-pressed={!from}
						onclick={() => (from = null)}>All {sold.length}</button
					>
					{#each makers as id (id)}
						<button
							class="game-btn-secondary game-btn-small"
							aria-pressed={from === id}
							onclick={() => (from = id)}
						>
							<span class="size-2 shrink-0" style:background={colorOf(id)} aria-hidden="true"
							></span>
							{SHIP_MAKERS[id].name}
						</button>
					{/each}
				</div>
			{/if}
			<ShowRail
				items={ships}
				picked={ship.id}
				label={port ? 'Ships for sale' : 'Ships'}
				onpick={({ id }) => (chosen = id)}
				picture={(ctx, option, size) =>
					preview(ctx, option, size, THREE_QUARTER.angle, 'preview', THREE_QUARTER.tilt)}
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
		</div>
		<div class="flex flex-col gap-3 lg:min-h-0">
			<div class="flex flex-col gap-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-2">
				<p class="m-0 text-orb-highlight">{ship.description}</p>
				<h4 class="game-heading">
					{mine ? 'Numbers' : `Next to your ${SHIPS[current].name.toLowerCase()}`}
				</h4>
				<StatBars {stats} />
				{#if ship.specs.cargo}
					<p class="m-0 text-orb-muted">
						Specialty cargo: {CARGO_GROUPS[ship.specs.specialty].name.toLowerCase()}. It holds {(
							ship.specs.cargo * SPECIALTY_ROOM
						).toLocaleString('en-US')} t while there’s nothing else in the hold.
					</p>
				{/if}
				<h4 class="game-heading">{maker.name}</h4>
				<p class="m-0 text-orb-muted">{maker.description}</p>
				{#if port}
					<p class="m-0 text-orb-muted">
						This is a tech {tech} yard, so it sells ships up to tier {tech}. What’s right at its
						level is only in stock some days.
						{#if builds}Yards in this system only sell class {builds}.{/if}
					</p>
				{/if}
			</div>
			<div class="game-rule flex shrink-0 flex-col gap-3">
				{#if mine}
					<p class="m-0 text-orb-muted">This is the ship you’re flying.</p>
				{:else if !port}
					<p class="m-0 text-orb-muted">It replaces your ship and everything on it.</p>
					<button class="game-btn-primary" onclick={buy}>Fly the {ship.name.toLowerCase()}</button>
				{:else}
					{@const cost = swapCost(own, ship.id, discount)}
					{@const blocked = cantBuyShip(port, ship, holdings.licenses, holdings.day)}
					<dl class="deal">
						<dt>Price as fitted</dt>
						<dd>{formatCredits(askingPrice(ship.id))}</dd>
						<dt>For your {SHIPS[current].name.toLowerCase()}</dt>
						<dd>−{formatCredits(tradeInOf(own))}</dd>
						<dt class="self-center text-white">{cost < 0 ? 'They pay you' : 'You pay'}</dt>
						<dd class="text-2xl text-white">{formatCredits(Math.abs(cost))}</dd>
					</dl>
					{#if blocked}
						<p class="m-0 text-(--orb-warning)">{blocked}.</p>
					{:else if cost > holdings.credits}
						<p class="m-0 text-(--orb-warning)">
							That’s {formatCredits(cost - holdings.credits)} more than you have.
						</p>
					{/if}
					<button class="game-btn-primary" disabled={!!blocked} onclick={buy}>
						Buy the {ship.name.toLowerCase()}
					</button>
					<p class="m-0 text-sm text-orb-muted">
						It comes with its own weapons. Yours go with the old ship, which the yard takes in for
						{Math.round(SHOP.tradeIn * 100)}% of what it and everything on it cost.
					</p>
				{/if}
			</div>
		</div>
	</div>
	{#if measuring}
		<HumanHeight name={ship.name} {measure} {print} onclose={() => (measuring = false)} />
	{/if}
{/if}

<style>
	.deal {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: var(--game-gap-xs) var(--game-gap-lg);
		margin: 0;
		color: var(--orb-muted);
	}

	.deal dd {
		margin: 0;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
</style>
