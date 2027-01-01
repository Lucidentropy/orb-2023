<script lang="ts" module>
	const SPREAD_AGAIN_AFTER = 3 * 60_000;
	let lastSpread = -Infinity;
	/** IDs of the missions whose destination has been pointed out. Read from the browser once. */
	let pointedOut: string[] | null = null;
</script>

<script lang="ts">
	import Key from './ui/Key.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import Segmented from './ui/Segmented.svelte';
	import Toggle from './ui/Toggle.svelte';
	import CourseName from './CourseName.svelte';
	import SpaceMenu, { type SpaceMenuItem } from './SpaceMenu.svelte';
	import { onDestroy, onMount, untrack } from 'svelte';
	import { isCalm } from './graphics';
	import { afterPaint } from '$lib/client/afterPaint';
	import { exitsOf, findSystem, pathBetween, SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import { FAR_SIDE_SYSTEM } from '$lib/data/orbitalVelocity/systems/farSide';
	import { GALAXY, type NetworkId } from '$lib/data/orbitalVelocity/systems/galaxy';
	import { factionOf, MAP_NEBULAE, regionOf, REGIONS } from '$lib/data/orbitalVelocity/regions';
	import { COLONIES } from '$lib/data/orbitalVelocity/prison';
	import { prisonIn } from '$lib/data/orbitalVelocity/prisonPlaces';
	import { wreckageOf } from '$lib/data/orbitalVelocity/salvage';
	import { relicOf } from '$lib/data/orbitalVelocity/relics';
	import { EVENT_KINDS, eventsAt } from '$lib/data/orbitalVelocity/systemEvents';
	import { eliteOf, travellersAt, type ElitesAway } from '$lib/data/orbitalVelocity/elites';
	import {
		DEPARTURE,
		roamerStops,
		type RoamerPlace,
		type RoamerStop
	} from '$lib/data/orbitalVelocity/roamers';
	import {
		canPick,
		DISSONANT_PLACES,
		ENTRANCES,
		glimpseAt,
		isDissonant,
		sectorOf,
		visibilityOf
	} from '$lib/data/orbitalVelocity/dissonant';
	import DissonantLayer from './DissonantLayer.svelte';
	import { sectorColor } from './dissonance';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { formatCredits, GOODS, marketOf } from '$lib/data/orbitalVelocity/goods';
	import { BAR_LOOKS } from '$lib/data/orbitalVelocity/barRooms';
	import { barAt } from '$lib/data/orbitalVelocity/bars';
	import { STATIONS } from '$lib/data/orbitalVelocity/flightMusic';
	import { nextStep, timeLeft } from '$lib/data/orbitalVelocity/missions';
	import { hasBlackHole, isBlackHole, isCloud, isSun } from '$lib/data/orbitalVelocity/phenomena';
	import { placesIn, textOf } from '$lib/data/orbitalVelocity/notes';
	import { licenseMissing } from '$lib/data/orbitalVelocity/prices';
	import { sellsFuel } from '$lib/data/orbitalVelocity/fuel';
	import { isDerelict } from '$lib/data/orbitalVelocity/projects';
	import { tributeOf } from '$lib/data/orbitalVelocity/tribute';
	import type {
		BarNote,
		FactionId,
		LicenseId,
		ShipClassId,
		MapRegion,
		Mission,
		OnlinePilot,
		PhenomenonId,
		PilotHoldings,
		StarSystem,
		SystemEvent,
		SystemObject
	} from '$lib/types/orbitalVelocity';
	import type { SeenMarket } from './knownPrices';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import { browserStorage } from './browserStorage';
	import { pad } from './gamepad.svelte';
	import type { PadPan } from './padFocus';
	import { nebulaPicture, type NebulaPicture } from './mapNebulae';
	import {
		cornerOf,
		MapPainter,
		PORT_NAMES_FROM,
		type MapDot,
		type MapLane,
		type MapMark,
		type MapView
	} from './mapPaint';
	import { keptInside, outlineOf } from './mapReach';
	import HoverTip from './ui/HoverTip.svelte';
	import PlaceIcon, { type Place } from './ui/PlaceIcon.svelte';
	import TargetIcon, { iconOf } from './ui/TargetIcon.svelte';
	import { placeColor } from './placeColor';

	interface Props {
		/** Where the ship is. */
		current: StarSystem;
		/** The systems it's set to jump to, one after another. */
		route: StarSystem[];
		/** Those on it that the pilot added as stops. */
		stops?: StarSystem[];
		/** Where each jump on it ends, as some ships go past systems. */
		legs?: StarSystem[];
		/** IDs of the systems the player has been to. */
		explored: string[];
		/** IDs of the systems an area map has filled in. */
		charted: string[];
		/** IDs of the systems in dissonant space that stay on the pilot's map: the first ones in and settled ones. */
		entrances?: string[];
		/** Shows what's going on right now: events and where the roaming pilots are. Admins only. */
		live?: boolean;
		/** What the server says about the elite ships, which everyone sees on the map. */
		elitesAway?: ElitesAway;
		/** The last prices the pilot saw at each port, by port ID. */
		prices?: Record<string, SeenMarket>;
		/** The pilot's missions, whose next stops are marked. */
		missions?: Mission[];
		/** What the pilot wrote down in bars, shown at the systems it's about. */
		notes?: BarNote[];
		languages?: PilotHoldings['languages'];
		/** The licenses the pilot has, which open some of the gates. */
		licenses?: LicenseId[];
		/** The ship they fly, as some licenses are only for one class. */
		shipClass?: ShipClassId;
		/** IDs of the stations that pay the pilot tribute, whose systems get a color of their own. */
		dominated?: string[];
		/** The date, which their deadlines count from. */
		day?: number;
		/** The other players online, who are marked where they are. */
		pilots?: OnlinePilot[];
		onroute: (route: StarSystem[], stops?: StarSystem[]) => void;
		onjump: () => void;
		/** Jumps straight to the end of the course, from anywhere. Only given to testers. */
		onskip?: () => void;
		/** Opens a system's Codex entry. */
		oncodex?: (system: StarSystem) => void;
		/** The destinations of new missions are being pointed out. */
		onpointout?: () => void;
		/** The map moved on screen. */
		onmove?: () => void;
		onclose: () => void;
	}

	let {
		current,
		route,
		stops = [],
		legs = route,
		explored,
		charted,
		entrances = [],
		live = false,
		elitesAway = {},
		prices = {},
		missions = [],
		notes = [],
		languages = {},
		licenses = [],
		shipClass,
		dominated = [],
		day = 1,
		pilots = [],
		onroute,
		onjump,
		onskip,
		oncodex,
		onpointout,
		onmove,
		onclose
	}: Props = $props();

	type Mode = 'plain' | 'factions' | 'explored';
	const MODES: { id: Mode; label: string }[] = [
		{ id: 'plain', label: 'Map' },
		{ id: 'factions', label: 'Factions' },
		{ id: 'explored', label: 'Explored' }
	];
	/** Screen pixels to a map unit. */
	const ZOOM = { least: 0.2, most: 3, start: 0.95, step: 1.25 };
	/** How many times closer a controller's trigger gets in a second. */
	const PAD_ZOOM = 3;
	/** Milliseconds between updates of the live view, unless a pilot is moving between systems. */
	const LIVE_EVERY = 1000;
	const SPREAD = { wait: 150, jump: 170, speedUp: 600, longestFrame: 40 };

	const KIND_NAMES: Record<MapRegion['kind'], string> = {
		core: 'Core systems',
		maker: 'Shipbuilders’ home',
		military: 'Military space',
		lawless: 'Lawless',
		frontier: 'Frontier',
		science: 'Science colony',
		farm: 'Farmland',
		free: 'Nobody’s space',
		border: 'Unsettled'
	};

	let width = $state(0);
	let height = $state(0);
	let zoom = $state(ZOOM.start);
	let spread = $state(Infinity);
	let middle = $state({ x: 0, y: 0 });
	let mode = $state<Mode>('plain');
	let showLive = $state(true);
	/** Shows every system, explored or not. Admins only. */
	let showWhole = $state(false);
	/** Shows all of dissonant space. Admins only. */
	let showDissonant = $state(false);
	/** What each mission wants done next, which is where it's marked. */
	let steps = $derived(missions.map((mission) => ({ mission, step: nextStep(mission) })));
	let noted = $derived(
		notes.map((note) => ({
			id: note.id,
			places: placesIn(note, languages),
			text: textOf(note, languages)
		}))
	);
	const notesOn = (system: StarSystem) => noted.filter(({ places }) => places.includes(system));
	const missionsAt = (system: StarSystem) => steps.filter(({ step }) => step.system === system.id);
	/** The system that was clicked last, whose details are shown. */
	let selected = $state.raw<StarSystem | null>(null);
	let detailsOpen = $state(matchMedia('(min-width: 640px)').matches);
	let shown = $derived(selected ?? route.findLast(({ id }) => !isDissonant(id)) ?? current);
	let menu = $state<{ x: number; y: number; title: string; items: SpaceMenuItem[] } | null>(null);
	let now = $state(Date.now());
	let canvas = $state<HTMLCanvasElement>();
	let nebulae = $state.raw<NebulaPicture[]>([]);
	let theme = $state({
		course: '',
		roamer: '',
		elite: '',
		mission: '',
		tribute: '',
		font: 'sans-serif'
	});
	let keyOpen = $state(false);

	const POINTED_OUT_KEY = 'orbital-velocity:map-pointed-out';
	const POINT_OUT_MS = 2400;
	/** IDs of the systems that new missions lead to, while they're being pointed out. */
	let pointing = $state.raw<string[]>([]);

	/** ID of the port whose prices are shown, which only traders want to read. */
	let pricesAt = $state('');
	/** ID of the note that's shown in full. */
	let noteOpen = $state('');
	/** Only once mounted, as the server doesn't know the player's time zone. */
	let clock = $state.raw<Intl.DateTimeFormat>();
	onMount(() => {
		clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
	});

	untrack(() => (middle = { ...current.map }));

	/** Each pair once, though both ends list the link. */
	const links = SYSTEMS.flatMap((from, i) =>
		SYSTEMS.slice(i + 1)
			.filter(({ id }) => from.links.includes(id))
			.map((to) => ({ from, to }))
	);

	const NETWORKS: Record<NetworkId, { name: string; color: string }> = {
		gate: { name: 'Hypergates', color: '#8fe3ff' },
		freight: { name: 'Freight gates', color: '#ffc44d' },
		navy: { name: 'Fleet gates', color: '#8f9dff' },
		science: { name: 'Survey gates', color: '#ff7fbb' },
		mail: { name: 'Mail wormholes', color: '#ffffff' },
		pirate: { name: 'Smugglers’ tunnels', color: '#ff4d5c' },
		wormhole: { name: 'Open wormhole', color: '#c79bff' },
		adrift: { name: 'Drifting wormholes', color: '#9a6bff' }
	};

	/** Every system that can be on the map. The far side only is once the pilot has been there. */
	const CHARTABLE = [...SYSTEMS, FAR_SIDE_SYSTEM];
	const byId = new Map(CHARTABLE.map((system) => [system.id, system]));

	/** Pairs of systems with a gate or wormhole between them, and one end of each. */
	const gates = (Object.keys(NETWORKS) as NetworkId[]).flatMap((network) =>
		GALAXY.networks[network].flatMap(([a, b]) => {
			const [from, to] = [byId.get(a), byId.get(b)];
			const end = from?.objects.find(
				(object) =>
					!!object.adrift === (network === 'adrift') &&
					exitsOf(object).some((exit) => exit.system === b)
			);
			return from && to && end ? [{ network, from, to, end }] : [];
		})
	);
	const passFor = (object: SystemObject) => licenseMissing('gates', object.id, []);
	const opens = (object: SystemObject) => !licenseMissing('gates', object.id, licenses, shipClass);

	/** Where a gateway comes out, in words. */
	function leadsTo(object: SystemObject): string {
		if (object.adrift) return 'somewhere else every time';
		const names = exitsOf(object).flatMap(
			(exit) => SYSTEMS.find(({ id }) => id === exit.system)?.name ?? []
		);
		return names.length
			? new Intl.ListFormat('en', { type: 'disjunction' }).format(names)
			: 'somewhere else';
	}

	/** Every system has a place in one of these, apart from those out on the border. */
	const NAMED_REGIONS = REGIONS.filter(({ kind }) => kind !== 'border');
	const membersOf = (region: MapRegion) =>
		visible.filter((system) => region.systems.includes(system.id));
	const centerOf = (systems: StarSystem[]) => ({
		x: systems.reduce((sum, { map }) => sum + map.x, 0) / systems.length,
		y: systems.reduce((sum, { map }) => sum + map.y, 0) / systems.length
	});

	$effect(() => {
		void [zoom, middle];
		untrack(() => onmove?.());
	});

	const place = ({ x, y }: { x: number; y: number }) => ({
		x: width / 2 + (x - middle.x) * zoom,
		y: height / 2 + (y - middle.y) * zoom
	});
	const sharpness = () => Math.min(2, globalThis.devicePixelRatio || 1);
	let corner = $derived(cornerOf({ width, height, zoom, ...middle }, sharpness()));
	const NODES_REACH = 300;
	let nodesFrom = $derived(Math.floor(corner.left / NODES_REACH) * NODES_REACH);
	let nodesUnder = $derived(Math.floor(corner.top / NODES_REACH) * NODES_REACH);
	const drawn = ({ map }: StarSystem) => {
		const [x, y] = [map.x * zoom - nodesFrom, map.y * zoom - nodesUnder];
		return x > -60 && y > -40 && x < width + NODES_REACH + 160 && y < height + NODES_REACH + 40;
	};
	const mapAt = (x: number, y: number) => ({
		x: middle.x + (x - width / 2) / zoom,
		y: middle.y + (y - height / 2) / zoom
	});

	const known = (system: StarSystem) =>
		explored.includes(system.id) || (live && showWhole && mode !== 'explored');
	const seen = (system: StarSystem) => known(system) || charted.includes(system.id);
	const prisonOf = (system: StarSystem) => (seen(system) ? prisonIn(system.id) : null);

	/**
	 * The systems a pilot has on their map: those they've been to or charted, the ones a jump or a
	 * gateway away from somewhere they've been, wherever a course, a mission or a note leads, and
	 * where an elite ship is being fought.
	 */
	let visibleIds = $derived.by(() => {
		if (live && showWhole) return SYSTEMS.map(({ id }) => id).join();
		const ids = new Set<string>();
		for (const system of CHARTABLE) {
			const here = system === current;
			if (
				here ||
				seen(system) ||
				route.includes(system) ||
				missionsAt(system).length ||
				notesOn(system).length ||
				foughtIn(system)
			)
				ids.add(system.id);
			if (!here && !known(system)) continue;
			for (const id of system.links) ids.add(id);
			for (const object of system.objects)
				if (!object.adrift) for (const exit of exitsOf(object)) ids.add(exit.system);
		}
		return CHARTABLE.flatMap(({ id }) => (ids.has(id) ? [id] : [])).join();
	});
	let visible = $derived(visibleIds.split(',').map((id) => byId.get(id)!));
	let visibleSet = $derived(new Set(visible));
	const onMap = (system: StarSystem) => visibleSet.has(system);

	/**
	 * What's on the map of dissonant space: the way in next door, and the ways in and settled systems
	 * the pilot has been to. `from` is the system outside that a way in is next to.
	 */
	let doors = $derived(
		[...DISSONANT_PLACES.values()].flatMap((place) => {
			const way = ENTRANCES.find(({ inside }) => inside === place.id);
			const from = (way && byId.get(way.outside)) ?? null;
			const shows = entrances.includes(place.id) || from === current;
			return shows && (place.settled || (from && onMap(from))) ? [{ from, place }] : [];
		})
	);
	/** The lanes between those, each once, and out to the systems outside. */
	let doorLanes = $derived(
		doors.flatMap(({ from, place }, i) => [
			...(from && onMap(from) ? [{ from, to: place }] : []),
			...doors
				.slice(i + 1)
				.flatMap((other) =>
					place.lanes.includes(other.place.id) ? [{ from: place, to: other.place }] : []
				)
		])
	);
	const onCourseBetween = (a: string, b: string) =>
		route.some(({ id }, i) => {
			const before = (route[i - 1] ?? current).id;
			return (before === a && id === b) || (before === b && id === a);
		});
	let door = $state<string | null>(null);
	let doorShown = $derived(doors.find(({ place }) => place.id === door) ?? null);
	/** Milliseconds, moving on often enough for a fade. */
	let clockNow = $state(Date.now());
	let glimpse = $derived(glimpseAt(clockNow));
	let locked = $derived(!route.length || canPick(route[0].id, current.id, clockNow, isCalm()));

	onMount(() => {
		const timer = setInterval(() => {
			const time = Date.now();
			if (glimpse || doors.length || glimpseAt(time)) clockNow = time;
		}, 60);
		return () => clearInterval(timer);
	});

	/** The way to one of those, which only goes farther in through settled systems. */
	function wayTo({ from, place }: (typeof doors)[number]): StarSystem[] | null {
		const system = findSystem(place.id);
		if (!system || (!place.settled && from !== current)) return null;
		const through = doors.flatMap(({ place: { id, settled } }) => (settled ? [id] : []));
		return pathBetween(current, system, [place.id, ...through]);
	}

	function pickDoor(one: (typeof doors)[number]) {
		const { from, place } = one;
		if (!canPick(place.id, current.id, Date.now(), isCalm())) return;
		door = place.id;
		detailsOpen = true;
		if (from === current && route.length < 2) courseThrough(one);
	}

	function courseThrough(one: (typeof doors)[number]) {
		const way = wayTo(one);
		if (way) onroute(way);
	}

	let events = $derived(live && showLive ? eventsAt(now) : []);
	let roamers = $derived(travellersAt(now, elitesAway, live && showLive));
	const foughtIn = (system: StarSystem) =>
		roamers.some((one) => one.fighting && one.system === system);
	const eventsOf = (system: StarSystem): SystemEvent[] =>
		events.filter((event) => event.system === system.id);
	/** Travelling pilots in a system, not counting any on their way out. */
	const roamersOf = (system: StarSystem) =>
		roamers.filter((one) => one.system === system && one.phase !== 'jumping');
	let onSchedule = $derived(live && showLive ? roamers.filter(({ fighting }) => !fighting) : []);
	let staysNow = $derived(
		onSchedule.map(({ roamer, system, since }) => [roamer.pilot.id, system.id, since]).join()
	);
	/** Each travelling pilot's stay and the next few, worked out again once one of them moves on. */
	let stopsOf = $derived.by(() => {
		void staysNow;
		return untrack(
			() =>
				new Map(
					onSchedule.map(({ roamer }) => [roamer.pilot.id, roamerStops(roamer, now)] as const)
				)
		);
	});
	const dueIn = (system: StarSystem) =>
		onSchedule.flatMap(({ roamer }) =>
			(stopsOf.get(roamer.pilot.id) ?? [])
				.filter((stop) => stop.system === system && stop.since > now)
				.map((stop) => ({ roamer, stop }))
		);
	/** Travelling pilots whose ship is heading out or in hyperspace. */
	let leaving = $derived(
		roamers.flatMap(({ roamer, system, next, phase, until }) =>
			next && (phase === 'jumping' || now >= until - DEPARTURE * 1000)
				? [{ id: roamer.pilot.id, from: system, to: next }]
				: []
		)
	);
	let flows = $derived(
		leaving
			.filter(({ from, to }) => [from, to].every((one) => onMap(one) && arrived(one.id)))
			.map(({ id, from, to }) => {
				const [x, y] = [to.map.x - from.map.x, to.map.y - from.map.y];
				return { id, from, length: Math.hypot(x, y), angle: Math.atan2(y, x) };
			})
	);
	const kindOfPilot = (pilot: string) => (eliteOf(pilot) ? 'elite' : 'roamer');
	/** The color of a pilot on the way from one of these systems to the other, if there is one. */
	let roaming = $derived(
		leaving.map(({ id, from, to }) => `${from.id}:${to.id}=${kindOfPilot(id)}`).join()
	);
	let roamingLanes = $derived(
		new Map(roaming.split(',').map((lane) => lane.split('=') as [string, 'elite' | 'roamer']))
	);
	const roamingBetween = (a: StarSystem, b: StarSystem) => {
		const color = roamingLanes.get(`${a.id}:${b.id}`) ?? roamingLanes.get(`${b.id}:${a.id}`);
		return color && theme[color];
	};
	/** Takes the place of the travelling pilots' color for an elite one. */
	const eliteColor = (pilot: string) => (eliteOf(pilot) ? 'var(--game-elite)' : undefined);
	let fights = $derived(roamers.filter(({ fighting }) => fighting));
	let jumping = $derived(
		roamers.filter(
			({ phase, system, next }) =>
				phase === 'jumping' && next && [system, next].every((one) => onMap(one) && arrived(one.id))
		)
	);
	/** Other players in a system. One in hyperspace is in none. */
	const pilotsOf = (system: StarSystem) => pilots.filter(({ at }) => at?.system === system.id);
	/** What a player is up to in a system, in a word or two. */
	function doingOf(system: StarSystem, { at }: OnlinePilot): string {
		const port = system.objects.find(({ id }) => id === at?.landed);
		if (port) return `${port.kind === 'station' ? 'docked at' : 'landed on'} ${port.name}`;
		return at?.jumping ? 'jumping out' : 'flying';
	}
	/** Where a pilot in hyperspace is drawn: along the line, easing out of one system and into the next. */
	function inFlight({ system, next, progress }: RoamerPlace) {
		const t = progress * progress * (3 - 2 * progress);
		const to = next ?? system;
		return {
			x: (system.map.x + (to.map.x - system.map.x) * t) * zoom,
			y: (system.map.y + (to.map.y - system.map.y) * t) * zoom
		};
	}
	const TONES = {
		danger: 'var(--orb-danger)',
		warning: 'var(--orb-warning)',
		calm: 'var(--orb-highlight)'
	};
	const toneOf = (event: SystemEvent) => TONES[EVENT_KINDS[event.kind].tone];

	onMount(() => {
		let frame = 0;
		let last = 0;
		let closed = false;
		const styles = getComputedStyle(canvas!);
		const color = (name: string) => styles.getPropertyValue(name).trim();
		const readTheme = () =>
			(theme = {
				course: color('--game-course'),
				roamer: color('--game-roamer'),
				elite: color('--game-elite'),
				mission: color('--game-mission'),
				tribute: color('--game-tribute'),
				font: styles.fontFamily
			});
		readTheme();
		// Again once the font is there, as what's already drawn has another one.
		void document.fonts.ready.then(() => !closed && readTheme());
		// Every frame while a pilot is between systems, so they glide along the line.
		const tick = (time: number) => {
			frame = requestAnimationFrame(tick);
			if (!jumping.length && time - last < LIVE_EVERY) return;
			last = time;
			now = Date.now();
		};
		frame = requestAnimationFrame(tick);
		void (async () => {
			for (const nebula of MAP_NEBULAE) {
				await afterPaint();
				if (closed) return;
				nebulae = [...nebulae, nebulaPicture(nebula)];
			}
		})();
		return () => {
			closed = true;
			cancelAnimationFrame(frame);
		};
	});

	const factionColor = (id: FactionId | null) => (id ? toHex(FACTIONS[id].color) : '#aab7c4');
	/** Systems with nowhere to land or dock, which the map shows as small dots in the color of their star once it knows them. */
	const PORTLESS = new Set(
		CHARTABLE.filter(({ objects }) => !objects.some((one) => one.landable && !one.gateway))
	);
	const portless = (system: StarSystem) => seen(system) && PORTLESS.has(system);
	const payersIn = (system: StarSystem) =>
		system.objects.filter(({ id }) => dominated.includes(id));
	const DARK_COLOR = '#667385';
	const PIRATE_COLOR = NETWORKS.pirate.color;
	const looks = new Map(
		CHARTABLE.map((system) => {
			const sun = system.objects.find(isSun);
			const star =
				sun?.kind === 'planet' && sun.surface.type === 'star' ? sun.surface.colors.light : null;
			const phenomena = system.objects.flatMap((object) =>
				object.kind === 'phenomenon' ? [object.phenomenon] : []
			);
			const marks: MapMark[] = [];
			if (hasBlackHole(system)) marks.push('black-hole');
			if (phenomena.includes('neutron-star')) marks.push('neutron-star');
			if (phenomena.includes('remnant')) marks.push('remnant');
			else if (system.objects.some(isCloud)) marks.push('cloud');
			if (phenomena.includes('comet')) marks.push('comet');
			const rings = gates
				.filter(({ from, to }) => from === system || to === system)
				.map(({ network }) => NETWORKS[network].color);
			const color = star ? toHex(star) : sun ? '#bfe9ff' : DARK_COLOR;
			return [system, { color, marks, rings: [...new Set(rings)] }] as const;
		})
	);
	const colorOf = (system: StarSystem) => {
		const faction = factionOf(system);
		if (mode === 'factions') return factionColor(faction);
		if (payersIn(system).length) return theme.tribute;
		if (faction === 'pirates') return PIRATE_COLOR;
		if (portless(system)) return looks.get(system)!.color;
		const region = regionOf(system.id);
		return region?.kind === 'border' || !region ? '#d5dbe2' : toHex(region.color);
	};
	function groundOf(system: StarSystem): MapDot['ground'] {
		if (mode === 'factions') {
			const faction = factionOf(system);
			return faction && { id: faction, color: factionColor(faction) };
		}
		const region = regionOf(system.id);
		return region && region.kind !== 'border'
			? { id: region.id, color: toHex(region.color) }
			: null;
	}
	let busyIds = $derived(
		visible
			.filter(
				(system) =>
					system === current ||
					missionsAt(system).length ||
					notesOn(system).length ||
					eventsOf(system).length ||
					roamersOf(system).length ||
					pilotsOf(system).length
			)
			.map(({ id }) => id)
			.join()
	);
	let busy = $derived(new Set(busyIds.split(',')));
	let wantedIds = $derived(steps.map(({ step }) => step.system ?? '').join());
	let wantedSet = $derived(new Set(wantedIds.split(',')));
	function rankOf(system: StarSystem): number {
		if (system === shown) return 0;
		if (busy.has(system.id)) return 1;
		if (route.includes(system)) return 2;
		if (!portless(system)) return seen(system) ? 3 : 4;
		return looks.get(system)!.marks.length ? 5 : 6;
	}

	let dots = $derived(
		new Map(
			visible.map((system): [string, MapDot] => {
				const there = seen(system);
				const { marks, rings } = looks.get(system)!;
				return [
					system.id,
					{
						id: system.id,
						name: system.name,
						...system.map,
						color: colorOf(system),
						empty: portless(system),
						seen: there,
						marks: there ? [...marks] : [],
						rings: there ? [...rings] : [],
						ground: groundOf(system),
						rank: rankOf(system),
						fogged: mode === 'explored' && !there,
						wanted: wantedSet.has(system.id)
					}
				];
			})
		)
	);
	let lanes = $derived.by(() => {
		const found: MapLane[] = [];
		for (const { from, to } of links) {
			const [a, b] = [dots.get(from.id), dots.get(to.id)];
			if (!a || !b) continue;
			const [course, roaming] = [isRoute(from, to), roamingBetween(from, to)];
			found.push({ from: a, to: b, course, roaming });
		}
		for (const { network, from, to, end } of gates) {
			const [a, b] = [dots.get(from.id), dots.get(to.id)];
			if (!a || !b || !(network === 'adrift' ? seen(from) && seen(to) : seen(from) || seen(to)))
				continue;
			const dim = network === 'adrift' || !opens(end);
			found.push({ from: a, to: b, gate: NETWORKS[network].color, dim });
		}
		// What's on the course goes on top.
		return found.sort((a, b) => Number(!!a.course) - Number(!!b.course));
	});
	/** The gates and wormholes that are on the map, for its key. */
	let networksShown = $derived(
		(Object.keys(NETWORKS) as NetworkId[]).flatMap((id) => {
			const one = gates.find(({ network, from, to }) => network === id && onMap(from) && onMap(to));
			return one ? [{ id, ...NETWORKS[id], end: one.end }] : [];
		})
	);
	let regionLabels = $derived(
		mode === 'factions' || spread < Infinity
			? []
			: NAMED_REGIONS.flatMap((region) => {
					const members = membersOf(region);
					return members.length && region.kind !== 'free'
						? [{ text: region.name, color: toHex(region.color), ...centerOf(members) }]
						: [];
				})
	);

	let jumpsOut = new Map<string, number>();
	const arrived = (id: string) => (jumpsOut.get(id) ?? 0) <= spread;

	onMount(() => {
		if (isCalm() || Date.now() - lastSpread < SPREAD_AGAIN_AFTER) return;
		lastSpread = Date.now();
		const furthest = Math.max(...[...jumpsTo.values()].filter(Number.isFinite));
		jumpsOut = new Map([...jumpsTo].map(([{ id }, jumps]) => [id, Math.min(jumps, furthest + 1)]));
		spread = 0;
		let spent = -SPREAD.wait;
		let last = performance.now();
		let frame = requestAnimationFrame(function grow(time) {
			spent += Math.min(SPREAD.longestFrame, Math.max(0, time - last));
			last = time;
			if (spent > 0) spread = spent / SPREAD.jump + (spent / SPREAD.speedUp) ** 2;
			if (spread > furthest + 1 || pointing.length) spread = Infinity;
			else frame = requestAnimationFrame(grow);
		});
		return () => cancelAnimationFrame(frame);
	});

	let shownDots = $derived([...dots.values()].filter(({ id }) => arrived(id)));
	let shownLanes = $derived.by(() => {
		if (spread === Infinity) return lanes;
		return lanes.flatMap((lane): MapLane[] => {
			const [a, b] = [lane.from, lane.to].map(({ id }) => jumpsOut.get(id) ?? 0);
			if (lane.gate) return Math.max(a, b) <= spread ? [lane] : [];
			const grown = Math.min(1, spread - Math.min(a, b));
			if (grown <= 0) return [];
			return [a <= b ? { ...lane, grown } : { ...lane, from: lane.to, to: lane.from, grown }];
		});
	});

	let picture = $derived.by(() => {
		const { font, ...colors } = theme;
		return {
			dots: shownDots,
			lanes: shownLanes,
			regions: regionLabels,
			nebulae,
			fog: mode === 'explored',
			colors,
			font
		};
	});
	const painter = new MapPainter();
	let changed = false;
	let painting: number | null = null;
	function paint() {
		painting = null;
		const view: MapView = { width, height, zoom, ...middle };
		if (changed) {
			changed = false;
			const sharp = sharpness();
			const [across, down] = [Math.round(width * sharp), Math.round(height * sharp)];
			if (canvas!.width !== across || canvas!.height !== down)
				[canvas!.width, canvas!.height] = [across, down];
			painter.draw(canvas!.getContext('2d')!, view, picture, sharp);
			painting = requestAnimationFrame(paint);
		} else if (painter.prepare(view)) painting = requestAnimationFrame(paint);
	}
	$effect(() => {
		if (!canvas || !width || !height) return;
		void [picture, zoom, middle];
		changed = true;
		// One picture a frame, however often the pointer moves in it.
		painting ??= requestAnimationFrame(paint);
	});
	onDestroy(() => {
		if (painting) cancelAnimationFrame(painting);
	});

	/** The factions that run any system, for the Factions view's key. */
	const RULERS = [...new Set(SYSTEMS.map(factionOf))].sort((a, b) =>
		a === null ? 1 : b === null ? -1 : FACTIONS[a].name.localeCompare(FACTIONS[b].name)
	);

	const isRoute = (a: StarSystem, b: StarSystem) =>
		route.some((to, i) => {
			const from = route[i - 1] ?? current;
			return (a === from && b === to) || (b === from && a === to);
		});

	/** Where the middle of the view can be: among the systems, or as far over as the details cover. */
	let reach = $derived.by(() => {
		const covered = detailsOpen ? detailsWidth / 2 / zoom : 0;
		const places = [...everything, ...doors.map(({ place }) => place)];
		return outlineOf(places.flatMap(({ map }) => [map, { x: map.x + covered, y: map.y }]));
	});

	function moveBy(x: number, y: number) {
		middle = keptInside({ x: middle.x + x, y: middle.y + y }, reach);
	}

	function zoomBy(times: number, at = { x: width / 2, y: height / 2 }) {
		const before = mapAt(at.x, at.y);
		zoom = Math.min(ZOOM.most, Math.max(leastZoom, zoom * times));
		const after = mapAt(at.x, at.y);
		moveBy(before.x - after.x, before.y - after.y);
	}

	function centerOn(system: StarSystem) {
		middle = { ...system.map };
	}

	type Placed = Pick<StarSystem, 'map'>;
	/** All that the map shows. */
	let everything = $derived<Placed[]>(
		showDissonant ? [...visible, ...DISSONANT_PLACES.values()] : visible
	);

	/** The middle of some systems, and the zoom that fits them all in. */
	function around(systems: Placed[], across = width) {
		const [xs, ys] = [systems.map(({ map }) => map.x), systems.map(({ map }) => map.y)];
		const [left, right] = [Math.min(...xs), Math.max(...xs)];
		const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
		const fit = Math.min(
			(across - 120) / Math.max(1, right - left),
			(height - 90) / Math.max(1, bottom - top)
		);
		return { fit, x: (left + right) / 2, y: (top + bottom) / 2 };
	}

	/** Small screens can zoom out further, to fit the map in. */
	let leastZoom = $derived(Math.min(ZOOM.least, Math.max(0.05, around(everything).fit)));

	function show(systems: Placed[], closest: number = ZOOM.most, covered = 0) {
		const { fit, x, y } = around(systems, width - covered);
		zoom = Math.min(closest, Math.max(leastZoom, fit));
		middle = { x: x + covered / 2 / zoom, y };
	}

	/** The course, unless it goes where nobody can plot one any further. */
	const plotted = () => (isDissonant(route.at(-1)?.id) ? [] : route);

	/** Goes on to a system from the end of the course, which the ship then halts at if that's a stop. */
	function addToCourse(system: StarSystem, stop: boolean) {
		const end = plotted().at(-1);
		const path = pathBetween(end ?? current, system);
		if (path) onroute([...plotted(), ...path], stop && end ? [...stops, end] : stops);
	}

	function pick(system: StarSystem) {
		const next = pathBetween(current, system)?.length === 1;
		if (next && route.length < 2 && route[0] !== system) courseTo(system);
		showDetails(system);
	}

	function plot(system: StarSystem) {
		const at = route.lastIndexOf(system);
		if (system === current) onroute([]);
		else if (at >= 0) onroute(route.slice(0, at === route.length - 1 ? at : at + 1), stops);
		else if (pathBetween(plotted().at(-1) ?? current, system)) addToCourse(system, false);
		else return showDetails(system);
		selected = null;
	}

	function courseTo(system: StarSystem) {
		const path = pathBetween(current, system);
		if (path) onroute(path);
	}

	function testerJump(system: StarSystem) {
		courseTo(system);
		onskip?.();
	}

	const inJumps = (count: number) => `${count} ${count === 1 ? 'jump' : 'jumps'}`;

	function note(system: StarSystem): string {
		if (system === current) return 'You are here';
		const jumps = route.indexOf(system) + 1 || pathBetween(current, system)?.length;
		return jumps ? `${inJumps(jumps)} away` : 'No way there from here';
	}

	function minutesLeft(until: number): string {
		const minutes = Math.max(1, Math.round((until - now) / 60_000));
		return minutes < 90 ? `${minutes} min` : `${Math.round(minutes / 60)} h`;
	}

	/** From one time to another, with AM or PM once if it's the same for both. */
	function hoursOf({ since, until }: RoamerStop, clock: Intl.DateTimeFormat): string {
		const [from, to] = [clock.format(since), clock.format(until)];
		const half = /\s[ap]m$/i.exec(to)?.[0];
		return `${half && from.endsWith(half) ? from.slice(0, -half.length) : from} to ${to}`;
	}

	const secondsLeft = (until: number) => `${Math.max(0, Math.ceil((until - now) / 1000))} s`;

	function ago(at: number): string {
		const minutes = Math.round((Date.now() - at) / 60_000);
		if (minutes < 2) return 'just now';
		if (minutes < 90) return `${minutes} min ago`;
		const hours = Math.round(minutes / 60);
		return hours < 36 ? `${hours} h ago` : `${Math.round(hours / 24)} days ago`;
	}

	const listedIn = ({ objects }: StarSystem) => objects.filter((object) => !relicOf(object));

	function kindOf(object: SystemObject, { objects }: StarSystem): string {
		if (isSun(object)) return 'Star';
		if (object.gateway) return object.kind === 'station' ? 'Gate' : 'Wormhole';
		if (object.kind === 'phenomenon') return SPECIAL_KINDS[object.phenomenon] ?? 'Phenomenon';
		if (object.kind === 'station') return 'Station';
		const around = objects.find(({ id }) => id === object.orbit?.parent);
		return around && !isSun(around) ? 'Moon' : 'Planet';
	}

	const SPECIAL_KINDS: Partial<Record<PhenomenonId, string>> = {
		comet: 'Comet',
		remnant: 'Remnant'
	};

	/** What ports can have, in the order they're always shown. */
	const SERVICES: { place: Place; label: string; at: (port: SystemObject) => boolean }[] = [
		{ place: 'shipyard', label: 'Shipyard', at: ({ shipyard }) => !!shipyard },
		{ place: 'outfitter', label: 'Outfitter', at: ({ outfitter }) => !!outfitter },
		{ place: 'fuel', label: 'Fuel', at: sellsFuel },
		{ place: 'trade', label: 'Market', at: (port) => !!Object.keys(marketOf(port)).length },
		{ place: 'missions', label: 'Missions', at: ({ quiet }) => !quiet },
		{ place: 'bar', label: 'Bar', at: ({ quiet }) => !quiet },
		{ place: 'office', label: 'Mail', at: ({ postOffice }) => !!postOffice }
	];

	/** The bar's name and what's on its radio, which a search's clue can be about. */
	function barNote(port: SystemObject): string {
		const bar = barAt(port);
		const station = STATIONS.find(({ id }) => id === BAR_LOOKS[bar.id].station);
		return `${bar.name}, playing ${station?.name}`;
	}

	const isPort = (object: SystemObject) => object.landable && !object.gateway;

	const nobodyAt = (port: SystemObject) => !isDerelict(port) && !servicesOf(port).length;

	/** What a pilot who's been there knows a port has. */
	const servicesOf = (port: SystemObject) =>
		isDerelict(port) ? [] : SERVICES.filter(({ at }) => at(port));

	interface Row {
		object: SystemObject;
		/** It goes around the planet above it. */
		inner: boolean;
		/** Width of its picture, in rem. */
		size: number;
	}

	const PICTURES = { star: 3, station: 1.625, least: 1.125, most: 1.875 };

	/** The stars first, then each planet with what goes around it, and the gates last. */
	function rowsOf(system: StarSystem): Row[] {
		const objects = listedIn(system);
		const isMain = (object: SystemObject) => isSun(object) || isBlackHole(object);
		const hostOf = (object: SystemObject) => {
			const host = objects.find(({ id }) => id === object.orbit?.parent);
			return host && !isMain(host) && !object.gateway ? host : undefined;
		};
		const largest = Math.max(
			1,
			...objects.filter((one) => one.kind === 'planet' && !isMain(one)).map(({ radius }) => radius)
		);
		const sizeOf = (object: SystemObject) => {
			if (isMain(object)) return PICTURES.star;
			if (object.kind !== 'planet') return PICTURES.station;
			const share = Math.sqrt(object.radius / largest);
			return PICTURES.least + (PICTURES.most - PICTURES.least) * share;
		};
		const around = (host: SystemObject): Row[] =>
			objects
				.filter((object) => hostOf(object) === host)
				.flatMap((object) => [{ object, inner: true, size: sizeOf(object) }, ...around(object)]);
		const rank = (object: SystemObject) => (isMain(object) ? 0 : object.gateway ? 2 : 1);
		return objects
			.filter((object) => !hostOf(object))
			.toSorted((a, b) => rank(a) - rank(b))
			.flatMap((object) => [{ object, inner: false, size: sizeOf(object) }, ...around(object)]);
	}

	/** Gates and wormholes have the color of their line on the map. */
	function toneAt(object: SystemObject): string {
		const gate =
			object.gateway &&
			gates.find(
				({ network, from, to }) =>
					[from, to].some(({ objects }) => objects.includes(object)) &&
					!!object.adrift === (network === 'adrift')
			);
		return gate ? NETWORKS[gate.network].color : placeColor(object);
	}

	const LEVELS = {
		low: { mark: '▼', name: 'Cheap', tone: 'text-(--game-course)' },
		medium: { mark: '', name: 'Usual price', tone: 'text-orb-highlight' },
		high: { mark: '▲', name: 'Pays well', tone: 'text-(--orb-warning)' }
	};

	function showDetails(system: StarSystem) {
		selected = system;
		door = null;
		detailsOpen = true;
		uncover(system);
	}

	/** Moves the map over if the details cover a system, where there's room left beside them. */
	function uncover(system: StarSystem) {
		const { x, y } = place(system.map);
		const edge = width - detailsWidth - DETAILS_MARGIN;
		if (edge > DETAILS_MARGIN * 2 && x > edge && y < height)
			middle = { ...middle, x: middle.x + (x - edge) / zoom };
	}

	let placed = false;
	$effect(() => {
		if (placed || !width || (detailsOpen && !detailsWidth)) return;
		placed = true;
		if (detailsOpen) untrack(() => uncover(shown));
	});

	function missionsPointedOut(): string[] {
		try {
			pointedOut ??= JSON.parse(browserStorage().getItem(POINTED_OUT_KEY) ?? '[]') as string[];
		} catch {
			pointedOut = [];
		}
		return pointedOut;
	}

	function rememberPointedOut(ids: string[]) {
		pointedOut = ids;
		try {
			browserStorage().setItem(POINTED_OUT_KEY, JSON.stringify(ids));
		} catch {
			// They're only pointed out once more after a reload.
		}
	}

	/** Lights up where new missions lead, and moves the map if any of it is out of sight. */
	function pointOut(systems: StarSystem[]) {
		pointing = systems.map(({ id }) => id);
		onpointout?.();
		const covered = detailsOpen ? detailsWidth : 0;
		const inSight = systems.every(({ map }) => {
			const { x, y } = place(map);
			return x > 60 && x < width - covered - 60 && y > 80 && y < height - 60;
		});
		if (inSight) return;
		show([current, ...systems], ZOOM.start, covered);
		zoomBy(0.85, { x: (width - covered) / 2, y: height / 2 });
	}

	$effect(() => {
		if (!width || !height || (detailsOpen && !detailsWidth)) return;
		const before = missionsPointedOut();
		const fresh = steps.filter(({ mission }) => !before.includes(mission.id));
		if (!fresh.length) return;
		rememberPointedOut(missions.map(({ id }) => id));
		const systems = new Set(fresh.flatMap(({ step }) => byId.get(step.system ?? '') ?? []));
		if (systems.size) untrack(() => pointOut([...systems]));
	});

	$effect(() => {
		if (!pointing.length) return;
		const timer = setTimeout(() => (pointing = []), POINT_OUT_MS);
		return () => clearTimeout(timer);
	});

	function systemMenu(system: StarSystem): SpaceMenuItem[] {
		const onRoute = route.includes(system);
		const reachable = system !== current && !!pathBetween(current, system);
		return [
			...(reachable && route.at(-1) !== system
				? [{ label: 'Set course here', action: () => courseTo(system) }]
				: []),
			...(reachable && !onRoute && route.length
				? [{ label: 'Add to course', action: () => addToCourse(system, true) }]
				: []),
			...(onRoute
				? [
						{
							label: 'Take off course',
							action: () => onroute(route.slice(0, route.indexOf(system)), stops)
						}
					]
				: []),
			{ label: 'Show details', action: () => showDetails(system) },
			{ label: 'Center here', action: () => centerOn(system) },
			...(oncodex && (known(system) || live)
				? [
						{
							label: 'Open in Codex',
							tone: known(system) ? undefined : ('admin' as const),
							action: () => oncodex(system)
						}
					]
				: []),
			...(onskip && reachable
				? [{ label: 'Tester Jump', tone: 'tester' as const, action: () => testerJump(system) }]
				: [])
		];
	}

	function spaceMenu(): SpaceMenuItem[] {
		return [
			{ label: `Center on ${current.name}`, action: () => centerOn(current) },
			{ label: 'Show all', action: () => show(everything) },
			...(route.length ? [{ label: 'Clear course', action: () => onroute([]) }] : []),
			...MODES.filter(({ id }) => id !== mode).map(({ id, label }) => ({
				label: id === 'plain' ? 'Show plain map' : `Show ${label.toLowerCase()}`,
				action: () => (mode = id)
			})),
			...(live
				? [
						{
							label: showLive ? 'Hide live view' : 'Show live view',
							tone: 'admin' as const,
							action: () => (showLive = !showLive)
						},
						{
							label: showWhole ? 'Show only what’s explored' : 'Show the whole map',
							tone: 'admin' as const,
							action: () => (showWhole = !showWhole)
						},
						{
							label: showDissonant ? 'Hide dissonant space' : 'Show dissonant space',
							tone: 'admin' as const,
							action: () => (showDissonant = !showDissonant)
						}
					]
				: [])
		];
	}

	function openMenu(event: MouseEvent, system: StarSystem | null) {
		event.preventDefault();
		const room = (event.currentTarget as HTMLElement)
			.closest('[data-map]')!
			.getBoundingClientRect();
		const [x, y] = [event.clientX - room.left, event.clientY - room.top];
		menu = system
			? { x, y, title: system.name, items: systemMenu(system) }
			: { x, y, title: 'Map', items: spaceMenu() };
	}

	// Dragging pans, and two fingers pinch to zoom.
	const pointers = new Map<number, { x: number; y: number }>();

	function onpointerdown(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (event.button !== 0 || (event.target as HTMLElement).closest('button, .map-over')) return;
		menu = null;
		event.currentTarget.setPointerCapture(event.pointerId);
		pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
	}

	function onpointermove(event: PointerEvent & { currentTarget: HTMLElement }) {
		const last = pointers.get(event.pointerId);
		if (!last) return;
		const next = { x: event.clientX, y: event.clientY };
		if (pointers.size === 2) {
			const other = [...pointers].find(([id]) => id !== event.pointerId)![1];
			const before = Math.hypot(last.x - other.x, last.y - other.y);
			const after = Math.hypot(next.x - other.x, next.y - other.y);
			const room = event.currentTarget.getBoundingClientRect();
			if (before > 0)
				zoomBy(after / before, {
					x: (next.x + other.x) / 2 - room.left,
					y: (next.y + other.y) / 2 - room.top
				});
		} else {
			moveBy((last.x - next.x) / zoom, (last.y - next.y) / zoom);
		}
		pointers.set(event.pointerId, next);
	}

	function onpointerup(event: PointerEvent) {
		pointers.delete(event.pointerId);
	}

	function onwheel(event: WheelEvent & { currentTarget: HTMLElement }) {
		if ((event.target as HTMLElement).closest('.map-over')) return;
		event.preventDefault();
		const room = event.currentTarget.getBoundingClientRect();
		zoomBy(Math.exp(-event.deltaY * 0.0015), {
			x: event.clientX - room.left,
			y: event.clientY - room.top
		});
	}

	/** Moves and zooms with a controller. */
	function pannable(node: HTMLElement) {
		const pan = (event: Event) => {
			const { x, y, zoom: way, seconds } = (event as CustomEvent<PadPan>).detail;
			if (x || y) moveBy(x / zoom, y / zoom);
			if (way) zoomBy(PAD_ZOOM ** (way * seconds));
		};
		node.addEventListener('padpan', pan);
		return () => node.removeEventListener('padpan', pan);
	}

	interface Match {
		system: StarSystem;
		name: string;
		about: string;
	}

	const MOST_MATCHES = 30;
	let search = $state('');
	let searchField = $state<HTMLInputElement>();
	let searchList = $state<HTMLElement>();
	let picking = $state(0);

	const jumpsTo = $derived(
		new Map(
			visible.map((system) => [
				system,
				system === current ? 0 : (pathBetween(current, system)?.length ?? Infinity)
			])
		)
	);
	const plain = (text: string) =>
		text
			.normalize('NFD')
			.replace(/[\u0300-\u036f’']/g, '')
			.toLowerCase();

	const matches = $derived.by((): Match[] => {
		const wanted = plain(search).trim();
		if (!wanted) return [];
		const found: (Match & { rank: number })[] = [];
		const add = (name: string, rank: number, system: StarSystem, about: string) =>
			found.push({ system, name, about, rank });
		const rankOfName = (name: string) => {
			const text = plain(name);
			if (text.startsWith(wanted)) return 0;
			if (text.includes(` ${wanted}`)) return 1;
			return text.includes(wanted) ? 2 : null;
		};
		const service =
			wanted.length > 2
				? SERVICES.filter(({ label }) => plain(label).startsWith(wanted.replace(/s$/, '')))
				: [];
		for (const system of visible) {
			const rank = rankOfName(system.name);
			if (rank !== null) add(system.name, rank, system, 'System');
			const objects = seen(system) ? listedIn(system) : [];
			for (const object of objects) {
				const itsRank = object.name === system.name ? null : rankOfName(object.name);
				if (itsRank !== null)
					add(object.name, itsRank, system, `${kindOf(object, system)} in ${system.name}`);
			}
			if (!known(system)) continue;
			for (const { label, at } of service) {
				const ports = objects.filter((port) => isPort(port) && !isDerelict(port) && at(port));
				for (const port of ports) add(port.name, 3, system, `${label} in ${system.name}`);
			}
		}
		return found
			.sort(
				(a, b) =>
					a.rank - b.rank ||
					jumpsTo.get(a.system)! - jumpsTo.get(b.system)! ||
					a.name.localeCompare(b.name)
			)
			.slice(0, MOST_MATCHES);
	});

	function goTo(system: StarSystem) {
		search = '';
		searchField?.blur();
		zoom = Math.max(zoom, ZOOM.start);
		centerOn(system);
		showDetails(system);
	}

	function onSearchKey(event: KeyboardEvent) {
		if (event.key === 'Escape' && !search) return;
		event.stopPropagation();
		const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
		if (step && matches.length) {
			event.preventDefault();
			picking = (picking + step + matches.length) % matches.length;
			searchList?.children[picking]?.scrollIntoView({ block: 'nearest' });
		} else if (event.key === 'Enter' && matches[picking]) goTo(matches[picking].system);
		else if (event.key === 'Escape') {
			event.preventDefault();
			search = '';
		}
	}

	function onkeydown(event: KeyboardEvent) {
		if (menu) {
			if (event.key === 'Escape') event.stopPropagation();
			return;
		}
		const pan = 60 / zoom;
		const moves: Record<string, () => void> = {
			'+': () => zoomBy(ZOOM.step),
			'=': () => zoomBy(ZOOM.step),
			'-': () => zoomBy(1 / ZOOM.step),
			'0': () => show(everything),
			c: () => centerOn(current),
			'/': () => searchField?.focus(),
			ArrowLeft: () => moveBy(-pan, 0),
			ArrowRight: () => moveBy(pan, 0),
			ArrowUp: () => moveBy(0, -pan),
			ArrowDown: () => moveBy(0, pan)
		};
		const move = moves[event.key];
		if (!move || event.ctrlKey || event.metaKey || event.altKey) return;
		event.preventDefault();
		event.stopPropagation();
		move();
	}

	/** Pixels kept between the details and the system they're about. */
	const DETAILS_MARGIN = 60;
	let detailsWidth = $state(0);
	const DOT_KEY = [
		{ swatch: 'width:11px;height:11px;background:#66ccff', text: 'Has somewhere to land' },
		{
			swatch: 'width:6px;height:6px;background:#ffcf8a',
			text: 'Nowhere to land, in its star’s color'
		},
		{ swatch: 'width:10px;height:10px;border:1.5px solid #8fa3b5', text: 'You haven’t been there' },
		{
			swatch: 'width:11px;height:11px;background:black;border:2px solid #ffb96b',
			text: 'Black hole'
		},
		{ swatch: 'width:2px;height:16px;rotate:45deg;background:#bfe9ff', text: 'Neutron star' },
		{
			swatch: 'width:13px;height:13px;border:1.5px dashed #e58bb8',
			text: 'What’s left of a supernova'
		},
		{ swatch: 'width:13px;height:13px;border:2px solid #7fe3c4', text: 'Cloud you can fly through' }
	];
	let reachable = $derived(shown !== current && !!pathBetween(current, shown));
</script>

<svelte:window
	onkeydown={(event) => {
		if (event.target === document.body) onkeydown(event);
	}}
/>

{#snippet details(system: StarSystem)}
	{@const region = regionOf(system.id)}
	{@const ruler = factionOf(system)}
	{@const prison = prisonOf(system)}
	{@const happening = eventsOf(system)}
	{@const visiting = roamersOf(system)}
	{@const playing = pilotsOf(system)}
	<div
		class="map-over game-frame absolute! top-2 right-2 z-10 max-h-[calc(100%-4rem)] w-96 max-w-[calc(100%-1rem)] text-sm"
		role="region"
		aria-label="{system.name} details"
		bind:offsetWidth={detailsWidth}
	>
		<div class="flex shrink-0 flex-col gap-2 p-3 pb-2">
			<div class="flex items-start gap-2">
				<div class="min-w-0 flex-1">
					<p class="m-0 text-xl leading-tight text-white">
						{system.name}
						<span class="ml-1 text-sm text-orb-muted">{note(system)}</span>
					</p>
				</div>
				{#if oncodex && (known(system) || live)}
					<button
						class={[
							'game-btn-secondary game-btn-small game-btn-icon',
							!known(system) && 'game-tone-admin'
						]}
						aria-label="Open in Codex"
						title="Open in Codex"
						onclick={() => oncodex(system)}>?</button
					>
				{/if}
				<button
					class="game-btn-secondary game-btn-small game-btn-icon"
					aria-label="Close details"
					onclick={() => (detailsOpen = false)}>✕</button
				>
			</div>
			{#if region || ruler}
				<p class="m-0 flex flex-wrap items-center gap-x-4 gap-y-1 text-orb-muted">
					{#if region}
						<span class="inline-flex items-center gap-2">
							<span class="inline-block h-2.5 w-2.5" style:background={toHex(region.color)}></span>
							{region.name}
						</span>
					{/if}
					{#if ruler && seen(system)}
						<span class="inline-flex items-center gap-2">
							<span
								class="inline-block h-2.5 w-2.5 rounded-full"
								style:background={factionColor(ruler)}
							></span>
							{FACTIONS[ruler].name}
						</span>
					{/if}
				</p>
			{/if}
			{#if reachable}
				<div class="flex flex-wrap gap-2">
					{#if route.at(-1) === system}
						<button class="game-btn-secondary flex-1" onclick={() => onroute([])}>
							Clear course
						</button>
					{:else}
						<button class="game-btn-primary flex-1" onclick={() => courseTo(system)}>
							Set course here
						</button>
						{#if route.length && !route.includes(system)}
							<button
								class="game-btn-secondary"
								title="Go here after {route.at(-1)?.name}"
								onclick={() => addToCourse(system, true)}>Add stop</button
							>
						{/if}
					{/if}
					{#if onskip}
						<button
							class="game-btn-secondary game-tone-tester w-full"
							onclick={() => testerJump(system)}
						>
							Tester Jump
						</button>
					{/if}
				</div>
			{/if}
		</div>
		<div
			class="flex min-h-0 flex-col gap-2 overflow-x-hidden overflow-y-auto border-t border-border-faint p-3"
		>
			{#if region?.hostile}
				<p class="m-0 text-(--orb-danger)">Pirates attack on sight here.</p>
			{/if}
			{#if prison}
				<p class="m-0 text-(--orb-warning)">
					Prison system · {COLONIES[prison.faction]?.name}, run by {FACTIONS[prison.faction].name}
				</p>
			{/if}
			{#if seen(system) && wreckageOf(system)}
				<p class="m-0">Old wrecks drift here, for anyone with salvage tools.</p>
			{/if}
			{#if hasBlackHole(system) && seen(system)}
				<p class="m-0 text-(--orb-warning)">
					A black hole bends the light here, so places aren’t where they seem. Target one and press
					L, and your ship finds its way there.
				</p>
			{/if}
			{#each happening as event (event.id)}
				<p class="m-0" style:color={toneOf(event)}>
					{EVENT_KINDS[event.kind].name}, {minutesLeft(event.end)} left. {EVENT_KINDS[event.kind]
						.description}
				</p>
			{/each}
			{#each visiting as { roamer, next, until, fighting } (roamer.pilot.id)}
				{@const stay = stopsOf.get(roamer.pilot.id)?.[0]}
				<p
					class={['m-0', fighting ? 'map-fight' : 'text-(--game-roamer)']}
					style:--game-roamer={eliteColor(roamer.pilot.id)}
				>
					★ {roamer.pilot.name} is here{fighting ? ', in a fight' : ''}{clock && stay && !fighting
						? ` until ${clock.format(stay.until)}`
						: ''}{next ? `, leaving for ${next.name} in ${secondsLeft(until)}` : ''}.
				</p>
				{@const elite = eliteOf(roamer.pilot.id)}
				{#if elite}
					<p class="m-0">
						An elite ship, too much for one player. Everyone who helps bring it down gets {formatCredits(
							elite.bounty
						)}.
					</p>
				{/if}
			{/each}
			{#if clock}
				{#each dueIn(system) as { roamer, stop } (`${roamer.pilot.id}:${stop.since}`)}
					<p class="m-0 text-(--game-roamer)" style:--game-roamer={eliteColor(roamer.pilot.id)}>
						★ {roamer.pilot.name} is due {hoursOf(stop, clock)}.
					</p>
				{/each}
			{/if}
			{#each playing as pilot (pilot.id)}
				<p class="m-0 text-(--game-pilot)">
					★ {pilot.name} is here, {doingOf(system, pilot)}.
				</p>
			{/each}

			{#each missionsAt(system) as { mission, step } (mission.id)}
				<p class="m-0 text-(--game-mission)">
					▼ {mission.title}: {step.text}{mission.deadline === null
						? ''
						: `, ${timeLeft(mission, day).toLowerCase()}`}.
				</p>
			{/each}

			{#each payersIn(system) as station (station.id)}
				<p class="m-0 text-(--game-tribute)">
					{station.name} pays you {formatCredits(tributeOf(station))} a day.
				</p>
			{/each}

			{#each notesOn(system) as { id, text } (id)}
				<button
					class="map-note shrink-0"
					aria-expanded={noteOpen === id}
					onclick={() => (noteOpen = noteOpen === id ? '' : id)}
				>
					<span class={noteOpen === id ? '' : 'truncate'}>✎ {text}</span>
				</button>
			{/each}

			{#if !seen(system)}
				<p class="m-0 text-orb-muted">Not explored yet.</p>
			{:else}
				{#if !known(system)}
					<p class="m-0 text-orb-muted">Not visited yet, so all you have is what your map shows.</p>
				{/if}
				{@render places(system)}
			{/if}
			{#if live && system.reference}
				<p class="game-tone-admin m-0 border-t border-border-faint pt-2 text-orb-subtle">
					Named after {system.reference}. Only admins see this.
				</p>
			{/if}
		</div>
	</div>
{/snippet}

{#snippet doorDetails(one: (typeof doors)[number])}
	{@const { from, place } = one}
	{@const sector = sectorOf(place.id)}
	{@const way = wayTo(one)}
	<div
		class="map-over game-frame absolute! top-2 right-2 z-10 w-96 max-w-[calc(100%-1rem)] text-sm"
		role="region"
		aria-label="{place.name} details"
		bind:offsetWidth={detailsWidth}
	>
		<div class="flex flex-col gap-2 p-3">
			<div class="flex items-start gap-2">
				<div class="min-w-0 flex-1">
					<p class="m-0 text-xl leading-tight text-white">{place.name}</p>
					<p class="m-0 text-orb-muted">
						{way
							? `${inJumps(way.length)} away`
							: from
								? `1 jump from ${from.name}`
								: 'No way there from here'}
					</p>
				</div>
				<button
					class="game-btn-secondary game-btn-small game-btn-icon"
					aria-label="Close details"
					onclick={() => (detailsOpen = false)}>✕</button
				>
			</div>
			{#if sector && entrances.includes(place.id)}
				<p class="m-0" style:color={sectorColor(sector)}>{sector.name}</p>
			{/if}
			{#if place.settled && entrances.includes(place.id)}
				<p class="m-0">It was {place.id.toUpperCase()} until an explorer put up a beacon and named it.</p>
			{/if}
			{#if way}
				{#if route.at(-1)?.id === place.id}
					<button class="game-btn-secondary" onclick={() => onroute([])}>Clear course</button>
				{:else}
					<button
						class="game-btn-primary"
						disabled={!canPick(place.id, current.id, clockNow, isCalm())}
						onclick={() => courseThrough(one)}
					>
						Set course here
					</button>
				{/if}
			{/if}
		</div>
	</div>
{/snippet}

{#snippet places(system: StarSystem)}
	<ul class="map-places" aria-label="In this system">
		{#each rowsOf(system) as { object, inner, size } (object.id)}
			{@const offered = known(system) && isPort(object) ? servicesOf(object) : []}
			{@const sells = offered.some(({ place }) => place === 'trade')}
			{@const pass = object.gateway && passFor(object)}
			{@const open = sells && pricesAt === object.id}
			<li class={[inner && 'map-inner']}>
				{#snippet row()}
					<span class="map-picture" style:color={toneAt(object)}>
						<span style:width="{size}rem"><TargetIcon icon={iconOf(object)} /></span>
					</span>
					<span class="min-w-0 flex-1">
						<span
							class={[
								'map-place-name',
								(isPort(object) && !(known(system) && nobodyAt(object))) || object.gateway
									? 'text-white'
									: 'text-orb-subtle'
							]}>{object.name}</span
						>
						{#if object.gateway && known(system)}
							<span class="block leading-tight text-orb-muted">To {leadsTo(object)}</span>
							{#if pass}
								<span
									class={[
										'block leading-tight',
										opens(object) ? 'text-(--game-course)' : 'text-(--orb-warning)'
									]}
								>
									{opens(object) ? `Open to you with the ${pass.name}` : `Takes the ${pass.name}`}
								</span>
							{/if}
						{:else if isDerelict(object)}
							<span class="block leading-tight text-orb-muted">Being rebuilt</span>
						{/if}
					</span>
					{#if offered.length}
						<span class="map-services">
							{#each SERVICES as { place, label } (place)}
								{#if offered.some((one) => one.place === place)}
									<HoverTip class="flex">
										<PlaceIcon {place} class="size-4.5" />
										<span class="sr-only">{label}</span>
										{#snippet tip()}
											<span class="map-tip">
												{label}{place === 'bar' ? `: ${barNote(object)}` : ''}
											</span>
										{/snippet}
									</HoverTip>
								{:else}
									<span></span>
								{/if}
							{/each}
						</span>
					{/if}
				{/snippet}
				{#if sells}
					<button
						class="map-row"
						aria-expanded={open}
						onclick={() => (pricesAt = open ? '' : object.id)}>{@render row()}</button
					>
				{:else}
					<div
						class="map-row"
						title={known(system) && isPort(object) && nobodyAt(object)
							? `${kindOf(object, system)}. You can land, but there’s no port.`
							: kindOf(object, system)}
					>
						{@render row()}
					</div>
				{/if}
				{#if open}
					{@render market(object)}
				{/if}
			</li>
		{:else}
			<li class="text-orb-muted">Empty space.</li>
		{/each}
	</ul>
{/snippet}

{#snippet market(port: SystemObject)}
	{@const seenMarket = prices[port.id]}
	<div class="map-market">
		{#if seenMarket}
			<table class="w-full border-collapse bg-black/40">
				<tbody>
					{#each seenMarket.prices as { good, level, price } (good)}
						<tr class={LEVELS[level].tone}>
							<td class="py-0.5 pl-2">{GOODS[good].name}</td>
							<td class="w-6 py-0.5 text-center text-xs" title={LEVELS[level].name}>
								{LEVELS[level].mark}<span class="sr-only">{LEVELS[level].name}</span>
							</td>
							<td class="py-0.5 pr-2 text-right tabular-nums">{formatCredits(price)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
			<p class="m-0 text-orb-subtle">Prices seen {ago(seenMarket.at)}.</p>
		{:else}
			<p class="m-0 text-orb-muted">Land here to see its prices.</p>
		{/if}
	</div>
{/snippet}

{#if live && showLive}
	<aside
		class="game-frame absolute! inset-y-6 left-6 z-40 w-72 text-sm max-sm:hidden!"
		aria-label="Going on now"
	>
		<div class="flex min-h-0 flex-col gap-1 overflow-x-hidden overflow-y-auto p-3">
			<p class="game-label game-tone-admin m-0 mb-1">Going on now</p>
			{#each events as event (event.id)}
				{@const system = SYSTEMS.find(({ id }) => id === event.system)}
				{#if system}
					<button
						class="game-menu-item flex h-auto! w-full shrink-0 items-center gap-2 py-1! leading-snug"
						onclick={() => {
							centerOn(system);
							showDetails(system);
						}}
					>
						<span class="inline-block h-2.5 w-2.5 shrink-0" style:background={toneOf(event)}></span>
						<span class="flex-1">{EVENT_KINDS[event.kind].name} in {system.name}</span>
						<span class="text-orb-subtle tabular-nums">{minutesLeft(event.end)}</span>
					</button>
				{/if}
			{:else}
				<p class="m-0 text-orb-muted">Nothing unusual.</p>
			{/each}
			<p class="game-label m-0 mt-3 mb-1">Travelling captains</p>
			{#each roamers as { roamer, system, next, phase, until, fighting } (roamer.pilot.id)}
				<button
					class="game-menu-item flex h-auto! w-full shrink-0 flex-col items-start! py-1! leading-snug"
					onclick={() => {
						centerOn(system);
						showDetails(phase === 'jumping' && next ? next : system);
					}}
				>
					<span
						class={fighting ? 'map-fight' : 'text-(--game-roamer)'}
						style:--game-roamer={eliteColor(roamer.pilot.id)}>★ {roamer.pilot.name}</span
					>
					<span class="text-orb-subtle">
						{#if phase === 'jumping' && next}
							Jumping from {system.name} to {next.name}
						{:else if next}
							In {system.name}, off to {next.name} in {secondsLeft(until)}
						{:else}
							In {system.name}{fighting ? ', in a fight' : ''}
						{/if}
					</span>
					{#if clock && !fighting}
						{#each stopsOf.get(roamer.pilot.id) ?? [] as stop (stop.since)}
							<span class="text-xs text-orb-subtle tabular-nums">
								{stop.system.name}
								{hoursOf(stop, clock)}
							</span>
						{/each}
					{/if}
				</button>
			{/each}
			{#if pilots.length}
				<p class="game-label m-0 mt-3 mb-1">Pilots online</p>
				{#each pilots as pilot (pilot.id)}
					{@const system = SYSTEMS.find(({ id }) => id === pilot.at?.system)}
					<button
						class="game-menu-item flex h-auto! w-full shrink-0 flex-col items-start! py-1! leading-snug"
						disabled={!system}
						onclick={() => {
							if (!system) return;
							centerOn(system);
							showDetails(system);
						}}
					>
						<span class="text-(--game-pilot)">★ {pilot.name}</span>
						<span class="text-orb-subtle">
							{#if pilot.sandbox}
								Playing in the sandbox
							{:else}
								{system ? `In ${system.name}, ${doingOf(system, pilot)}` : 'In hyperspace'}
							{/if}
						</span>
					</button>
				{/each}
			{/if}
		</div>
	</aside>
{/if}

<GameWindow title="Map" size="full" flush aside={live && showLive ? 'narrow' : false} {onclose}>
	{#snippet tools()}
		<div class="hidden items-center gap-3 sm:flex">
			{#if live}
				<div class="game-tone-admin contents">
					<Toggle
						label="Live"
						kind="switch"
						checked={showLive}
						onchange={(on) => (showLive = on)}
					/>
					<Toggle
						label="Whole map"
						kind="switch"
						checked={showWhole}
						onchange={(on) => (showWhole = on)}
					/>
					<div class="hidden xl:contents">
						<Toggle
							label="Dissonant space"
							kind="switch"
							checked={showDissonant}
							onchange={(on) => (showDissonant = on)}
						/>
					</div>
				</div>
			{/if}
			<Segmented label="Map view" options={MODES} value={mode} onpick={(id) => (mode = id)} />
		</div>
	{/snippet}

	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<div
		class="game-well relative min-h-0 flex-1 touch-none overflow-hidden border-x-0 outline-none select-none"
		role="application"
		aria-label="Map of the systems. Drag to move, scroll to zoom, right-click for more."
		tabindex="-1"
		data-map
		{@attach (node) => node.focus({ preventScroll: true })}
		{@attach pannable}
		bind:clientWidth={width}
		bind:clientHeight={height}
		{onpointerdown}
		{onpointermove}
		{onpointerup}
		onpointercancel={onpointerup}
		{onwheel}
		{onkeydown}
		oncontextmenu={(event) => {
			if (!(event.target as HTMLElement).closest('button, .map-over')) openMenu(event, null);
		}}
	>
		<canvas
			bind:this={canvas}
			class="pointer-events-none absolute inset-0 h-full w-full"
			aria-hidden="true"
		></canvas>

		<div
			class="absolute top-0 left-0 will-change-transform"
			style:transform="translate({-corner.left}px, {-corner.top}px)"
		>
			{#each visible.filter((system) => arrived(system.id) && drawn(system)) as system (system.id)}
				{@const onRoute = route.includes(system)}
				{@const happening = eventsOf(system)}
				{@const visiting = roamersOf(system)}
				{@const playing = pilotsOf(system)}
				{@const fought = foughtIn(system)}
				{@const mark = visiting.length
					? fought
						? 'var(--orb-danger)'
						: (visiting.map(({ roamer }) => eliteColor(roamer.pilot.id)).find(Boolean) ??
							'var(--game-roamer)')
					: playing.length
						? 'var(--game-pilot)'
						: null}
				{@const wanted = missionsAt(system)}
				{@const hasNote = notesOn(system).length > 0}
				{@const close = zoom >= PORT_NAMES_FROM}
				{@const prison = prisonOf(system)}
				<button
					class="map-node absolute flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center border-0 bg-transparent p-0 shadow-none"
					style:left="{system.map.x * zoom}px"
					style:top="{system.map.y * zoom}px"
					aria-pressed={system === shown}
					aria-label="{system.name}{system === current ? ', you are here' : ''}{onRoute
						? ', on your course'
						: ''}{payersIn(system).length ? ', pays you tribute' : ''}{hasNote
						? ', in your notes'
						: ''}{wanted.length ? ', wanted for a mission' : ''}{prison ? ', prison system' : ''}"
					onclick={(event) => (event.shiftKey ? plot(system) : pick(system))}
					onfocus={() => pad.active && centerOn(system)}
					oncontextmenu={(event) => openMenu(event, system)}
				>
					{#each happening as event (event.id)}
						<span
							class="map-event map-pulse absolute rounded-full"
							style:color={toneOf(event)}
							style:width="{Math.max(52, 92 * zoom)}px"
							style:height="{Math.max(52, 92 * zoom)}px"
						></span>
					{/each}
					{#if mark}
						<span
							class={['block h-3 w-3 rounded-full', fought && 'map-fight']}
							style:background={mark}
							style:box-shadow="0 0 12px {mark}"
						></span>
					{/if}
					{#if system === current}
						<span class="absolute h-7 w-7 rounded-full border border-white/80"></span>
					{/if}
					{#if system === shown}
						<span class="map-brackets absolute inset-0" aria-hidden="true"></span>
					{/if}
					{#if pointing.includes(system.id)}
						<span
							class={['map-lock', isCalm() && 'map-lock-still']}
							style:--time="{POINT_OUT_MS}ms"
							aria-hidden="true"
						></span>
					{/if}
					{#if route.length > 1 && legs.includes(system)}
						<span
							class="absolute -right-1 -bottom-1.5 text-sm text-(--game-course) tabular-nums"
							aria-hidden="true"
						>
							{legs.indexOf(system) + 1}
						</span>
					{/if}
					{#if fought || hasNote || (close && (prison || happening.length || visiting.length || playing.length || wanted.length))}
						<span
							class="map-beside absolute top-1/2 left-full -ml-1 flex -translate-y-1/2 flex-col items-start text-left text-sm leading-tight tracking-wider whitespace-nowrap"
						>
							{#if close}
								{#if prison}<span class="text-(--orb-warning)">Prison system</span>{/if}
								{#each happening as event (event.id)}
									<span style:color={toneOf(event)}>{EVENT_KINDS[event.kind].name}</span>
								{/each}
							{/if}
							{#each visiting.filter(({ fighting }) => fighting || close) as { roamer, fighting } (roamer.pilot.id)}
								<span
									class={fighting ? 'map-fight' : 'text-(--game-roamer)'}
									style:--game-roamer={eliteColor(roamer.pilot.id)}
									>★ {roamer.pilot.name}{fighting ? ', in a fight' : ''}</span
								>
							{/each}
							{#if close}
								{#each playing as pilot (pilot.id)}
									<span class="text-(--game-pilot)">★ {pilot.name}</span>
								{/each}
								{#each wanted as { mission } (mission.id)}
									<span class="text-(--game-mission)">{mission.title}</span>
								{/each}
							{/if}
							{#if hasNote}
								<span class="text-white">✎</span>
							{/if}
						</span>
					{/if}
				</button>
			{/each}

			{#if live && showDissonant}
				<DissonantLayer {zoom} />
			{/if}
			{#each doorLanes as { from, to } (`${from.id}:${to.id}`)}
				{@const [x, y] = [to.map.x - from.map.x, to.map.y - from.map.y]}
				<span
					class={['map-hidden-lane', onCourseBetween(from.id, to.id) && 'map-hidden-course']}
					style:left="{from.map.x * zoom}px"
					style:top="{from.map.y * zoom}px"
					style:width="{Math.hypot(x, y) * zoom}px"
					style:transform="translateY(-50%) rotate({Math.atan2(y, x)}rad)"
					style:opacity={visibilityOf(to.id, current.id, clockNow, isCalm()) * 0.8}
					aria-hidden="true"
				></span>
			{/each}
			{#each doors as one (one.place.id)}
				{@const { place } = one}
				{@const seenNow = visibilityOf(place.id, current.id, clockNow, isCalm())}
				{@const onCourse = route.some(({ id }) => id === place.id)}
				<div class="contents" inert={!canPick(place.id, current.id, clockNow, isCalm())}>
					<button
						class="map-node absolute flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center border-0 bg-transparent p-0 shadow-none"
						style:left="{place.map.x * zoom}px"
						style:top="{place.map.y * zoom}px"
						style:opacity={seenNow}
						style:pointer-events={canPick(place.id, current.id, clockNow, isCalm())
							? undefined
							: 'none'}
						aria-pressed={door === place.id}
						aria-label="{place.name}{onCourse ? ', on your course' : ''}"
						onclick={() => pickDoor(one)}
					>
						<span class={['map-hidden block h-3 w-3 rounded-full', place.settled && 'map-settled']}
						></span>
						{#if door === place.id}
							<span class="map-brackets absolute inset-0" aria-hidden="true"></span>
						{/if}
						{#if !showDissonant || !place.settled}
							<span
								class={[
									'map-beside map-hidden-name absolute bottom-full left-1/2 -mb-1.5 -translate-x-1/2 text-sm whitespace-nowrap',
									place.settled && 'map-settled-name'
								]}>{place.name}</span
							>
						{/if}
					</button>
				</div>
			{/each}
			{#if glimpse}
				<span
					class="map-hidden pointer-events-none absolute block h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
					style:left="{glimpse.place.map.x * zoom}px"
					style:top="{glimpse.place.map.y * zoom}px"
					style:opacity={isCalm() ? 1 : Math.sin(glimpse.along * Math.PI) ** 1.5}
					aria-hidden="true"
				></span>
			{/if}

			{#each flows as { id, from, length, angle } (id)}
				<span
					class={['map-flow', isCalm() && 'map-flow-still']}
					style:--game-roamer={eliteColor(id)}
					style:left="{from.map.x * zoom}px"
					style:top="{from.map.y * zoom}px"
					style:width="{length * zoom}px"
					style:transform="translateY(-50%) rotate({angle}rad)"
					aria-hidden="true"
				></span>
			{/each}

			{#each jumping as one (one.roamer.pilot.id)}
				{@const at = inFlight(one)}
				<span
					class="pointer-events-none absolute flex -translate-x-1.5 -translate-y-1/2 items-center gap-2 text-sm tracking-wider whitespace-nowrap text-(--game-roamer)"
					style:--game-roamer={eliteColor(one.roamer.pilot.id)}
					style:left="{at.x}px"
					style:top="{at.y}px"
					aria-hidden="true"
				>
					<span class="map-flyer block h-3 w-3 rounded-full bg-(--game-roamer)"></span>
					★ {one.roamer.pilot.name}
				</span>
			{/each}
		</div>

		<div class="map-over absolute top-2 left-2 z-10 w-64 max-w-[calc(100%-1rem)] text-sm">
			<input
				bind:this={searchField}
				bind:value={search}
				class="game-field w-full"
				type="search"
				placeholder="Search the map"
				aria-label="Search the map for a system, a place or a service"
				aria-controls="map-matches"
				autocomplete="off"
				spellcheck="false"
				oninput={() => (picking = 0)}
				onkeydown={onSearchKey}
			/>
			{#if matches.length}
				<div
					bind:this={searchList}
					id="map-matches"
					class="flex max-h-80 flex-col overflow-y-auto border border-t-0 border-border-faint"
				>
					{#each matches as match, i (i)}
						{@const jumps = jumpsTo.get(match.system)!}
						<button
							class={[
								'game-menu-item flex h-auto! w-full shrink-0 items-center gap-2 py-1! leading-snug',
								i === picking && 'map-picking'
							]}
							onpointermove={() => (picking = i)}
							onclick={() => goTo(match.system)}
						>
							<span class="min-w-0 flex-1 text-sm">
								<span class="block truncate">{match.name}</span>
								<span class="block truncate text-orb-subtle">{match.about}</span>
							</span>
							<span class="text-sm text-orb-subtle">
								{jumps === 0 ? 'Here' : Number.isFinite(jumps) ? inJumps(jumps) : 'No way there'}
							</span>
						</button>
					{/each}
				</div>
			{:else if search.trim()}
				<p id="map-matches" class="m-0 px-3 py-2 text-orb-muted">Nothing like that on your map.</p>
			{/if}
		</div>

		{#if fights.length}
			<div
				class="absolute bottom-12 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1 sm:bottom-2"
			>
				{#each fights as { roamer, system } (roamer.pilot.id)}
					<button
						class="map-over game-btn-secondary game-btn-small whitespace-nowrap normal-case!"
						onclick={() => goTo(system)}
					>
						<span class="map-fight">★</span>
						<span class="text-(--orb-danger)">
							{roamer.pilot.name} is under attack in {system.name}
						</span>
					</button>
				{/each}
			</div>
		{/if}

		{#if keyOpen}
			<div
				class="map-over game-frame absolute! bottom-12 left-2 z-10 max-h-[calc(100%-6.5rem)] w-72 text-sm"
			>
				<div class="flex min-h-0 flex-col overflow-x-hidden overflow-y-auto p-3">
					{#if mode === 'factions'}
						<p class="game-label m-0 mb-1 shrink-0">Factions</p>
						{#each RULERS as ruler (ruler ?? 'none')}
							<p class="m-0 flex shrink-0 items-center gap-2 py-1 leading-snug">
								<span
									class="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
									style:background={factionColor(ruler)}
								></span>
								<span class="flex-1">{ruler ? FACTIONS[ruler].name : 'Independent'}</span>
							</p>
						{/each}
					{:else}
						<p class="game-label m-0 mb-1 shrink-0">Regions</p>
						{#each NAMED_REGIONS as region (region.id)}
							{@const members = membersOf(region)}
							<button
								class="game-menu-item flex h-auto! w-full shrink-0 items-center gap-2 px-0! py-1! leading-snug"
								disabled={!members.length}
								title={members.length ? region.description : 'Not on your map yet'}
								onclick={() => show(members, ZOOM.start)}
							>
								<span
									class="inline-block h-2.5 w-2.5 shrink-0"
									style:background={toHex(region.color)}
								></span>
								<span class="flex-1 text-sm">
									{region.name}
									<span class="block text-orb-subtle">{KIND_NAMES[region.kind]}</span>
								</span>
							</button>
						{/each}
					{/if}
					{#if networksShown.length}
						<p class="game-label m-0 mt-3 mb-1 shrink-0">Gates and wormholes</p>
						{#each networksShown as { id, name, color, end } (id)}
							{@const pass = passFor(end)}
							<p class="m-0 flex shrink-0 items-center gap-2 py-1 leading-snug">
								<span
									class="w-8 shrink-0 border-t-3 border-dotted"
									style:border-color={color}
									style:opacity={opens(end) ? 1 : 0.5}
								></span>
								<span class="flex-1">
									{name}
									<span class="block text-orb-subtle">
										{id === 'adrift'
											? 'Come out somewhere else every time'
											: !pass
												? 'Open to everyone'
												: opens(end)
													? `You have the ${pass.name}`
													: `Need the ${pass.name}`}
									</span>
								</span>
							</p>
						{/each}
					{/if}
					<p class="game-label m-0 mt-3 mb-1 shrink-0">Systems</p>
					{#each DOT_KEY as { swatch, text } (text)}
						<p class="m-0 flex shrink-0 items-center gap-2 py-1 leading-snug">
							<span class="flex w-8 shrink-0 justify-center"
								><span class="block rounded-full" style={swatch}></span></span
							>
							{text}
						</p>
					{/each}
				</div>
			</div>
		{/if}

		<button
			class="game-btn-secondary game-btn-small absolute! bottom-2 left-2 z-10"
			aria-expanded={keyOpen}
			onclick={() => (keyOpen = !keyOpen)}>{keyOpen ? 'Close key' : 'Key'}</button
		>

		{#if detailsOpen && doorShown}
			{@render doorDetails(doorShown)}
		{:else if detailsOpen}
			{@render details(shown)}
		{/if}

		<div class="absolute right-2 bottom-2 z-10 flex gap-1">
			<button
				class="game-btn-secondary game-btn-small game-btn-icon"
				aria-label="Zoom in"
				onclick={() => zoomBy(ZOOM.step)}>+</button
			>
			<button
				class="game-btn-secondary game-btn-small game-btn-icon"
				aria-label="Zoom out"
				onclick={() => zoomBy(1 / ZOOM.step)}>−</button
			>
			<button
				class="game-btn-secondary game-btn-small game-btn-icon"
				aria-label="Show all"
				title="Show all"
				onclick={() => show(everything)}>⤢</button
			>
			<button
				class="game-btn-secondary game-btn-small game-btn-icon"
				aria-label="Center on {current.name}"
				title="Center on {current.name}"
				onclick={() => centerOn(current)}>◎</button
			>
		</div>

		{#if menu}
			<SpaceMenu {...menu} onclose={() => (menu = null)} />
		{/if}
	</div>

	{#snippet status()}
		<p class="m-0 text-lg text-white">
			{#if route.length}
				Course to <CourseName system={route.at(-1)!} from={current.id} now={clockNow} />
				<span class="text-orb-muted">
					· {locked ? inJumps(legs.length) : 'No lock on destination'}
				</span>
			{:else}
				<span class="text-orb-muted">No course set</span>
			{/if}
		</p>
		<p class="m-0 hidden text-orb-subtle sm:block">
			Click a system to see what’s there, Shift-click to add it to your course. Drag to move, scroll
			to zoom, right-click for more.
		</p>
	{/snippet}
	{#snippet actions()}
		{#if route.length}
			<button class="game-btn-secondary" onclick={() => onroute([])}>Clear course</button>
		{/if}
		<button class="game-btn-primary" disabled={!route.length || !locked} onclick={onjump}>
			Jump <Key action="jump" />
		</button>
	{/snippet}
</GameWindow>

<style>
	.map-brackets {
		--size: 8px;
		background:
			linear-gradient(white, white) top left / var(--size) 2px no-repeat,
			linear-gradient(white, white) top left / 2px var(--size) no-repeat,
			linear-gradient(white, white) top right / var(--size) 2px no-repeat,
			linear-gradient(white, white) top right / 2px var(--size) no-repeat,
			linear-gradient(white, white) bottom left / var(--size) 2px no-repeat,
			linear-gradient(white, white) bottom left / 2px var(--size) no-repeat,
			linear-gradient(white, white) bottom right / var(--size) 2px no-repeat,
			linear-gradient(white, white) bottom right / 2px var(--size) no-repeat;
	}

	/* The names on the map are too bright to read through. */
	.map-over {
		background: rgb(2 7 14 / 0.97);
	}

	.map-hidden {
		background: #6d3bc4;
		box-shadow: 0 0 8px #6d3bc4;
	}

	.map-hidden-name {
		color: #b698ee;
	}

	.map-settled {
		background: #c9b3ff;
		box-shadow: 0 0 6px #c9b3ff;
	}

	.map-settled-name {
		color: white;
	}

	.map-hidden-lane {
		position: absolute;
		height: 1.6px;
		transform-origin: 0 50%;
		pointer-events: none;
		background: repeating-linear-gradient(90deg, #8a63d6 0 4px, transparent 4px 8px);
	}

	.map-hidden-course {
		background: var(--game-course);
	}

	.map-picking {
		background: var(--game-lit-strong);
		color: white;
	}

	.map-event {
		background: radial-gradient(
			closest-side,
			color-mix(in srgb, currentcolor 80%, transparent),
			color-mix(in srgb, currentcolor 30%, transparent) 45%,
			transparent
		);
	}

	.map-beside {
		text-shadow:
			0 0 4px black,
			0 0 4px black;
	}

	.map-note,
	button.map-row {
		min-height: 0;
		border: 0;
		background: none;
		letter-spacing: normal;
		text-align: left;
		text-transform: none;
	}

	.map-note {
		display: flex;
		width: 100%;
		justify-content: flex-start;
		padding: 0;
		color: white;
		font-size: inherit;
	}

	.map-places {
		position: relative;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.map-places::before {
		content: '';
		position: absolute;
		top: 1.5rem;
		bottom: 1.25rem;
		left: 1.5rem;
		width: 1px;
		background: linear-gradient(var(--orb-border-strong), var(--orb-border));
	}

	.map-row {
		position: relative;
		display: flex;
		width: 100%;
		min-height: 1.875rem;
		align-items: center;
		justify-content: flex-start;
		gap: 0.625rem;
		padding: 0.125rem 0;
	}

	button.map-row:is(:hover, :focus-visible, [aria-expanded='true']) {
		background: var(--game-lit);
	}

	.map-inner .map-row {
		padding-left: 1.625rem;
	}

	.map-inner .map-row::before {
		content: '';
		position: absolute;
		left: 1.5rem;
		width: 0.75rem;
		height: 1px;
		background: var(--orb-border);
	}

	.map-picture {
		position: relative;
		display: flex;
		width: 3rem;
		flex: none;
		justify-content: center;
	}

	.map-inner .map-picture {
		width: 2.5rem;
	}

	.map-picture > span {
		border-radius: 50%;
		background: var(--orb-bg-deep);
	}

	.map-picture :global(svg) {
		display: block;
		width: 100%;
		height: auto;
	}

	.map-place-name {
		display: block;
		font-family: 'Saira Extra Condensed', var(--font-display);
		font-size: 1.25rem;
		font-weight: 700;
		line-height: 1.1;
	}

	.map-services {
		display: grid;
		flex: none;
		grid-template-columns: repeat(7, 1.125rem);
		gap: 0.25rem;
		color: var(--orb-highlight);
	}

	.map-market {
		padding: 0.25rem 0 0.5rem 3.625rem;
	}

	.map-tip {
		display: block;
		border: 1px solid var(--orb-border);
		background: rgb(2 7 14 / 0.96);
		padding: 0.25rem 0.625rem;
		font-size: 0.875rem;
	}

	.map-flyer {
		box-shadow: 0 0 12px var(--game-roamer);
	}

	.map-flow {
		position: absolute;
		height: 12px;
		overflow: hidden;
		transform-origin: 0 50%;
		pointer-events: none;
		clip-path: inset(0 12px);
	}

	.map-flow::before {
		content: '';
		position: absolute;
		inset: 0 0 0 -24px;
		background: var(--game-roamer);
		mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='12'%3E%3Cpath d='M8 1l7 5-7 5' fill='none' stroke='%23000' stroke-width='2.5'/%3E%3C/svg%3E")
			0 0 / 24px 12px repeat-x;
		animation: map-flow 0.8s linear infinite;
	}

	.map-flow-still::before {
		inset: 0;
		mask-position: center;
		mask-repeat: no-repeat;
		animation: none;
	}

	@keyframes map-flow {
		to {
			transform: translateX(24px);
		}
	}

	.map-lock {
		position: absolute;
		inset: -4px;
		border: 1.5px solid var(--game-mission);
		border-radius: 50%;
		pointer-events: none;
		animation: map-lock var(--time) both;
	}

	.map-lock-still {
		animation-name: map-lock-still;
	}

	@keyframes map-lock {
		from {
			inset: -90px;
			opacity: 0;
			animation-timing-function: cubic-bezier(0.2, 0.7, 0.2, 1);
		}
		35%,
		75% {
			inset: -4px;
			opacity: 1;
		}
		to {
			inset: -4px;
			opacity: 0;
		}
	}

	@keyframes map-lock-still {
		from,
		to {
			opacity: 0;
		}
		15%,
		75% {
			opacity: 1;
		}
	}

	.map-pulse {
		animation: map-pulse 2.4s ease-in-out infinite;
	}

	.map-fight {
		color: var(--orb-danger);
		animation: map-pulse 1s ease-in-out infinite;
	}

	@keyframes map-pulse {
		50% {
			opacity: 0.25;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.map-pulse,
		.map-fight {
			animation: none;
		}
	}
</style>
