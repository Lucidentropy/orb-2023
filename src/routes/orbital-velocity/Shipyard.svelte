<script module lang="ts">
	import type { CareerId, ShipClassId, ShipFit, TestShip } from '$lib/types/orbitalVelocity';

	/** Something to do with the pilot's ships at a yard. */
	export type HangarChange =
		| { keep: ShipClassId }
		| { fly: string }
		| { sell: string }
		| { rename: string; name: string };

	/** What testers can do beyond picking a ship of any class. */
	export interface ShipTests {
		onpick: (test: TestShip, fit: ShipFit) => void;
		/** Whether Space fires every weapon in the game in turn, one each time it's held. */
		cycling: boolean;
		oncycle: (on: boolean) => void;
		/** Whether they may switch to the special ships. */
		specials: boolean;
	}

	/** Which ships were shown last and which sections about them were folded, kept while the window is closed. */
	const last = $state<{
		tests: boolean;
		kind: CareerId | 'all';
		letter: string;
		specials: boolean;
		folded: Record<string, boolean>;
	}>({
		tests: true,
		kind: 'all',
		letter: 'all',
		specials: false,
		folded: { maker: true }
	});
</script>

<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { CAREERS } from '$lib/data/orbitalVelocity/careers';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { CARGO_GROUPS, specialtyTons } from '$lib/data/orbitalVelocity/cargoGroups';
	import { minedRoomText } from '$lib/data/orbitalVelocity/mining';
	import { seatsOn } from '$lib/data/orbitalVelocity/crew';
	import { SHIP_MAKERS } from '$lib/data/orbitalVelocity/makers';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import {
		cantCarry,
		cantSell,
		FLEET,
		fleetFull,
		fleetSize,
		SHIP_NAME_MOST,
		shipNameOf,
		whereStored
	} from '$lib/data/orbitalVelocity/hangar';
	import { kitOf } from '$lib/data/orbitalVelocity/fighterKits';
	import { OUTFITS } from '$lib/data/orbitalVelocity/outfits';
	import AbilityList from './AbilityList.svelte';
	import { PICTURES } from '$lib/data/orbitalVelocity/pictures';
	import { shipDiscountAt } from '$lib/data/orbitalVelocity/law';
	import { apartWith } from '$lib/data/orbitalVelocity/systems';
	import {
		cantBuyShip,
		sellsShip,
		shipPrice,
		swapCost,
		tradeInOf,
		LICENSES,
		SHOP,
		shipLicenses,
		shipTech
	} from '$lib/data/orbitalVelocity/prices';
	import { humanHeight, metersLong } from '$lib/data/orbitalVelocity/humanHeight';
	import { classLabel, sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import { sizePerks } from '$lib/data/orbitalVelocity/sizeNotes';
	import { systemOf } from '$lib/data/orbitalVelocity/goods';
	import { TEST_SHIPS, testShipFit } from '$lib/data/orbitalVelocity/testShips';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import type {
		PilotHoldings,
		SavedShip,
		ShipClass,
		ShipMakerId,
		StoredShip,
		SystemObject
	} from '$lib/types/orbitalVelocity';
	import { CAREER_ICONS } from './careerIcons';
	import HumanHeight from './HumanHeight.svelte';
	import ShipPurchase, { type Purchase } from './ShipPurchase.svelte';
	import { reachOfPicture, type Pose, type Reach } from './shipReach';
	import SpaceMenu, { type SpaceMenuItem } from './SpaceMenu.svelte';
	import Blocks from './ui/Blocks.svelte';
	import ClassBuffs from './ui/ClassBuffs.svelte';
	import Gauges, { type Gauge } from './ui/Gauges.svelte';
	import HoverTip from './ui/HoverTip.svelte';
	import Human from './ui/Human.svelte';
	import MakerMark from './ui/MakerMark.svelte';
	import Segmented from './ui/Segmented.svelte';
	import ShipCard from './ui/ShipCard.svelte';
	import ShowRail from './ui/ShowRail.svelte';
	import ShowStage from './ui/ShowStage.svelte';
	import StatusIcon, { type StatusIconId } from './ui/StatusIcon.svelte';
	import Toggle from './ui/Toggle.svelte';
	import TuneTabs from './ui/TuneTabs.svelte';

	/** The share of its picture's size that `preview` makes a ship's length. */
	const FILLS = 0.8;
	const PAGES = [
		['background', 'Background'],
		['specs', 'Specs']
	] as const;

	interface Props {
		current: ShipClassId;
		/** The port, whose tech level decides what's for sale, or null where every ship is there for free. */
		port: SystemObject | null;
		/** The pilot's own ship, which is taken in against a new one. */
		own: SavedShip;
		holdings: PilotHoldings;
		/** The pilot can buy what they can’t afford. */
		freeShops?: boolean;
		/** Draws a ship in the middle of a square canvas `size` CSS pixels wide, or straight onto the game's canvas without one. */
		preview: (
			ctx: CanvasRenderingContext2D | null,
			ship: ShipClass,
			size: number,
			angle?: number,
			id?: string,
			tilt?: number
		) => void;
		onswap: (id: ShipClassId) => void;
		/** Buys a ship and keeps the pilot's own at this yard, flies or sells one that's kept here, or names one. */
		onhangar?: (change: HangarChange) => void;
		/** Adds the test ships, for those who may fly them. */
		tests?: ShipTests;
	}

	let {
		current,
		port,
		own,
		holdings,
		freeShops = false,
		preview,
		onswap,
		onhangar,
		tests
	}: Props = $props();

	const every = Object.values(SHIPS);
	const tiers = Math.max(...every.map(shipTech));
	const colorOf = (id: ShipMakerId) => toHex(SHIP_MAKERS[id].drive.color);

	let discount = $derived(port ? shipDiscountAt(port, holdings) : 0);
	let sold = $derived(
		every
			.filter((ship) =>
				port
					? sellsShip(port, ship, holdings.day)
					: !!ship.special === !!(tests?.specials && last.specials)
			)
			.toSorted((a, b) => shipPrice(a.id) - shipPrice(b.id))
	);
	let makers = $derived([...new Set(sold.map(({ maker }) => maker))]);

	/** The maker whose ships are shown, whatever kind they are, or null for everyone's. */
	let from = $state<ShipMakerId | null>(null);
	let classes = $derived(
		tests && last.tests ? TEST_SHIPS.map(({ shipClass }) => shipClass) : sold.map(({ id }) => id)
	);
	function showSpecials(on: boolean) {
		last.specials = on;
		if (on) last.tests = false;
		if (from && !makers.includes(from)) from = null;
	}
	/** The careers there are ships for here. */
	let kinds = $derived(
		CAREERS.filter(({ id }) => classes.some((ship) => SHIPS[ship].career === id))
	);
	let kind = $derived(kinds.some(({ id }) => id === last.kind) ? last.kind : 'all');
	const ofKind = (ship: ShipClassId) => kind === 'all' || SHIPS[ship].career === kind;
	const letterOf = (ship: ShipClassId) => sizeClassOf(SHIPS[ship]).letter;
	/** The size classes there are to pick from, of the maker or kind that's shown. */
	let letters = $derived(
		[
			...new Set(
				classes
					.filter((ship) =>
						from && !(tests && last.tests) ? SHIPS[ship].maker === from : ofKind(ship)
					)
					.map(letterOf)
			)
		].toSorted()
	);
	let letter = $derived(letters.some((one) => one === last.letter) ? last.letter : 'all');
	const ofClass = (ship: ShipClassId) => letter === 'all' || letterOf(ship) === letter;
	let ships = $derived(
		sold.filter(({ id, maker }) => (from ? maker === from : ofKind(id)) && ofClass(id))
	);

	interface ShipCalling {
		name: string;
		icon: StatusIconId;
		about: string;
		edge?: string;
	}

	/** What to tell about a ship's class, or null for one without. */
	function callingOf({ career }: ShipClass): ShipCalling | null {
		const found = CAREERS.find((one) => one.id === career);
		if (!found) return null;
		return {
			name: `${found.name} class`,
			icon: CAREER_ICONS[found.id],
			about: `${found.about}. ${found.plays}`,
			edge: found.edgeBuilt ? found.edge : undefined
		};
	}

	/** One of the pilot's ships: the one they fly, or one `stored` at a yard. */
	interface Owned {
		id: string;
		name: string;
		ship: SavedShip;
		stored: StoredShip | null;
	}

	let hangar = $derived(port ? holdings.hangar : []);
	let fleet = $derived({ ship: own, hangar });
	let full = $derived(fleetFull(fleet));
	let owned = $derived<Owned[]>([
		{ id: 'flown', name: shipNameOf(own), ship: own, stored: null },
		...hangar.map((stored) => ({
			id: stored.id,
			name: shipNameOf(stored.ship),
			ship: stored.ship,
			stored
		}))
	]);
	/** Whether the yard's ships are shown, or the pilot's own. */
	let showing = $state<'sale' | 'yours'>('sale');
	let keptId = $state('flown');
	/** The one of the pilot's ships that's shown, or null while the yard's are. */
	let kept = $derived(
		showing === 'yours' ? (owned.find(({ id }) => id === keptId) ?? owned[0]) : null
	);
	const testShips = TEST_SHIPS.map((test) => ({ ...test, fit: testShipFit(test) }));
	let testShipsShown = $derived(
		testShips.filter(({ shipClass }) => ofKind(shipClass) && ofClass(shipClass))
	);
	const flying = ({ shipClass, fit }: (typeof testShips)[number]) =>
		!!fit &&
		own.shipClass === shipClass &&
		JSON.stringify([own.mounts, own.outfits]) === JSON.stringify([fit.mounts, fit.outfits]);
	let testId = $state(testShips.find(flying)?.id);
	/** The test ship that's shown, or null while other ships are. */
	let tested = $derived(
		tests && last.tests
			? (testShipsShown.find(({ id }) => id === testId) ?? testShipsShown[0])
			: null
	);
	/** The kept ship that the pilot has asked to sell, until they say they mean it. */
	let selling = $state<string | null>(null);

	/** The ways to pay for the ship that's shown, while the pilot decides. */
	let buying = $state<Purchase[] | null>(null);
	let buyButton = $state<HTMLButtonElement>();
	let menu = $state.raw<{ x: number; y: number; title: string; items: SpaceMenuItem[] } | null>(
		null
	);

	let chosen = $state<ShipClassId | null>(null);
	let ship = $derived(
		kept || tested
			? SHIPS[kept?.ship.shipClass ?? tested!.shipClass]
			: (ships.find(({ id }) => id === chosen) ??
					ships.find(({ id }) => id !== current && shipPrice(id) >= shipPrice(current)) ??
					ships.find(({ id }) => id !== current) ??
					ships[0])
	);
	let tierTone = $derived(ship.careerTier ? `var(--game-tier-${ship.careerTier})` : undefined);

	/** The pilot's own ship that's shown, which can be renamed. */
	let yoursShown = $derived(kept ?? (port && ship?.id === current ? owned[0] : null));
	/** The new name being typed, and the ID of the ship it's for. */
	let renaming = $state<{ id: string; name: string } | null>(null);
	let nameButton = $state<HTMLButtonElement>();

	/** Closes the name field, and goes back to the name it was opened from. */
	async function stopRenaming() {
		renaming = null;
		await tick();
		nameButton?.focus();
	}

	function rename(event: SubmitEvent) {
		event.preventDefault();
		if (renaming) onhangar?.({ rename: renaming.id, name: renaming.name });
		void stopRenaming();
	}

	/** Whether a ship was left at this yard. */
	const isHere = (stored: StoredShip) =>
		!!port && stored.port === port.id && stored.system === (apartWith(port) ?? systemOf(port))?.id;

	/** How a card shows one of the pilot's ships: the one they're in, or one `stored` at a yard. */
	function ownedAs(stored: StoredShip | null) {
		if (stored) return isHere(stored) ? 'here' : 'away';
		return port ? 'docked' : 'flying';
	}

	/** The same for a ship of a class they have one of, the nearest one if there are more. */
	function ownedClass(id: ShipClassId) {
		if (id === current) return ownedAs(null);
		const kept = hangar.filter(({ ship }) => ship.shipClass === id);
		return kept.length ? ownedAs(kept.find(isHere) ?? kept[0]) : undefined;
	}

	/** What a ship is fitted with, each thing once with how many there are. */
	function fittings({ mounts, outfits }: ShipFit): string {
		const counts = new Map<string, number>();
		for (const id of [...mounts, ...outfits])
			if (id) counts.set(OUTFITS[id].name, (counts.get(OUTFITS[id].name) ?? 0) + 1);
		return [...counts].map(([name, count]) => (count > 1 ? `${count} × ${name}` : name)).join(', ');
	}

	/** Whether the ship is being compared to a person. */
	let measuring = $state(false);
	let reach = $derived(ship && PICTURES.ships[ship.id]?.stand);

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

	/** Draws one ship on the game's own canvas, whatever is picked by the time it's drawn. */
	const turning = (ship: ShipClass) => (size: number, angle: number, tilt: number) =>
		preview(null, ship, size, angle, 'showroom', tilt);

	const askingPrice = (id: ShipClassId) => Math.round(shipPrice(id) * (1 - discount));

	function focused(field: HTMLInputElement) {
		field.focus();
		field.select();
	}

	const degrees = (radians: number) => Math.round((radians * 180) / Math.PI);

	let mine = $derived(kept ? !kept.stored : tested ? flying(tested) : ship?.id === current);
	let page = $state<(typeof PAGES)[number][0]>('background');
	/** The description's paragraphs. */
	let story = $derived(ship ? ship.description.split(/\n{2,}/) : []);

	/** A number with the highest among all ships, and what the pilot's own ship has. */
	const gauge = (
		label: string,
		read: (ship: ShipClass) => number,
		more?: Partial<Gauge>
	): Gauge => ({
		label,
		value: read(ship),
		most: Math.max(...every.filter(({ special }) => !port || !special).map(read)),
		was: read(SHIPS[current]),
		...more
	});
	let flight = $derived([
		gauge('Top speed', ({ stats }) => stats.maxSpeed, { unit: ' m/s' }),
		gauge('Acceleration', ({ stats }) => stats.acceleration, { unit: ' m/s²' }),
		gauge('Turning', ({ stats }) => degrees(stats.turnRate), { unit: '°/s' })
	]);
	let protection = $derived([
		gauge('Hull', ({ specs }) => specs.health, { tone: 'var(--game-hull)', scale: 'wide' }),
		gauge('Shield', ({ specs }) => specs.shield, { tone: 'var(--game-shield)', scale: 'wide' })
	]);
	let weapons = $derived([
		gauge('Guns', ({ specs }) => specs.guns, { scale: 'count' }),
		gauge('Turrets', ({ specs }) => specs.turrets, { scale: 'count' })
	]);
	let room = $derived([
		gauge('Cargo', ({ specs }) => specs.cargo, { unit: 't' }),
		gauge('Passengers', ({ specs }) => specs.passengers),
		gauge('Crew seats', ({ id }) => seatsOn(id)),
		gauge('Upgrade space', ({ specs }) => specs.upgradeSpace, { unit: 't' })
	]);
	let pairs = $derived<{ label: string; counts: (Gauge & { icon: StatusIconId })[] }[]>([
		{
			label: 'Protection',
			counts: [
				{ ...protection[0], icon: 'hull' },
				{ ...protection[1], icon: 'shield' }
			]
		},
		{
			label: 'Weapons',
			counts: [
				{ ...weapons[0], icon: 'guns' },
				{ ...weapons[1], icon: 'turrets' }
			]
		},
		{
			label: 'Room',
			counts: [
				{ ...room[0], icon: 'cargo' },
				{ ...room[1], icon: 'passengers' },
				{ ...room[2], icon: 'crew' }
			]
		}
	]);
	/** Which yards sell the ship, in words. */
	let sellers = $derived.by(() => {
		if (!ship) return '';
		if (ship.special || ship.notSold) return 'Yards don’t sell this ship.';
		const tech = shipTech(ship);
		const seller = shipLicenses(ship).flatMap((license) => LICENSES[license].from ?? [])[0];
		if (seller)
			return `Only ${FACTIONS[seller.faction].name}’s yards sell this ship, whatever their tech. Up to tech ${tech}, it’s only in stock some days.`;
		if (tech < 3) return 'Every yard’s tech is high enough to sell this ship.';
		if (tech >= SHOP.levels) return `It takes a tech ${tech} yard to sell this ship.`;
		return `It takes a yard of tech ${tech} or higher to sell this ship. At a tech ${tech} yard it’s only in stock some days.`;
	});

	function step(by: number) {
		renaming = null;
		if (kept) {
			keptId = owned[(owned.indexOf(kept) + by + owned.length) % owned.length].id;
			return;
		}
		if (tested) {
			const at = testShipsShown.indexOf(tested) + by + testShipsShown.length;
			testId = testShipsShown[at % testShipsShown.length].id;
			return;
		}
		const at = ships.indexOf(ship);
		chosen = ships[(at + by + ships.length) % ships.length].id;
	}

	function buy() {
		chosen = ship.id;
		onswap(ship.id);
	}

	async function stopBuying() {
		buying = null;
		await tick();
		buyButton?.focus();
	}

	function purchase(way: Purchase) {
		buying = null;
		if (way === 'replace') return buy();
		chosen = ship.id;
		onhangar?.({ keep: ship.id });
	}

	function fly(id: string) {
		keptId = 'flown';
		onhangar?.({ fly: id });
	}

	function sell(id: string) {
		selling = null;
		onhangar?.({ sell: id });
	}

	/** Shows one of the pilot's ships, whichever ships are shown now. */
	function showOwned(id: string) {
		renaming = null;
		selling = null;
		showing = 'yours';
		keptId = id;
	}

	/** What can be done with one of the pilot's own ships. */
	function ownedActions({ id, ship: mine, stored }: Owned): SpaceMenuItem[] {
		if (!onhangar) return [];
		const items: SpaceMenuItem[] = [];
		if (stored && isHere(stored)) {
			items.push({
				label: 'Fly it',
				action: () => (cantCarry(holdings, mine) ? showOwned(id) : fly(id))
			});
			if (!cantSell(mine))
				items.push({
					label: `Sell it for ${formatCredits(tradeInOf(mine, holdings.deals))}`,
					action: () => {
						showOwned(id);
						selling = id;
					}
				});
		}
		items.push({
			label: 'Rename',
			action: () => {
				showOwned(id);
				renaming = { id, name: mine.name ?? '' };
			}
		});
		return items;
	}

	/** Ways to buy a ship, and the pilot's ships here that they could fly instead. */
	function saleActions({ id }: ShipClass): SpaceMenuItem[] {
		const ask = (ways: Purchase[]) => () => {
			chosen = id;
			if (!cantBuyShip(port!, SHIPS[id], holdings.licenses, holdings.day)) buying = ways;
		};
		const items: SpaceMenuItem[] = [];
		if (id !== current) {
			if (onhangar) items.push({ label: 'Buy', action: ask(['keep']) });
			items.push({
				label: `Replace your ${SHIPS[current].name.toLowerCase()}`,
				action: ask(['replace'])
			});
		}
		if (onhangar)
			for (const { id: other, name, ship: mine, stored } of owned)
				if (stored && isHere(stored))
					items.push({
						label: `Switch to ${name}`,
						action: () => (cantCarry(holdings, mine) ? showOwned(other) : fly(other))
					});
		return items;
	}

	function openMenu(event: MouseEvent, title: string, items: SpaceMenuItem[]) {
		const frame = (event.currentTarget as HTMLElement).closest('.game-frame');
		if (!port || !frame || !items.length) return;
		event.preventDefault();
		const { left, top } = frame.getBoundingClientRect();
		menu = { x: event.clientX - left, y: event.clientY - top, title, items };
	}

	/** Esc closes the purchase, the name field or the comparison first, before the game hears it. */
	function onkeydowncapture(event: KeyboardEvent) {
		if (event.key !== 'Escape' || !(measuring || renaming || buying)) return;
		event.preventDefault();
		event.stopPropagation();
		if (buying) void stopBuying();
		else if (renaming) void stopRenaming();
		else measuring = false;
	}

	function onkeydown(event: KeyboardEvent) {
		if (measuring || buying || menu || event.target instanceof HTMLInputElement) return;
		// In the Sandbox the arrows still fly the ship.
		if (!port || !ship || event.ctrlKey || event.altKey || event.metaKey) return;
		if (event.key === 'ArrowLeft') step(-1);
		else if (event.key === 'ArrowRight') step(1);
	}
</script>

<svelte:window {onkeydown} {onkeydowncapture} />

{#snippet brands()}
	<div class="flex flex-wrap items-center gap-1" role="group" aria-label="Maker">
		<button
			class="game-btn-secondary game-btn-small"
			aria-pressed={!from}
			onclick={() => (from = null)}>All {sold.length}</button
		>
		{#each makers as id (id)}
			<button
				class="game-btn-secondary game-btn-small game-btn-icon"
				title={SHIP_MAKERS[id].name}
				aria-label={SHIP_MAKERS[id].name}
				aria-pressed={from === id}
				onclick={() => (from = id)}
			>
				<MakerMark maker={id} class="size-4.5" />
			</button>
		{/each}
		{#if from}
			<span class="game-label ml-1 max-sm:hidden" aria-hidden="true">
				{SHIP_MAKERS[from].name} · {ships.length}
			</span>
		{/if}
	</div>
{/snippet}

{#snippet classTag({ name, icon, about, edge }: ShipCalling)}
	<HoverTip reachable class="pointer-events-auto inline-flex">
		<button type="button" class="class-tag game-tag">
			<StatusIcon {icon} class="size-5" />
			{name}
			<span class="sr-only">
				{about}{edge ? ` Only this class: ${edge}` : ''}
			</span>
		</button>
		{#snippet tip()}
			<span class="flex flex-col gap-1.5 border border-border bg-bg-deep px-3 py-2">
				<span class="game-text text-lg leading-tight text-white">{name}</span>
				<span class="block">{about}</span>
				{#if edge}
					<span class="block border-t border-border-faint pt-1.5">
						<span class="text-white">Only this class:</span>
						{edge}
					</span>
				{/if}
			</span>
		{/snippet}
	</HoverTip>
{/snippet}

{#snippet section(id: string, title: string, body: Snippet, mark?: Snippet)}
	<h4 class="game-heading">
		<button
			class="fold"
			aria-expanded={!last.folded[id]}
			onclick={() => (last.folded[id] = !last.folded[id])}
		>
			{@render mark?.()}
			{title}
			<span aria-hidden="true">{last.folded[id] ? '+' : '−'}</span>
		</button>
	</h4>
	{#if !last.folded[id]}{@render body()}{/if}
{/snippet}

{#snippet glance()}
	<div class="overflow-hidden">
		<ul class="pairs m-0 -ml-[calc(0.75rem+1px)]! flex list-none flex-wrap gap-x-3 gap-y-2 p-0">
			{#each pairs as { label: pair, counts } (pair)}
				<li class="m-0 border-l border-border pl-3">
					<ul class="m-0 flex list-none gap-2 p-0" aria-label={pair}>
						{#each counts as { icon, label, value, unit, was } (label)}
							<li class="count m-0 min-w-12">
								<HoverTip class="count-tip pointer-events-auto flex flex-col items-center gap-1">
									<StatusIcon {icon} class="size-(--glance-icon,1.75rem) text-orb-highlight" />
									<span class="sr-only">{label}</span>
									<span
										class="game-text text-lg leading-none whitespace-nowrap text-white tabular-nums"
									>
										{value.toLocaleString('en-US')}{#if unit}<span class="text-sm text-orb-muted"
												>&nbsp;{unit}</span
											>{/if}
									</span>
									{#snippet tip()}
										<span class="block border border-border bg-bg-deep px-3 py-1.5">
											<span class="block text-white"
												>{label}: {value.toLocaleString('en-US')}{unit ? ` ${unit}` : ''}</span
											>
											{#if was !== undefined && was !== value}
												<span class="block text-sm text-orb-muted"
													>Your {SHIPS[current].name.toLowerCase()} has {was.toLocaleString(
														'en-US'
													)}{unit ? ` ${unit}` : ''}</span
												>
											{/if}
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

{#snippet modes()}
	{#if port}
		<div class="shrink-0">
			<Segmented
				label="Which ships"
				options={[
					{ id: 'sale', label: 'For sale' },
					{ id: 'yours', label: `Your ships · ${fleetSize(fleet)} of ${FLEET.most}` }
				]}
				value={showing}
				onpick={(id) => (showing = id)}
			/>
		</div>
	{:else if tests}
		<div class="shrink-0">
			<Segmented
				label="Which ships"
				options={[
					{ id: 'tests', label: 'Test ships' },
					{ id: 'all', label: 'All ships' }
				]}
				value={last.tests ? 'tests' : 'all'}
				onpick={(id) => (last.tests = id === 'tests')}
			/>
		</div>
	{/if}
{/snippet}

{#if !ship}
	<div class="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 sm:px-5">
		{@render modes()}
		<p class="game-empty">
			<span>The yard has no ships for sale today.</span>
			<span>What it has changes from day to day.</span>
		</p>
	</div>
{:else}
	{@const maker = SHIP_MAKERS[ship.maker]}
	{@const size = sizeClassOf(ship)}
	{@const calling = callingOf(ship)}
	{@const yours = SHIPS[current].name.toLowerCase()}
	<div class="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-4 max-lg:overflow-y-auto sm:px-5">
		{#if port || tests || makers.length > 1}
			<div class="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2">
				{@render modes()}
				{#if !kept && letters.length > 1}
					<Segmented
						label="Size"
						options={[
							{ id: 'all', label: 'Any size' },
							...letters.map((id) => ({ id, label: id }))
						]}
						value={letter}
						onpick={(id) => (last.letter = id)}
					/>
				{/if}
				{#if !kept && !tested && from}
					{@render brands()}
				{:else if !kept && kinds.length > 1}
					<Segmented
						label="Class"
						options={[
							{ id: 'all', label: `All ${classes.length}` },
							...kinds.map(({ id, name, about }) => ({ id, label: name, title: about }))
						]}
						value={kind}
						onpick={(id) => (last.kind = id)}
					/>
				{/if}
				{#if tests?.specials}
					<div class="game-tone-admin contents">
						<Toggle
							kind="switch"
							label="Special ships"
							checked={last.specials && !tested}
							onchange={showSpecials}
						/>
					</div>
				{/if}
			</div>
		{/if}
		<div
			class="flex flex-col gap-4 lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[minmax(0,1fr)]"
		>
			<div class="flex min-w-0 flex-col gap-3 lg:min-h-0">
				<ShowStage
					id={ship.id}
					label="The {ship.name}, turning"
					light={colorOf(ship.maker)}
					length={ship.stats.length}
					meters={ship.meters}
					{reach}
					paused={measuring}
					draw={(ctx, size, angle, tilt) => preview(ctx, ship, size, angle, 'showroom', tilt)}
					live={turning(ship)}
					onmenu={(event) =>
						kept
							? openMenu(event, kept.name, ownedActions(kept))
							: openMenu(event, ship.name, saleActions(ship))}
					class="h-72 shrink-0 sm:h-96 lg:h-auto lg:min-h-0 lg:flex-1"
				>
					<div class="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-3 p-4">
						<div class="heading flex items-start gap-3">
							<div class="emblem">
								<span class="game-label">Size</span>
								<span class="game-text text-3xl leading-none text-white">{size.letter}</span>
							</div>
							<div class="min-w-0">
								<p class="game-kicker m-0 flex items-center gap-2">
									<MakerMark maker={ship.maker} />
									{#if !kept && !tested && makers.length > 1}
										<button
											class="ship-name maker-name"
											title={from ? 'Show every maker’s ships' : 'Show only their ships'}
											aria-pressed={!!from}
											onclick={() => {
												chosen = ship.id;
												from = from ? null : ship.maker;
											}}>{maker.name}</button
										>
									{:else}
										{maker.name}
									{/if}
									{yoursShown?.ship.name || tested ? ship.name : ''}
								</p>
								{#if yoursShown && renaming?.id === yoursShown.id}
									<form class="pointer-events-auto flex flex-wrap gap-2" onsubmit={rename}>
										<input
											class="game-field w-64!"
											aria-label="Name of your {ship.name.toLowerCase()}"
											maxlength={SHIP_NAME_MOST}
											placeholder={ship.name}
											autocomplete="off"
											bind:value={renaming.name}
											{@attach focused}
										/>
										<button class="game-btn-primary game-btn-small">Save</button>
										<button
											type="button"
											class="game-btn-secondary game-btn-small"
											onclick={stopRenaming}>Cancel</button
										>
									</form>
								{:else if yoursShown && onhangar}
									{@const { id, name, ship: named } = yoursShown}
									<h3 class="game-title">
										<button
											class="ship-name"
											title="Rename"
											aria-label="{name}, rename"
											bind:this={nameButton}
											onclick={() => (renaming = { id, name: named.name ?? '' })}
										>
											{name}
										</button>
									</h3>
								{:else}
									<h3 class="game-title">{tested?.name ?? ship.name}</h3>
								{/if}
							</div>
						</div>
						<div class="tags flex flex-wrap gap-2">
							{#if calling}{@render classTag(calling)}{/if}
							<span class="game-tag">{size.name}</span>
							<HoverTip class="game-tag pointer-events-auto gap-2">
								<span style:color={tierTone}>Tier {shipTech(ship)}</span>
								<span class="block w-14">
									<Blocks lit={shipTech(ship)} of={tiers} tone={tierTone} />
								</span>
								{#snippet tip()}
									<span
										class="block border border-border bg-bg-deep px-3 py-1.5 text-base tracking-normal whitespace-normal normal-case"
										>{sellers}</span
									>
								{/snippet}
							</HoverTip>
							{#if mine}
								<span class="game-tag">Your ship</span>
							{:else if kept?.stored}
								<span class="game-tag">
									{isHere(kept.stored) ? 'Stored here' : `At ${whereStored(kept.stored).port}`}
								</span>
							{/if}
						</div>
					</div>
					<div class="glance pointer-events-none absolute top-4 right-4 px-3 py-2 max-sm:hidden">
						{@render glance()}
					</div>
					{#if (kept ? owned : tested ? testShipsShown : ships).length > 1}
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
					{#if measuring}
						<HumanHeight
							inset
							name={ship.name}
							human={humanHeight(ship)}
							{measure}
							{print}
							onclose={() => (measuring = false)}
						/>
					{/if}
				</ShowStage>
				{#if kept}
					<ShowRail large items={owned} picked={kept.id} label="Your ships">
						{#snippet card(option, picked)}
							{@const { id, name, ship: mine, stored } = option}
							<ShipCard
								ship={SHIPS[mine.shipClass]}
								{name}
								owned={ownedAs(stored)}
								{picked}
								onpick={() => (keptId = id)}
								onmenu={(event) => openMenu(event, name, ownedActions(option))}
							>
								{#snippet note()}
									{#if stored && !isHere(stored)}
										{whereStored(stored).port}
									{:else if mine.name}
										{SHIPS[mine.shipClass].name}
									{:else}
										{sizeClassOf(SHIPS[mine.shipClass]).name}
									{/if}
								{/snippet}
							</ShipCard>
						{/snippet}
					</ShowRail>
				{:else if tested}
					<ShowRail large items={testShipsShown} picked={tested.id} label="Test ships">
						{#snippet card(option, picked)}
							<ShipCard
								ship={SHIPS[option.shipClass]}
								name={option.name}
								owned={flying(option) ? ownedAs(null) : undefined}
								{picked}
								onpick={() => (testId = option.id)}
							>
								{#snippet note()}{SHIPS[option.shipClass].name}{/snippet}
							</ShipCard>
						{/snippet}
					</ShowRail>
				{:else}
					<ShowRail large items={ships} picked={ship.id} label={port ? 'Ships for sale' : 'Ships'}>
						{#snippet card(option, picked)}
							<ShipCard
								ship={option}
								owned={ownedClass(option.id)}
								{picked}
								onpick={() => (chosen = option.id)}
								onmenu={(event) => openMenu(event, option.name, saleActions(option))}
							>
								{#snippet note()}
									{#if port}
										{formatCredits(askingPrice(option.id))}
									{:else}
										{sizeClassOf(option).name}
									{/if}
								{/snippet}
							</ShipCard>
						{/snippet}
					</ShowRail>
				{/if}
			</div>
			<div class="flex flex-col gap-3 lg:min-h-0">
				<div class="sm:hidden">{@render glance()}</div>
				<TuneTabs tabs={PAGES} bind:tab={page} label="About the {ship.name}" sticky={false} />
				<div class="flex flex-col gap-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-2">
					{#if page === 'specs'}
						{#if tested?.fit}
							{@const { fit } = tested}
							{#snippet fitted()}
								<p class="m-0 text-orb-muted">{fittings(fit)}</p>
							{/snippet}
							{@render section('fitted', 'Fitted with', fitted)}
						{/if}
						{#snippet handling()}
							<Gauges gauges={flight} />
						{/snippet}
						{@render section('handling', 'Flight', handling)}
						{#snippet protecting()}
							<Gauges gauges={protection} />
						{/snippet}
						{@render section('protecting', 'Protection', protecting)}
						{#snippet arming()}
							<Gauges gauges={weapons} />
							{@const kit = kitOf(ship.id)}
							{#if kit}
								<AbilityList {kit} />
							{:else}
								<p class="m-0 text-orb-muted">Secondaries: {ship.specs.secondaries}</p>
							{/if}
						{/snippet}
						{@render section('arming', 'Weapons', arming)}
						{#snippet holding()}
							<div class="grid grid-cols-2 gap-2">
								{#each room as { label, value, unit, was } (label)}
									<div class="game-readout">
										<span class="game-label">{label}</span>
										<span class="flex items-baseline gap-1.5">
											<span class="game-text text-2xl leading-none text-white tabular-nums">
												{value.toLocaleString('en-US')}
											</span>
											{#if unit}<span class="text-sm text-orb-subtle">{unit}</span>{/if}
											{#if was !== undefined && value !== was}
												<span
													class={[
														'ml-auto text-xs',
														value > was ? 'text-white' : 'text-orb-subtle'
													]}
													title="Your {yours} has {was.toLocaleString('en-US')}{unit
														? ` ${unit}`
														: ''}"
												>
													{value > was ? '▲' : '▼'}
												</span>
											{/if}
										</span>
									</div>
								{/each}
							</div>
							<p class="m-0 text-sm text-orb-muted">
								{ship.specs.mass.toLocaleString('en-US')} t empty.
								{#if ship.specs.cargo}
									Specialty cargo is {CARGO_GROUPS[ship.specs.specialty].name.toLowerCase()}: {ship
										.specs.specialtyRoom} t takes 1 t of space, so it holds up to {specialtyTons(
										ship.specs
									).toLocaleString('en-US')} t. {minedRoomText(ship.id)}
								{/if}
							</p>
						{/snippet}
						{@render section('holding', 'Room', holding)}
						{#snippet sizes()}
							<p class="m-0 text-orb-muted">Length: {metersLong(ship)}</p>
						{/snippet}
						{@render section('sizes', 'Dimensions', sizes)}
						{#if !mine}
							<p class="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-orb-subtle">
								Next to your {yours}:
								<span class="inline-flex items-center gap-2">
									<span class="w-3"><Blocks lit={1} was={0} of={1} /></span> more
								</span>
								<span class="inline-flex items-center gap-2">
									<span class="w-3"><Blocks lit={0} was={1} of={1} /></span> less
								</span>
							</p>
						{/if}
					{:else}
						{#if tested}<p class="m-0 text-white">{tested.purpose}</p>{/if}
						{#each story as paragraph, at (at)}
							<p class="m-0 text-orb-highlight">{paragraph}</p>
						{/each}
						{#snippet mark()}<MakerMark maker={ship.maker} />{/snippet}
						{#snippet history()}
							<p class="m-0 text-orb-highlight">“{maker.slogan}”</p>
							<p class="m-0 text-orb-muted">{maker.description}</p>
							<p class="m-0 text-orb-muted">{maker.background}</p>
						{/snippet}
						{@render section('maker', maker.name, history, mark)}
						{#snippet sizing()}
							{@const { bars, lines } = sizePerks(ship)}
							<dl class="m-0 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2">
								{#each bars as { label, value, lit, about } (label)}
									<dt>
										<HoverTip reachable class="inline-flex">
											<button type="button" class="perk game-label">
												{label}<span class="sr-only">: {about}</span>
											</button>
											{#snippet tip()}
												<span class="block border border-border bg-bg-deep px-3 py-1.5"
													>{about}</span
												>
											{/snippet}
										</HoverTip>
									</dt>
									<dd class="m-0"><Blocks {lit} /></dd>
									<dd class="game-text m-0 text-right text-lg leading-none text-white tabular-nums">
										{value}
									</dd>
								{/each}
							</dl>
							{#if lines.length}
								<ul class="m-0 flex list-none flex-col gap-1 p-0 text-orb-muted">
									{#each lines as line (line)}
										<li class="m-0 flex gap-2">
											<span class="w-3 shrink-0 text-(--orb-success)" aria-hidden="true">+</span>
											<span>{line}</span>
										</li>
									{/each}
								</ul>
							{/if}
						{/snippet}
						{@render section('sizing', classLabel(size), sizing)}
						{#if calling}
							{#snippet emblem()}<StatusIcon icon={calling.icon} class="size-5" />{/snippet}
							{#snippet classed()}
								<p class="m-0 text-orb-muted">{calling.about}</p>
								<ClassBuffs ship={ship.id} />
							{/snippet}
							{@render section('class', calling.name, classed, emblem)}
						{/if}
					{/if}
				</div>
				<div class="game-rule flex shrink-0 flex-col gap-3">
					{#if mine}
						<p class="m-0 text-orb-muted">This is the ship you’re flying.</p>
						{#if cantSell(own)}
							<p class="m-0 text-sm text-orb-muted">
								{cantSell(own)}. It doesn’t count toward how many ships you can own.
							</p>
						{/if}
					{:else if kept?.stored}
						{@const { id, stored } = kept}
						{@const place = whereStored(stored)}
						{@const fitted = fittings(stored.ship)}
						{#if fitted}
							<p class="m-0 text-sm text-orb-muted">Fitted with {fitted}.</p>
						{/if}
						{#if !isHere(stored)}
							<p class="m-0 text-orb-muted">
								It’s at {place.port} in the {place.system} system. Land there to fly it or sell it.
							</p>
						{:else if selling === id}
							<p class="m-0 text-orb-highlight">
								Sell the {ship.name.toLowerCase()} and everything on it for
								{formatCredits(tradeInOf(stored.ship, holdings.deals))}?
							</p>
							<div class="flex gap-2">
								<button class="game-btn-primary flex-1" onclick={() => sell(id)}>Sell it</button>
								<button class="game-btn-secondary flex-1" onclick={() => (selling = null)}>
									Keep it
								</button>
							</div>
						{:else}
							{@const cant = cantCarry(holdings, stored.ship)}
							{#if cant}
								<p class="m-0 text-(--orb-warning)">{cant}.</p>
							{/if}
							<button class="game-btn-primary" disabled={!!cant} onclick={() => fly(id)}>
								Fly the {ship.name.toLowerCase()}
							</button>
							{#if cantSell(stored.ship)}
								<p class="m-0 text-sm text-orb-muted">
									{cantSell(stored.ship)}. It doesn’t count toward how many ships you can own.
								</p>
							{:else}
								<button class="game-btn-secondary" onclick={() => (selling = id)}>
									Sell it for {formatCredits(tradeInOf(stored.ship, holdings.deals))}
								</button>
							{/if}
							<p class="m-0 text-sm text-orb-muted">
								Your {yours} stays at this yard, and what’s in its hold comes with you.
							</p>
						{/if}
					{:else if tests && tested}
						{@const { fit } = tested}
						<p class="m-0 text-orb-muted">
							{fit
								? 'It replaces your ship and everything on it.'
								: 'What it’s fitted with doesn’t fit on its ship.'}
						</p>
						<button
							class="game-btn-primary"
							disabled={!fit}
							onclick={() => fit && tests.onpick(tested, fit)}
							>Fly the {tested.name.toLowerCase()}</button
						>
					{:else if !port}
						<p class="m-0 text-orb-muted">It replaces your ship and everything on it.</p>
						<button class="game-btn-primary" onclick={buy}>Fly the {ship.name.toLowerCase()}</button
						>
					{:else}
						{@const blocked = cantBuyShip(port, ship, holdings.licenses, holdings.day)}
						{@const keeps = !!cantSell(own)}
						{@const short =
							(keeps
								? askingPrice(ship.id)
								: swapCost(own, ship.id, discount, holdings.deals)) - holdings.credits}
						<div class="flex flex-col gap-1">
							<div class="flex items-baseline justify-between gap-4">
								<span class="game-label">Price</span>
								<span
									class="game-text text-2xl leading-none whitespace-nowrap text-white tabular-nums"
								>
									{formatCredits(askingPrice(ship.id))}
								</span>
							</div>
							{#if askingPrice(ship.id) < shipPrice(ship.id)}
								<s class="text-right text-sm whitespace-nowrap text-orb-subtle tabular-nums"
									>{formatCredits(shipPrice(ship.id))}</s
								>
							{/if}
							<div class="flex items-baseline justify-between gap-4">
								<span class="game-label">Your credits</span>
								<span class="text-sm whitespace-nowrap text-orb-muted tabular-nums"
									>{formatCredits(holdings.credits)}</span
								>
							</div>
						</div>
						{#if blocked}
							<p class="m-0 text-(--orb-warning)">{blocked}.</p>
						{:else if short > 0 && !freeShops}
							<p class="m-0 text-right text-sm text-(--orb-warning) tabular-nums">
								{formatCredits(short)} short{keeps ? '' : `, even with your ${yours} traded in`}
							</p>
						{/if}
						<button
							class="game-btn-primary"
							aria-haspopup="dialog"
							disabled={!!blocked}
							bind:this={buyButton}
							onclick={() => (buying = onhangar ? ['keep', 'replace'] : ['replace'])}
						>
							Purchase
						</button>
					{/if}
					{#if tests && tested}
						<div>
							<Toggle
								kind="switch"
								label="Weapon cycler"
								checked={tests.cycling}
								onchange={tests.oncycle}
							/>
							<p class="m-0 text-sm text-orb-subtle">
								Space fires one weapon from your first gun, and letting go puts on the next, through
								every weapon and launcher in the game.
							</p>
						</div>
					{/if}
				</div>
			</div>
		</div>
	</div>
	{#if buying && port}
		<ShipPurchase
			{ship}
			{own}
			{holdings}
			{freeShops}
			{full}
			price={askingPrice(ship.id)}
			ways={buying}
			onbuy={purchase}
			onclose={stopBuying}
		/>
	{/if}
	{#if menu}
		<SpaceMenu {...menu} onclose={() => (menu = null)} />
	{/if}
{/if}

<style>
	.glance {
		background: var(--game-well);
	}

	@container (height < 17rem) or (width < 51rem) {
		.glance {
			--glance-icon: 1.25rem;
		}
	}

	@container (width < 51rem) {
		.glance .pairs {
			flex-direction: column;
			row-gap: 0.25rem;
		}

		.glance .count {
			min-width: 4.75rem;
		}

		.glance :global(.count-tip) {
			flex-direction: row;
		}

		@media (width >= 40rem) {
			.heading {
				padding-right: 12rem;
			}
		}
	}

	@container (width < 44rem) {
		.glance {
			top: 0.5rem;
			padding-block: 0;
		}

		.glance .pairs {
			row-gap: 0;
		}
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

	.ship-name {
		pointer-events: auto;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		letter-spacing: inherit;
		text-align: left;
		text-transform: inherit;
		overflow-wrap: anywhere;
		color: inherit;
		text-shadow: inherit;
		cursor: text;
	}

	.maker-name {
		cursor: pointer;
	}

	.ship-name:hover,
	.ship-name:focus-visible {
		text-decoration: underline;
		text-decoration-thickness: 2px;
		text-underline-offset: 0.2em;
	}

	.fold {
		display: inline-flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		letter-spacing: inherit;
		text-align: left;
		text-transform: inherit;
		color: inherit;
		cursor: pointer;
	}

	.perk {
		padding: 0;
		border: 0;
		background: none;
		text-align: left;
		cursor: help;
	}

	.fold:hover {
		color: var(--orb-highlight);
	}

	.class-tag {
		gap: 0.375rem;
		border-color: var(--orb-border-strong);
		background: color-mix(in srgb, var(--orb-highlight) 30%, var(--orb-bg-deep));
		color: white;
		font-size: 1.0625rem;
		cursor: help;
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
</style>
