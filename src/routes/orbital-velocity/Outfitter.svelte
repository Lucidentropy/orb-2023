<script lang="ts">
	import {
		canCarry,
		hardpointsOf,
		MOUNTS,
		jumpDistanceOf,
		massOf,
		OUTFIT_GROUPS,
		WEAPON_GROUPS,
		OUTFITS,
		spaceUsed,
		toughnessOf
	} from '$lib/data/orbitalVelocity/outfits';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import Meter from './ui/Meter.svelte';
	import PrevNext from './ui/PrevNext.svelte';
	import type { Outfit, OutfitGroup, SavedShip, ShipFit } from '$lib/types/orbitalVelocity';

	const SIZE = 260;

	interface Props {
		ship: SavedShip;
		/** Draws the ship from above in a square canvas, and returns where its hardpoints are, in the same order. */
		diagram: (ctx: CanvasRenderingContext2D, size: number) => [number, number][];
		onfit: (fit: ShipFit) => void;
	}

	let { ship, diagram, onfit }: Props = $props();

	let spots = $state.raw<[number, number][]>([]);
	/** The hardpoint that's picked. */
	let slot = $state(0);

	let shipClass = $derived(SHIPS[ship.shipClass]);
	let hardpoints = $derived(
		hardpointsOf(ship.shipClass).map(({ mount }, index, all) => ({
			index,
			mount,
			name: `${MOUNTS[mount]} ${all.slice(0, index + 1).filter((other) => other.mount === mount).length}`
		}))
	);
	let space = $derived(shipClass.specs.upgradeSpace);
	let used = $derived(spaceUsed(ship));
	let toughness = $derived(toughnessOf(ship));

	function picture(canvas: HTMLCanvasElement) {
		void ship;
		const dpr = window.devicePixelRatio || 1;
		canvas.width = canvas.height = Math.round(SIZE * dpr);
		const ctx = canvas.getContext('2d')!;
		ctx.scale(dpr, dpr);
		spots = diagram(ctx, SIZE);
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
		if (!canCarry(ship.shipClass, outfit)) return 'Only fits large ships';
		let freed = 0;
		if (outfit.mount) {
			const place = placeFor(outfit);
			if (place < 0) return `No room for a ${MOUNTS[outfit.mount].toLowerCase()} on this ship`;
			const old = ship.mounts[place];
			if (old === outfit.id) return `Already on ${hardpoints[place].name.toLowerCase()}`;
			if (old) freed = OUTFITS[old].mass;
		}
		return used - freed + outfit.mass <= space ? null : `Needs ${outfit.mass} t of space`;
	}

	function mount(index: number, outfit: Outfit | null) {
		const mounts = ship.mounts.map((old, i) => (i === index ? (outfit?.id ?? null) : old));
		onfit({ mounts, outfits: ship.outfits });
	}

	function toggle({ id }: Outfit) {
		const outfits = ship.outfits.includes(id)
			? ship.outfits.filter((other) => other !== id)
			: [...ship.outfits, id];
		onfit({ mounts: ship.mounts, outfits });
	}
</script>

<div class="grid gap-4 md:grid-cols-[17rem_1fr]">
	<div class="flex flex-col gap-3">
		<div class="game-well relative mx-auto size-[260px] shrink-0">
			<canvas class="size-full" aria-hidden="true" {@attach picture}></canvas>
			{#each hardpoints as { index, name } (index)}
				{#if spots[index]}
					<button
						class={[
							'absolute flex size-6 -translate-1/2 items-center justify-center rounded-none border p-0 text-xs',
							index === slot
								? 'border-white bg-orb-highlight text-black'
								: ship.mounts[index]
									? 'border-orb-highlight bg-black/70 text-white'
									: 'border-dashed border-orb-highlight bg-black/40 text-orb-highlight'
						]}
						style:left="{spots[index][0]}px"
						style:top="{spots[index][1]}px"
						aria-pressed={index === slot}
						aria-label={name}
						onclick={() => (slot = index)}>{index + 1}</button
					>
				{/if}
			{/each}
		</div>
		{#if hardpoints.length > 1}
			<PrevNext
				index={slot}
				count={hardpoints.length}
				noun="hardpoint"
				onpick={(at) => (slot = at)}
			/>
		{/if}
		<ul class="m-0 flex list-none flex-col gap-1.5 p-0" aria-label="Hardpoints">
			{#each hardpoints as { index, name } (index)}
				{@const fitted = ship.mounts[index]}
				<li class="m-0 flex gap-1.5">
					<button class="game-tile" aria-pressed={index === slot} onclick={() => (slot = index)}>
						<span class="w-4 text-orb-muted">{index + 1}</span>
						<span class="flex-1">{name}</span>
						<span class={fitted ? 'text-white' : 'text-orb-muted'}>
							{fitted ? OUTFITS[fitted].name : 'Empty'}
						</span>
					</button>
					{#if fitted}
						<button
							class="game-btn-secondary game-btn-icon"
							aria-label="Remove the {OUTFITS[fitted].name.toLowerCase()} from {name.toLowerCase()}"
							onclick={() => mount(index, null)}>×</button
						>
					{/if}
				</li>
			{/each}
		</ul>
	</div>
	<div class="flex flex-col gap-3">
		<div>
			<div class="mb-1 flex items-baseline justify-between">
				<span class="game-label">Upgrade space</span>
				<span class="text-white tabular-nums">{used} of {space} t</span>
			</div>
			<Meter value={used} most={space} />
			<p class="mt-2 mb-0 text-orb-muted">
				Shield {toughness.shield} · Hull {toughness.health} · Mass {massOf(ship)} t · Jumps from
				{jumpDistanceOf(ship).toLocaleString('en-US')} out
			</p>
		</div>
		{#each Object.entries(OUTFIT_GROUPS) as [group, title], at (group)}
			{#if at === 0 || WEAPON_GROUPS.includes(group as OutfitGroup) !== WEAPON_GROUPS.includes(Object.keys(OUTFIT_GROUPS)[at - 1] as OutfitGroup)}
				<h2 class="game-title game-title-small m-0 mt-2">
					{WEAPON_GROUPS.includes(group as OutfitGroup) ? 'Weapons' : 'Ship systems'}
				</h2>
			{/if}
			<h3 class="game-heading m-0">{title}</h3>
			<ul class="m-0 flex list-none flex-col gap-2 p-0" aria-label={title}>
				{#each Object.values(OUTFITS).filter((outfit) => outfit.group === group) as outfit (outfit.id)}
					{@const fitted = !outfit.mount && ship.outfits.includes(outfit.id)}
					{@const blocked = fitted ? null : problem(outfit)}
					<li
						class={[
							'outfit m-0 flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2',
							fitted && 'fitted'
						]}
					>
						<div class="min-w-0 flex-1 basis-56">
							<div class="text-lg leading-tight text-white">
								{outfit.name}
								<span class="game-label ml-1">
									{outfit.mount ? `${MOUNTS[outfit.mount]} · ` : ''}{outfit.mass} t
								</span>
							</div>
							<div class="text-orb-highlight">{outfit.description}</div>
							{#if blocked}<div class="text-orb-muted">{blocked}</div>{/if}
						</div>
						<button
							class="game-btn-secondary"
							disabled={!!blocked}
							aria-label="{fitted ? 'Remove' : 'Fit'} the {outfit.name.toLowerCase()}"
							onclick={() => (outfit.mount ? mount(placeFor(outfit), outfit) : toggle(outfit))}
						>
							{#if fitted}
								Remove
							{:else if outfit.mount && !blocked}
								Fit to {hardpoints[placeFor(outfit)].name.toLowerCase()}
							{:else}
								Fit
							{/if}
						</button>
					</li>
				{/each}
			</ul>
		{/each}
	</div>
</div>

<style>
	.outfit {
		border: 1px solid var(--orb-border-faint);
		border-left: 2px solid var(--orb-border);
		background: rgb(0 0 0 / 0.4);
	}

	.outfit.fitted {
		border-left-color: var(--orb-highlight);
		background: var(--game-lit);
	}
</style>
