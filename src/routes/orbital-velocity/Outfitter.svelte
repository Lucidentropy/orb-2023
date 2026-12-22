<script lang="ts">
	import {
		canCarry,
		hardpointsOf,
		MOUNTS,
		mountName,
		jumpDistanceOf,
		massOf,
		passengerRoomOf,
		OUTFIT_GROUPS,
		WEAPON_GROUPS,
		OUTFITS,
		spaceOf,
		spaceUsed,
		toughnessOf
	} from '$lib/data/orbitalVelocity/outfits';
	import Meter from './ui/Meter.svelte';
	import PrevNext from './ui/PrevNext.svelte';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { passengersAboard } from '$lib/data/orbitalVelocity/missions';
	import { discountAt } from '$lib/data/orbitalVelocity/law';
	import { cantBuyOutfit, outfitTech, techOf } from '$lib/data/orbitalVelocity/prices';
	import type {
		Outfit,
		OutfitGroup,
		PilotHoldings,
		SavedShip,
		ShipFit,
		SystemObject
	} from '$lib/types/orbitalVelocity';

	const SIZE = 260;

	interface Props {
		ship: SavedShip;
		/** The port, whose tech level decides what's for sale. Null where everything is there for free. */
		port: SystemObject | null;
		holdings: PilotHoldings;
		/** Draws the ship from above in a square canvas, and returns where its hardpoints are, in the same order. */
		diagram: (ctx: CanvasRenderingContext2D, size: number) => [number, number][];
		onfit: (fit: ShipFit) => void;
	}

	let { ship, port, holdings, diagram, onfit }: Props = $props();

	let tech = $derived(port ? techOf(port) : Infinity);
	let discount = $derived(port ? discountAt(port, holdings.standing) : 0);
	let takeOff = $derived(port ? 'Sell' : 'Take off');
	const priceOf = (outfit: Outfit) => Math.round(outfit.price * (1 - discount));
	/** What the port sells of a group, and whatever of it is on the ship, which it buys back. */
	const stocked = (group: string) =>
		Object.values(OUTFITS).filter(
			(outfit) =>
				outfit.group === group &&
				(outfitTech(outfit) <= tech ||
					ship.outfits.includes(outfit.id) ||
					ship.mounts.includes(outfit.id))
		);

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
		const unsold = port && cantBuyOutfit(port, outfit, holdings.licenses, holdings.day);
		if (unsold) return unsold;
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

	/** Why an outfit can't come off, or null if it can. */
	function needed({ id }: Outfit): string | null {
		const without = { ...ship, outfits: ship.outfits.filter((other) => other !== id) };
		const over = spaceUsed(without) - spaceOf(ship.shipClass, without);
		if (over > 0) return `Take off ${over} t of other upgrades first`;
		const using = Math.min(passengersAboard(holdings), passengerRoomOf(ship));
		return passengerRoomOf(without) < using ? 'Passengers are using it' : null;
	}

	function mount(index: number, outfit: Outfit | null) {
		const mounts = ship.mounts.map((old, i) => (i === index ? (outfit?.id ?? null) : old));
		// A weapon that's swapped out takes whatever was special about it along.
		const editions = ship.editions?.map((old, i) => (i === index ? null : old));
		onfit({ mounts, outfits: ship.outfits, editions });
	}

	function toggle({ id }: Outfit) {
		const outfits = ship.outfits.includes(id)
			? ship.outfits.filter((other) => other !== id)
			: [...ship.outfits, id];
		onfit({ mounts: ship.mounts, outfits, editions: ship.editions });
	}
</script>

<div class="grid gap-4 md:grid-cols-[17rem_1fr]">
	<div class="flex flex-col gap-3">
		<div class="game-well relative mx-auto size-[260px] shrink-0">
			<canvas class="size-full" aria-hidden="true" {@attach picture}></canvas>
			{#each hardpoints as { index, name } (index)}
				{#if spots[index]}
					<button
						class={['game-pin absolute -translate-1/2', !ship.mounts[index] && 'game-pin-empty']}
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
							{mountName(ship, index) ?? 'Empty'}
						</span>
					</button>
					{#if fitted}
						<button
							class="game-btn-secondary game-btn-icon"
							aria-label="{takeOff} the {OUTFITS[fitted].name.toLowerCase()} from {name.toLowerCase()}"
							title={port ? `Sell for ${formatCredits(OUTFITS[fitted].price)}` : 'Take off'}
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
				Passengers {passengerRoomOf(ship)} · Shield {toughness.shield} · Hull {toughness.health} · Mass {massOf(ship)} t · Jumps from
				{jumpDistanceOf(ship).toLocaleString('en-US')} out
			</p>
			{#if port}
				<p class="mt-2 mb-0 text-orb-muted">
					You have <span class="text-white tabular-nums">{formatCredits(holdings.credits)}</span>.
					This is a tech {tech} outfitter. Anything you take off sells for what it costs, and a
					weapon fitted over another sells the old one.
				</p>
			{/if}
		</div>
		{#each Object.entries(OUTFIT_GROUPS) as [group, title], at (group)}
			{#if at === 0 || WEAPON_GROUPS.includes(group as OutfitGroup) !== WEAPON_GROUPS.includes(Object.keys(OUTFIT_GROUPS)[at - 1] as OutfitGroup)}
				<h2 class="game-title game-title-small m-0 mt-2">
					{WEAPON_GROUPS.includes(group as OutfitGroup) ? 'Weapons' : 'Ship systems'}
				</h2>
			{/if}
			<h3 class="game-heading m-0">{title}</h3>
			{#if !stocked(group).length}
				<p class="m-0 text-orb-muted">Nothing in stock here.</p>
			{/if}
			<ul class="m-0 flex list-none flex-col gap-2 p-0" aria-label={title}>
				{#each stocked(group) as outfit (outfit.id)}
					{@const fitted = !outfit.mount && ship.outfits.includes(outfit.id)}
					{@const blocked = fitted ? needed(outfit) : problem(outfit)}
					<li
						class={[
							'game-item m-0 flex flex-wrap items-center gap-x-3 gap-y-2',
							fitted && 'game-item-on'
						]}
					>
						<div class="min-w-0 flex-1 basis-56">
							<div class="text-lg leading-tight text-white">
								{outfit.name}
								<span class="game-label ml-1">
									{outfit.mount ? `${MOUNTS[outfit.mount]} · ` : ''}{outfit.mass} t{port
										? ` · ${formatCredits(priceOf(outfit))}`
										: ''}
								</span>
							</div>
							<div class="text-orb-highlight">{outfit.description}</div>
							{#if blocked}<div class="text-orb-muted">{blocked}</div>{/if}
						</div>
						<button
							class="game-btn-secondary"
							disabled={!!blocked}
							aria-label="{fitted ? takeOff : port ? 'Buy and fit' : 'Fit'} the {outfit.name.toLowerCase()}"
							onclick={() => (outfit.mount ? mount(placeFor(outfit), outfit) : toggle(outfit))}
						>
							{#if fitted}
								{takeOff}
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
