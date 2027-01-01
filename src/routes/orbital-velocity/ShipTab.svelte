<script lang="ts">
	import { MediaQuery } from 'svelte/reactivity';
	import { COSMETICS, isCosmetic } from '$lib/data/orbitalVelocity/cosmetics';
	import { crewedStats } from '$lib/data/orbitalVelocity/crew';
	import { shipNameOf } from '$lib/data/orbitalVelocity/hangar';
	import { SHIP_MAKERS } from '$lib/data/orbitalVelocity/makers';
	import { outfitIcon } from '$lib/data/orbitalVelocity/outfitIcons';
	import {
		fuelCapacityOf,
		jumpDistanceOf,
		JUMP_FUEL,
		massOf,
		OUTFITS,
		spaceOf,
		spaceUsed,
		toughnessOf
	} from '$lib/data/orbitalVelocity/outfits';
	import { PICTURES } from '$lib/data/orbitalVelocity/pictures';
	import { statsOf } from '$lib/data/orbitalVelocity/pilotSave';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import { sharesEnergy } from '$lib/orbitalVelocity/energy';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import { PART_NAMES, partEffects, SHIP_PARTS, type ShipPart } from '$lib/orbitalVelocity/combat';
	import type { CosmeticId, PilotHoldings, SavedShip, ShipClass } from '$lib/types/orbitalVelocity';
	import type { ShipNow } from './ShipStatus.svelte';
	import Gauges, { type Gauge } from './ui/Gauges.svelte';
	import MakerMark from './ui/MakerMark.svelte';
	import ShowStage from './ui/ShowStage.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';

	interface Props {
		ship: SavedShip;
		holdings: PilotHoldings;
		now: ShipNow;
		/** Whether ships that nobody is playing may hail the pilot. */
		comms: boolean;
		oncomms: (on: boolean) => void;
		onwear: (id: CosmeticId, on: boolean) => void;
		/** Draws a ship as the shipyard does, or straight onto the game's canvas without one. */
		preview: (
			ctx: CanvasRenderingContext2D | null,
			ship: ShipClass,
			size: number,
			angle?: number,
			id?: string,
			tilt?: number
		) => boolean;
	}

	let { ship, holdings, now, comms, oncomms, preview, onwear }: Props = $props();

	/** A part under this share is failing rather than only damaged. */
	const FAILING = 0.4;
	const WHOLE = 0.995;
	const LOW = 0.25;

	let shipClass = $derived(SHIPS[ship.shipClass]);
	let maker = $derived(SHIP_MAKERS[shipClass.maker]);
	let size = $derived(sizeClassOf(shipClass));
	let most = $derived(toughnessOf(ship));
	let stats = $derived(crewedStats(statsOf(ship), holdings.crew, ship.shipClass));
	let effects = $derived(partEffects(now.parts));
	let fuelMost = $derived(fuelCapacityOf(ship));
	const WORN = [
		{ kind: 'paint', name: 'Paint' },
		{ kind: 'exhaust', name: 'Exhaust' }
	] as const;
	let wardrobe = $derived(
		WORN.map((slot) => ({
			...slot,
			owned: holdings.cosmetics.owned.filter((id) => COSMETICS[id].kind === slot.kind),
			worn: holdings.cosmetics.worn.find((id) => COSMETICS[id].kind === slot.kind)
		})).filter(({ owned }) => owned.length)
	);
	let screens = $derived(holdings.cosmetics.owned.filter((id) => COSMETICS[id].kind === 'screen'));
	let equipment = $derived(ship.outfits.map((id) => OUTFITS[id]));

	/** On a phone the flight controls would show through a picture on the game's own canvas. */
	const roomy = new MediaQuery('width >= 64rem');
	const percent = (share: number) => `${Math.round(share * 100)}%`;
	const whole = (value: number) => Math.round(value).toLocaleString('en-US');
	const tone = (own: string, share: number) => `var(${share < LOW ? '--orb-danger' : own})`;

	let condition = $derived<Gauge[]>([
		{
			label: sharesEnergy(shipClass) ? 'Energy' : 'Shield',
			value: Math.round(now.shield),
			most: most.shield,
			tone: tone('--game-shield', now.shield / most.shield)
		},
		{
			label: 'Hull',
			value: Math.round(Math.max(0, now.health)),
			most: most.health,
			tone: tone('--game-hull', now.health / most.health)
		},
		{
			label: 'Jumps',
			value: Math.floor(now.fuel / JUMP_FUEL),
			most: Math.floor(fuelMost / JUMP_FUEL),
			tone: tone('--game-fuel', now.fuel / JUMP_FUEL)
		},
		...(now.power === null
			? []
			: [
					{
						label: 'Power',
						value: Math.round(now.power * 100),
						most: 100,
						unit: '%',
						tone: tone('--game-power', now.power)
					}
				]),
		{
			label: 'Heat',
			value: Math.round(now.heat * 100),
			most: 100,
			unit: '%',
			tone: now.overheated || now.heat > 0.85 ? 'var(--orb-danger)' : 'var(--game-heat)'
		},
		{ label: 'Speed', value: Math.round(now.speed), most: stats.maxSpeed, unit: ' m/s' }
	]);

	let numbers = $derived([
		['Top speed', whole(stats.maxSpeed), 'm/s'],
		['Acceleration', whole(stats.acceleration), 'm/s²'],
		['Turning', whole((stats.turnRate * 180) / Math.PI), '°/s'],
		['Mass', whole(massOf(ship)), 't'],
		['Jumps from', whole(jumpDistanceOf(ship)), 'm'],
		['Free space', whole(spaceOf(ship.shipClass, ship) - spaceUsed(ship)), 't']
	]);

	function dress(id: string, worn?: CosmeticId) {
		if (isCosmetic(id)) onwear(id, true);
		else if (worn) onwear(worn, false);
	}

	/** What a part's damage does to the ship, or null while it's whole. */
	function effectOf(part: ShipPart): string | null {
		if (now.parts[part] >= WHOLE) return null;
		if (part === 'engines') return `Thrust at ${percent(effects.drive)}`;
		if (part === 'steering') return `Turning at ${percent(effects.turn)}`;
		if (part === 'weapons') return `Reloading ${percent(effects.reload - 1)} slower`;
		if (part === 'generator') return `Recharging at ${percent(effects.recharge)}`;
		return now.parts.internals < FAILING
			? 'Radar, scanners, afterburner and jump drive keep cutting out'
			: 'Instruments flicker now and then';
	}
</script>

<div class="grid gap-4 lg:h-full lg:grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_16rem]">
	<div class="flex min-w-0 flex-col gap-3 lg:min-h-0">
		<ShowStage
			id={ship.shipClass}
			label="{shipNameOf(ship)}, turning"
			wall={ship.name ?? shipClass.name}
			light={toHex(maker.drive.color)}
			length={shipClass.stats.length}
			meters={shipClass.meters}
			reach={PICTURES.ships[ship.shipClass]?.stand}
			draw={(ctx, across, angle, tilt) => preview(ctx, shipClass, across, angle, 'showroom', tilt)}
			live={roomy.current
				? (across, angle, tilt) => preview(null, shipClass, across, angle, 'showroom', tilt)
				: null}
			zooms
			class="h-72 shrink-0 lg:h-auto lg:min-h-48 lg:flex-1"
		>
			<div class="pointer-events-none absolute inset-x-0 top-0 p-4">
				<p class="game-kicker m-0 flex items-center gap-2">
					<MakerMark maker={shipClass.maker} />
					{maker.name}
				</p>
				<div class="mt-2 flex flex-wrap gap-1.5">
					{#if ship.name}<span class="game-tag">{shipClass.name}</span>{/if}
					<span class="game-tag">Size {size.letter}</span>
					<span class="game-tag">{size.name}</span>
				</div>
			</div>
		</ShowStage>
		{#if now.breaking}
			<p class="game-error m-0">The ship is breaking up.</p>
		{:else if now.derelict}
			<p class="game-error m-0">
				No power. The hull is gone and the ship is drifting until the power comes back.
			</p>
		{:else if now.stalled > 0}
			<p class="m-0 text-sm text-(--orb-warning)">
				The shield can't recharge for {Math.ceil(now.stalled)} s.
			</p>
		{/if}
		<ul class="parts m-0 grid shrink-0 list-none gap-2 p-0" aria-label="Systems">
			{#each SHIP_PARTS as part (part)}
				{@const health = now.parts[part]}
				{@const effect = effectOf(part)}
				<li
					class={[
						'part game-readout m-0 px-2!',
						health < FAILING
							? 'text-(--orb-danger)'
							: health < WHOLE
								? 'text-(--orb-warning)'
								: 'text-orb-highlight'
					]}
				>
					<span class="flex items-center justify-between gap-1">
						<StatusIcon icon={part} class="size-5" />
						<span
							class={[
								'game-text text-lg leading-none tabular-nums',
								health >= WHOLE && 'text-white'
							]}>{percent(health)}</span
						>
					</span>
					<span class="text-sm leading-tight text-orb-highlight">
						{part === 'generator' ? 'Shield' : PART_NAMES[part]}
					</span>
					{#if effect}<span class="text-sm leading-tight">{effect}</span>{/if}
				</li>
			{/each}
		</ul>
	</div>

	<div class="flex min-w-0 flex-col gap-5 lg:overflow-y-auto lg:pr-1">
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Condition</h3>
			<Gauges gauges={condition} />
		</section>
		{#if wardrobe.length}
			<section class="m-0 flex flex-col gap-3">
				<h3 class="game-heading m-0">Paint and exhaust</h3>
				{#each wardrobe as { kind, name, owned, worn } (kind)}
					<label class="flex flex-col gap-1">
						<span class="game-label">{name}</span>
						<select
							class="game-field w-full"
							value={worn ?? ''}
							onchange={(e) => dress(e.currentTarget.value, worn)}
						>
							<option value="">None</option>
							{#each owned as id (id)}
								<option value={id}>{COSMETICS[id].name}</option>
							{/each}
						</select>
					</label>
				{/each}
			</section>
		{/if}
		{#if screens.length}
			<section class="m-0 flex flex-col gap-3">
				<h3 class="game-heading m-0">Viewscreen</h3>
				{#each screens as id (id)}
					<label class="game-readout flex-row! cursor-pointer items-center justify-between gap-3">
						<span class="text-white">
							{COSMETICS[id].name}
							<span id="{id}-note" class="block text-sm text-orb-subtle">Only you see it</span>
						</span>
						<input
							type="checkbox"
							role="switch"
							class="game-switch shrink-0"
							aria-label={COSMETICS[id].name}
							aria-describedby="{id}-note"
							checked={holdings.cosmetics.worn.includes(id)}
							onchange={(e) => onwear(id, e.currentTarget.checked)}
						/>
					</label>
				{/each}
			</section>
		{/if}
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Comms</h3>
			<label class="game-readout flex-row! cursor-pointer items-center justify-between gap-3">
				<span class="text-white">
					Let ships hail you
					<span id="comms-note" class="block text-sm text-orb-subtle">You can still hail them</span>
				</span>
				<input
					type="checkbox"
					role="switch"
					class="game-switch shrink-0"
					aria-label="Let ships hail you"
					aria-describedby="comms-note"
					checked={comms}
					onchange={(e) => oncomms(e.currentTarget.checked)}
				/>
			</label>
		</section>
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Handling</h3>
			<dl class="m-0 grid grid-cols-2 gap-2">
				{#each numbers as [label, value, unit] (label)}
					<div class="game-readout">
						<dt class="game-label">{label}</dt>
						<dd class="game-text m-0 text-xl leading-none text-white tabular-nums">
							{value}<span class="ml-1 text-sm text-orb-subtle">{unit}</span>
						</dd>
					</div>
				{/each}
			</dl>
		</section>
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Equipment</h3>
			{#if equipment.length}
				<ul class="m-0 flex list-none flex-col gap-1 p-0">
					{#each equipment as outfit, at (at)}
						<li
							class="game-text m-0 flex items-center gap-2.5 text-white"
							title={outfit.description}
						>
							<svg
								viewBox="0 0 24 24"
								fill="currentColor"
								class="size-5 shrink-0 text-orb-highlight"
								aria-hidden="true"
							>
								<path d={outfitIcon(outfit)} fill-rule="evenodd" />
							</svg>
							{outfit.name}
						</li>
					{/each}
				</ul>
			{:else}
				<p class="m-0 text-sm text-orb-muted">Nothing extra is fitted.</p>
			{/if}
		</section>
	</div>
</div>

<style>
	.parts {
		grid-template-columns: repeat(auto-fit, minmax(5.5rem, 1fr));
	}

	.part {
		border-left-color: currentColor;
	}
</style>
