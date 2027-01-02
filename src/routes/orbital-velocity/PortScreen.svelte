<script module lang="ts">
	export type PortView =
		| 'port'
		| 'shipyard'
		| 'outfitter'
		| 'ammo'
		| 'trade'
		| 'missions'
		| 'bar'
		| 'arena'
		| 'office';

	/** The last card game with another player that they were taken to the bar for. */
	let brought = 0;
</script>

<script lang="ts">
	import { magazinesOf, rearmOf, type AmmoId } from '$lib/data/orbitalVelocity/ammo';
	import { opponentIn } from '$lib/orbitalVelocity/arcadian';
	import { ARENA } from '$lib/data/orbitalVelocity/arena';
	import { barAt } from '$lib/data/orbitalVelocity/bars';
	import { crewInBar } from '$lib/data/orbitalVelocity/crew';
	import { fishBuyerAt } from '$lib/data/orbitalVelocity/fishBuyers';
	import { formatCredits, marketOf, systemOf } from '$lib/data/orbitalVelocity/goods';
	import { unreadIn } from '$lib/data/orbitalVelocity/mail';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { hasNoPort, isDesolate, sellsAmmo } from '$lib/data/orbitalVelocity/desolate';
	import { refuelOf, sellsFuel } from '$lib/data/orbitalVelocity/fuel';
	import { pardonCost, portFaction } from '$lib/data/orbitalVelocity/law';
	import { roomFor } from '$lib/data/orbitalVelocity/missions';
	import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import { LICENSES, techOf, SHOP } from '$lib/data/orbitalVelocity/prices';
	import {
		deliveriesTo,
		isDerelict,
		projectAt,
		PROJECTS
	} from '$lib/data/orbitalVelocity/projects';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { storedAt } from '$lib/data/orbitalVelocity/spares';
	import { classesNamed } from '$lib/data/orbitalVelocity/systemClasses';
	import type {
		EscortOffer,
		SavedEscort,
		CrewId,
		GoodId,
		MailId,
		LicenseId,
		MarketPrice,
		MissionNews,
		MissionOffer,
		OnlinePilot,
		OvOutcome,
		PilotHoldings,
		PortSpot,
		SavedShip,
		ShipClassId,
		ShipFit,
		SpareChange,
		StarSystem,
		SystemObject,
		Weapon
	} from '$lib/types/orbitalVelocity';
	import type { BarPlace } from '$lib/types/ovBars';
	import type { LanguageId } from '$lib/types/ovLanguages';
	import { untrack, type ComponentProps } from 'svelte';
	import { fade } from 'svelte/transition';
	import Ammunition from './Ammunition.svelte';
	import Arena from './Arena.svelte';
	import Bar from './Bar.svelte';
	import BarMusic from './BarMusic.svelte';
	import CardAsks from './CardAsks.svelte';
	import { sharedCredits } from './creditCounter.svelte';
	import type { FlightMusic } from './flightMusic.svelte';
	import PortOffice from './PortOffice.svelte';
	import PortScene from './PortScene.svelte';
	import PortStats from './PortStats.svelte';
	import PostOffice from './PostOffice.svelte';
	import Key from './ui/Key.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import HoverTip from './ui/HoverTip.svelte';
	import Missions from './Missions.svelte';
	import Outfitter from './Outfitter.svelte';
	import Shipyard, { type HangarChange } from './Shipyard.svelte';
	import Trade from './Trade.svelte';
	import Meter from './ui/Meter.svelte';
	import MailIcon from './ui/MailIcon.svelte';
	import PlaceIcon, { type Place } from './ui/PlaceIcon.svelte';
	import PlaceTabs, { type PlaceTab } from './ui/PlaceTabs.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';

	const TITLES: Record<Exclude<PortView, 'port' | 'bar'>, string> = {
		shipyard: 'Shipyard',
		outfitter: 'Outfitter',
		ammo: 'Ammo depot',
		trade: 'Market',
		missions: 'Mission center',
		arena: 'Arena',
		office: 'Port authority'
	};

	/** How long news stays up, in ms: this long, and more for each message. */
	const READING = { base: 10_000, each: 5000 };

	interface Props {
		port: SystemObject;
		/** Buying needs no credits, which the Sandbox can have. */
		freeShops: boolean;
		system: string;
		/** The system the port is in, for what its bar has heard. */
		star: StarSystem;
		/** The last throw of the dice in the bar. */
		dice: Extract<OvOutcome, { type: 'gambled' }> | null;
		cards: Omit<ComponentProps<typeof Bar>['cards'], 'refused' | 'onpick'>;
		puck: ComponentProps<typeof Bar>['puck'];
		arena: Omit<ComponentProps<typeof Arena>, 'record' | 'preview'>;
		ongamble: (stake: number, table: number) => void;
		/** The pilot overheard a language. */
		onlanguage: (language: LanguageId) => void;
		/** Writes down one of the things said in this turn of the talk in the bar. */
		onnote: (turn: number, line: number) => void;
		onheard: (turn: number) => void;
		radio: FlightMusic;
		/** Opens the radio. */
		onmusic: () => void;
		playing: number | undefined;
		ononline: () => void;
		ongift: () => void;
		/** How loud the music in the bar is, 0 to 100. */
		volume: number;
		onvolume: (volume: number) => void;
		/** The same for the people in it. */
		crowd: number;
		oncrowd: (volume: number) => void;
		onlicense: (license: LicenseId) => void;
		onpardon: () => void;
		ship: SavedShip;
		view: PortView;
		/** Whether the system has loaded, so there's something to make a picture of. */
		ready: boolean;
		/** A tool's sidebar is open. */
		aside: boolean;
		/** Another window is over this one, so keys aren't for the port. */
		covered: boolean;
		portrait: ComponentProps<typeof PortScene>['portrait'];
		globe: ComponentProps<typeof PortScene>['globe'];
		preview: ComponentProps<typeof PortScene>['preview'];
		previewWeapon: (
			ctx: CanvasRenderingContext2D | null,
			weapon: Weapon,
			size: number,
			angle: number,
			tilt?: number
		) => void;
		diagram: (ctx: CanvasRenderingContext2D, size: number) => [number, number][];
		/** Draws the ship's outline from above in a square canvas, and returns where its hardpoints are, in the same order. Null until it's ready. */
		outline: (ctx: CanvasRenderingContext2D, size: number) => [number, number][] | null;
		holdings: PilotHoldings;
		/** This port's prices, its mission board and the work people in its bar have, or null until the server has sent them. */
		market: { prices: MarketPrice[] | null; offers: MissionOffer[]; bar: MissionOffer[] } | null;
		/** The server isn't giving this port's prices. */
		marketOffline: boolean;
		/** What happened to the pilot's missions on landing here, and since. */
		news: MissionNews | null;
		/** Why the last trade or mission didn't go through. */
		refused: string;
		onview: (view: PortView) => void;
		onswap: (id: ShipClassId) => void;
		onhangar: (change: HangarChange) => void;
		onfit: (fit: ShipFit) => void;
		onspares: (change: SpareChange) => void;
		ontrade: (good: GoodId, tons: number) => void;
		/** Sells every space fish aboard to the buyer in the bar. */
		onsellfish: () => void;
		/** Buys everyone in the bar a drink. */
		onround: () => void;
		/** What the pilot goes by. */
		name: string;
		onaccept: (id: string) => void;
		onrefuse: (id: string) => void;
		onabandon: (id: string) => void;
		/** Starts any mission in the game, for testers. */
		onteststart?: (id: string) => void;
		onrearm: (ammo: AmmoId | null) => void;
		/** What's in the ship's tanks. */
		tank: number;
		/** Fuel is bought on landing and on leaving, without asking. */
		autoFuel: boolean;
		onrefuel: () => void;
		onautofuel: (on: boolean) => void;
		/** Magazines are filled up on landing, without asking. */
		autoAmmo: boolean;
		onautoammo: (on: boolean) => void;
		/** Everyone else who's playing, as far as the server has said. */
		others: OnlinePilot[];
		/** The pilots for hire in this port's bar, or null until the server has sent them. */
		hires: EscortOffer[] | null;
		/** The ships that fly with the pilot. */
		escorts: SavedEscort[];
		onhire: (id: string, keep: boolean) => void;
		/** Takes on someone in the bar as crew. */
		onjoin: (id: CrewId) => void;
		/** Opens a letter for the first time. */
		onread: (id: MailId) => void;
		/** Copies a letter into the pilot's notes. */
		oncopy: (id: MailId) => void;
		/** What the pilot is up to here, for the list of who's online. */
		onspot: (spot: PortSpot | null) => void;
		onleave: () => void;
	}

	let {
		port,
		freeShops,
		system,
		star,
		dice,
		cards,
		puck,
		arena,
		ongamble,
		onlanguage,
		onnote,
		onheard,
		radio,
		onmusic,
		playing,
		ononline,
		ongift,
		volume,
		onvolume,
		crowd,
		oncrowd,
		onlicense,
		onpardon,
		ship,
		view,
		ready,
		aside,
		covered,
		portrait,
		globe,
		preview,
		previewWeapon,
		diagram,
		outline,
		holdings,
		market,
		marketOffline,
		news,
		refused,
		onview,
		onswap,
		onhangar,
		onfit,
		onspares,
		ontrade,
		onsellfish,
		onround,
		name,
		onaccept,
		onrefuse,
		onabandon,
		onteststart,
		onrearm,
		tank,
		autoFuel,
		onrefuel,
		onautofuel,
		autoAmmo,
		onautoammo,
		others,
		hires,
		escorts,
		onhire,
		onjoin,
		onread,
		oncopy,
		onspot,
		onleave
	}: Props = $props();

	let bar = $derived(barAt(port));
	let place = $state<BarPlace>(null);
	let sorting = $state(false);
	let atPuck = $derived(view === 'bar' && place === 'puck');
	let battling = $derived(view === 'bar' && place === 'cards' && !!cards.table);
	/** Who's waiting for the pilot's turn in a card game. */
	let rival = $derived(
		cards.table?.view && !cards.table.view.host && opponentIn(cards.table.view).name
	);
	/** Another player the pilot is about to ask for a card game. */
	let picking = $state.raw<ComponentProps<typeof CardAsks>['picking']>(null);

	$effect(() => {
		const game = cards.table?.view;
		if (!game?.rival || game.host || game.id === brought) return;
		brought = game.id;
		untrack(() => {
			picking = null;
			if (view !== 'bar') onview('bar');
		});
	});
	$effect(() => {
		if (view !== 'bar') picking = null;
	});
	/** The shared project that's still rebuilding this station. */
	let rebuilding = $derived(isDerelict(port) ? projectAt(port) : null);
	/** Somewhere to land, and nothing else. */
	let bare = $derived(hasNoPort(port));
	let desolate = $derived(isDesolate(port));
	/** These fill the window, and buying is what they're for. */
	let showroom = $derived(view === 'shipyard' || view === 'outfitter');
	/** The main page has a picture of the place all over it. */
	let outside = $derived(view === 'port');
	let flush = $derived(showroom || outside || view === 'bar');
	let pilot = $derived({ ship, ...holdings });

	type Desk = 'mail' | 'licenses';
	let unread = $derived(port.postOffice ? unreadIn(holdings.mail) : 0);
	/** What the Port authority does here. */
	let desks = $derived.by(() => {
		const open: PlaceTab<Desk>[] = [];
		if (port.postOffice) {
			const letters = holdings.mail.length;
			open.push({
				id: 'mail',
				label: 'Mail',
				note: unread
					? `${unread} new ${unread === 1 ? 'letter' : 'letters'}`
					: letters
						? `${letters} ${letters === 1 ? 'letter' : 'letters'}, all read`
						: 'Nothing for you',
				news: !!unread
			});
		}
		const faction = portFaction(port);
		if (faction) {
			const fee = pardonCost(port, holdings.standing);
			open.push({
				id: 'licenses',
				label: 'Licenses',
				note: fee ? `Settle up for ${formatCredits(fee)}` : 'And your record here',
				news: !!fee
			});
		}
		return open;
	});
	let desk = $state<Desk>('mail');
	let deskOpen = $derived(desks.some(({ id }) => id === desk) ? desk : desks[0]?.id);

	$effect(() => {
		if (view === 'bar') return;
		if (view === 'office') onspot(deskOpen === 'mail' ? 'mail' : 'office');
		else onspot(view === 'port' ? null : view);
	});

	/** What filling the tanks takes. */
	let refill = $derived.by(() => {
		const gratis = freeShops || !!holdings.quest;
		const { fuel, cost } = refuelOf({ ...ship, fuel: tank }, Infinity, gratis);
		const full = tank >= fuel;
		return {
			full,
			note: full
				? 'Your tanks are full'
				: cost
					? `Fill up for ${formatCredits(cost)}`
					: 'Fill up for free'
		};
	});

	/** Mail comes first at the Port authority only when there's some to read. */
	function visit(stop: Place) {
		if (stop === 'fuel') return refill.full || onrefuel();
		if (stop === 'office') desk = unread ? 'mail' : 'licenses';
		onview(stop);
	}

	interface Stop {
		place: Place;
		label: string;
		note: string;
		/** There's something here for the pilot. */
		news?: boolean;
	}

	/** The places to go here, by what they're for. */
	let districts = $derived.by(() => {
		const open: [name: string, stops: (Stop | false | 0)[]][] = [];
		if (rebuilding) return [];
		const kept = holdings.hangar.filter(
			(stored) => stored.port === port.id && stored.system === star.id
		).length;
		const own = !holdings.quest;
		const stored = storedAt(holdings.storage, port.id).length;
		const rearming = magazinesOf(ship).length && rearmOf(ship).cost;
		open.push([
			'Your ship',
			[
				own &&
					port.shipyard && {
						place: 'shipyard',
						label: 'Shipyard',
						note: !kept
							? 'Buy a ship, or trade yours in'
							: kept > 1
								? `${kept} of your ships are stored here`
								: 'One of your ships is stored here'
					},
				own &&
					port.outfitter && {
						place: 'outfitter',
						label: 'Outfitter',
						note: stored
							? `${stored} ${stored === 1 ? 'thing' : 'things'} in your storage here`
							: 'Weapons and equipment'
					},
				sellsAmmo(port) &&
					magazinesOf(ship).length && {
						place: 'ammo',
						label: TITLES.ammo,
						note: rearming ? `Fill up for ${formatCredits(rearming)}` : 'Every magazine is full',
						news: !!rearming
					},
				sellsFuel(port) && {
					place: 'fuel',
					label: 'Buy fuel',
					note: refill.note,
					news: !refill.full
				}
			]
		]);
		const offers = market?.offers.length;
		const mine = sizeClassOf(SHIPS[ship.shipClass]).id;
		const suited = market?.offers.filter(({ sizeClass, career }) =>
			career ? career === SHIPS[ship.shipClass].career : !sizeClass || sizeClass === mine
		).length;
		open.push([
			'Work and trade',
			[
				!port.quiet && {
					place: 'missions',
					label: TITLES.missions,
					note: suited
						? `${suited} ${suited === 1 ? 'job' : 'jobs'} for your ship`
						: offers
							? 'Nothing for your ship right now'
							: 'The mission board'
				},
				!!Object.keys(marketOf(port)).length && {
					place: 'trade',
					label: TITLES.trade,
					note: marketOffline ? 'The market is offline' : 'Buy and sell goods'
				}
			]
		]);
		const people =
			market?.bar.length ||
			crewInBar(port.id, holdings).some(({ ready }) => ready) ||
			(holdings.fish > 0 && fishBuyerAt(port));
		const faction = portFaction(port);
		const fee = faction && pardonCost(port, holdings.standing);
		open.push([
			port.kind === 'station' ? 'On board' : 'In town',
			[
				!port.quiet && {
					place: 'bar',
					label: 'Bar',
					note: rival
						? `${rival} is waiting for your turn`
						: people
							? `${bar.name} · Someone wants a word`
							: bar.name,
					news: !!people || !!rival
				},
				own &&
					ARENA.ports.includes(port.id) && {
						place: 'arena',
						label: TITLES.arena,
						note: holdings.record.arenaScore
							? `Your best is ${holdings.record.arenaScore.toLocaleString('en-GB')} points`
							: 'Fight waves of ships'
					},
				!!desks.length && {
					place: 'office',
					label: TITLES.office,
					note: unread
						? `${unread} new ${unread === 1 ? 'letter' : 'letters'}`
						: faction && fee
							? `Settle with ${FACTIONS[faction].name} for ${formatCredits(fee)}`
							: desks.length > 1
								? 'Mail, licenses and your record'
								: faction
									? 'Licenses and your record'
									: 'Your mail',
					news: !!unread || !!fee
				}
			]
		]);
		let key = 0;
		return open
			.map(([name, stops]) => ({
				name,
				stops: stops.filter((stop) => !!stop).map((stop) => ({ ...stop, key: ++key }))
			}))
			.filter(({ stops }) => stops.length);
	});

	/** The news that has been on screen long enough to read. */
	let read = $state.raw<MissionNews | null>(null);
	let messages = $derived.by(() => {
		if (!news) return null;
		const done = news.done.filter((mission) => !read?.done.includes(mission));
		const failed = news.failed.filter((mission) => !read?.failed.includes(mission));
		const notes = news.notes.filter((note) => !read?.notes.includes(note));
		const asides = (news.asides ?? []).filter((note) => !read?.asides?.includes(note));
		const count = done.length + failed.length + notes.length + asides.length;
		return count ? { done, failed, notes, asides, count } : null;
	});

	$effect(() => {
		if (!messages || !outside || covered || !ready) return;
		const timer = setTimeout(() => (read = news), READING.base + READING.each * messages.count);
		return () => clearTimeout(timer);
	});

	/** The number of a place goes there. */
	function onKey(event: KeyboardEvent) {
		if (sorting && !covered && event.key === 'Escape') {
			event.stopPropagation();
			sorting = false;
			return;
		}
		if (view === 'bar' && place && !battling && !covered && event.key === 'Escape') {
			if (
				atPuck &&
				(document.pointerLockElement ||
					(event.target instanceof HTMLCanvasElement && event.target.dataset.puckControl))
			)
				return;
			event.stopPropagation();
			place = null;
			return;
		}
		if (!outside || covered || event.repeat) return;
		if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
		const wanted = Number(/^(?:Digit|Numpad)([1-9])$/.exec(event.code)?.[1]);
		const stop = districts.flatMap(({ stops }) => stops).find(({ key }) => key === wanted);
		if (!stop) return;
		event.preventDefault();
		event.stopPropagation();
		visit(stop.place);
	}

	const counter = sharedCredits();
</script>

<svelte:window onkeydowncapture={onKey} />

{#snippet music()}
	<BarMusic music={radio} {volume} {onvolume} {crowd} {oncrowd} onradio={onmusic} />
{/snippet}

{#snippet shopTech()}
	{@const tech = techOf(port)}
	{@const yard = view === 'shipyard'}
	{@const sizes = classesNamed(systemOf(port), yard ? 'ships' : 'outfits')}
	<HoverTip
		class="flex size-14 cursor-help flex-col items-center justify-center gap-0.5 border border-border-strong bg-(--game-well)"
	>
		<span class="game-label">Tech</span>
		<span class="game-text text-3xl leading-none text-white">{tech}</span>
		{#snippet tip()}
			<span class="block border border-border bg-bg-deep px-3 py-1.5 text-orb-highlight">
				This is a tech {tech}
				{yard ? 'yard' : 'outfitter'}, so it sells {yard ? 'ships' : 'things'} up to tech {tech}.
				{#if tech < SHOP.levels}What’s right at its level is only in stock some days.{/if}
				{#if sizes && yard}
					Yards in this system only sell size {sizes} ships.
				{:else if sizes}
					Outfitters in this system only sell size {sizes}, and equipment for any ship.
				{/if}
			</span>
		{/snippet}
	</HoverTip>
{/snippet}

{#snippet deskIcon(id: Desk)}
	{#if id === 'mail'}
		<MailIcon opened={!unread} class="size-8" />
	{:else}
		<StatusIcon icon="skills" class="size-8" />
	{/if}
{/snippet}

{#snippet stopTile({ place, label, note, news: waiting }: Stop, key: number)}
	<button
		class="game-tile place"
		aria-disabled={place === 'fuel' && refill.full}
		onclick={() => visit(place)}
	>
		<PlaceIcon {place} class="size-8" />
		<span class={['min-w-0 flex-1', (place === 'fuel' || place === 'ammo') && 'mr-8']}>
			<span class="game-text block text-xl leading-tight text-white">{label}</span>
			<span class={['block truncate', waiting ? 'text-white' : 'text-orb-muted']}>
				{#if waiting}<span class="news" aria-hidden="true"></span>{/if}{note}
			</span>
		</span>
		<kbd class="game-key max-md:hidden">{key}</kbd>
	</button>
{/snippet}

{#snippet autoTile(
	stop: Stop,
	key: number,
	label: string,
	about: string,
	on: boolean,
	onchange: (on: boolean) => void
)}
	<div class="relative">
		{@render stopTile(stop, key)}
		<HoverTip reachable class="absolute inset-y-0 right-10 flex max-md:right-1">
			<label class="flex cursor-pointer items-center px-2">
				<input
					type="checkbox"
					class="game-check-box"
					aria-label={label}
					checked={on}
					onchange={({ currentTarget }) => onchange(currentTarget.checked)}
				/>
			</label>
			{#snippet tip()}
				<span class="block border border-border bg-bg-deep px-3 py-1.5 text-orb-highlight">
					<span class="game-label block">Auto</span>
					{about}
				</span>
			{/snippet}
		</HoverTip>
	</div>
{/snippet}

{#snippet status()}
	{#if refused}
		<p class="m-0 mb-2 text-(--orb-warning)">{refused}</p>
	{:else if rival && cards.table?.view?.turn && view === 'port'}
		<p class="m-0 mb-2 text-(--orb-warning)">
			Leaving now gives up your card game with {rival}
		</p>
	{/if}
	<PortStats {ship} {holdings} {playing} {ononline} {onmusic} {ongift} />
{/snippet}
{#snippet actions()}
	{#if view === 'bar' && sorting}
		<button class="game-btn-secondary" onclick={() => (sorting = false)}>Back to card game</button>
	{:else if view === 'bar' && place}
		<button class="game-btn-secondary" onclick={() => (place = null)}>Back to the bar</button>
	{:else if view !== 'port'}
		<button class="game-btn-secondary" onclick={() => onview('port')}>Back to port</button>
	{:else}
		<button class="game-btn-primary" onclick={onleave}>
			{port.kind === 'station' ? 'Undock' : 'Take off'}
			<Key action="land" />
		</button>
	{/if}
{/snippet}

<GameWindow
	title={view === 'port' ? port.name : view === 'bar' ? bar.name : TITLES[view]}
	kicker={view === 'port'
		? `${system} system · ${rebuilding ? 'Derelict' : desolate ? 'Desolate' : bare ? 'No port' : port.waystation ? 'Small port' : `Tech ${techOf(port)}`}`
		: port.name}
	prominent={outside}
	steady={view === 'bar'}
	size={showroom ? 'full' : 'medium'}
	{flush}
	{aside}
	tools={view === 'bar' ? music : showroom ? shopTech : undefined}
	status={battling || atPuck ? undefined : status}
	actions={battling ? undefined : actions}
>
	<CardAsks
		asks={cards.asks}
		gapped={!flush}
		{picking}
		onchallenge={(challenge, starter) => {
			picking = null;
			cards.onask({ challenge, starter });
		}}
		oncancel={() => (picking = null)}
		onanswer={(answer, yes) => cards.onask({ answer, yes })}
		onwithdraw={() => cards.onask({ withdraw: true })}
	/>
	{#if view === 'shipyard'}
		<Shipyard
			current={ship.shipClass}
			{port}
			own={ship}
			{holdings}
			{preview}
			{onswap}
			{onhangar}
			{freeShops}
		/>
	{:else if view === 'outfitter'}
		<Outfitter
			{ship}
			{port}
			{holdings}
			{outline}
			{previewWeapon}
			{onfit}
			{onspares}
			{freeShops}
			onyard={port.shipyard ? () => onview('shipyard') : undefined}
		/>
	{:else if view === 'office'}
		<div class="flex min-h-full flex-col gap-4">
			{#if desks.length > 1}
				<PlaceTabs tabs={desks} bind:tab={desk} label="Port authority" icon={deskIcon} />
			{/if}
			{#if deskOpen === 'mail'}
				<PostOffice mail={holdings.mail} notes={holdings.notes} {onread} onkeep={oncopy} />
			{:else}
				<PortOffice
					{port}
					{holdings}
					shipClass={ship.shipClass}
					{onlicense}
					{onpardon}
					{freeShops}
				/>
			{/if}
		</div>
	{:else if view === 'ammo'}
		<Ammunition {ship} credits={holdings.credits} {onrearm} {diagram} />
	{:else if view === 'trade'}
		<Trade
			prices={market?.prices ?? null}
			offline={marketOffline}
			{holdings}
			specialty={SHIPS[ship.shipClass].specs.specialty}
			room={(good) => roomFor(pilot, good)}
			{ontrade}
			ship={ship.shipClass}
			faction={portFaction(port)}
		/>
	{:else if view === 'arena'}
		<Arena {...arena} record={holdings.record} {preview} />
	{:else if view === 'missions'}
		<Missions offers={market?.offers ?? null} {pilot} {onaccept} {onabandon} onstart={onteststart} />
	{:else if view === 'bar'}
		<Bar
			room={bar.id}
			name={bar.name}
			station={radio.station}
			onstation={(id) => radio.setBar(id)}
			description={bar.description}
			offers={market?.bar ?? null}
			{star}
			{port}
			{pilot}
			languages={holdings.languages}
			{onlanguage}
			notes={holdings.notes}
			{onnote}
			talk={holdings.talk}
			{onheard}
			{others}
			{hires}
			{escorts}
			{dice}
			cards={{ ...cards, refused, onpick: (player) => (picking = player) }}
			{puck}
			{onaccept}
			{onrefuse}
			{onhire}
			{onjoin}
			{onsellfish}
			rounds={holdings.rounds}
			{onround}
			me={name}
			ongamble={(stake, table) => {
				counter.hold();
				ongamble(stake, table);
			}}
			onsettled={() => counter.release()}
			{onspot}
			onradio={onmusic}
			bind:place
			bind:sorting
		/>
	{:else}
		{#if ready}
			<PortScene {port} {star} ship={ship.shipClass} {bare} {portrait} {globe} {preview} />
		{/if}
		<div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4 sm:px-5">
			<p class="about m-0 max-w-md text-lg text-white">{port.description}</p>
			{#if bare}
				<p class="about m-0 max-w-md text-white">
					{#if desolate}
						<strong>Desolate:</strong> There’s nothing here, only somewhere flat enough to set down.
					{:else}
						There’s no port here, only somewhere flat enough to set down.
					{/if}
				</p>
			{:else if port.waystation}
				<p class="about m-0 max-w-md text-orb-muted">
					Your ship is repaired. There’s fuel, and nothing else for sale.
				</p>
			{/if}
			<div class="relative min-h-28 flex-1">
				{#if messages}
					<div
						class="pointer-events-none absolute -inset-x-4 -inset-y-12 flex flex-col overflow-y-auto px-4 py-8"
						out:fade={{ duration: 1000 }}
					>
						<ul
							class="pointer-events-auto m-auto flex w-full max-w-xl list-none flex-col gap-1.5 p-0 *:bg-bg-deep/90 *:shadow-[0_0.5rem_1.75rem_0.375rem_rgb(0_0_0/0.9)]"
							aria-label="News"
						>
							{#each messages.done as mission (mission.id)}
								<li class="mission game-item m-0">
									<span class="game-label block text-(--game-mission)">Mission done</span>
									<span class="game-text block text-lg text-white">
										{mission.title}{mission.pay ? ` · ${formatCredits(mission.pay)}` : ''}
									</span>
									<span class="text-white">{mission.done}</span>
									{#if mission.license}
										<span class="block text-white">
											You now hold the {LICENSES[mission.license].name}.
										</span>
									{/if}
								</li>
							{/each}
							{#each messages.notes as note (note)}
								<li class="mission game-item m-0 text-white">
									<span class="game-label block text-(--game-mission)">Mission</span>
									{note}
								</li>
							{/each}
							{#each messages.failed as mission (mission.id)}
								<li class="mission game-item m-0 text-(--orb-danger-muted)">
									<span class="game-label block text-(--game-mission)">Mission failed</span>
									Too late for “{mission.title}”. {mission.failed ?? 'Nobody pays for this one.'}
								</li>
							{/each}
							{#each messages.asides as note (note)}
								<li class="game-item m-0 text-orb-highlight">{note}</li>
							{/each}
						</ul>
					</div>
				{/if}
			</div>
			{#if rebuilding}
				{@const { needs, nearest, reach } = PROJECTS[rebuilding]}
				{@const range = nearest === reach ? reach : `${nearest} to ${reach}`}
				{@const count = deliveriesTo(rebuilding)}
				<section class="flex max-w-xl flex-col gap-1.5 [--game-heading:white]">
					<h3 class="game-heading mb-1">Rebuilding</h3>
					<p class="m-0 text-white tabular-nums">{count} of {needs} deliveries</p>
					<Meter value={count} most={needs} />
					<p class="m-0 text-orb-highlight">
						Nothing is open here until the repair crew has its supplies, not even the fuel pumps.
						Mission boards {range} jumps away have them, and every pilot’s deliveries count.
					</p>
				</section>
			{:else}
				<nav
					class="grid gap-x-5 gap-y-4 [--game-heading:white] md:grid-cols-3"
					aria-label="Places to go"
				>
					{#each districts as { name, stops } (name)}
						<section class="flex flex-col gap-1.5">
							<h3 class="game-heading mb-1">{name}</h3>
							{#each stops as { key, ...stop } (stop.place)}
								{#if stop.place === 'fuel'}
									{@render autoTile(
										stop,
										key,
										'Buy fuel automatically',
										'Fills your tanks whenever you land and leave.',
										autoFuel,
										onautofuel
									)}
								{:else if stop.place === 'ammo'}
									{@render autoTile(
										stop,
										key,
										'Buy ammunition automatically',
										'Fills your magazines whenever you land.',
										autoAmmo,
										onautoammo
									)}
								{:else}
									{@render stopTile(stop, key)}
								{/if}
							{/each}
						</section>
					{/each}
				</nav>
			{/if}
		</div>
	{/if}
</GameWindow>

<style>
	.mission {
		border-color: color-mix(in srgb, var(--game-mission) 45%, transparent);
		border-left: 4px solid var(--game-mission);
		background: color-mix(in srgb, var(--game-mission) 9%, var(--orb-bg-deep));
	}

	.about {
		text-shadow: 0 0 0.75rem var(--orb-bg-deep);
	}

	/* Over a picture, a tile needs more of its own background. */
	.place:not(:hover, :focus-visible) {
		background: color-mix(in srgb, var(--orb-bg-deep) 78%, transparent);
	}

	.news {
		display: inline-block;
		width: 0.5rem;
		height: 0.5rem;
		margin-right: 0.5rem;
		background: var(--game-on);
	}
</style>
