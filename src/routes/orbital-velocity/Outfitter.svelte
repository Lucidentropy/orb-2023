<script lang="ts">
	import { tick } from 'svelte';
	import {
		canCarry,
		fuelCapacityOf,
		hardpointsOf,
		jumpDistanceOf,
		massOf,
		mountMass,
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
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { discountAt } from '$lib/data/orbitalVelocity/law';
	import { passengersAboard } from '$lib/data/orbitalVelocity/missions';
	import { outfitIcon } from '$lib/data/orbitalVelocity/outfitIcons';
	import { statsOf } from '$lib/data/orbitalVelocity/pilotSave';
	import { weaponPicture } from '$lib/data/orbitalVelocity/pictures';
	import { comesOff, storedAt } from '$lib/data/orbitalVelocity/spares';
	import {
		cantBuyOutfit,
		fitValue,
		LICENSES,
		outfitLicense,
		outfitTech,
		refitCost,
		sellsOutfit,
		SHOP
	} from '$lib/data/orbitalVelocity/prices';
	import { classTag, sizeClassById, sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { outfitClass } from '$lib/data/orbitalVelocity/systemClasses';
	import {
		DAMAGE_TYPES,
		damageRate,
		rangeOf,
		WEAPONS,
		withEdition
	} from '$lib/data/orbitalVelocity/weapons';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import { mendsOf } from '$lib/orbitalVelocity/combat';
	import type {
		MountKind,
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
	import OutfitPurchase, { type OutfitPlace } from './OutfitPurchase.svelte';
	import SpaceMenu, { type SpaceMenuItem } from './SpaceMenu.svelte';
	import Spares from './Spares.svelte';
	import AmmoIcon, { SHAPES } from './ui/AmmoIcon.svelte';
	import Blocks from './ui/Blocks.svelte';
	import Gauges, { type Gauge } from './ui/Gauges.svelte';
	import HoverTip from './ui/HoverTip.svelte';
	import Segmented from './ui/Segmented.svelte';
	import ShowRail from './ui/ShowRail.svelte';
	import ShowStage from './ui/ShowStage.svelte';
	import SlotTile from './ui/SlotTile.svelte';
	import StatusIcon, { type StatusIconId } from './ui/StatusIcon.svelte';
	import TuneTabs from './ui/TuneTabs.svelte';

	/** Size of the picture of the ship, in CSS pixels. */
	const SIZE = 220;
	/** The share of its square that a drawing of equipment fills, and how thick it is next to that. */
	const ICON = { fills: 0.3, thick: 0.12, layers: 10 };
	/** The same for the pictures in the row. */
	const SMALL_ICON = 0.36;
	/** How far to each side a drawing swings, in radians, so it never turns edge-on. */
	const SWING = 0.9;
	const GROUPS = Object.keys(OUTFIT_GROUPS) as OutfitGroup[];
	/** Blocks in the bars for upgrade space and for what the pilot can pay. */
	const BLOCKS = 20;
	const degrees = (radians: number) => Math.round((radians * 180) / Math.PI);
	const PAGES = [
		['overview', 'Overview'],
		['specs', 'Specs']
	] as const;
	/** The most numbers about equipment that go over its picture. */
	const AT_A_GLANCE = 4;

	/** One of a ship's numbers. */
	interface Reading {
		label: string;
		icon: StatusIconId;
		value: number;
		unit?: string;
		/** What it was before the change. */
		was: number;
		/** Less of it is better. */
		less?: boolean;
	}

	/** A number over the picture, with an icon. */
	interface Glance {
		icon: StatusIconId | null;
		label: string;
		text: string;
		unit?: string;
		/** A second line in its tooltip. */
		note?: string;
		color?: string;
	}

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
	const letterOf = (outfit: Outfit) => {
		const size = outfitClass(outfit);
		return size ? sizeClassById(size).letter : '';
	};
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
	let banks = $derived(
		(['gun', 'turret', 'heavy'] as const)
			.map((mount) => ({ mount, points: outside.filter((point) => point.mount === mount) }))
			.filter(({ points }) => points.length)
	);
	let slotsForSale = $derived(stock.some(({ mount }) => mount === 'secondary'));
	let space = $derived(spaceOf(ship.shipClass, ship));
	let used = $derived(spaceUsed(ship));

	let owned = $derived(!!item && !item.mount && ship.outfits.includes(item.id));
	/** The ship with the shown item on it, or without it if it's already on. Null where it can't go on at all. */
	let next = $derived(item ? changed(item) : null);
	let changes = $derived(next ? compare(ship, { ...ship, ...next }) : []);
	/** How much upgrade space is taken with the shown item on, or off if it's already on. */
	let after = $derived(next ? spaceUsed({ ...ship, ...next }) : used);
	const spaceBlocks = (taken: number) =>
		space ? Math.min(BLOCKS, Math.ceil((taken / space) * BLOCKS)) : 0;
	let place = $derived(item?.mount ? placeFor(item) : -1);
	let weapon = $derived(item?.weapon ? WEAPONS[item.weapon] : null);
	/** What the shown item carries, if it goes in a slot. */
	let carried = $derived(item?.mount === 'secondary' && weapon ? stores(item) : null);
	let replaced = $derived(place >= 0 ? ship.mounts[place] : null);
	let blocked = $derived(item ? (owned ? needed(item) : problem(item)) : null);
	let aboard = $derived(!!item && (owned || ship.mounts.includes(item.id)));

	let shipTab = $state<'fitted' | 'stored'>('fitted');
	let stored = $derived(
		port ? storedAt(holdings.storage, port.id).length + holdings.spares.length : 0
	);
	let page = $state<(typeof PAGES)[number][0]>('overview');
	/** The place that's picked in the purchase window, by its index, or null while that's closed. */
	let buying = $state<number | null>(null);
	let buyButton = $state<HTMLButtonElement>();
	let menu = $state.raw<{ x: number; y: number; title: string; items: SpaceMenuItem[] } | null>(
		null
	);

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

	/** What stands out about the shown item, in groups. */
	let glances = $derived.by<Glance[][]>(() => {
		if (!item) return [];
		const groups: Glance[][] = [];
		if (stats.length) {
			const [shield, hull, range] = stats.map(
				({ label, value, unit, was }): Omit<Glance, 'icon'> => ({
					label,
					text: value.toLocaleString('en-US'),
					unit: unit?.trim(),
					note:
						was === undefined || was === value || !replaced
							? undefined
							: `Your ${OUTFITS[replaced].name.toLowerCase()} has ${was.toLocaleString('en-US')}${unit}`
				})
			);
			groups.push([
				{ ...shield, icon: 'crack', color: 'var(--game-shield)' },
				{ ...hull, icon: 'flares', color: 'var(--game-hull)' }
			]);
			groups.push([{ ...range, icon: 'range' }]);
		} else if (!item.mount && next) {
			const [without, fitted] = owned ? [{ ...ship, ...next }, ship] : [ship, { ...ship, ...next }];
			const gives = compare(without, fitted)
				.filter(({ label }) => !['Mass', 'Free space'].includes(label))
				.slice(0, AT_A_GLANCE);
			if (gives.length)
				groups.push(
					gives.map((change) => ({
						icon: change.icon,
						label: change.label,
						text: signed(change),
						unit: change.unit,
						note: `${amount(change.was)} without it, ${amount(change.value)} with it`,
						color: isBetter(change) ? 'var(--orb-success)' : 'var(--orb-danger)'
					}))
				);
		}
		if (carried)
			groups.push([
				{
					icon: null,
					label: carried.ammo.name,
					text: String(carried.count),
					note: 'What your ship carries of them',
					color: carried.tone
				}
			]);
		if (item.mass)
			groups.push([
				{
					icon: 'weight',
					label: 'Upgrade space',
					text: String(item.mass),
					unit: 't',
					note: `${space - used} t is free on your ship`
				}
			]);
		return groups;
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
		const priced = (index: number, name: string, fit: ShipFit): OutfitPlace => {
			const cost = refitCost(ship, fit, discount);
			const share = cost > 0 ? 1 - discount : 1;
			const old = index < 0 ? null : ship.mounts[index];
			const resale = outfit.price - (fitValue(fit) - fitValue(ship));
			return {
				index,
				name,
				holds: old && {
					id: old,
					name: mountName(ship, index)!,
					resale: Math.round(resale * share)
				},
				next: fit,
				price: Math.round(outfit.price * share),
				cost,
				used: spaceUsed(fit),
				cant: problem(outfit, index)
			};
		};
		if (!outfit.mount) return next ? [priced(-1, outfit.name, next)] : [];
		return hardpoints
			.filter(({ mount }) => mount === outfit.mount)
			.map(({ index, name }) => priced(index, name, mounted(index, outfit.id)));
	});
	/** Why there's nowhere to put the shown item, or null if there is somewhere. */
	let unfit = $derived(
		blocked && (!places.length || places.every(({ cant }) => cant)) ? blocked : null
	);
	let short = $derived(
		places.length ? Math.min(...places.map(({ cost }) => cost)) - holdings.credits : 0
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

	/** Why an outfit can't go on this ship, on the hardpoint `at` if it's for one, or null if it can. */
	function problem(outfit: Outfit, at = placeFor(outfit)): string | null {
		const unsold =
			port && cantBuyOutfit(port, outfit, holdings.licenses, holdings.day, holdings.standing);
		if (unsold) return unsold;
		if (!canCarry(ship.shipClass, outfit)) return 'Doesn’t fit this ship';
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
	function numbersOf(of: SavedShip): Omit<Reading, 'was'>[] {
		const { maxSpeed, acceleration, turnRate } = statsOf(of);
		const { shield, shieldRecharge, health, healthRepair } = toughnessOf(of);
		return [
			{ label: 'Shield', icon: 'shield', value: shield },
			{ label: 'Hull', icon: 'hull', value: health },
			{ label: 'Shield recharge', icon: 'reboot', value: shieldRecharge, unit: '/s' },
			{ label: 'Hull repair', icon: 'equipmentSpare', value: healthRepair, unit: '/s' },
			{ label: 'Top speed', icon: 'engines', value: Math.round(maxSpeed), unit: 'm/s' },
			{ label: 'Acceleration', icon: 'fire', value: Math.round(acceleration), unit: 'm/s²' },
			{ label: 'Turning', icon: 'steering', value: degrees(turnRate), unit: '°/s' },
			{ label: 'Fuel', icon: 'liquids', value: fuelCapacityOf(of) },
			{ label: 'Passengers', icon: 'passengers', value: passengerRoomOf(of) },
			{ label: 'Jumps from', icon: 'signal', value: jumpDistanceOf(of), unit: 'm', less: true },
			{ label: 'Mass', icon: 'weight', value: massOf(of), unit: 't', less: true },
			{
				label: 'Free space',
				icon: 'equipment',
				value: spaceOf(of.shipClass, of) - spaceUsed(of),
				unit: 't'
			}
		];
	}

	/** Only the numbers that differ between two ships, each with what it was before. */
	function compare(before: SavedShip, after: SavedShip): Reading[] {
		const old = numbersOf(before);
		return numbersOf(after).flatMap((now, at) =>
			now.value === old[at].value ? [] : [{ ...now, was: old[at].value }]
		);
	}

	const amount = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 1 });
	const signed = ({ value, was }: Reading) =>
		`${value > was ? '+' : '−'}${amount(Math.abs(value - was))}`;
	const isBetter = ({ value, was, less = false }: Reading) => value > was !== less;

	const store = (id: OutfitId, index?: number) => onspares?.({ do: 'stow', id, index, to: 'port' });

	/** What they pay for what's on a hardpoint. */
	const resaleAt = (index: number) => formatCredits(-refitCost(ship, mounted(index, null)));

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
		onfit(at.next);
	}

	/** What can be done with something that's for sale, or on the ship. */
	function itemActions(outfit: Outfit): SpaceMenuItem[] {
		const { id, mount } = outfit;
		if (!mount && ship.outfits.includes(id)) return insideActions(id);
		const at = mount ? placeFor(outfit) : -1;
		if (problem(outfit, at)) return [];
		const old = at < 0 ? null : mountName(ship, at);
		const where = at < 0 ? '' : hardpoints[at].name.toLowerCase();
		return [
			{
				label: port
					? old
						? `Replace the ${old.toLowerCase()} on ${where}`
						: `Buy${where && ` for ${where}`}`
					: `Fit${where && ` to ${where}`}`,
				action: () => {
					lookAt(outfit);
					if (port) buying = at;
					else onfit(changed(outfit)!);
				}
			}
		];
	}

	function storeAction(id: OutfitId, index?: number): SpaceMenuItem[] {
		return port && onspares && comesOff(OUTFITS[id])
			? [{ label: 'Store it here', action: () => store(id, index) }]
			: [];
	}

	/** What can be done with something inside the ship. */
	function insideActions(id: OutfitId): SpaceMenuItem[] {
		const without = changed(OUTFITS[id]);
		if (!without || needed(OUTFITS[id])) return [];
		return [
			{
				label: port ? `Sell for ${formatCredits(-refitCost(ship, without))}` : takeOff,
				action: () => onfit(without)
			},
			...storeAction(id)
		];
	}

	/** What can be done with what's on a hardpoint. */
	function mountedActions(index: number): SpaceMenuItem[] {
		const id = ship.mounts[index];
		if (!id) return [];
		return [
			{
				label: port ? `Sell for ${resaleAt(index)}` : takeOff,
				action: () => onfit(mounted(index, null))
			},
			...storeAction(id, index)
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

	/** Esc closes the purchase first, before the game hears it. */
	function onkeydowncapture(event: KeyboardEvent) {
		if (event.key !== 'Escape' || buying === null) return;
		event.preventDefault();
		event.stopPropagation();
		void stopBuying();
	}

	function onkeydown(event: KeyboardEvent) {
		if (buying !== null || menu) return;
		// In the Sandbox the arrows still fly the ship.
		if (!port || !items.length || event.ctrlKey || event.altKey || event.metaKey) return;
		if (event.key === 'ArrowLeft') step(-1);
		else if (event.key === 'ArrowRight') step(1);
	}
</script>

<svelte:window {onkeydown} {onkeydowncapture} />

{#snippet fittedButtons(
	id: OutfitId,
	price: string,
	cant: string | null,
	takeItOff: () => void,
	index?: number
)}
	<button
		class="game-btn-secondary game-btn-small"
		title={cant ?? (port ? 'Outfitters pay what it costs' : 'Take it off your ship')}
		disabled={!!cant}
		onclick={takeItOff}>{takeOff}{price && ` · ${price}`}</button
	>
	{#if port && onspares && comesOff(OUTFITS[id])}
		<button
			class="game-btn-secondary game-btn-small"
			title={cant ?? 'Take it off and leave it here for free'}
			disabled={!!cant}
			onclick={() => store(id, index)}>Store</button
		>
	{/if}
{/snippet}

{#snippet mountedButtons(id: OutfitId, index: number)}
	{@render fittedButtons(
		id,
		port ? resaleAt(index) : '',
		null,
		() => onfit(mounted(index, null)),
		index
	)}
{/snippet}

{#snippet sizeLetter(outfit: Outfit)}
	{@const letter = letterOf(outfit)}
	{#if letter}
		<span class="shrink-0 text-sm opacity-80" title="Class {letter}">{letter}</span>
	{/if}
{/snippet}

{#snippet glance()}
	<div class="overflow-hidden">
		<ul class="pairs m-0 -ml-[calc(0.75rem+1px)]! flex list-none flex-wrap gap-x-3 gap-y-2 p-0">
			{#each glances as counts, at (at)}
				<li class="m-0 border-l border-border pl-3">
					<ul class="m-0 flex list-none gap-2 p-0">
						{#each counts as { icon, label, text, unit, note, color } (label)}
							<li class="m-0 min-w-12">
								<HoverTip class="count-tip pointer-events-auto flex flex-col items-center gap-1">
									<span class="text-orb-highlight" style:color>
										{#if icon}
											<StatusIcon {icon} class="size-(--glance-icon,1.75rem)" />
										{:else if carried}
											<AmmoIcon shape={carried.ammo.shape} class="size-(--glance-icon,1.75rem)" />
										{/if}
									</span>
									<span class="sr-only">{label}</span>
									<span
										class="game-text text-lg leading-none whitespace-nowrap text-white tabular-nums"
									>
										{text}{#if unit}<span class="text-sm text-orb-muted">&nbsp;{unit}</span>{/if}
									</span>
									{#snippet tip()}
										<span class="block border border-border bg-bg-deep px-3 py-1.5">
											<span class="block text-white">{label}: {text}{unit ? ` ${unit}` : ''}</span>
											{#if note}<span class="block text-sm text-orb-muted">{note}</span>{/if}
										</span>
									{/snippet}
								</HoverTip>
							</li>
						{/each}
					</ul>
				</li>
			{/each}
		</ul>
	</div>
{/snippet}

{#snippet shipColumn()}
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
					title="{name}: {mountName(ship, index) ?? 'empty'}"
					onclick={() => pickSlot(index, mount)}
					oncontextmenu={(event) =>
						openMenu(event, mountName(ship, index) ?? name, mountedActions(index))}
					>{index + 1}</button
				>
			{/if}
		{/each}
	</div>
	<div>
		<div class="mb-1 flex items-baseline justify-between">
			<span class="game-label">Upgrade space</span>
			<span class="text-white tabular-nums">{used} of {space} t</span>
		</div>
		<Blocks lit={spaceBlocks(after)} was={spaceBlocks(used)} of={BLOCKS} />
	</div>
	{#each banks as { mount, points } (mount)}
		<h3 class="game-heading">{MOUNTS[mount]}s</h3>
		<ul class="m-0 flex list-none flex-col gap-1 p-0" aria-label="{MOUNTS[mount]}s">
			{#each points as { index, name } (index)}
				{@const id = ship.mounts[index]}
				<li class="m-0 flex flex-col gap-1">
					<button
						class="game-tile"
						aria-pressed={index === slot}
						aria-label="{name}: {mountName(ship, index) ?? 'empty'}"
						onclick={() => pickSlot(index, mount)}
						oncontextmenu={(event) =>
							openMenu(event, mountName(ship, index) ?? name, mountedActions(index))}
					>
						<span class="w-4 shrink-0 text-sm opacity-80">{index + 1}</span>
						<span class={['min-w-0 flex-1 truncate', !id && 'opacity-70']}>
							{mountName(ship, index) ?? 'Empty'}
						</span>
						{#if id}{@render sizeLetter(OUTFITS[id])}{/if}
					</button>
					{#if id && index === slot}
						<div class="flex flex-wrap gap-1">{@render mountedButtons(id, index)}</div>
					{/if}
				</li>
			{/each}
		</ul>
	{/each}
	{#if slots.length}
		{@const at = slots.findIndex(({ index }) => index === slot)}
		{@const fitted = at < 0 ? null : ship.mounts[slot]}
		<h3 class="game-heading">Secondaries</h3>
		<div class="game-slots" role="group" aria-label="Secondaries">
			{#each slots as { index, mount }, number (index)}
				{@const id = ship.mounts[index]}
				{@const held = id && OUTFITS[id].weapon ? stores(OUTFITS[id]) : null}
				<SlotTile
					key={number + 1}
					shape={held?.ammo.shape ?? null}
					label={held ? (held.ammo.one ?? held.ammo.name) : 'Empty'}
					tone={held?.tone}
					count={held ? String(held.count) : ''}
					aria-pressed={index === slot}
					title="Slot {number + 1}: {mountName(ship, index) ?? 'empty'}"
					onclick={() => pickSlot(index, mount)}
					oncontextmenu={(event) =>
						openMenu(event, mountName(ship, index) ?? `Slot ${number + 1}`, mountedActions(index))}
				/>
			{/each}
		</div>
		{#if fitted}
			<div class="flex flex-wrap items-center gap-1">
				{#if slots.length > 1}
					<button
						class="game-btn-secondary game-btn-small game-btn-icon"
						aria-label="Move to slot {at}"
						title="Move to slot {at}"
						disabled={!at}
						onclick={() => move(slot, slots[at - 1].index)}>◀</button
					>
					<button
						class="game-btn-secondary game-btn-small game-btn-icon"
						aria-label="Move to slot {at + 2}"
						title="Move to slot {at + 2}"
						disabled={at === slots.length - 1}
						onclick={() => move(slot, slots[at + 1].index)}>▶</button
					>
				{/if}
				{@render mountedButtons(fitted, slot)}
			</div>
		{:else if !slotsForSale}
			<p class="m-0 text-sm text-orb-muted">Nothing for these slots is for sale here today.</p>
		{/if}
	{/if}
	{#if ship.outfits.length}
		<h3 class="game-heading">Equipment</h3>
		<ul class="m-0 flex list-none flex-col gap-1 p-0" aria-label="Equipment on the ship">
			{#each ship.outfits as id (id)}
				<li class="m-0 flex flex-col gap-1">
					<button
						class="game-tile"
						aria-pressed={id === item?.id}
						onclick={() => lookAt(OUTFITS[id])}
						oncontextmenu={(event) => openMenu(event, OUTFITS[id].name, insideActions(id))}
					>
						<span class="min-w-0 flex-1 truncate">{OUTFITS[id].name}</span>
						{@render sizeLetter(OUTFITS[id])}
					</button>
					{#if id === item?.id && next}
						{@const without = next}
						<div class="flex flex-wrap gap-1">
							{@render fittedButtons(
								id,
								port ? formatCredits(-refitCost(ship, without)) : '',
								blocked,
								() => onfit(without)
							)}
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

<div class="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-4 max-xl:overflow-y-auto sm:px-5">
	{#if item}
		<div class="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2">
			<Segmented
				label="Kind"
				options={groups.map((id) => ({ id, label: OUTFIT_GROUPS[id] }))}
				value={group}
				onpick={pickGroup}
			/>
			{#if letters.length > 1}
				<Segmented
					label="Size class"
					options={[{ id: 'all', label: 'Any class' }, ...letters.map((id) => ({ id, label: id }))]}
					value={letter}
					onpick={(id) => (chosenLetter = id)}
				/>
			{/if}
		</div>
	{/if}
	<div
		class="flex flex-col gap-4 xl:grid xl:min-h-0 xl:flex-1 xl:grid-cols-[18rem_minmax(0,1fr)_22rem] xl:grid-rows-[minmax(0,1fr)]"
	>
		<div class="flex flex-col gap-3 max-xl:order-last xl:min-h-0">
			{#if port && onspares}
				<TuneTabs
					tabs={[
						['fitted', 'Your ship'],
						['stored', 'Storage', stored]
					]}
					bind:tab={shipTab}
					label="Your equipment"
					sticky={false}
				/>
			{/if}
			<div class="flex flex-col gap-3 xl:min-h-0 xl:flex-1 xl:overflow-y-auto xl:pr-2">
				{#if port && onspares && shipTab === 'stored'}
					<Spares
						{port}
						{holdings}
						placeFor={(spare) => placeFor(OUTFITS[spare.id])}
						onchange={onspares}
					/>
				{:else}
					{@render shipColumn()}
				{/if}
			</div>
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
					light={weapon ? toHex(weapon.color) : undefined}
					draw={(ctx, size, angle, tilt) => show(ctx, item, size, angle, tilt)}
					live={weapon && !weapon.repairs ? turning(weapon) : null}
					onmenu={(event) => openMenu(event, item.name, itemActions(item))}
					class="h-72 shrink-0 sm:h-96 xl:h-auto xl:min-h-0 xl:flex-1"
				>
					<div class="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-3 p-4">
						<div class="heading flex items-start gap-3">
							{#if letterOf(item)}
								<div class="emblem">
									<span class="game-label">Class</span>
									<span class="game-text text-3xl leading-none text-white">{letterOf(item)}</span>
								</div>
							{/if}
							<div class="min-w-0">
								<p class="game-kicker m-0">{OUTFIT_GROUPS[item.group]}</p>
								<h3 class="game-title">{item.name}</h3>
							</div>
						</div>
						<div class="heading tags flex flex-wrap gap-2">
							{#if aboard}<span class="aboard game-tag">On your ship</span>{/if}
							{#if weapon && !weapon.repairs}
								<HoverTip class="game-tag pointer-events-auto">
									{DAMAGE_TYPES[weapon.type].name}
									{#snippet tip()}
										<span class="tag-tip">{DAMAGE_TYPES[weapon.type].description}</span>
									{/snippet}
								</HoverTip>
							{/if}
							{#if !item.soldBy && !item.notSold}
								<HoverTip class="game-tag pointer-events-auto gap-2">
									Tech {outfitTech(item)}
									<span class="block w-14"><Blocks lit={outfitTech(item)} of={SHOP.levels} /></span>
									{#snippet tip()}<span class="tag-tip">{sellers}</span>{/snippet}
								</HoverTip>
							{/if}
						</div>
					</div>
					{#if glances.length}
						<div class="glance pointer-events-none absolute top-4 right-4 px-3 py-2 max-sm:hidden">
							{@render glance()}
						</div>
					{/if}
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
				<ShowRail
					large
					{items}
					picked={item.id}
					label={OUTFIT_GROUPS[group]}
					corner={letterOf}
					onpick={({ id }) => (chosen = id)}
					onmenu={(event, outfit) => openMenu(event, outfit.name, itemActions(outfit))}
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
				<div class="sm:hidden">{@render glance()}</div>
				<TuneTabs tabs={PAGES} bind:tab={page} label="About the {item.name}" sticky={false} />
				<div class="flex flex-col gap-3 xl:min-h-0 xl:flex-1 xl:overflow-y-auto xl:pr-2">
					{#if page === 'overview'}
						<p class="m-0 text-orb-highlight">{item.description}</p>
						{#if carried && weapon?.repairs}
							{@const { health } = toughnessOf(ship)}
							{@const mends = mendsOf(weapon, health, SHIPS[ship.shipClass].stats.length)}
							<p class="m-0 text-white">
								Each one mends about {Math.round(mends?.hull ?? 0).toLocaleString('en-US')} of your
								{health.toLocaleString('en-US')} hull.
							</p>
						{/if}
						{#if stats.length}
							<h4 class="game-heading">
								{replaced && replaced !== item.id
									? `Next to your ${OUTFITS[replaced].name.toLowerCase()}`
									: 'Damage and range'}
							</h4>
							<Gauges gauges={stats} changes />
						{/if}
						{#if changes.length}
							<h4 class="game-heading">{owned ? 'Your ship without it' : 'Your ship with it'}</h4>
							<dl class="changes m-0 tabular-nums">
								{#each changes as change (change.label)}
									{@const { label, icon, value, unit, was } = change}
									<dt class="flex items-center gap-2 text-orb-muted">
										<StatusIcon {icon} class="size-4" />
										{label}
									</dt>
									<dd class="text-orb-muted">
										<span class="sr-only">From</span>
										{amount(was)}
										<span aria-hidden="true">→</span>
										<span class="sr-only">to</span>
										<span class="text-white">{amount(value)}</span>
										{unit}
									</dd>
									<dd class={isBetter(change) ? 'text-(--orb-success)' : 'text-(--orb-danger)'}>
										{signed(change)}
									</dd>
								{/each}
							</dl>
						{/if}
					{:else}
						{#if facts.length}
							<h4 class="game-heading">How it works</h4>
							<dl class="game-facts">
								{#each facts as [label, value] (label)}
									<dt>{label}</dt>
									<dd>{value}</dd>
								{/each}
							</dl>
						{/if}
						{#if carried}
							<h4 class="game-heading">{carried.ammo.name}</h4>
							<p class="m-0 text-orb-muted">
								Your ship carries {carried.count}. Ports sell more for
								{formatCredits(carried.ammo.price)} each.
							</p>
						{/if}
						<h4 class="game-heading">{classTag(outfitClass(item))}</h4>
						<p class="m-0 text-orb-muted">
							{outfitClass(item)
								? `The class is the size of ship it’s made for. Yours is class ${ownClass}, but it can take any class that fits.`
								: 'This has no class, as it’s the same on a ship of any size.'}
						</p>
						<h4 class="game-heading">Buying and selling</h4>
						<p class="m-0 text-orb-muted">
							{sellers}
							{#if license}You need the {LICENSES[license].name.toLowerCase()} to buy it.{/if}
						</p>
						<p class="m-0 text-orb-muted">Outfitters pay what it costs when you sell it.</p>
					{/if}
				</div>
				<div class="game-rule flex shrink-0 flex-col gap-3">
					{#if port}
						<div class="flex flex-col gap-1">
							<div class="flex items-baseline justify-between gap-4">
								<span class="game-label">{owned ? 'They pay you' : 'Price'}</span>
								<span
									class="game-text text-2xl leading-none whitespace-nowrap text-white tabular-nums"
								>
									{formatCredits(
										owned && next ? -refitCost(ship, next) : Math.round(item.price * (1 - discount))
									)}
								</span>
							</div>
							<div class="flex items-baseline justify-between gap-4">
								<span class="game-label">Your credits</span>
								<span class="text-sm whitespace-nowrap text-orb-muted tabular-nums"
									>{formatCredits(holdings.credits)}</span
								>
							</div>
						</div>
					{/if}
					{#if unfit}
						<p class="m-0 text-(--orb-warning)">{unfit}.</p>
					{:else if short > 0 && !freeShops}
						<p class="m-0 text-right text-sm text-(--orb-warning) tabular-nums">
							{formatCredits(short)} short
						</p>
					{/if}
					{#if port && !owned}
						<button
							class="game-btn-primary"
							aria-haspopup="dialog"
							disabled={!!unfit}
							bind:this={buyButton}
							onclick={() => (buying = place)}>Purchase</button
						>
					{:else}
						<button
							class="game-btn-primary"
							disabled={!!blocked || !next}
							onclick={() => next && onfit(next)}
						>
							{#if owned}
								{port ? 'Sell it' : 'Take it off'}
							{:else if place >= 0}
								{item.mount === 'secondary' ? 'Put in' : 'Fit to'}
								{hardpoints[place].name.toLowerCase()}
							{:else}
								Fit it
							{/if}
						</button>
					{/if}
				</div>
			</div>
		{/if}
	</div>
</div>
{#if buying !== null && item && places.length}
	<OutfitPurchase
		{item}
		{places}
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
	.glance {
		background: var(--game-well);
	}

	.changes {
		display: grid;
		grid-template-columns: 1fr auto auto;
		align-items: baseline;
		gap: 0.25rem 0.75rem;
	}

	.changes dd {
		margin: 0;
		text-align: right;
		white-space: nowrap;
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

	.aboard {
		border-color: var(--orb-border-strong);
		background: color-mix(in srgb, var(--orb-highlight) 30%, var(--orb-bg-deep));
		color: white;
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

	@container (height < 17rem) or (width < 30rem) {
		.tags {
			margin-left: 2.75rem;
		}
	}

	@container (width < 30rem) {
		.tags {
			margin-right: 2.75rem;
		}
	}

	@container (height < 17rem) or (width < 46rem) {
		.glance {
			--glance-icon: 1.25rem;
		}
	}

	@container (height < 17rem) {
		.glance {
			right: 3.5rem;
		}
	}

	@container (width < 46rem) {
		.glance .pairs {
			flex-direction: column;
			row-gap: 0.25rem;
		}

		.glance .pairs ul {
			flex-direction: column;
			gap: 0.25rem;
		}

		.glance :global(.count-tip) {
			flex-direction: row;
			gap: 0.5rem;
		}

		@media (width >= 40rem) {
			.heading {
				padding-right: 8rem;
			}
		}
	}
</style>
