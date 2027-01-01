<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import {
		canCarry,
		mountMass,
		MOUNTS,
		mountName,
		OUTFIT_GROUPS,
		OUTFITS,
		spaceOf,
		spaceUsed
	} from '$lib/data/orbitalVelocity/outfits';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { lessDiscount, refitBill } from '$lib/data/orbitalVelocity/deals';
	import { discountAt } from '$lib/data/orbitalVelocity/law';
	import { outfitIcon } from '$lib/data/orbitalVelocity/outfitIcons';
	import { weaponPicture } from '$lib/data/orbitalVelocity/pictures';
	import {
		fitTabOf,
		fitTabsFor,
		type OutfitterTabId
	} from '$lib/data/orbitalVelocity/outfitterTabs';
	import { comesOff, MOST_SPARES, storedAt } from '$lib/data/orbitalVelocity/spares';
	import {
		cantBuyOutfit,
		LICENSES,
		outfitLicense,
		outfitTech,
		sellsOutfit,
		SHOP
	} from '$lib/data/orbitalVelocity/prices';
	import { SIZE_CLASSES, sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { outfitClass } from '$lib/data/orbitalVelocity/systemClasses';
	import { DAMAGE_TYPES, WEAPONS, withEdition } from '$lib/data/orbitalVelocity/weapons';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import type {
		Outfit,
		OutfitGroup,
		OutfitId,
		PilotHoldings,
		SavedShip,
		ShipFit,
		SpareChange,
		SystemObject,
		Weapon
	} from '$lib/types/orbitalVelocity';
	import { keyProse } from './controls.svelte';
	import CodexRange from './CodexRange.svelte';
	import FitShip from './FitShip.svelte';
	import AbilityList from './AbilityList.svelte';
	import { kitOf } from '$lib/data/orbitalVelocity/fighterKits';
	import OutfitPurchase, { STORAGE, type OutfitPlace } from './OutfitPurchase.svelte';
	import {
		amount,
		compare,
		letterOf,
		misfit,
		mounted,
		namedHardpoints,
		ownedOf,
		ownedWhere,
		roundsIn,
		slotFor,
		storesOf,
		without,
		type PlacedSpare
	} from './outfitting';
	import { effectRows, massBar, sideEffects, weaponRows, type ItemRow } from './outfitRows';
	import ItemRows from './ItemRows.svelte';
	import { holdRange } from './sharedRange';
	import ShipChanges from './ShipChanges.svelte';
	import SpaceMenu, { type SpaceMenuItem } from './SpaceMenu.svelte';
	import Storage from './Storage.svelte';
	import { SHAPES } from './ui/AmmoIcon.svelte';
	import HoverTip from './ui/HoverTip.svelte';
	import PlaceIcon from './ui/PlaceIcon.svelte';
	import PlaceTabs, { type PlaceTab } from './ui/PlaceTabs.svelte';
	import Segmented from './ui/Segmented.svelte';
	import ShowRail from './ui/ShowRail.svelte';
	import ShowStage from './ui/ShowStage.svelte';
	import StatusIcon, { type StatusIconId } from './ui/StatusIcon.svelte';

	/** The share of its square that a drawing of equipment fills, and how thick it is next to that. */
	const ICON = { fills: 0.3, thick: 0.12, layers: 10 };
	/** The same for the pictures in the row. */
	const SMALL_ICON = 0.36;
	/** How far to each side a drawing swings, in radians, so it never turns edge-on. */
	const SWING = 0.9;
	const GROUPS = Object.keys(OUTFIT_GROUPS) as OutfitGroup[];
	/** The icon of each kind of equipment, and a few words about it. */
	const SHELVES: Record<OutfitGroup, { icon: StatusIconId | 'ammo'; about: string }> = {
		guns: { icon: 'guns', about: 'Fire where your ship points' },
		turrets: { icon: 'turrets', about: 'Aim by themselves' },
		launchers: { icon: 'ammo', about: 'Missiles, mines and more' },
		tools: { icon: 'minerals', about: 'Lasers, scoops and beams' },
		defense: { icon: 'shield', about: 'Shields, hull and repairs' },
		engines: { icon: 'engines', about: 'Speed, turning and fuel' },
		electronics: { icon: 'signal', about: 'Scanners, maps and cloaks' },
		cabins: { icon: 'passengers', about: 'Room for passengers' }
	};
	const TAB_ICONS: Record<Exclude<OutfitterTabId, 'shop' | 'secondaries'>, StatusIconId> = {
		guns: 'turrets',
		sensors: 'signal',
		equipment: 'equipment',
		storage: 'cargo'
	};
	/** Milliseconds that an item has to stay picked before it's shown at work. */
	const SETTLE = 150;

	/** A number over the picture, with an icon. */

	interface Props {
		ship: SavedShip;
		/** The port, whose tech level decides what's for sale. Null where everything is there for free. */
		port: SystemObject | null;
		holdings: PilotHoldings;
		/** The pilot can buy what they can’t afford. */
		freeShops?: boolean;
		/** Draws the ship's outline from above in a square canvas, and returns where its hardpoints are, in the same order. Null until it's ready. */
		outline: (ctx: CanvasRenderingContext2D, size: number) => [number, number][] | null;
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
		/** Goes to the port's shipyard. */
		onyard?: () => void;
		/** The tab that's open. */
		part?: OutfitterTabId;
	}

	let {
		ship,
		port,
		holdings,
		freeShops = false,
		outline,
		previewWeapon,
		onfit,
		onspares,
		onyard,
		part = $bindable('shop')
	}: Props = $props();

	let discount = $derived(port ? discountAt(port, holdings.standing) : 0);

	/** What the port sells today. */
	let stock = $derived(
		Object.values(OUTFITS)
			.filter((outfit) => !port || sellsOutfit(port, outfit, holdings.day))
			.toSorted((a, b) => a.price - b.price)
	);
	const sells = (id: OutfitId) => stock.some((outfit) => outfit.id === id);
	let shelves = $derived(
		GROUPS.map((id) => ({ id, count: stock.filter(({ group }) => group === id).length }))
	);
	let chosenGroup = $state<OutfitGroup>('guns');
	let group = $derived(
		shelves.find(({ id, count }) => id === chosenGroup && count)?.id ??
			shelves.find(({ count }) => count)?.id ??
			chosenGroup
	);
	let chosenLetter = $state('all');
	let letters = $derived(
		[...new Set(stock.filter((outfit) => outfit.group === group).map(letterOf))]
			.filter(Boolean)
			.toSorted()
	);
	let letter = $derived(letters.includes(chosenLetter) ? chosenLetter : 'all');
	let items = $derived(
		stock.filter(
			(outfit) => outfit.group === group && (letter === 'all' || letterOf(outfit) === letter)
		)
	);
	let chosen = $state<OutfitId | null>(null);
	let item = $derived(items.find(({ id }) => id === chosen) ?? items[0]);

	let ownClass = $derived(sizeClassOf(SHIPS[ship.shipClass]).letter);

	/** The hardpoint that's picked. */
	let slot = $state(-1);

	let hardpoints = $derived(namedHardpoints(ship.shipClass));
	let kit = $derived(kitOf(ship.shipClass));
	let space = $derived(spaceOf(ship.shipClass, ship));
	let used = $derived(spaceUsed(ship));

	let owned = $derived(!!item && !item.mount && ship.outfits.includes(item.id));
	/** The ship with the shown item on it, or without it if it's already on. Null where it can't go on at all. */
	let next = $derived(item ? changed(item) : null);
	let changes = $derived(next ? compare(ship, { ...ship, ...next }) : []);
	let place = $derived(item?.mount ? placeFor(item) : -1);
	let weapon = $derived(item?.weapon ? WEAPONS[item.weapon] : null);
	/** What the shown item carries, if it goes in a slot. */
	let carried = $derived(item?.mount === 'secondary' && weapon ? storesOf(ship, item) : null);
	let replaced = $derived(place >= 0 ? ship.mounts[place] : null);
	let blocked = $derived(item && !owned ? problem(item) : null);
	const owning = (id: OutfitId) => ownedOf(id, ship, holdings, port?.id ?? null);
	let owns = $derived(item ? owning(item.id) : { count: 0, parts: [] });
	let loaded = $derived(item ? roundsIn(ship, item.id) : '');

	/** What's picked on the screen for the ship: something in storage, or inside the ship. */
	let spare = $state.raw<PlacedSpare | null>(null);
	let inside = $state<OutfitId | null>(null);
	let here = $derived(port ? storedAt(holdings.storage, port.id) : []);
	/** How many of the shown item the pilot has that aren't on the ship. */
	let waiting = $derived(
		item ? [...here, ...holdings.spares].filter(({ id }) => id === item.id).length : 0
	);
	let fitTabs = $derived(fitTabsFor(ship.shipClass));
	let fitTab = $derived(fitTabs.find(({ id }) => id === part));
	let parts = $derived.by<PlaceTab<OutfitterTabId>[]>(() => {
		const ships = holdings.hangar.filter((kept) => kept.port === port?.id);
		const kept = here.length + ships.length;
		return [
			{
				id: 'shop',
				label: 'Shop',
				note: port ? 'For sale here today' : 'Everything there is'
			},
			...fitTabs.map((tab) => {
				const points = hardpoints.filter(({ mount }) => tab.mounts.includes(mount));
				const filled = points.filter(({ index }) => ship.mounts[index]).length;
				const inside = ship.outfits.filter((id) => fitTabOf(fitTabs, OUTFITS[id]) === tab).length;
				const fits = points.length ? `${filled} of ${points.length} filled` : 'None on this ship';
				return {
					id: tab.id,
					label: tab.label,
					note: tab.inside ? `${inside} on your ship` : fits
				};
			}),
			...(port && onspares
				? [
						{
							id: 'storage' as const,
							label: 'Storage',
							note: kept ? `${kept} stored here` : 'Nothing stored here'
						}
					]
				: [])
		];
	});

	/** Opens a tab, and lets go of what's picked if it belongs on another one. */
	function open(id: OutfitterTabId) {
		const tab = fitTabs.find((one) => one.id === id);
		const belongs = (one: OutfitId) => fitTabOf(fitTabs, OUTFITS[one]) === tab;
		if (tab) {
			if (slot >= 0 && !tab.mounts.includes(hardpoints[slot].mount)) slot = -1;
			if (spare && !belongs(spare.spare.id)) spare = null;
			if (inside && !belongs(inside)) inside = null;
		}
		part = id;
	}

	/** What's firing or at work behind the model. It's a moment behind the picked one, so going through a row doesn't start each of them. */
	let running = $state<OutfitId | null>(null);
	const shown = $derived(running && OUTFITS[running]);
	const fired = $derived(shown && shown.weapon ? WEAPONS[shown.weapon] : null);
	/** What's shown in the middle has the whole height, and ships that stand upright stay beside the name. */
	const room = $derived(
		!fired || fired.repairs ? 'whole' : shown?.mount === 'heavy' ? 'broad' : ''
	);
	onDestroy(holdRange());

	$effect(() => {
		const id = part === 'shop' && item ? item.id : null;
		const timer = setTimeout(() => (running = id), SETTLE);
		return () => clearTimeout(timer);
	});

	/** The place that's picked in the purchase window, by its index, or null while that's closed. */
	let buying = $state<number | null>(null);
	let buyButton = $state<HTMLButtonElement>();
	let menu = $state.raw<{ x: number; y: number; title: string; items: SpaceMenuItem[] } | null>(
		null
	);

	const spaceWith = (change: Partial<SavedShip>) => {
		const after = { ...ship, ...change };
		return spaceOf(after.shipClass, after) - spaceUsed(after);
	};

	/** Tons of space the shown item gives the ship, over what it takes. */
	let gives = $derived.by(() => {
		if (!item?.effects.space) return 0;
		const change = next ? spaceWith(next) - (space - used) : 0;
		return owned ? -change : change;
	});
	/** What it does to the ship's free space, step by step. */
	let sums = $derived.by<[string, number][]>(() => {
		if (!item) return [];
		const free = space - used;
		const rows: [string, number][] = [['Free now', free]];
		if (owned) return next ? [...rows, ['Free without it', spaceWith(next)]] : rows;
		const freed = replaced ? mountMass(ship, place) : 0;
		if (replaced && freed)
			rows.push([`Your ${OUTFITS[replaced].name.toLowerCase()} comes off`, freed]);
		if (item.mass) rows.push(['It takes', -item.mass]);
		if (gives) rows.push(['It gives', gives + item.mass]);
		return [...rows, ['Free after', free + freed - item.mass + (gives && gives + item.mass)]];
	});

	/** A window with too little height for everything, as in the styles below. */
	const low = new MediaQuery('(width >= 80rem) and (height < 50rem)');
	/** What it does, and for a weapon what it's like. */
	let rows = $derived.by<ItemRow[]>(() => {
		if (!item) return [];
		const { id } = item;
		const change = next ?? {
			outfits: owned ? ship.outfits.filter((one) => one !== id) : [...ship.outfits, id]
		};
		const other = { ...ship, ...change };
		const old = replaced && OUTFITS[replaced].weapon;
		const all = [
			...(weapon
				? weaponRows(
						weapon,
						ship,
						replaced && old
							? {
									name: OUTFITS[replaced].name,
									weapon: withEdition(WEAPONS[old], ship.editions?.[place])
								}
							: null
					)
				: []),
			...effectRows(item, item.mount ? [] : owned ? compare(other, ship) : compare(ship, other))
		];
		if (carried)
			all.splice(weapon?.repairs ? 1 : 3, 0, {
				label: 'Ammo',
				value: `${carried.count}`,
				about: 'ammo'
			});
		return all;
	});
	/** What it takes to have it. */
	let needs = $derived.by<ItemRow[]>(() => {
		if (!item) return [];
		const tech = outfitTech(item);
		const size = SIZE_CLASSES.findIndex(({ id }) => id === outfitClass(item)) + 1;
		const { faction } = item.soldBy ?? {};
		return [
			item.notSold
				? { label: 'Tech level', value: 'Not sold', about: 'sale' }
				: item.soldBy
					? {
							label: 'Sold',
							value: faction ? `By ${FACTIONS[faction].name}` : 'In one part of space',
							about: 'sale'
						}
					: {
							label: 'Tech level',
							value: `${tech}`,
							bar: { lit: tech, of: SHOP.levels },
							about: 'sale'
						},
			...(size
				? [
						{
							label: 'Size',
							value: letterOf(item),
							bar: { lit: size, of: SIZE_CLASSES.length },
							about: 'size' as const
						}
					]
				: []),
			...(item.mass || (replaced && changes.length)
				? [
						{
							label: 'Mass',
							value: `${amount(item.mass)} t`,
							bar: massBar(item.mass, space),
							about: 'mass' as const
						}
					]
				: [])
		];
	});

	let lists = $state<HTMLElement>();
	/** The width and height of the column with the lists. */
	let beside = $state([0, 0]);
	/**
	 * How far the lists are squeezed to keep them from scrolling: 0 is a big font with room around it,
	 * 1 is closer together, 2 has a small font too, and 3 also has the requirements on one line.
	 */
	let squeeze = $state(0);
	let big = $derived(squeeze < 2 && !low.current);
	$effect(() => {
		void [rows, needs, low.current, ...beside];
		let gone = false;
		const scrolls = () => !!lists && lists.scrollHeight > lists.clientHeight + 1;
		const settle = async () => {
			squeeze = 0;
			await tick();
			for (let step = 1; step <= 3 && !gone && scrolls(); step++) {
				squeeze = step;
				await tick();
			}
		};
		void settle();
		return () => (gone = true);
	});

	/** Which outfitters sell the shown item, in words. */
	let sellers = $derived.by(() => {
		if (!item) return '';
		if (item.notSold) return 'Outfitters don’t sell this.';
		if (item.soldBy) {
			const { faction, standing } = item.soldBy;
			if (!faction) return 'Only outfitters in one part of space sell this, whatever their tech.';
			const { name } = FACTIONS[faction];
			return `Only ${name}’s outfitters sell this, whatever their tech${standing ? `, and only with a standing of +${standing}` : ''}.`;
		}
		const tech = outfitTech(item);
		if (tech < 2) return 'Every outfitter’s tech is high enough to sell this.';
		if (tech >= SHOP.levels) return `It takes a tech ${tech} outfitter to sell this.`;
		return `It takes an outfitter of tech ${tech} or higher to sell this. At tech ${tech} it’s only in stock some days.`;
	});
	let license = $derived(item ? outfitLicense(item) : null);

	/** Everywhere the shown item could go, and what each comes to. */
	let places = $derived.by<OutfitPlace[]>(() => {
		if (!port || !item || owned) return [];
		const outfit = item;
		const price = lessDiscount(outfit.price, discount);
		const priced = (index: number, name: string, fit: ShipFit): OutfitPlace => {
			const { cost } = refitBill(holdings.deals, ship, fit, discount);
			const old = index < 0 ? null : ship.mounts[index];
			return {
				index,
				name,
				holds: old && {
					id: old,
					name: mountName(ship, index)!,
					resale: price - cost
				},
				next: fit,
				price,
				cost,
				used: spaceUsed(fit),
				cant: problem(outfit, index)
			};
		};
		const on = outfit.mount
			? hardpoints
					.filter(({ mount }) => mount === outfit.mount)
					.map(({ index, name }) => priced(index, name, mounted(ship, index, outfit.id)))
			: next
				? [priced(-1, 'Your ship', next)]
				: [];
		if (!onspares || !comesOff(outfit)) return on;
		const full = here.length >= MOST_SPARES ? 'Your storage here is full' : null;
		return [
			...on,
			{
				index: STORAGE,
				name: 'Storage',
				holds: null,
				next: null,
				price,
				cost: price,
				used,
				cant: unsold(outfit) ?? full
			}
		];
	});
	/** Where it goes unless the pilot picks something else: somewhere empty on the ship, or else storage. */
	let usual = $derived(
		(
			places.find(({ cant, holds }) => !cant && !holds) ??
			places.find(({ cant }) => !cant) ??
			places[0]
		)?.index ?? null
	);
	/** Why there's nowhere to put the shown item, or null if there is somewhere. */
	let unfit = $derived(
		blocked && (!places.length || places.every(({ cant }) => cant)) ? blocked : null
	);
	let short = $derived(
		places.length
			? Math.min(...places.filter(({ cant }) => !cant).map(({ cost }) => cost)) - holdings.credits
			: 0
	);

	/** Equipment has no model, so its drawing swings as a flat sign with some thickness to it. */
	function drawIcon(
		ctx: CanvasRenderingContext2D,
		outfit: Outfit,
		size: number,
		angle: number,
		fills = ICON.fills
	) {
		const held = outfit.mount === 'secondary' ? storesOf(ship, outfit) : null;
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

	/** Where a weapon would go: the picked hardpoint if it fits there and isn't the same, or else the first empty one. */
	function placeFor({ id, mount }: Outfit): number {
		const same = (index: number) => ship.mounts[index] === id && !ship.editions?.[index];
		if (hardpoints[slot]?.mount === mount && !same(slot)) return slot;
		const fits = hardpoints.filter((point) => point.mount === mount);
		const at =
			fits.find(({ index }) => !ship.mounts[index]) ??
			fits.find(({ index }) => !same(index)) ??
			fits[0];
		return at?.index ?? -1;
	}

	/** Why the port won't sell an outfit, or null if it will. */
	const unsold = (outfit: Outfit) =>
		port && cantBuyOutfit(port, outfit, holdings.licenses, holdings.day, holdings.standing);

	/** Why an outfit can't go on this ship, on the hardpoint `at` if it's for one, or null if it can. */
	function problem(outfit: Outfit, at = placeFor(outfit)): string | null {
		const refused = unsold(outfit);
		if (refused) return refused;
		if (!canCarry(ship.shipClass, outfit)) return misfit(ship.shipClass, outfit);
		let freed = 0;
		if (outfit.mount) {
			if (at < 0)
				return outfit.mount === 'secondary'
					? 'This ship has no slots for secondaries'
					: `This ship has no ${MOUNTS[outfit.mount].toLowerCase()} hardpoint`;
			const old = ship.mounts[at];
			if (old === outfit.id && !ship.editions?.[at])
				return `Already ${outfit.mount === 'secondary' ? 'in' : 'on'} ${hardpoints[at].name.toLowerCase()}`;
			if (old) freed = mountMass(ship, at);
		}
		return used - freed + outfit.mass <= space ? null : 'Not enough free space';
	}

	/** The slots an outfit is in, such as "Slot 1, 3". */
	function slotsWith(id: OutfitId): string {
		const slots = hardpoints.filter(({ mount }) => mount === 'secondary');
		const on = slots.flatMap(({ index }, at) => (ship.mounts[index] === id ? [at + 1] : []));
		return `In slot ${on.join(', ')}`;
	}

	function changed(outfit: Outfit): ShipFit | null {
		const { id, mount } = outfit;
		if (mount) {
			const at = placeFor(outfit);
			return at < 0 ? null : mounted(ship, at, id);
		}
		if (!canCarry(ship.shipClass, outfit)) return null;
		if (ship.outfits.includes(id)) return without(ship, id);
		return { mounts: ship.mounts, outfits: [...ship.outfits, id], editions: ship.editions };
	}

	function lookAt(outfit: Outfit) {
		chosenGroup = outfit.group;
		if (chosenLetter !== letterOf(outfit)) chosenLetter = 'all';
		chosen = outfit.id;
	}

	async function stopBuying() {
		buying = null;
		await tick();
		buyButton?.focus();
	}

	function buy(at: OutfitPlace) {
		buying = null;
		if (at.next) onfit(at.next);
		else if (item) onspares?.({ do: 'buy', id: item.id });
	}

	/** Goes to the tab where the shown item is fitted, with the shown item picked there if the pilot has it. */
	function toShip() {
		if (!item) return;
		const { id, mount } = item;
		const from = here.some((one) => one.id === id) ? 'port' : 'hold';
		const kept = (from === 'port' ? here : holdings.spares).find((one) => one.id === id);
		spare = kept ? { spare: kept, from } : null;
		inside = !kept && ship.outfits.includes(id) ? id : null;
		if (mount) slot = kept ? placeFor(item) : ship.mounts.indexOf(id);
		open(fitTabOf(fitTabs, item).id);
	}

	function fitSpare(one: PlacedSpare) {
		spare = one;
		inside = null;
		slot = slotFor(ship, one.spare.id);
		open(fitTabOf(fitTabs, OUTFITS[one.spare.id]).id);
	}

	const lookInShop = (id: OutfitId) => {
		lookAt(OUTFITS[id]);
		toShop();
	};

	function toShop(wanted?: OutfitGroup) {
		if (wanted) pickGroup(wanted);
		part = 'shop';
	}

	/** What can be done with something that's for sale. */
	function itemActions(outfit: Outfit): SpaceMenuItem[] {
		const { id, mount } = outfit;
		if (!mount && ship.outfits.includes(id))
			return [
				{
					label: 'Show it on your ship',
					action: () => {
						lookAt(outfit);
						toShip();
					}
				}
			];
		const open = (at: number) => () => {
			lookAt(outfit);
			buying = at;
		};
		const at = mount ? placeFor(outfit) : -1;
		const where = at < 0 ? '' : hardpoints[at].name.toLowerCase();
		const fits = !problem(outfit, at);
		if (!port)
			return fits
				? [{ label: `Fit${where && ` to ${where}`}`, action: () => onfit(changed(outfit)!) }]
				: [];
		const old = at < 0 ? null : mountName(ship, at);
		const verb = owning(id).count ? 'Buy another' : 'Buy';
		return [
			...(fits
				? [
						{
							label: old
								? `Replace the ${old.toLowerCase()} on ${where}`
								: `${verb}${where && ` for ${where}`}`,
							action: open(at)
						}
					]
				: []),
			...(onspares && comesOff(outfit) && !unsold(outfit)
				? [{ label: `${verb} to storage`, action: open(STORAGE) }]
				: [])
		];
	}

	function openMenu(event: MouseEvent, title: string, items: SpaceMenuItem[]) {
		const frame = (event.currentTarget as HTMLElement).closest('.game-frame');
		if (!frame) return;
		event.preventDefault();
		if (!items.length) return;
		const { left, top } = frame.getBoundingClientRect();
		menu = { x: event.clientX - left, y: event.clientY - top, title, items };
	}

	function pickGroup(id: OutfitGroup) {
		chosenGroup = id;
		chosen = null;
	}

	function step(by: number) {
		const at = items.indexOf(item);
		chosen = items[(at + by + items.length) % items.length].id;
	}

	/** Esc closes the purchase first, before the game hears it. */
	function onkeydowncapture(event: KeyboardEvent) {
		if (event.key !== 'Escape' || buying === null) return;
		event.preventDefault();
		event.stopPropagation();
		void stopBuying();
	}

	function onkeydown(event: KeyboardEvent) {
		if (buying !== null || menu || part !== 'shop') return;
		// In the Sandbox the arrows still fly the ship.
		if (!port || !items.length || event.ctrlKey || event.altKey || event.metaKey) return;
		if (event.key === 'ArrowLeft') step(-1);
		else if (event.key === 'ArrowRight') step(1);
	}
</script>

<svelte:window {onkeydown} {onkeydowncapture} />

{#snippet aboutAmmo()}
	{#if carried}
		<span class="block text-sm text-orb-muted">
			Your ship carries {carried.count}. Ports sell more for {formatCredits(carried.ammo.price)} each.
		</span>
	{/if}
{/snippet}

{#snippet aboutSale()}
	{sellers}
	{#if license}You need the {LICENSES[license].name.toLowerCase()} to buy it.{/if}
	<span class="mt-1.5 block">
		It sells back for what you paid, or its full price if you didn’t buy it.
	</span>
	{#if item && !outfitClass(item)}
		<span class="mt-1.5 block">It has no size, as it’s the same on every ship.</span>
	{/if}
{/snippet}

{#snippet aboutSize()}
	The size is that of the ships it’s made for. Yours is size {ownClass}, but it can take equipment
	of any size that fits.
{/snippet}

{#snippet about({ about: what }: ItemRow)}
	{#if what === 'sale'}{@render aboutSale()}
	{:else if what === 'size'}{@render aboutSize()}
	{:else if what === 'mass'}{@render aboutMass()}
	{:else if what === 'ammo'}{@render aboutAmmo()}{/if}
{/snippet}

{#snippet aboutMass()}
	{#if item?.mass}
		<span class="block text-white">
			Takes {Math.round((item.mass / space) * 100)}% of your ship’s upgrade space
		</span>
	{/if}
	{@const others = item
		? sideEffects(item, changes).filter(({ label }) => label !== 'Free space')
		: []}
	<dl class="sums text-sm tabular-nums">
		{#each sums as [label, tons], at (label)}
			<dt>{label}</dt>
			<dd class={tons < 0 && at === sums.length - 1 ? 'text-(--orb-danger)' : 'text-white'}>
				{at && at < sums.length - 1 && tons > 0 ? '+' : ''}{amount(tons).replace('-', '−')} t
			</dd>
		{/each}
	</dl>
	{#if others.length}
		<span class="mt-1.5 mb-0.5 block border-t border-border-faint pt-1.5 text-white">
			{owned ? 'Your ship without it' : 'Your ship with it'}
		</span>
		<div class="text-sm"><ShipChanges changes={others} /></div>
		{#if others.some(({ by }) => by === 'jumpMass')}
			<span class="mt-1 block text-sm text-orb-muted">
				Heavier ships have to fly farther out before they can jump.
			</span>
		{/if}
	{/if}
{/snippet}

{#snippet hit({ label, value, bar, notes = [] }: ItemRow)}
	{@const amount = value.replace('/s', '')}
	{@const words = `${label}: ${amount} a second`}
	<HoverTip reachable class="pointer-events-auto">
		<button
			type="button"
			class="tipped amount tabular-nums"
			style:--tone={bar?.tone}
			aria-label={words}
		>
			{amount}<span class="per">/s</span>
		</button>
		{#snippet tip()}
			<span class="tag-tip">
				<span class="block text-white">{words}</span>
				{#each notes as note, at (at)}<span class="block">{note}</span>{/each}
			</span>
		{/snippet}
	</HoverTip>
{/snippet}

{#snippet partIcon(id: OutfitterTabId)}
	{#if id === 'shop'}
		<PlaceIcon place="trade" class="size-8" />
	{:else if id === 'secondaries'}
		<PlaceIcon place="ammo" class="size-8" />
	{:else}
		<StatusIcon icon={TAB_ICONS[id]} class="size-8" />
	{/if}
{/snippet}

{#snippet shelf(id: OutfitGroup)}
	{@const { icon } = SHELVES[id]}
	{#if icon === 'ammo'}
		<PlaceIcon place="ammo" class="size-7" />
	{:else}
		<StatusIcon {icon} class="size-7" />
	{/if}
{/snippet}

<div class="flex min-h-0 flex-1 flex-col gap-3 pb-4 max-xl:overflow-y-auto max-sm:px-4 sm:px-5">
	<PlaceTabs tabs={parts} bind:tab={() => part, open} label="Outfitter" icon={partIcon} />
	{#if fitTab && kit && fitTab.mounts.includes('secondary')}
		<div class="mx-auto flex w-full max-w-2xl flex-col gap-3 xl:overflow-y-auto">
			<p class="m-0">What the keys do on a fighter is part of the ship, so it can’t be changed.</p>
			<AbilityList {kit} />
		</div>
	{:else if fitTab}
		<FitShip
			tab={fitTab}
			tabs={fitTabs}
			{ship}
			{port}
			{holdings}
			{outline}
			bind:slot
			bind:spare
			bind:inside
			{onfit}
			{onspares}
			onshop={toShop}
			{sells}
			onlook={lookInShop}
		/>
	{:else if part === 'storage' && port && onspares}
		<Storage
			{ship}
			{port}
			{holdings}
			{onspares}
			onship={fitSpare}
			{sells}
			onlook={lookInShop}
			{onyard}
			onmenu={openMenu}
		/>
	{:else}
		<div
			class="gap-4 max-xl:flex max-xl:flex-col xl:grid xl:min-h-0 xl:flex-1 showroom xl:grid-cols-[17rem_minmax(0,1fr)_22rem]"
		>
			<div class="flex flex-col gap-3 xl:row-span-2 xl:min-h-0 xl:overflow-y-auto xl:pr-2">
				<div
					class="kinds game-stack grid max-md:grid-cols-2 md:max-xl:grid-cols-4"
					role="group"
					aria-label="Kind of equipment"
				>
					{#each shelves as { id, count } (id)}
						<button
							class="kind game-tile"
							aria-pressed={id === group}
							disabled={!count}
							onclick={() => pickGroup(id)}
						>
							{@render shelf(id)}
							<span class="min-w-0 flex-1">
								<span class="game-text block leading-tight text-white">{OUTFIT_GROUPS[id]}</span>
								<span class="about block text-sm leading-tight text-orb-muted">
									{count ? SHELVES[id].about : 'None here today'}
								</span>
							</span>
							<span class="shrink-0 text-sm tabular-nums opacity-80">{count}</span>
						</button>
					{/each}
				</div>
				{#if letters.length > 1}
					<div class="flex flex-col gap-1">
						<span class="game-label">Made for ships of size</span>
						<Segmented
							label="Size"
							options={[{ id: 'all', label: 'Any' }, ...letters.map((id) => ({ id, label: id }))]}
							value={letter}
							onpick={(id) => (chosenLetter = id)}
						/>
					</div>
				{/if}
			</div>
			{#if !item}
				<p class="game-empty xl:col-span-2 xl:row-span-2">
					<span>Nothing is for sale here today.</span>
					<span>What’s in stock changes from day to day.</span>
				</p>
			{:else}
				<div
					class={[
						'stage game-well relative overflow-hidden bg-black max-xl:shrink-0 max-sm:h-72 sm:max-xl:h-96 xl:min-h-0',
						room
					]}
					role="presentation"
					oncontextmenu={(event) => openMenu(event, item.name, itemActions(item))}
				>
					{#if running}
						<div class={['pointer-events-none absolute inset-0', fired ? 'firing' : 'working']}>
							<CodexRange
								outfit={running}
								leads={[]}
								onopen={() => {}}
								fills
								paused={buying !== null}
							/>
						</div>
					{/if}
					<div class="over pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-3 p-4">
						<div class="flex items-start gap-3">
							{#if letterOf(item)}
								<div class="emblem">
									<span class="game-label">Size</span>
									<span class="game-text text-3xl leading-none text-white">{letterOf(item)}</span>
								</div>
							{/if}
							<div class="min-w-0">
								<p class="game-kicker m-0">{OUTFIT_GROUPS[item.group]}</p>
								<h3 class="game-title">{item.name}</h3>
							</div>
						</div>
						{#if owns.count}
							<span class="owned game-tag self-start">You own {owns.count}</span>
						{/if}
					</div>
					{#if weapon && !weapon.repairs && (weapon.damage.shield || weapon.damage.hull)}
						<div
							class="hits game-text pointer-events-none absolute flex items-baseline gap-4 text-white"
						>
							<HoverTip reachable class="pointer-events-auto">
								<button type="button" class="tipped dotted">
									{DAMAGE_TYPES[weapon.type].name}
								</button>
								{#snippet tip()}
									<span class="tag-tip">{DAMAGE_TYPES[weapon.type].description}</span>
								{/snippet}
							</HoverTip>
							{@render hit(rows[0])}
							{@render hit(rows[1])}
						</div>
					{/if}
					{#if items.length > 1}
						<button
							class="step back game-btn-secondary game-btn-icon absolute! top-1/2 left-3"
							aria-label="Previous item"
							onclick={() => step(-1)}
						>
							◀
						</button>
						<button
							class="step game-btn-secondary game-btn-icon absolute! top-1/2 right-3"
							aria-label="Next item"
							onclick={() => step(1)}
						>
							▶
						</button>
					{/if}
				</div>
				<div class="min-w-0 xl:col-start-2 xl:row-start-2">
					<ShowRail
						large
						{items}
						picked={item.id}
						label={OUTFIT_GROUPS[group]}
						corner={letterOf}
						badge={({ id }) => {
							const { count } = owning(id);
							return { count, label: `You own ${count}` };
						}}
						onpick={({ id }) => (chosen = id)}
						onmenu={(event, outfit) => openMenu(event, outfit.name, itemActions(outfit))}
						image={({ weapon, mount }) =>
							weapon && mount !== 'secondary' ? weaponPicture(weapon) : undefined}
						picture={(ctx, outfit, size) => drawIcon(ctx, outfit, size, 0, SMALL_ICON)}
					>
						{#snippet note(outfit)}
							{#if !port && outfit.mount === 'secondary' && ship.mounts.includes(outfit.id)}
								{slotsWith(outfit.id)}
							{:else if ship.outfits.includes(outfit.id) || (!port && ship.mounts.includes(outfit.id))}
								On your ship
							{:else if !changed(outfit)}
								Doesn’t fit
							{:else if port}
								{formatCredits(Math.round(outfit.price * (1 - discount)))}
							{:else if outfit.mount === 'secondary'}
								Carries {storesOf(ship, outfit).count}
							{:else}
								{outfit.mass} t
							{/if}
						{/snippet}
					</ShowRail>
				</div>
				<div
					bind:clientWidth={beside[0]}
					bind:clientHeight={beside[1]}
					class={[
						'flex flex-col xl:col-start-3 xl:row-start-1 xl:min-h-0 xl:overflow-hidden',
						squeeze ? 'gap-2' : 'gap-3'
					]}
				>
					{#if !low.current}
						<ShowStage
							id={item.id}
							label="{item.name}, turning"
							light={weapon ? toHex(weapon.color) : undefined}
							draw={(ctx, size, angle, tilt) => show(ctx, item, size, angle, tilt)}
							live={weapon && !weapon.repairs ? turning(weapon) : null}
							onmenu={(event) => openMenu(event, item.name, itemActions(item))}
							turns={false}
							widest={1.3}
							class="max-xl:h-56 max-xl:shrink-0 xl:max-h-88 xl:flex-1 {[
								'xl:min-h-24',
								'xl:min-h-15',
								'xl:min-h-12',
								'xl:min-h-8'
							][squeeze]}"
						/>
					{/if}
					<p
						class={['full m-0 shrink-0 text-orb-highlight', (squeeze || low.current) && 'text-sm']}
					>
						{keyProse(item.description)}
					</p>
					<HoverTip reachable class="short min-w-0 shrink-0">
						<button type="button" class="tipped block w-full truncate"
							>{keyProse(item.description)}</button
						>
						{#snippet tip()}<span class="tag-tip">{keyProse(item.description)}</span>{/snippet}
					</HoverTip>
					<div bind:this={lists} class={['lists', big && 'big', squeeze && 'close']}>
						{#if rows.length}
							<section>
								<h4 class={low.current ? 'sr-only' : 'game-heading'}>
									{weapon ? 'Stats' : 'Effects'}
								</h4>
								<ItemRows {rows} {about} tight={low.current} large={big} />
							</section>
						{/if}
						<section class={{ needs: low.current || squeeze === 3 }}>
							<h4 class={low.current ? 'sr-only' : 'game-heading'}>Requirements</h4>
							<ItemRows rows={needs} {about} tight={low.current || squeeze === 3} large={big} />
						</section>
					</div>
				</div>
				<div
					class="deal game-rule flex shrink-0 flex-col gap-2 xl:col-start-3 xl:row-start-2 xl:min-h-0 xl:overflow-hidden"
				>
					<p class="owns m-0 leading-tight text-orb-highlight">
						{#if owns.count}
							<span class="text-white">You own {owns.count}:</span>
							{ownedWhere(owns)}.{loaded && ` ${loaded}.`}
						{:else}
							You don’t own one.
						{/if}
					</p>
					{#if port && owned}
						<button class="game-btn-primary mt-auto" onclick={toShip}>Show it on your ship</button>
					{:else if port}
						<div class="flex flex-col gap-1">
							<div class="flex items-baseline justify-between gap-4">
								<span class="game-label">Price</span>
								<span
									class="game-text text-2xl leading-none whitespace-nowrap text-white tabular-nums"
								>
									{formatCredits(lessDiscount(item.price, discount))}
								</span>
							</div>
							{#if lessDiscount(item.price, discount) < item.price}
								<s class="text-right text-sm whitespace-nowrap text-orb-subtle tabular-nums"
									>{formatCredits(item.price)}</s
								>
							{/if}
							{#if !low.current}
								<div class="flex items-baseline justify-between gap-4">
									<span class="game-label">Your credits</span>
									<span class="text-sm whitespace-nowrap text-orb-muted tabular-nums">
										{formatCredits(holdings.credits)}
									</span>
								</div>
							{/if}
						</div>
						{#if unfit}
							<p class="reason text-(--orb-warning)">{unfit}.</p>
						{:else if short > 0 && !freeShops}
							<p class="reason text-(--orb-warning) tabular-nums">{formatCredits(short)} short.</p>
						{:else if blocked && !waiting}
							<p class="reason text-orb-muted">{blocked}. It can go to storage.</p>
						{/if}
						<div class="mt-auto grid auto-cols-fr grid-flow-col gap-2">
							{#if waiting}
								<button class="game-btn-primary" onclick={toShip}>Fit to ship</button>
							{/if}
							<button
								class={waiting ? 'game-btn-secondary' : 'game-btn-primary'}
								aria-haspopup="dialog"
								disabled={!!unfit}
								bind:this={buyButton}
								onclick={() => (buying = usual)}
							>
								{owns.count ? 'Buy another' : 'Purchase'}
							</button>
						</div>
					{:else}
						{#if blocked}<p class="reason text-(--orb-warning)">{blocked}.</p>{/if}
						<button
							class="game-btn-primary mt-auto"
							disabled={!!blocked || !next}
							onclick={() => next && onfit(next)}
						>
							{#if owned}
								Take it off
							{:else if place >= 0}
								{item.mount === 'secondary' ? 'Put in' : 'Fit to'}
								{hardpoints[place].name.toLowerCase()}
							{:else}
								Fit it
							{/if}
						</button>
					{/if}
				</div>
			{/if}
		</div>
	{/if}
</div>
{#if buying !== null && item && places.length}
	<OutfitPurchase
		{item}
		tab={fitTabOf(fitTabs, item).label}
		{places}
		{owns}
		picked={buying}
		{used}
		{space}
		credits={holdings.credits}
		{freeShops}
		onpick={(index) => (buying = index)}
		onbuy={buy}
		onclose={stopBuying}
	/>
{/if}
{#if menu}
	<SpaceMenu {...menu} onclose={() => (menu = null)} />
{/if}

<style>
	/* The cards and the purchase share a row, so what's above them ends at the same height. */
	@media (width >= 80rem) {
		.showroom {
			grid-template-rows: minmax(0, 1fr) minmax(10.25rem, auto);
			row-gap: 0.75rem;
		}

		.deal {
			gap: 0.25rem;
			contain: size;
		}

		.lists {
			min-height: 0;
			flex: 0 1 auto;
			overflow: hidden auto;
			scrollbar-gutter: stable;
		}

		.kinds {
			flex: 1 0 auto;
			grid-auto-rows: 1fr;
		}

		.kinds .kind {
			min-height: 2.25rem;
			padding-block: 0.125rem;
		}
	}

	.owns {
		display: -webkit-box;
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}

	.reason {
		overflow: hidden;
		margin: 0;
		font-size: 0.875rem;
		line-height: 1.25rem;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.showroom :global(.short) {
		display: none;
	}

	@media (width < 64rem) or (height < 57.5rem) {
		.about {
			display: none;
		}
	}

	button.tipped {
		min-height: 0;
		padding: 0;
		border: 0;
		background: none;
		color: var(--tone, inherit);
		cursor: help;
		font: inherit;
		letter-spacing: inherit;
		text-align: left;
		text-transform: none;
	}

	.lists {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
	}

	.lists .game-heading {
		margin: 0.25rem 0 0.375rem;
		font-size: 0.875rem;
		line-height: 1.25rem;
	}

	.lists.big {
		gap: 1rem;
	}

	.big .game-heading {
		margin-bottom: 0.5rem;
		font-size: 1rem;
		line-height: 1.5rem;
	}

	.lists.close {
		--row: 1.375rem;

		gap: 0.5rem;
	}

	.close .game-heading {
		margin: 0 0 0.25rem;
	}

	.needs {
		--across: 3;
		--spread: start;
	}

	.dotted {
		text-decoration: underline dotted;
		text-decoration-color: var(--orb-subtle);
		text-underline-offset: 0.25em;
	}

	.tag-tip {
		display: block;
		padding: 0.375rem 0.75rem;
		border: 1px solid var(--orb-border);
		background: var(--orb-bg-deep);
		font-size: 1rem;
		letter-spacing: normal;
		text-transform: none;
		white-space: normal;
	}

	@media (width >= 80rem) and (height < 50rem) {
		.showroom {
			grid-template-rows: minmax(0, 1fr) minmax(7.75rem, auto);
		}

		.lists section + section {
			padding-top: 0.25rem;
			border-top: 1px solid var(--orb-border-faint);
		}

		.owns {
			-webkit-line-clamp: 1;
			line-clamp: 1;
		}

		.full {
			display: none;
		}

		.showroom :global(.short) {
			display: block;
		}
	}

	.sums {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 0 0.75rem;
		margin: 0.25rem 0 0;
	}

	.sums dt {
		color: var(--orb-highlight);
	}

	.sums dd {
		margin: 0;
		text-align: right;
		white-space: nowrap;
	}

	.sums :is(dt, dd):nth-last-child(-n + 2) {
		border-top: 1px solid var(--orb-border-faint);
	}

	.owned {
		border-color: var(--game-solid);
		background: var(--game-solid);
		color: var(--game-solid-ink);
	}

	.stage {
		container-type: size;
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

	.broad .over {
		max-width: min(22rem, 45cqw);
	}

	/* Over the target's lines, which start in the middle. */
	.hits {
		bottom: 2.375rem;
		left: calc(50% + min(6cqw, 3rem));
	}

	button.amount {
		display: inline-flex;
		align-items: baseline;
		font-size: 1.75rem;
		line-height: 1;
	}

	.per {
		font-size: 0.875rem;
	}

	/* The range keeps its ships out of the padding, which has the name and the numbers. */
	.firing :global(.view) {
		--beside: 0.75rem;
		--over: 2.25rem;

		padding: 5.5rem 3.5rem 1.5rem;
	}

	.whole .firing :global(.view) {
		padding-top: 0;
	}

	.broad .firing :global(.view) {
		padding-top: 0.5rem;
		padding-left: min(22rem, 45cqw);
	}

	.working :global(.view) {
		padding-inline: max(0px, (100cqw - 133cqh) / 2);
	}

	/* A small stage has the name on one line, with the numbers beside it or under it. */
	@container (height < 17rem) or (width < 50rem) {
		.over,
		.broad .over {
			max-width: none;
			padding: 0.375rem 5.5rem 0 0.75rem;
		}

		.over :is(.emblem, .owned, :global(.game-kicker)) {
			display: none;
		}

		.over .game-title {
			overflow: hidden;
			width: auto;
			font-size: 1.125rem;
			line-height: 1.5rem;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		.hits {
			right: 0.5rem;
			left: auto;
			gap: 0.625rem;
			font-size: 0.875rem;
		}

		button.amount {
			font-size: 1.125rem;
		}

		.per {
			font-size: 0.75rem;
		}

		.firing :global(.view) {
			--over: 1.5rem;
		}

		.step {
			top: 0.125rem;
			right: 0.5rem;
			left: auto;
		}

		.step.back {
			right: 3rem;
		}
	}

	@container (height < 17rem) {
		.firing :global(.view),
		.whole .firing :global(.view),
		.broad .firing :global(.view) {
			padding: 2.25rem 3.5rem 1.25rem;
		}

		.working :global(.view) {
			padding-top: 2.25rem;
		}
	}

	@container (width < 50rem) and (height >= 17rem) {
		.firing :global(.view),
		.whole .firing :global(.view),
		.broad .firing :global(.view) {
			padding: 2.25rem 0.5rem 1.5rem;
		}

		.working :global(.view) {
			padding-top: 2.25rem;
		}
	}
</style>
