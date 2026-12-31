<script lang="ts">
	import { tick } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { resaleOf } from '$lib/data/orbitalVelocity/deals';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { shipNameOf, whereStored } from '$lib/data/orbitalVelocity/hangar';
	import { OUTFITS, spareMass } from '$lib/data/orbitalVelocity/outfits';
	import { shipPicture } from '$lib/data/orbitalVelocity/pictures';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import {
		MOST_SPARES,
		spareName,
		spareOn,
		stacked,
		storedAt,
		storeName
	} from '$lib/data/orbitalVelocity/spares';
	import { WEAPONS, withEdition } from '$lib/data/orbitalVelocity/weapons';
	import type {
		OutfitId,
		PilotHoldings,
		SavedShip,
		Spare,
		SpareChange,
		SparePlace,
		SystemObject
	} from '$lib/types/orbitalVelocity';
	import ItemRows from './ItemRows.svelte';
	import OutfitPicture from './OutfitPicture.svelte';
	import { compare, dropOf, letterOf, without, type PlacedSpare } from './outfitting';
	import { effectRows, weaponRows } from './outfitRows';
	import type { SpaceMenuItem } from './SpaceMenu.svelte';

	/** The least width of a square and the gap between them, in pixels at the usual font size. */
	const SQUARE = { least: 112, gap: 8 };
	/** How long to wait for the server to answer a change, in ms. */
	const WAIT = 1500;

	interface Props {
		ship: SavedShip;
		port: SystemObject;
		holdings: PilotHoldings;
		onspares: (change: SpareChange) => void;
		/** Goes to where a spare is fitted, with it picked. */
		onship: (spare: PlacedSpare) => void;
		/** Whether the shop has something today. */
		sells: (id: OutfitId) => boolean;
		/** Shows something in the shop. */
		onlook: (id: OutfitId) => void;
		/** Goes to the shipyard, if the port has one. */
		onyard?: () => void;
		onmenu: (event: MouseEvent, title: string, items: SpaceMenuItem[]) => void;
	}

	let { ship, port, holdings, onspares, onship, sells, onlook, onyard, onmenu }: Props = $props();

	interface Thing {
		key: string;
		name: string;
		/** Where it is, in words. */
		where: string;
		here: boolean;
		/** Where a spare can be taken from. Null for ships, and for what's at another port. */
		from: SparePlace | null;
		count: number;
		spare?: Spare;
		ship?: SavedShip;
	}

	const things = (spares: Spare[], at: string, where: string, from: SparePlace | null): Thing[] =>
		stacked(spares).map(({ spare, count }) => ({
			key: `${at}:${spare.id}:${spare.edition ?? ''}`,
			name: spareName(spare),
			where,
			here: !!from,
			from,
			count,
			spare
		}));

	let stored = $derived(storedAt(holdings.storage, port.id));
	let ships = $derived(
		holdings.hangar.map((kept) => {
			const here = kept.port === port.id;
			const place = whereStored(kept);
			const name = `${place.port}, ${place.system}`;
			const thing: Thing = {
				key: kept.id,
				name: shipNameOf(kept.ship),
				where: here ? 'At the shipyard here' : `At ${name}`,
				here,
				from: null,
				count: 1,
				ship: kept.ship
			};
			return { port: kept.port, name, thing };
		})
	);
	let here = $derived([
		...ships.filter(({ thing }) => thing.here).map(({ thing }) => thing),
		...things(stored, 'port', 'Stored here', 'port')
	]);
	let hold = $derived(things(holdings.spares, 'hold', 'In your hold', 'hold'));
	/** What's at each other port. */
	let elsewhere = $derived.by(() => {
		const ports: Record<string, { name: string; list: Thing[] }> = {};
		for (const { port: at, name, thing } of ships)
			if (!thing.here) (ports[at] ??= { name, list: [] }).list.push(thing);
		for (const store of holdings.storage) {
			if (store.port === port.id) continue;
			const name = storeName(store);
			const list = things(store.spares, store.port, `Stored at ${name}`, null);
			(ports[store.port] ??= { name, list: [] }).list.push(...list);
		}
		return Object.entries(ports).map(([id, one]) => ({ id, ...one }));
	});

	let across = $state(0);
	/** Empty squares that fill up the last row of what's stored here. */
	let empty = $derived.by(() => {
		const columns = Math.max(1, Math.floor((across + SQUARE.gap) / (SQUARE.least + SQUARE.gap)));
		return Math.max(1, Math.ceil(here.length / columns)) * columns - here.length;
	});

	let pickedKey = $state<string | null>(null);
	let picked = $derived(
		[...here, ...hold, ...elsewhere.flatMap(({ list }) => list)].find(
			({ key }) => key === pickedKey
		) ?? null
	);
	let item = $derived(picked?.spare ? OUTFITS[picked.spare.id] : null);
	let rows = $derived.by(() => {
		if (!item) return [];
		const { id, mount, weapon } = item;
		const has = ship.outfits.includes(id);
		const before = has ? { ...ship, ...without(ship, id) } : ship;
		const after = has ? ship : { ...ship, outfits: [...ship.outfits, id] };
		return [
			...(weapon
				? weaponRows(withEdition(WEAPONS[weapon], picked?.spare?.edition), ship, null)
				: []),
			...effectRows(item, mount ? [] : compare(before, after))
		];
	});
	/** What's on the picked ship. */
	let fitted = $derived.by(() => {
		const kept = picked?.ship;
		if (!kept) return [];
		return stacked([
			...kept.mounts.flatMap((_, index) => spareOn(kept, index) ?? []),
			...kept.outfits.map((id) => ({ id }))
		]);
	});

	/** Too narrow for the details beside the grid, so they're over it. */
	const narrow = new MediaQuery('width < 48rem');
	let details = $state<HTMLElement>();

	async function pick(key: string) {
		pickedKey = key === pickedKey ? null : key;
		if (!pickedKey || !narrow.current) return;
		await tick();
		details?.scrollIntoView({ block: 'nearest' });
	}

	/** What the pilot had when a change was asked for. Nothing else can be until that's different. */
	let asked = $state.raw<unknown[] | null>(null);
	let waiting = $derived(asked?.[0] === holdings.spares && asked?.[1] === holdings.storage);
	let waited: ReturnType<typeof setTimeout> | undefined;
	$effect(() => () => clearTimeout(waited));

	function change(made: SpareChange) {
		if (waiting) return;
		asked = [holdings.spares, holdings.storage];
		clearTimeout(waited);
		waited = setTimeout(() => (asked = null), WAIT);
		onspares(made);
	}

	function actionsOf({ spare, from, ship: kept, here }: Thing): SpaceMenuItem[] {
		if (kept) return here && onyard ? [{ label: 'Go to the shipyard', action: onyard }] : [];
		if (!spare) return [];
		const look = sells(spare.id)
			? [{ label: 'See it in the shop', action: () => onlook(spare.id) }]
			: [];
		if (!from) return look;
		const drop = dropOf(ship, holdings, { kind: 'spare', spare, from }, { on: 'ship' });
		const fit = drop?.change;
		return [
			...(fit ? [{ label: drop.label, action: () => change(fit) }] : []),
			{ label: 'Show it with your ship', action: () => onship({ spare, from }) },
			{
				label: from === 'hold' ? 'Store it here' : 'To your hold',
				action: () => change({ do: 'move', spare, from })
			},
			{
				label: `Sell for ${formatCredits(resaleOf(holdings.deals, spare))}`,
				action: () => change({ do: 'sell', spare, from })
			},
			...look
		];
	}
</script>

{#snippet cell(thing: Thing)}
	{@const { key, name, count, spare, ship: kept } = thing}
	{@const letter = spare ? letterOf(OUTFITS[spare.id]) : ''}
	<li class="m-0">
		<button
			class={['game-tile game-card square', !thing.here && 'away']}
			aria-pressed={key === picked?.key}
			title={name}
			onclick={() => pick(key)}
			oncontextmenu={(event) => onmenu(event, name, actionsOf(thing))}
		>
			<span class="picture">
				{#if kept}
					<img
						class="size-full object-contain"
						src={shipPicture(kept.shipClass)}
						alt=""
						loading="lazy"
						draggable="false"
					/>
				{:else if spare}
					<OutfitPicture outfit={OUTFITS[spare.id]} {ship} class="size-full" />
				{/if}
			</span>
			<span class="line-clamp-2 text-sm leading-tight text-white">{name}</span>
			{#if kept}
				<span class="mark left-2">Ship</span>
			{:else if letter}
				<span class="mark left-2" title="Size {letter}">{letter}</span>
			{/if}
			{#if count > 1}<span class="mark right-2 text-white">× {count}</span>{/if}
		</button>
	</li>
{/snippet}

<div
	class="gap-4 max-md:flex max-md:flex-col md:grid md:grid-cols-[minmax(0,1fr)_18rem] xl:min-h-0 xl:flex-1 xl:grid-cols-[minmax(0,1fr)_22rem] xl:grid-rows-[minmax(0,1fr)]"
>
	<div class="flex min-w-0 flex-col gap-5 xl:min-h-0 xl:overflow-y-auto xl:pr-2">
		<section class="m-0 flex flex-col gap-3" aria-label="Stored here">
			<div class="flex items-center gap-4">
				<h3 class="game-heading m-0! flex-1">Stored here</h3>
				<span class="shrink-0 text-sm text-orb-muted tabular-nums">
					Equipment: {stored.length} of {MOST_SPARES}
				</span>
			</div>
			{#if !here.length}
				<p class="m-0 text-orb-highlight">
					Nothing here yet. Buy something to storage, or take something off your ship. It’s free.
				</p>
			{/if}
			<ul class="bay" bind:clientWidth={across}>
				{#each here as thing (thing.key)}{@render cell(thing)}{/each}
				{#each { length: empty }, at (at)}
					<li class="square m-0 border border-dashed border-border-faint" aria-hidden="true"></li>
				{/each}
			</ul>
		</section>
		{#if hold.length}
			<section class="m-0 flex flex-col gap-3" aria-label="In your hold">
				<h3 class="game-heading m-0!">In your hold</h3>
				<ul class="bay">
					{#each hold as thing (thing.key)}{@render cell(thing)}{/each}
				</ul>
			</section>
		{/if}
		<section class="m-0 flex flex-col gap-3" aria-label="Stored elsewhere">
			<h3 class="game-heading m-0!">Stored elsewhere</h3>
			{#each elsewhere as { id, name, list } (id)}
				<div class="flex flex-col gap-1.5">
					<h4 class="game-label m-0">{name}</h4>
					<ul class="bay">
						{#each list as thing (thing.key)}{@render cell(thing)}{/each}
					</ul>
				</div>
			{:else}
				<p class="m-0 text-orb-muted">You have nothing at other ports.</p>
			{/each}
		</section>
	</div>
	<section
		class={[
			'flex min-w-0 flex-col gap-3 max-md:-order-1 md:max-xl:sticky md:max-xl:top-0 md:max-xl:self-start xl:min-h-0',
			!picked && 'max-md:hidden'
		]}
		aria-label="Details"
		bind:this={details}
	>
		{#if picked}
			<div class="flex min-h-0 flex-col gap-2 overflow-x-hidden overflow-y-auto xl:flex-1 xl:pr-2">
				<div class="flex items-center gap-3">
					{#if picked.ship}
						<span class="game-well size-20 shrink-0">
							<img
								class="size-full object-contain"
								src={shipPicture(picked.ship.shipClass)}
								alt=""
							/>
						</span>
					{:else if item}
						<OutfitPicture outfit={item} {ship} class="game-well size-20" />
					{/if}
					<div class="min-w-0 flex-1">
						<p class="game-label m-0">{picked.where}</p>
						<h3 class="game-title game-title-small wrap-break-word">{picked.name}</h3>
					</div>
				</div>
				{#if picked.ship}
					{@const { name } = SHIPS[picked.ship.shipClass]}
					{#if picked.name !== name}<p class="m-0 text-white">{name}</p>{/if}
					<h4 class="game-heading">On it</h4>
					<ul class="m-0 flex list-none flex-col gap-1 p-0 text-orb-highlight">
						{#each fitted as { spare, count } (`${spare.id}:${spare.edition ?? ''}`)}
							<li class="m-0">{spareName(spare)}{count > 1 ? ` × ${count}` : ''}</li>
						{:else}
							<li class="m-0">Nothing</li>
						{/each}
					</ul>
				{:else if item && picked.spare}
					<div class="flex flex-wrap gap-2">
						{#if letterOf(item)}<span class="game-tag">Size {letterOf(item)}</span>{/if}
						<span class="game-tag">{spareMass(picked.spare)} t</span>
						{#if picked.count > 1}<span class="game-tag">{picked.count} of these</span>{/if}
					</div>
					<p class="m-0 text-orb-highlight">{item.description}</p>
					{#if rows.length}
						<h4 class="game-heading">{item.weapon ? 'Stats' : 'Effects'}</h4>
						<ItemRows {rows} large />
					{/if}
				{/if}
			</div>
			<div class="game-rule flex shrink-0 flex-col gap-2">
				{#if picked.ship}
					{#if picked.here && onyard}
						<button class="game-btn-primary" onclick={onyard}>Go to the shipyard</button>
						<p class="m-0 text-sm text-orb-muted">You can fly it or sell it there.</p>
					{:else}
						<p class="m-0 text-orb-muted">Land there to fly it or sell it.</p>
					{/if}
				{:else if picked.spare && picked.from}
					{@const { spare, from } = picked}
					<button class="game-btn-primary" onclick={() => onship({ spare, from })}>
						Fit to ship
					</button>
					<div class="flex flex-wrap gap-1.5">
						<button
							class="game-btn-secondary game-btn-small"
							title={from === 'hold' ? 'Leave it here for free' : 'Take it along in your hold'}
							disabled={waiting}
							onclick={() => change({ do: 'move', spare, from })}
						>
							{from === 'hold' ? 'Store' : 'To hold'}
						</button>
						<button
							class="game-btn-secondary game-btn-small"
							disabled={waiting}
							onclick={() => change({ do: 'sell', spare, from })}
						>
							Sell for {formatCredits(resaleOf(holdings.deals, spare))}
						</button>
					</div>
				{:else}
					<p class="m-0 text-orb-muted">Land there to use it.</p>
				{/if}
				{#if item && sells(item.id)}
					{@const { id } = item}
					<button class="game-btn-secondary game-btn-small self-start" onclick={() => onlook(id)}>
						See it in the shop
					</button>
				{/if}
			</div>
		{:else}
			<p class="m-0 text-orb-highlight">
				Click something to see what it is, or right-click it for what you can do with it.
			</p>
		{/if}
	</section>
</div>

<style>
	.bay {
		display: grid;
		margin: 0;
		padding: 0;
		grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
		gap: 0.5rem;
		list-style: none;
	}

	.square {
		position: relative;
		min-height: 8.5rem;
	}

	.picture {
		display: block;
		width: 100%;
		height: 5rem;
		margin-top: 0.75rem;
	}

	.mark {
		position: absolute;
		top: 0.25rem;
		font-size: 0.875rem;
		line-height: 1.25rem;
	}

	.away:not([aria-pressed='true'], :hover, :focus-visible) {
		filter: grayscale(1);
		opacity: 0.55;
	}
</style>
