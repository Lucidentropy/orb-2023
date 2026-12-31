<script lang="ts">
	import {
		mountName,
		MOUNTS,
		OUTFITS,
		spaceOf,
		spaceUsed
	} from '$lib/data/orbitalVelocity/outfits';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { refitBill, resaleOf } from '$lib/data/orbitalVelocity/deals';
	import { fitTabOf, type FitTab } from '$lib/data/orbitalVelocity/outfitterTabs';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import {
		comesOff,
		sameSpare,
		spareName,
		spareOn,
		stacked,
		storedAt
	} from '$lib/data/orbitalVelocity/spares';
	import { DAMAGE_TYPES, WEAPONS, withEdition } from '$lib/data/orbitalVelocity/weapons';
	import type {
		MountKind,
		OutfitGroup,
		OutfitId,
		PilotHoldings,
		SavedShip,
		ShipFit,
		Spare,
		SpareChange,
		SystemObject
	} from '$lib/types/orbitalVelocity';
	import OutfitPicture from './OutfitPicture.svelte';
	import {
		cantFit,
		cantRemove,
		compare,
		dropOf,
		fittedWith,
		letterOf,
		mounted,
		namedHardpoints,
		roundsIn,
		slotFor,
		slotsFor,
		SPACE_BLOCKS,
		spaceBlocks,
		spreadApart,
		storesOf,
		without,
		type Carried,
		type Drop,
		type DropPlace,
		type PlacedSpare
	} from './outfitting';
	import ItemRows from './ItemRows.svelte';
	import { effectRows, sideEffects, weaponRows } from './outfitRows';
	import ShipChanges from './ShipChanges.svelte';
	import SpaceMenu, { type SpaceMenuItem } from './SpaceMenu.svelte';
	import Spares from './Spares.svelte';
	import Blocks from './ui/Blocks.svelte';
	import MountIcon from './ui/MountIcon.svelte';
	import SlotTile from './ui/SlotTile.svelte';

	/** The most and least pixels across a marker, and its share of the picture's width. A ship with more than `many` has smaller ones. */
	const MARKER = { usual: 32, small: 24, least: 18, share: 0.1, smallShare: 0.07, many: 20 };
	/** Pixels the pointer moves before it's dragging, and how long a finger is held still for it, in ms. */
	const DRAG = { starts: 6, hold: 350, strays: 10 };
	/** How long to wait for the server to answer a change, and for it to hear of a refit, in ms. */
	const WAIT = { answer: 1500, refit: 400 };
	/** The most hardpoints a menu lists. */
	const MOST_LISTED = 8;
	/** Where the shop has most of what goes on each kind of hardpoint. */
	const SHELVES: Record<MountKind, OutfitGroup> = {
		gun: 'guns',
		turret: 'turrets',
		heavy: 'turrets',
		secondary: 'launchers'
	};
	const BANKS = ['gun', 'turret', 'heavy', 'secondary'] as const;
	const bankName = (mount: MountKind) =>
		mount === 'secondary' ? 'Secondaries' : `${MOUNTS[mount]}s`;

	interface Props {
		/** The part of the ship that's shown, and every part there is. */
		tab: FitTab;
		tabs: FitTab[];
		ship: SavedShip;
		/** Null where everything is free and nothing is stored. */
		port: SystemObject | null;
		holdings: PilotHoldings;
		/** Draws the ship's outline from above in a square canvas, and returns where its hardpoints are, in the same order. Null until it's ready. */
		outline: (ctx: CanvasRenderingContext2D, size: number) => [number, number][] | null;
		/** The hardpoint that's picked, or -1. */
		slot: number;
		/** What's picked in storage, and what's picked inside the ship. */
		spare: PlacedSpare | null;
		inside: OutfitId | null;
		onfit: (fit: ShipFit) => void;
		onspares?: (change: SpareChange) => void;
		/** Goes to the shop, to a kind of equipment if there's one to look for. */
		onshop: (group?: OutfitGroup) => void;
		/** Whether the shop has something today. */
		sells: (id: OutfitId) => boolean;
		/** Shows something in the shop. */
		onlook: (id: OutfitId) => void;
	}

	let {
		tab,
		tabs,
		ship,
		port,
		holdings,
		outline,
		slot = $bindable(),
		spare = $bindable(),
		inside = $bindable(),
		onfit,
		onspares,
		onshop,
		sells,
		onlook
	}: Props = $props();

	/** Where each hardpoint is on the picture of the ship, in shares of its width. */
	let spots = $state.raw<[number, number][]>([]);
	/** Width of the picture of the ship as it's shown. */
	let across = $state(0);
	let menu = $state.raw<{ x: number; y: number; title: string; items: SpaceMenuItem[] } | null>(
		null
	);
	/** The hardpoint that the pointer is on, on the ship or in the list. */
	let over = $state(-1);
	/** What's on the picked hardpoint goes to the next one that's clicked. */
	let moving = $state(false);
	let waiting = $state(false);

	let stores = $derived(!!port && !!onspares);
	let hardpoints = $derived(namedHardpoints(ship.shipClass));
	const belongs = (id: OutfitId) => fitTabOf(tabs, OUTFITS[id]) === tab;
	let outside = $derived(
		hardpoints.filter(({ mount }) => mount !== 'secondary' && tab.mounts.includes(mount))
	);
	/** Secondaries are inside the hull, so they're boxes over the ship and not markers on it. */
	let boxes = $derived(
		hardpoints.filter(({ mount }) => mount === 'secondary' && tab.mounts.includes(mount))
	);
	let equipment = $derived(ship.outfits.filter(belongs));
	let banks = $derived(
		BANKS.filter((mount) => tab.mounts.includes(mount))
			.map((mount) => ({
				mount,
				points: hardpoints.filter((point) => point.mount === mount)
			}))
			.filter(({ points }) => points.length)
	);
	let space = $derived(spaceOf(ship.shipClass, ship));
	let used = $derived(spaceUsed(ship));

	let marker = $derived.by(() => {
		const many = outside.length > MARKER.many;
		const [most, share] = many ? [MARKER.small, MARKER.smallShare] : [MARKER.usual, MARKER.share];
		return Math.round(Math.max(MARKER.least, Math.min(most, across * share)));
	});
	/** Where each marker is, in shares of the picture, with where its hardpoint really is. */
	let markers = $derived.by(() => {
		if (!across || !spots.length) return [];
		const real = outside.map(({ index }): [number, number] => [
			spots[index][0] * across,
			spots[index][1] * across
		]);
		const placed = spreadApart(real, marker + 2, across);
		return outside.map((point, i) => ({ ...point, real: real[i], at: placed[i] }));
	});

	/** The picked spare, for as long as it's still there. */
	let picked = $derived.by(() => {
		if (!spare || !port) return null;
		const { spare: one, from } = spare;
		const there = from === 'hold' ? holdings.spares : storedAt(holdings.storage, port.id);
		return there.some((other) => sameSpare(other, one)) ? spare : null;
	});
	/** Where it goes: the picked hardpoint, or else the first empty one. */
	let target = $derived(picked ? slotFor(ship, picked.spare.id, slot) : -1);
	let cant = $derived(picked ? cantFit(ship, picked.spare, target) : null);

	/** What the details are about: something picked in the gear, on a hardpoint or inside the ship. */
	let shown = $derived.by((): { spare: Spare; where: string; next: ShipFit | null } | null => {
		if (picked) {
			const where = picked.from === 'hold' ? 'In your hold' : 'Stored here';
			return {
				spare: picked.spare,
				where,
				next: cant ? null : fittedWith(ship, picked.spare, target)
			};
		}
		if (inside && ship.outfits.includes(inside))
			return { spare: { id: inside }, where: 'Inside your ship', next: without(ship, inside) };
		const fitted = slot < 0 ? null : spareOn(ship, slot);
		return (
			fitted && {
				spare: fitted,
				where: hardpoints[slot].name,
				next: mounted(ship, slot, null)
			}
		);
	});
	let item = $derived(shown && OUTFITS[shown.spare.id]);
	let weapon = $derived(
		item?.weapon ? withEdition(WEAPONS[item.weapon], shown!.spare.edition) : null
	);
	let replaced = $derived(target < 0 ? null : spareOn(ship, target));
	let changes = $derived(shown?.next ? compare(ship, { ...ship, ...shown.next }) : []);
	let rows = $derived.by(() => {
		if (!item) return [];
		const put = { ...ship, ...shown?.next };
		const old = replaced && OUTFITS[replaced.id].weapon;
		return [
			...(weapon
				? weaponRows(
						weapon,
						ship,
						old
							? { name: spareName(replaced!), weapon: withEdition(WEAPONS[old], replaced!.edition) }
							: null
					)
				: []),
			...effectRows(item, picked ? changes : compare(put, ship))
		];
	});
	let others = $derived(item ? sideEffects(item, changes) : []);
	let after = $derived(picked && shown?.next ? spaceUsed({ ...ship, ...shown.next }) : used);

	let drag = $state.raw<Carried | null>(null);
	let dropAt = $state.raw<DropPlace | null>(null);
	let ghost = $state<HTMLElement>();
	/** What the click right after a drag would press doesn't count. */
	let dropped = false;
	let letGo = () => {};
	$effect(() => () => letGo());

	let drop = $derived(drag && dropAt ? dropOf(ship, holdings, drag, dropAt) : null);
	/** What goes to the next hardpoint that's clicked, or wherever it's dropped. */
	let carried = $derived.by((): Carried | null => {
		if (drag) return drag;
		if (picked) return { kind: 'spare', ...picked };
		return moving && ship.mounts[slot] ? { kind: 'mount', index: slot } : null;
	});
	const works = (made: Drop | null) => !!made?.fit || !!made?.change;
	const takes = (place: DropPlace) => !!carried && works(dropOf(ship, holdings, carried, place));
	/** Lights up what takes the thing that's being moved, and dims the rest while it's dragged. */
	const lit = (place: DropPlace) => [takes(place) ? 'takes' : drag && 'refuses'];
	let ghostOf = $derived.by((): Spare | null => {
		if (!drag) return null;
		if (drag.kind === 'spare') return drag.spare;
		return drag.kind === 'inside' ? { id: drag.id } : spareOn(ship, drag.index);
	});

	let waited: ReturnType<typeof setTimeout> | undefined;
	$effect(() => () => clearTimeout(waited));

	/** Holds off other changes until this one has gone through. */
	function wait(ms: number) {
		waiting = true;
		clearTimeout(waited);
		waited = setTimeout(() => (waiting = false), ms);
	}

	let answered = $derived([ship, holdings.spares, holdings.storage]);
	let asked: unknown[] | null = null;
	$effect(() => {
		if (!asked || asked.every((one, i) => one === answered[i])) return;
		asked = null;
		clearTimeout(waited);
		waiting = false;
	});

	function change(made: SpareChange) {
		if (waiting || !onspares) return;
		asked = answered;
		wait(WAIT.answer);
		onspares(made);
	}

	function refit(fit: ShipFit) {
		if (waiting) return;
		asked = null;
		wait(WAIT.refit);
		onfit(fit);
	}

	function finish(made: Drop | null) {
		if (made?.fit) refit(made.fit);
		else if (made?.change) change(made.change);
	}

	/** Follows the pointer from where it went down on something, and drops that where it lets go. */
	function grab(start: PointerEvent, what: Carried) {
		if (start.button || !start.isPrimary) return;
		letGo();
		const touch = start.pointerType === 'touch';
		let held: ReturnType<typeof setTimeout> | undefined;
		const follow = ({ clientX, clientY }: PointerEvent) => {
			const under = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('[data-drop]')
				?.dataset.drop;
			if (!under) dropAt = null;
			else if (under === 'ship' || under === 'gear') dropAt = { on: under };
			else dropAt = { on: 'slot', index: Number(under) };
			if (ghost) ghost.style.translate = `${clientX}px ${clientY}px`;
		};
		const begin = () => {
			drag = what;
			menu = null;
			requestAnimationFrame(() => drag && follow(start));
		};
		const moved = (event: PointerEvent) => {
			if (event.pointerId !== start.pointerId) return;
			if (!drag) {
				const far = Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY);
				if (touch) return void (far > DRAG.strays && letGo());
				if (far < DRAG.starts) return;
				begin();
			}
			start = event;
			follow(event);
		};
		const done = (event: PointerEvent) => {
			if (event.pointerId !== start.pointerId) return;
			if (!drag) return letGo();
			follow(event);
			const made = event.type === 'pointerup' && dropAt && dropOf(ship, holdings, drag, dropAt);
			cancel();
			if (made) finish(made);
		};
		const cancel = () => {
			if (drag) {
				dropped = true;
				setTimeout(() => (dropped = false));
			}
			letGo();
		};
		const still = (event: TouchEvent) => {
			if (drag && event.cancelable) event.preventDefault();
		};
		letGo = () => {
			drag = dropAt = null;
			clearTimeout(held);
			removeEventListener('pointermove', moved);
			removeEventListener('pointerup', done);
			removeEventListener('pointercancel', done);
			removeEventListener('blur', cancel);
			removeEventListener('touchmove', still);
			letGo = () => {};
		};
		if (touch) held = setTimeout(begin, DRAG.hold);
		addEventListener('pointermove', moved);
		addEventListener('pointerup', done);
		addEventListener('pointercancel', done);
		addEventListener('blur', cancel);
		addEventListener('touchmove', still, { passive: false });
	}

	/** Esc lets go of what's being moved, before the game hears it. */
	function onkeydowncapture(event: KeyboardEvent) {
		if (event.key !== 'Escape' || (!drag && !moving)) return;
		event.preventDefault();
		event.stopPropagation();
		moving = false;
		if (drag) letGo();
	}

	const click = (act: () => void) => () => {
		if (!dropped) act();
	};

	function pickSpare(one: PlacedSpare) {
		const again = picked?.from === one.from && sameSpare(picked.spare, one.spare);
		spare = again ? null : one;
		inside = null;
		moving = false;
		slot = again ? -1 : slotFor(ship, one.spare.id);
	}

	/** Picks a hardpoint, or puts what's picked or being moved on it. */
	function pressSlot(index: number) {
		const made = carried && dropOf(ship, holdings, carried, { on: 'slot', index });
		if (made && works(made)) {
			finish(made);
			slot = index;
			moving = false;
			return;
		}
		const stays = picked && OUTFITS[picked.spare.id].mount === hardpoints[index].mount;
		if (!stays) spare = null;
		slot = index === slot && !inside && !stays && !moving ? -1 : index;
		inside = null;
		moving = false;
	}

	function pickInside(id: OutfitId) {
		inside = id === inside ? null : id;
		spare = null;
		slot = -1;
		moving = false;
	}

	/** What they pay for what a change takes off the ship. */
	const takeOff = (fit: ShipFit) =>
		port ? `Sell for ${formatCredits(-refitBill(holdings.deals, ship, fit).cost)}` : 'Take off';
	const canStore = (id: OutfitId) => stores && comesOff(OUTFITS[id]);

	const listed = (what: Carried, places: number[]): SpaceMenuItem[] =>
		places
			.flatMap((index) => {
				const made = dropOf(ship, holdings, what, { on: 'slot', index });
				return made && works(made) ? [{ label: made.label, action: () => finish(made) }] : [];
			})
			.slice(0, MOST_LISTED);

	const look = (id: OutfitId): SpaceMenuItem[] =>
		sells(id) ? [{ label: 'See it in the shop', action: () => onlook(id) }] : [];

	/** What can be done with something on the ship: on a hardpoint, or inside. */
	function menuFor(id: OutfitId, index?: number): SpaceMenuItem[] {
		const fit = index === undefined ? without(ship, id) : mounted(ship, index, null);
		if (index === undefined && cantRemove(ship, holdings, id)) return look(id);
		const moves =
			index === undefined
				? []
				: listed(
						{ kind: 'mount', index },
						slotsFor(ship, id).map((point) => point.index)
					);
		return [
			...(canStore(id)
				? [
						{
							label: 'Take off and store',
							action: () => change({ do: 'stow', id, index, to: 'port' })
						},
						{
							label: 'Take off to your hold',
							action: () => change({ do: 'stow', id, index, to: 'hold' })
						}
					]
				: []),
			...moves,
			{ label: takeOff(fit), action: () => refit(fit) },
			...look(id)
		];
	}

	const shopLabel = (mount: MountKind) => `Shop for ${bankName(mount).toLowerCase()}`;

	function slotItems(index: number): SpaceMenuItem[] {
		const id = ship.mounts[index];
		if (id) return menuFor(id, index);
		const { mount } = hardpoints[index];
		const gear = (['port', 'hold'] as const).flatMap((from) =>
			!port || !stores
				? []
				: stacked(from === 'hold' ? holdings.spares : storedAt(holdings.storage, port.id)).map(
						(stack) => ({ spare: stack.spare, from })
					)
		);
		const fits = gear.flatMap((one) => {
			if (OUTFITS[one.spare.id].mount !== mount) return [];
			const made = dropOf(ship, holdings, { kind: 'spare', ...one }, { on: 'slot', index });
			if (!made || !works(made)) return [];
			const label = `Fit the ${spareName(one.spare).toLowerCase()} from ${one.from === 'hold' ? 'your hold' : 'storage'}`;
			return [{ label, action: () => finish(made) }];
		});
		return [
			...fits.slice(0, MOST_LISTED),
			{ label: shopLabel(mount), action: () => onshop(SHELVES[mount]) }
		];
	}

	function spareItems(one: PlacedSpare): SpaceMenuItem[] {
		const { id } = one.spare;
		const what: Carried = { kind: 'spare', ...one };
		const onShip = OUTFITS[id].mount ? null : dropOf(ship, holdings, what, { on: 'ship' });
		return [
			...listed(
				what,
				slotsFor(ship, id).map(({ index }) => index)
			),
			...(onShip && works(onShip) ? [{ label: onShip.label, action: () => finish(onShip) }] : []),
			{
				label: one.from === 'hold' ? 'Store it here' : 'To your hold',
				action: () => change({ do: 'move', ...one })
			},
			{
				label: `Sell for ${formatCredits(resaleOf(holdings.deals, one.spare))}`,
				action: () => change({ do: 'sell', ...one })
			},
			...look(id)
		];
	}

	function openMenu(event: MouseEvent, title: string, items: SpaceMenuItem[]) {
		const frame = (event.currentTarget as HTMLElement).closest('.game-frame');
		if (!frame) return;
		event.preventDefault();
		if (!items.length || drag) return;
		letGo();
		const { left, top } = frame.getBoundingClientRect();
		menu = { x: event.clientX - left, y: event.clientY - top, title, items };
	}

	const slotMenu = (event: MouseEvent, index: number) =>
		openMenu(event, mountName(ship, index) ?? hardpoints[index].name, slotItems(index));

	const titleOf = (index: number) =>
		`${hardpoints[index].name}: ${mountName(ship, index) ?? 'empty'}`;

	function picture(canvas: HTMLCanvasElement) {
		const size = across;
		if (!size) return;
		const dpr = window.devicePixelRatio || 1;
		canvas.width = canvas.height = Math.round(size * dpr);
		const ctx = canvas.getContext('2d')!;
		ctx.scale(dpr, dpr);
		let frame = 0;
		const draw = () => {
			const places = outline(ctx, size);
			if (places) spots = places.map(([x, y]) => [x / size, y / size]);
			else frame = requestAnimationFrame(draw);
		};
		draw();
		return () => cancelAnimationFrame(frame);
	}

	/** Puts what's being dragged in front of everything, where the pointer is. */
	function lift(node: HTMLElement) {
		node.showPopover();
	}
</script>

<svelte:window {onkeydowncapture} />

{#snippet actions()}
	{#if picked}
		{@const { spare: one, from } = picked}
		{@const made = dropOf(
			ship,
			holdings,
			{ kind: 'spare', ...picked },
			target < 0 ? { on: 'ship' } : { on: 'slot', index: target }
		)}
		{#if cant}<p class="m-0 text-(--orb-warning)">{cant}.</p>{/if}
		<button
			class="game-btn-primary whitespace-normal!"
			disabled={!!cant || waiting}
			onclick={() => {
				finish(made);
				slot = target;
			}}
		>
			{#if target < 0}
				Fit it
			{:else}
				{replaced ? 'Swap with' : 'Fit to'}
				{hardpoints[target].name.toLowerCase()}
			{/if}
		</button>
		<div class="flex flex-wrap gap-1.5">
			<button
				class="game-btn-secondary game-btn-small"
				title={from === 'hold' ? 'Leave it here for free' : 'Take it along in your hold'}
				disabled={waiting}
				onclick={() => change({ do: 'move', spare: one, from })}
			>
				{from === 'hold' ? 'Store' : 'To hold'}
			</button>
			<button
				class="game-btn-secondary game-btn-small"
				disabled={waiting}
				onclick={() => change({ do: 'sell', spare: one, from })}
			>
				Sell for {formatCredits(resaleOf(holdings.deals, one))}
			</button>
		</div>
	{:else if item}
		{@const { id, mount } = item}
		{@const index = mount ? slot : undefined}
		{@const why = mount ? null : cantRemove(ship, holdings, id)}
		{@const fit = index === undefined ? without(ship, id) : mounted(ship, index, null)}
		{#if why}<p class="m-0 text-(--orb-warning)">{why}.</p>{/if}
		{#if moving}<p class="m-0 text-white">Now pick where it goes.</p>{/if}
		<div class="flex flex-wrap gap-1.5">
			{#if mount && slotsFor(ship, id).length > 1}
				<button
					class="game-btn-secondary game-btn-small"
					aria-pressed={moving}
					onclick={() => (moving = !moving)}
				>
					{moving ? 'Cancel' : 'Move'}
				</button>
			{/if}
			{#if canStore(id)}
				<button
					class="game-btn-secondary game-btn-small"
					title={why ?? 'Take it off and leave it here for free'}
					disabled={!!why || waiting}
					onclick={() => change({ do: 'stow', id, index, to: 'port' })}
				>
					Store
				</button>
				<button
					class="game-btn-secondary game-btn-small"
					title={why ?? 'Take it off and bring it along in your hold'}
					disabled={!!why || waiting}
					onclick={() => change({ do: 'stow', id, index, to: 'hold' })}
				>
					To hold
				</button>
			{/if}
			<button
				class="game-btn-secondary game-btn-small"
				title={why ?? (port ? 'Outfitters give you what you paid for it' : 'Take it off your ship')}
				disabled={!!why || waiting}
				onclick={() => refit(fit)}
			>
				{takeOff(fit)}
			</button>
		</div>
	{/if}
	{#if item && sells(item.id)}
		{@const { id } = item}
		<button class="game-btn-secondary game-btn-small self-start" onclick={() => onlook(id)}>
			See it in the shop
		</button>
	{/if}
{/snippet}

<div
	class="fit gap-4 max-xl:flex max-xl:flex-col xl:grid xl:min-h-0 xl:flex-1 xl:grid-cols-[20rem_minmax(0,1fr)_20rem] xl:grid-rows-[minmax(0,1fr)]"
	class:dragging={drag}
>
	<section
		class="max-xl:contents xl:col-start-2 xl:row-start-1 xl:flex xl:min-h-0 xl:min-w-0 xl:flex-col xl:gap-3 xl:overflow-y-auto"
		aria-label="Your {SHIPS[ship.shipClass].name}"
	>
		<div
			class={[
				'stage relative max-xl:h-88 max-xl:shrink-0 xl:min-h-43 xl:flex-1',
				drag && lit({ on: 'ship' })
			]}
			data-drop="ship"
		>
			<div class="square absolute top-1/2 left-1/2 -translate-1/2" bind:clientWidth={across}>
				<canvas class="size-full" aria-hidden="true" {@attach picture}></canvas>
				<svg class="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
					{#each markers as { index, real, at } (index)}
						{#if Math.hypot(real[0] - at[0], real[1] - at[1]) > marker / 4}
							<line class="lead" x1={at[0]} y1={at[1]} x2={real[0]} y2={real[1]} />
							<circle class="spot" cx={real[0]} cy={real[1]} r="2.5" />
						{/if}
					{/each}
				</svg>
				{#each markers as { index, mount, number, at } (index)}
					<button
						class={[
							'marker',
							marker < 24 && 'tiny',
							index === over && 'over',
							lit({ on: 'slot', index })
						]}
						style:width="{marker}px"
						style:height="{marker}px"
						style:left="{at[0]}px"
						style:top="{at[1]}px"
						data-drop={index}
						aria-pressed={index === slot && !inside}
						aria-label={titleOf(index)}
						onclick={click(() => pressSlot(index))}
						oncontextmenu={(event) => slotMenu(event, index)}
						onpointerdown={(event) => ship.mounts[index] && grab(event, { kind: 'mount', index })}
						onpointerenter={() => (over = index)}
						onpointerleave={() => (over = -1)}
						onfocus={() => (over = index)}
						onblur={() => (over = -1)}
					>
						<MountIcon
							{mount}
							{number}
							empty={!ship.mounts[index]}
							picked={index === slot && !inside}
							class="size-full"
						/>
					</button>
				{/each}
				{#each markers as { index, at } (index)}
					{#if index === over && !drag}
						<span class="name" style:left="{at[0]}px" style:top="{at[1] - marker / 2 - 4}px">
							{titleOf(index)}
						</span>
					{/if}
				{/each}
			</div>
			{#if boxes.length}
				<ul
					class="boxes absolute inset-x-3 top-1/2 m-0 flex -translate-y-1/2 list-none justify-center gap-2 p-0"
					aria-label="Slots over your ship"
				>
					{#each boxes as { index, number } (index)}
						{@const id = ship.mounts[index]}
						{@const stores = id && storesOf(ship, OUTFITS[id])}
						<li class={['m-0 w-22 min-w-0', index === over && 'over', lit({ on: 'slot', index })]}>
							<SlotTile
								key={number}
								shape={stores ? stores.ammo.shape : null}
								tone={stores ? stores.tone : undefined}
								label={mountName(ship, index) ?? 'Empty'}
								data-drop={index}
								aria-pressed={index === slot && !inside}
								aria-label={titleOf(index)}
								onclick={click(() => pressSlot(index))}
								oncontextmenu={(event) => slotMenu(event, index)}
								onpointerdown={(event) => id && grab(event, { kind: 'mount', index })}
								onpointerenter={() => (over = index)}
								onpointerleave={() => (over = -1)}
								onfocus={() => (over = index)}
								onblur={() => (over = -1)}
							/>
						</li>
					{/each}
				</ul>
			{/if}
			<h3 class="game-title game-title-small pointer-events-none absolute top-3 left-4">
				{ship.name || SHIPS[ship.shipClass].name}
			</h3>
			<ul
				class="legend pointer-events-none absolute bottom-2 left-3 m-0 flex list-none flex-col gap-1 p-0 text-sm"
				aria-label="Markers"
			>
				{#each banks.filter(({ mount }) => mount !== 'secondary') as { mount } (mount)}
					<li class="m-0 flex items-center gap-2 text-white">
						<MountIcon {mount} class="size-4" />
						{MOUNTS[mount]}
					</li>
				{/each}
				{#if outside.some(({ index }) => !ship.mounts[index])}
					<li class="m-0 flex items-center gap-2 text-white">
						<MountIcon mount={outside[0].mount} empty class="size-4" />
						Empty
					</li>
				{/if}
			</ul>
		</div>
		{#if port && stores}
			<section
				class={[
					'gear flex min-w-0 shrink-0 flex-col gap-2 max-xl:order-3',
					drag && drag.kind !== 'spare' && lit({ on: 'gear' })
				]}
				data-drop="gear"
				aria-label="Your gear"
			>
				<Spares
					{ship}
					{port}
					{holdings}
					{picked}
					lists={belongs}
					things={tab.things}
					onpick={({ spare, from }) => click(() => pickSpare({ spare, from }))()}
					onshop={() => onshop(tab.shelf)}
					ondown={(event, { spare, from }) => grab(event, { kind: 'spare', spare, from })}
					onmenu={(event, { spare, from }) =>
						openMenu(event, spareName(spare), spareItems({ spare, from }))}
				/>
			</section>
		{/if}
	</section>
	<section
		class="flex flex-col gap-3 max-xl:order-1 xl:col-start-1 xl:row-start-1 xl:min-h-0"
		aria-label="On your ship"
	>
		<div class="flex flex-col gap-3 xl:min-h-0 xl:flex-1 xl:overflow-y-auto xl:pr-2">
			{#each banks as { mount, points } (mount)}
				<div>
					<h3 class="game-heading">
						<MountIcon {mount} class="size-4" />
						{bankName(mount)}
					</h3>
					<ul class="game-stack m-0 list-none" aria-label={bankName(mount)}>
						{#each points as { index, number } (index)}
							{@const id = ship.mounts[index]}
							<li class="m-0">
								<button
									class={[
										'game-tile tile',
										!id && 'none',
										index === over && 'over',
										lit({ on: 'slot', index })
									]}
									data-drop={index}
									aria-pressed={index === slot && !inside}
									aria-label={titleOf(index)}
									onclick={click(() => pressSlot(index))}
									oncontextmenu={(event) => slotMenu(event, index)}
									onpointerdown={(event) => id && grab(event, { kind: 'mount', index })}
									onpointerenter={() => (over = index)}
									onpointerleave={() => (over = -1)}
									onfocus={() => (over = index)}
									onblur={() => (over = -1)}
								>
									<MountIcon {mount} {number} empty={!id} class="size-7" />
									{#if id}
										<OutfitPicture outfit={OUTFITS[id]} {ship} class="size-10" />
										<span class="min-w-0 flex-1 truncate text-white">{mountName(ship, index)}</span>
										<span class="shrink-0 text-sm opacity-80">{letterOf(OUTFITS[id])}</span>
									{:else}
										<span class="flex h-10 min-w-0 flex-1 items-center">
											Empty, takes a {MOUNTS[mount].toLowerCase()}
										</span>
									{/if}
								</button>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
			{#if tab.inside}
				<div class={['equipment', drag?.kind === 'spare' && lit({ on: 'ship' })]} data-drop="ship">
					<h3 class="game-heading">{tab.label}</h3>
					{#if equipment.length}
						<ul class="game-stack m-0 list-none" aria-label={tab.label}>
							{#each equipment as id (id)}
								<li class="m-0">
									<button
										class="game-tile tile"
										aria-pressed={id === inside}
										onclick={click(() => pickInside(id))}
										oncontextmenu={(event) => openMenu(event, OUTFITS[id].name, menuFor(id))}
										onpointerdown={(event) => grab(event, { kind: 'inside', id })}
									>
										<OutfitPicture outfit={OUTFITS[id]} {ship} class="size-10" />
										<span class="min-w-0 flex-1 truncate text-white">{OUTFITS[id].name}</span>
										<span class="shrink-0 text-sm opacity-80">{letterOf(OUTFITS[id])}</span>
									</button>
								</li>
							{/each}
						</ul>
					{:else}
						<p class="m-0 text-sm text-orb-highlight">{tab.none}</p>
					{/if}
				</div>
			{:else if !banks.length}
				<p class="m-0 text-orb-highlight">{tab.none}</p>
			{/if}
		</div>
		<div class="max-w-110 shrink-0">
			<div class="mb-1 flex items-baseline justify-between">
				<span class="game-label">Upgrade space</span>
				<span class="text-white tabular-nums">
					{#if after !== used}<span class="mr-1 text-orb-muted">{used} →</span>
					{/if}{after} of {space} t
				</span>
			</div>
			<Blocks lit={spaceBlocks(after, space)} was={spaceBlocks(used, space)} of={SPACE_BLOCKS} />
		</div>
	</section>
	<section
		class="flex min-w-0 flex-col gap-3 max-xl:order-2 xl:col-start-3 xl:row-start-1 xl:min-h-0"
		aria-label="Details"
	>
		<div
			class="flex min-w-0 flex-col gap-2 xl:min-h-0 xl:flex-1 xl:overflow-x-hidden xl:overflow-y-auto xl:pr-2"
		>
			{#if shown && item}
				<div class="flex items-center gap-3">
					<OutfitPicture outfit={item} {ship} class="game-well size-20" />
					<div class="min-w-0 flex-1">
						<p class="game-label m-0">{shown.where}</p>
						<h3 class="game-title game-title-small wrap-break-word">{spareName(shown.spare)}</h3>
					</div>
				</div>
				<div class="flex flex-wrap gap-2">
					{#if letterOf(item)}<span class="game-tag">Size {letterOf(item)}</span>{/if}
					{#if weapon && !weapon.repairs}
						<span class="game-tag">{DAMAGE_TYPES[weapon.type].name}</span>
					{/if}
					<span class="game-tag">{item.mass} t</span>
				</div>
				{#if !picked && roundsIn(ship, item.id)}
					<p class="m-0 text-white">{roundsIn(ship, item.id)}.</p>
				{/if}
				{#if rows.length}
					<h4 class="game-heading">{weapon ? 'Stats' : 'Effects'}</h4>
					<ItemRows {rows} large />
				{/if}
				{#if others.length}
					<h4 class="game-heading">{picked ? 'Your ship with it' : 'Your ship without it'}</h4>
					<div class="text-sm"><ShipChanges changes={others} /></div>
				{/if}
			{:else if slot >= 0 && !inside}
				{@const { name, mount } = hardpoints[slot]}
				<h3 class="game-title game-title-small">{name}</h3>
				<p class="m-0 text-orb-highlight">
					There’s nothing here.{stores ? ' Pick or drag something onto it from your gear.' : ''}
				</p>
				<button
					class="game-btn-secondary game-btn-small self-start"
					onclick={() => onshop(SHELVES[mount])}
				>
					{shopLabel(mount)}
				</button>
			{:else}
				<p class="m-0 text-orb-highlight">
					{stores
						? 'Drag gear onto your ship and back, or click something to see what it does.'
						: 'Click something on your ship to see what it does, or drag it to another place.'}
				</p>
			{/if}
		</div>
		{#if shown}
			<div class="game-rule flex shrink-0 flex-col gap-2">{@render actions()}</div>
		{/if}
	</section>
</div>
{#if ghostOf}
	<div class="ghost" popover="manual" aria-hidden="true" bind:this={ghost} {@attach lift}>
		<OutfitPicture outfit={OUTFITS[ghostOf.id]} {ship} class="size-20" />
		<span class={['said', drop && !works(drop) && 'wrong']}>
			{drop?.label ?? spareName(ghostOf)}
		</span>
	</div>
{/if}
{#if menu}
	<SpaceMenu {...menu} onclose={() => (menu = null)} />
{/if}

<style>
	.fit {
		-webkit-touch-callout: none;
		user-select: none;
	}

	.dragging,
	.dragging :global(button) {
		cursor: grabbing;
	}

	.stage {
		container-type: size;
	}

	.square {
		width: min(100cqw, 100cqh);
		height: min(100cqw, 100cqh);
	}

	.marker {
		position: absolute;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		translate: -50% -50%;
	}

	.marker:is(.over, :hover, :focus-visible) {
		z-index: 1;
		outline: none;
		filter: brightness(1.25) drop-shadow(0 0 0.375rem white);
	}

	.marker.tiny :global(text) {
		font-size: 20px;
	}

	@container (height < 17rem) {
		.legend {
			display: none;
		}
	}

	.boxes :global(.game-slot) {
		width: 100%;
		height: 5.5rem;
		background: color-mix(in srgb, var(--orb-bg-deep) 92%, transparent);
		touch-action: auto;
	}

	.boxes :global(.game-slot[aria-pressed='true']) {
		background: color-mix(in srgb, var(--orb-highlight) 40%, var(--orb-bg-deep));
	}

	.boxes .over > :global(.game-slot) {
		border-color: white;
	}

	.lead {
		stroke: white;
		stroke-width: 1;
		opacity: 0.7;
	}

	.spot {
		fill: white;
		stroke: black;
	}

	.name {
		position: absolute;
		z-index: 2;
		width: max-content;
		max-width: 16rem;
		padding: 0.125rem 0.5rem;
		border: 1px solid var(--orb-border);
		background: var(--orb-bg-deep);
		color: white;
		font-size: 0.875rem;
		pointer-events: none;
		translate: -50% -100%;
	}

	.tile {
		padding-block: 0.125rem;
	}

	.tile.none {
		border-style: dashed;
	}

	.tile.over:not(:hover) {
		border-color: white;
		background-color: var(--game-lit);
	}

	.takes {
		outline: 2px solid var(--orb-success);
		outline-offset: -2px;
	}

	.marker.takes {
		border-radius: 50%;
		outline-offset: 2px;
	}

	.refuses:is(.marker, .tile, .gear, .boxes li) {
		opacity: 0.35;
	}

	.ghost {
		position: fixed;
		inset: 0 auto auto 0;
		display: flex;
		width: max-content;
		margin: -2.5rem 0 0 -2.5rem;
		flex-direction: column;
		align-items: flex-start;
		overflow: visible;
		border: 0;
		background: none;
		padding: 0;
		color: white;
		pointer-events: none;
	}

	.said {
		max-width: 18rem;
		border: 1px solid var(--orb-border-strong);
		background: var(--orb-bg-deep);
		padding: 0.25rem 0.5rem;
		color: white;
		font-family: var(--font-display);
	}

	.said.wrong {
		border-color: var(--orb-warning);
		color: var(--orb-warning);
	}
</style>
