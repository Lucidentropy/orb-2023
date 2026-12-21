<script lang="ts">
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { SHIP_MAKERS } from '$lib/data/orbitalVelocity/makers';
	import type { ShipClass, ShipClassId } from '$lib/types/orbitalVelocity';
	import PrevNext from './ui/PrevNext.svelte';
	import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import EntryDetails from './ui/EntryDetails.svelte';
	import StatBars from './ui/StatBars.svelte';

	/** Sizes of the pictures, in pixels. */
	const TILE = 56;
	const LARGE = 160;

	interface Props {
		current: ShipClassId;
		/** Draws a ship in the middle of a square canvas `size` CSS pixels wide. */
		preview: (ctx: CanvasRenderingContext2D, ship: ShipClass, size: number) => void;
		onswap: (id: ShipClassId) => void;
	}

	let { current, preview, onswap }: Props = $props();

	const ships = Object.values(SHIPS).filter(({ special }) => !special);

	let picked = $derived<ShipClassId>(current);
	let ship = $derived(SHIPS[picked]);

	const degrees = (radians: number) => Math.round((radians * 180) / Math.PI);

	/** A number with the highest among all ships, and what the pilot's own ship has. */
	const row = (label: string, read: (ship: ShipClass) => number, unit?: string) => ({
		label,
		value: read(ship),
		most: Math.max(...ships.map(read)),
		was: read(SHIPS[current]),
		unit
	});
	let stats = $derived([
		row('Top speed', ({ stats }) => stats.maxSpeed),
		row('Acceleration', ({ stats }) => stats.acceleration),
		row('Turning', ({ stats }) => degrees(stats.turnRate), '°/s'),
		row('Shield', ({ specs }) => specs.shield),
		row('Hull', ({ specs }) => specs.health),
		row('Cargo', ({ specs }) => specs.cargo, ' t'),
		row('Mass', ({ specs }) => specs.mass, ' t'),
		row('Upgrade space', ({ specs }) => specs.upgradeSpace, ' t'),
		row('Guns', ({ specs }) => specs.guns),
		row('Turrets', ({ specs }) => specs.turrets)
	]);

	function picture(ship: ShipClass, size: number) {
		return (canvas: HTMLCanvasElement) => {
			const dpr = window.devicePixelRatio || 1;
			canvas.width = canvas.height = Math.round(size * dpr);
			const ctx = canvas.getContext('2d')!;
			ctx.scale(dpr, dpr);
			preview(ctx, ship, size);
		};
	}
</script>

<div class="grid gap-4 md:grid-cols-[17rem_1fr]">
	<ul
		class="m-0 flex list-none flex-col gap-1.5 p-0 max-md:max-h-56 max-md:overflow-y-auto"
		aria-label="Ships"
	>
		{#each ships as option (option.id)}
			<li class="m-0">
				<button
					class="game-tile"
					aria-pressed={option.id === picked}
					onclick={() => (picked = option.id)}
				>
					<canvas class="size-14 shrink-0" aria-hidden="true" {@attach picture(option, TILE)}
					></canvas>
					<span class="min-w-0">
						<span class="game-text block text-lg leading-tight text-white">{option.name}</span>
						<span class="text-sm text-orb-muted">
							{option.id === current ? 'Your ship' : `Tier ${option.tier}`} · {sizeClassOf(option)
								.name}
						</span>
					</span>
				</button>
			</li>
		{/each}
	</ul>
	<div class="flex flex-col gap-3 md:sticky md:top-0 md:self-start">
		<PrevNext
			index={ships.findIndex(({ id }) => id === picked)}
			count={ships.length}
			noun="ship"
			onpick={(at) => (picked = ships[at].id)}
		/>
		<div class="flex items-center gap-4 max-sm:flex-col">
			{#key picked}
				<canvas class="game-well size-40 shrink-0" aria-hidden="true" {@attach picture(ship, LARGE)}
				></canvas>
			{/key}
			<div class="flex flex-col items-start gap-2">
				<EntryDetails
					name={ship.name}
					tags={[{ label: sizeClassOf(ship).name }, { label: `Tier ${ship.tier}` }]}
					description={ship.description}
					note="Built by {SHIP_MAKERS[ship.maker].name}. {SHIP_MAKERS[ship.maker].description}"
				/>
				{#if picked === current}
					<p class="m-0 text-orb-muted">This is the ship you're flying.</p>
				{:else}
					<button class="game-btn-primary" onclick={() => onswap(picked)}>
						Swap to the {ship.name.toLowerCase()}
					</button>
				{/if}
			</div>
		</div>
		<StatBars {stats} />
		{#if picked !== current}
			<p class="m-0 text-orb-muted">
				The white marks show your {SHIPS[current].name.toLowerCase()}. A new ship comes with its own
				weapons, and yours stay behind.
			</p>
		{/if}
	</div>
</div>
