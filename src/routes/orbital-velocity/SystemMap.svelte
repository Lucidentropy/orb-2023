<script lang="ts">
	import GameWindow from './ui/GameWindow.svelte';
	import Segmented from './ui/Segmented.svelte';
	import Toggle from './ui/Toggle.svelte';
	import SpaceMenu, { type SpaceMenuItem } from './SpaceMenu.svelte';
	import { onMount, untrack } from 'svelte';
	import { afterPaint } from '$lib/client/afterPaint';
	import { exitsOf, pathBetween, SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import { factionOf, MAP_NEBULAE, regionOf, REGIONS } from '$lib/data/orbitalVelocity/regions';
	import { relicOf } from '$lib/data/orbitalVelocity/relics';
	import { EVENT_KINDS, eventsAt } from '$lib/data/orbitalVelocity/systemEvents';
	import { eliteOf, travellersAt, type ElitesAway } from '$lib/data/orbitalVelocity/elites';
	import type { RoamerPlace } from '$lib/data/orbitalVelocity/roamers';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { formatCredits, GOODS, marketOf } from '$lib/data/orbitalVelocity/goods';
	import { barAt } from '$lib/data/orbitalVelocity/bars';
	import { nextStep, timeLeft } from '$lib/data/orbitalVelocity/missions';
	import { hasBlackHole, isSun } from '$lib/data/orbitalVelocity/phenomena';
	import { placesIn, textOf } from '$lib/data/orbitalVelocity/notes';
	import { licenseMissing } from '$lib/data/orbitalVelocity/prices';
	import { isDerelict } from '$lib/data/orbitalVelocity/projects';
	import { tributeOf } from '$lib/data/orbitalVelocity/tribute';
	import { seededRandom } from '$lib/orbitalVelocity/random';
	import type {
		BarNote,
		FactionId,
		MapRegion,
		Mission,
		OnlinePilot,
		PilotHoldings,
		StarSystem,
		SystemEvent,
		SystemObject
	} from '$lib/types/orbitalVelocity';
	import type { SeenMarket } from './knownPrices';
	import { toHex } from '$lib/orbitalVelocity/colors';
	import { skyTint } from './hyperspace';
	import { paintNebulae, type MapBounds } from './mapNebulae';

	interface Props {
		/** Where the ship is. */
		current: StarSystem;
		/** The systems it's set to jump to, one after another. */
		route: StarSystem[];
		/** IDs of the systems the player has been to. */
		explored: string[];
		/** IDs of the systems an area map has filled in. */
		charted: string[];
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
		/** IDs of the stations that pay the pilot tribute, whose systems get a color of their own. */
		dominated?: string[];
		/** The date, which their deadlines count from. */
		day?: number;
		/** The other players online, who are marked where they are. */
		pilots?: OnlinePilot[];
		onroute: (route: StarSystem[]) => void;
		onjump: () => void;
		/** Jumps straight to the end of the course, from anywhere. Only given to testers. */
		onskip?: () => void;
		/** Opens a system's Codex entry. */
		oncodex?: (system: StarSystem) => void;
		onclose: () => void;
	}

	let {
		current,
		route,
		explored,
		charted,
		live = false,
		elitesAway = {},
		prices = {},
		missions = [],
		notes = [],
		languages = {},
		dominated = [],
		day = 1,
		pilots = [],
		onroute,
		onjump,
		onskip,
		oncodex,
		onclose
	}: Props = $props();

	type Mode = 'plain' | 'regions' | 'factions' | 'explored';
	const MODES: { id: Mode; label: string }[] = [
		{ id: 'plain', label: 'Map' },
		{ id: 'regions', label: 'Regions' },
		{ id: 'factions', label: 'Factions' },
		{ id: 'explored', label: 'Explored' }
	];
	/** Screen pixels to a map unit. */
	const ZOOM = { least: 0.3, most: 3, start: 1.15, step: 1.25 };
	/** Below this zoom only the names that matter are shown. */
	const NAMES_FROM = 0.6;
	/** Room kept around everything, in map units. */
	const MARGIN = 220;
	/** Milliseconds between updates of the live view, unless a pilot is moving between systems. */
	const LIVE_EVERY = 1000;

	const KIND_NAMES: Record<MapRegion['kind'], string> = {
		core: 'Core systems',
		maker: 'Shipbuilders’ home',
		military: 'Military space',
		lawless: 'Lawless',
		frontier: 'Frontier'
	};

	let width = $state(0);
	let height = $state(0);
	let zoom = $state(ZOOM.start);
	let middle = $state({ x: 0, y: 0 });
	let mode = $state<Mode>('plain');
	let showLive = $state(true);
	/** Shows every system, explored or not. Admins only. */
	let showWhole = $state(false);
	let picked = $derived<StarSystem>(route.at(-1) ?? current);
	/** What each mission wants done next, which is where it's marked. */
	let stops = $derived(missions.map((mission) => ({ mission, step: nextStep(mission) })));
	let noted = $derived(
		notes.map((note) => ({
			id: note.id,
			places: placesIn(note, languages),
			text: textOf(note, languages)
		}))
	);
	const notesOn = (system: StarSystem) => noted.filter(({ places }) => places.includes(system));
	const missionsAt = (system: StarSystem) => stops.filter(({ step }) => step.system === system.id);
	/** The system whose details are shown, if not the one picked. */
	let selected = $state.raw<StarSystem | null>(null);
	let detailsOpen = $state(matchMedia('(min-width: 640px)').matches);
	let shown = $derived(selected ?? picked);
	let menu = $state<{ x: number; y: number; title: string; items: SpaceMenuItem[] } | null>(null);
	let now = $state(Date.now());
	let nebulaCanvas = $state<HTMLCanvasElement>();
	let nebulaReady = $state(false);

	untrack(() => (middle = { ...current.map }));

	const xs = [
		...SYSTEMS.map(({ map }) => map.x),
		...MAP_NEBULAE.flatMap(({ x, radius }) => [x - radius, x + radius])
	];
	const ys = [
		...SYSTEMS.map(({ map }) => map.y),
		...MAP_NEBULAE.flatMap(({ y, radius }) => [y - radius, y + radius])
	];
	const bounds: MapBounds = {
		left: Math.min(...xs) - MARGIN,
		top: Math.min(...ys) - MARGIN,
		width: Math.max(...xs) - Math.min(...xs) + MARGIN * 2,
		height: Math.max(...ys) - Math.min(...ys) + MARGIN * 2
	};

	/** Each pair once, though both ends list the link. */
	const links = SYSTEMS.flatMap((from, i) =>
		SYSTEMS.slice(i + 1)
			.filter(({ id }) => from.links.includes(id))
			.map((to) => ({ from, to }))
	);

	/** Pairs of systems with a gateway between them. Wormholes that are adrift lead nowhere in particular. */
	const gates = SYSTEMS.flatMap((from, i) =>
		SYSTEMS.slice(i + 1)
			.filter(({ id }) =>
				from.objects.some(
					(object) => !object.adrift && exitsOf(object).some((exit) => exit.system === id)
				)
			)
			.map((to) => ({ from, to }))
	);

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

	/** Faint stars behind everything, a little slower than the map so they seem further away. */
	const STARS = (() => {
		const random = seededRandom(2000);
		return Array.from({ length: 420 }, () => ({
			x: bounds.left + random() * bounds.width,
			y: bounds.top + random() * bounds.height,
			r: 0.4 + random() ** 3 * 1.2,
			alpha: 0.15 + random() * 0.5
		}));
	})();
	const STAR_DEPTH = 0.75;

	const regionCenters = REGIONS.map((region) => {
		const members = SYSTEMS.filter(({ id }) => region.systems.includes(id));
		const sum = members.reduce((at, { map }) => ({ x: at.x + map.x, y: at.y + map.y }), {
			x: 0,
			y: 0
		});
		return { region, members, x: sum.x / (members.length || 1), y: sum.y / (members.length || 1) };
	}).filter(({ members }) => members.length);

	const place = ({ x, y }: { x: number; y: number }, depth = 1) => ({
		x: width / 2 + (x - middle.x) * zoom * depth,
		y: height / 2 + (y - middle.y) * zoom * depth
	});
	const mapAt = (x: number, y: number) => ({
		x: middle.x + (x - width / 2) / zoom,
		y: middle.y + (y - height / 2) / zoom
	});

	const known = (system: StarSystem) => explored.includes(system.id);
	const seen = (system: StarSystem) => known(system) || charted.includes(system.id);

	/**
	 * The systems a pilot has on their map: those they've been to or charted, the ones a jump or a
	 * gateway away from somewhere they've been, wherever a course, a mission or a note leads, and
	 * where an elite ship is being fought.
	 */
	let visible = $derived.by(() => {
		if (live && showWhole) return SYSTEMS;
		const ids = new Set<string>();
		for (const system of SYSTEMS) {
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
		return SYSTEMS.filter(({ id }) => ids.has(id));
	});
	const onMap = (system: StarSystem) => visible.includes(system);

	let events = $derived(live && showLive ? eventsAt(now) : []);
	let roamers = $derived(travellersAt(now, elitesAway, live && showLive));
	const foughtIn = (system: StarSystem) =>
		roamers.some((one) => one.fighting && one.system === system);
	const eventsOf = (system: StarSystem): SystemEvent[] =>
		events.filter((event) => event.system === system.id);
	/** Travelling pilots in a system, not counting any on their way out. */
	const roamersOf = (system: StarSystem) =>
		roamers.filter((one) => one.system === system && one.phase !== 'jumping');
	/** Whether a pilot has picked the jump from one of these systems to the other, or is making it. */
	const roamingBetween = (a: StarSystem, b: StarSystem) =>
		roamers.some(
			({ system, next }) => next && ((system === a && next === b) || (system === b && next === a))
		);
	let jumping = $derived(
		roamers.filter(
			({ phase, system, next }) => phase === 'jumping' && next && onMap(system) && onMap(next)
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
		return place({
			x: system.map.x + (to.map.x - system.map.x) * t,
			y: system.map.y + (to.map.y - system.map.y) * t
		});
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
		// Every frame while a pilot is between systems, so they glide along the line.
		const tick = (time: number) => {
			frame = requestAnimationFrame(tick);
			if (!jumping.length && time - last < LIVE_EVERY) return;
			last = time;
			now = Date.now();
		};
		frame = requestAnimationFrame(tick);
		void (async () => {
			await afterPaint();
			const painting = paintNebulae(MAP_NEBULAE, bounds);
			if (!nebulaCanvas) return;
			[nebulaCanvas.width, nebulaCanvas.height] = [painting.width, painting.height];
			nebulaCanvas.getContext('2d')?.drawImage(painting, 0, 0);
			nebulaReady = true;
		})();
		return () => cancelAnimationFrame(frame);
	});

	const factionColor = (id: FactionId | null) =>
		id ? toHex(FACTIONS[id].color) : 'var(--orb-muted)';
	/** Systems with nowhere to land or dock, which the map shows as plain white dots once it knows them. */
	const PORTLESS = new Set(
		SYSTEMS.filter(({ objects }) => !objects.some((one) => one.landable && !one.gateway))
	);
	const portless = (system: StarSystem) => seen(system) && PORTLESS.has(system);
	const payersIn = (system: StarSystem) =>
		system.objects.filter(({ id }) => dominated.includes(id));
	const colorOf = (system: StarSystem) => {
		if (mode === 'factions') return factionColor(factionOf(system));
		if (payersIn(system).length) return 'var(--game-tribute)';
		if (portless(system)) return 'white';
		const region = regionOf(system.id);
		return region ? toHex(region.color) : 'var(--orb-highlight)';
	};
	/** The factions that run any system, for the Factions view's key. */
	const RULERS = [...new Set(SYSTEMS.map(factionOf))].sort((a, b) =>
		a === null ? 1 : b === null ? -1 : FACTIONS[a].name.localeCompare(FACTIONS[b].name)
	);

	const isRoute = (a: StarSystem, b: StarSystem) =>
		route.some((to, i) => {
			const from = route[i - 1] ?? current;
			return (a === from && b === to) || (b === from && a === to);
		});

	function zoomBy(times: number, at = { x: width / 2, y: height / 2 }) {
		const before = mapAt(at.x, at.y);
		zoom = Math.min(ZOOM.most, Math.max(ZOOM.least, zoom * times));
		const after = mapAt(at.x, at.y);
		middle = { x: middle.x + before.x - after.x, y: middle.y + before.y - after.y };
	}

	function centerOn(system: StarSystem) {
		middle = { ...system.map };
	}

	function showAll() {
		const [xs, ys] = [visible.map(({ map }) => map.x), visible.map(({ map }) => map.y)];
		const [left, right] = [Math.min(...xs), Math.max(...xs)];
		const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
		const fit = Math.min(
			(width - 120) / Math.max(1, right - left),
			(height - 90) / Math.max(1, bottom - top)
		);
		zoom = Math.min(ZOOM.most, Math.max(ZOOM.least, fit));
		middle = { x: (left + right) / 2, y: (top + bottom) / 2 };
	}

	/** Adds a system to the end of the route, with any others on the way. One that's already on it becomes the end, or comes off if it was. */
	function pick(system: StarSystem) {
		const at = route.indexOf(system);
		if (at >= 0) return onroute(route.slice(0, at === route.length - 1 ? at : at + 1));
		const path = system === current ? null : pathBetween(route.at(-1) ?? current, system);
		if (path) onroute([...route, ...path]);
		else picked = system;
	}

	function courseTo(system: StarSystem) {
		const path = pathBetween(current, system);
		if (path) onroute(path);
	}

	function note(system: StarSystem): string {
		const jumps = route.indexOf(system) + 1;
		if (jumps) return `${jumps} ${jumps === 1 ? 'jump' : 'jumps'} away`;
		return system === current ? 'You are here' : 'No way there from here';
	}

	function minutesLeft(until: number): string {
		const minutes = Math.max(1, Math.round((until - now) / 60_000));
		return minutes < 90 ? `${minutes} min` : `${Math.round(minutes / 60)} h`;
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

	function kindOf(object: SystemObject): string {
		if (isSun(object)) return 'Star';
		if (object.gateway) return 'Gateway';
		return { planet: 'Planet', station: 'Station', phenomenon: 'Phenomenon' }[object.kind];
	}

	/** What a pilot who's been there knows a place has. */
	function servicesOf(object: SystemObject): string[] {
		if (!object.landable || object.gateway) return [];
		if (isDerelict(object)) return ['Landing'];
		return [
			'Landing',
			...(object.shipyard ? ['Shipyard'] : []),
			...(object.outfitter ? ['Outfitter'] : []),
			...(Object.keys(marketOf(object)).length ? ['Trade'] : []),
			'Missions',
			'Bar',
			...(object.postOffice ? ['Mail'] : [])
		];
	}

	const LEVELS = { low: 'Low', medium: 'Medium', high: 'High' };

	function showDetails(system: StarSystem) {
		selected = system;
		detailsOpen = true;
	}

	function systemMenu(system: StarSystem): SpaceMenuItem[] {
		const onRoute = route.includes(system);
		const reachable = system !== current && !!pathBetween(current, system);
		return [
			...(reachable && route.at(-1) !== system
				? [{ label: 'Set course here', action: () => courseTo(system) }]
				: []),
			...(reachable && !onRoute && route.length
				? [{ label: 'Add to course', action: () => pick(system) }]
				: []),
			...(onRoute
				? [
						{
							label: 'Take off course',
							action: () => onroute(route.slice(0, route.indexOf(system)))
						}
					]
				: []),
			{ label: 'Show details', action: () => showDetails(system) },
			{ label: 'Center here', action: () => centerOn(system) },
			...(oncodex && (known(system) || live)
				? [{ label: 'Open in Codex', action: () => oncodex(system) }]
				: []),
			...(onskip && reachable
				? [
						{
							label: 'Jump straight here',
							action: () => {
								courseTo(system);
								onskip();
							}
						}
					]
				: [])
		];
	}

	function spaceMenu(): SpaceMenuItem[] {
		return [
			{ label: `Center on ${current.name}`, action: () => centerOn(current) },
			{ label: 'Show all', action: showAll },
			...(route.length ? [{ label: 'Clear course', action: () => onroute([]) }] : []),
			...MODES.filter(({ id }) => id !== mode).map(({ id, label }) => ({
				label: id === 'plain' ? 'Show plain map' : `Show ${label.toLowerCase()}`,
				action: () => (mode = id)
			})),
			...(live
				? [
						{
							label: showLive ? 'Hide live view' : 'Show live view',
							action: () => (showLive = !showLive)
						},
						{
							label: showWhole ? 'Show only what’s explored' : 'Show the whole map',
							action: () => (showWhole = !showWhole)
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
		if (event.button !== 0 || (event.target as HTMLElement).closest('button')) return;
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
			middle = { x: middle.x - (next.x - last.x) / zoom, y: middle.y - (next.y - last.y) / zoom };
		}
		pointers.set(event.pointerId, next);
	}

	function onpointerup(event: PointerEvent) {
		pointers.delete(event.pointerId);
	}

	function onwheel(event: WheelEvent & { currentTarget: HTMLElement }) {
		event.preventDefault();
		const room = event.currentTarget.getBoundingClientRect();
		zoomBy(Math.exp(-event.deltaY * 0.0015), {
			x: event.clientX - room.left,
			y: event.clientY - room.top
		});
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
			'0': showAll,
			c: () => centerOn(current),
			ArrowLeft: () => (middle = { ...middle, x: middle.x - pan }),
			ArrowRight: () => (middle = { ...middle, x: middle.x + pan }),
			ArrowUp: () => (middle = { ...middle, y: middle.y - pan }),
			ArrowDown: () => (middle = { ...middle, y: middle.y + pan })
		};
		const move = moves[event.key];
		if (!move || event.ctrlKey || event.metaKey || event.altKey) return;
		event.preventDefault();
		event.stopPropagation();
		move();
	}

	let corner = $derived(place({ x: bounds.left, y: bounds.top }));
	let blur = $derived(Math.max(4, 16 * zoom));
	let pickedRegion = $derived(regionOf(picked.id));
</script>

{#snippet details(system: StarSystem)}
	{@const region = regionOf(system.id)}
	{@const ruler = factionOf(system)}
	{@const happening = eventsOf(system)}
	{@const visiting = roamersOf(system)}
	{@const playing = pilotsOf(system)}
	<div
		class="game-frame absolute! top-2 right-2 z-10 max-h-[calc(100%-4rem)] w-80 max-w-[calc(100%-1rem)] text-sm"
		role="region"
		aria-label="{system.name} details"
	>
		<div class="flex min-h-0 flex-col gap-2 overflow-x-hidden overflow-y-auto p-3">
			<div class="flex items-start gap-2">
				<div class="min-w-0 flex-1">
					<p class="m-0 text-lg leading-tight text-white">{system.name}</p>
					<p class="m-0 text-orb-subtle">{note(system)}</p>
				</div>
				<button
					class="game-btn-secondary game-btn-small game-btn-icon"
					aria-label="Close details"
					onclick={() => (detailsOpen = false)}>✕</button
				>
			</div>
			{#if region || ruler}
				<p class="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-orb-muted">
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
			{#if region?.hostile}
				<p class="m-0 text-(--orb-danger)">Nowhere to land, and pirates attack on sight.</p>
			{/if}
			{#if hasBlackHole(system) && seen(system)}
				<p class="m-0 text-(--orb-warning)">
					A black hole bends the light here, so places aren’t where they seem. Bring a nav computer,
					which can fly and land you anyway.
				</p>
			{/if}
			{#each happening as event (event.id)}
				<p class="m-0" style:color={toneOf(event)}>
					{EVENT_KINDS[event.kind].name}, {minutesLeft(event.end)} left. {EVENT_KINDS[event.kind]
						.description}
				</p>
			{/each}
			{#each visiting as { roamer, next, until, fighting } (roamer.pilot.id)}
				<p class={['m-0', fighting ? 'map-fight' : 'text-(--game-roamer)']}>
					★ {roamer.pilot.name} is here{fighting ? ', in a fight' : ''}{next
						? `, leaving for ${next.name} in ${secondsLeft(until)}`
						: ''}.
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
				<p class="m-0 line-clamp-3 shrink-0 text-white">✎ {text}</p>
			{/each}

			{#if !seen(system)}
				<p class="m-0 text-orb-muted">Not explored yet.</p>
			{:else if !known(system)}
				<p class="m-0 text-orb-muted">Not visited yet. Your area map shows:</p>
				<ul class="m-0 flex list-none flex-col gap-1 p-0">
					{#each listedIn(system) as object (object.id)}
						<li class="flex gap-2">
							<span class="flex-1 text-orb-highlight">{object.name}</span>
							<span class="text-orb-subtle">{kindOf(object)}</span>
						</li>
					{:else}
						<li class="text-orb-muted">Empty space</li>
					{/each}
				</ul>
				{#if portless(system)}
					<p class="m-0 text-orb-muted">Nowhere to land there.</p>
				{/if}
			{:else}
				{#if portless(system)}
					<p class="m-0 text-orb-muted">Nowhere to land here.</p>
				{/if}
				{#each listedIn(system) as object (object.id)}
					{@const services = servicesOf(object)}
					{@const market = prices[object.id]}
					<section class="flex flex-col gap-1.5 border-t border-border-faint pt-2">
						<p class="m-0 flex gap-2">
							<span class="flex-1 text-white">{object.name}</span>
							<span class="text-orb-subtle">{kindOf(object)}</span>
						</p>
						{#if object.gateway}
							{@const pass = licenseMissing('gates', object.id, [])}
							<p class="m-0 text-orb-muted">
								Leads to {leadsTo(object)}.{pass ? ` Takes the ${pass.name}.` : ''}
							</p>
						{/if}
						{#if services.length}
							<p class="m-0 flex flex-wrap gap-1">
								{#each services as service (service)}
									<span class="game-tag">{service}</span>
								{/each}
							</p>
							<p class="m-0 text-orb-subtle">Bar: {barAt(object).name}</p>
						{/if}
						{#if services.includes('Trade')}
							{#if market}
								<table class="w-full border-collapse">
									<tbody>
										{#each market.prices as { good, level, price } (good)}
											<tr>
												<td class="py-0.5 text-orb-highlight">{GOODS[good].name}</td>
												<td class="py-0.5 text-orb-subtle">{LEVELS[level]}</td>
												<td class="py-0.5 text-right text-orb-highlight tabular-nums">
													{formatCredits(price)}
												</td>
											</tr>
										{/each}
									</tbody>
								</table>
								<p class="m-0 text-orb-subtle">Prices seen {ago(market.at)}.</p>
							{:else}
								<p class="m-0 text-orb-muted">Land here to see its prices.</p>
							{/if}
						{/if}
					</section>
				{:else}
					<p class="m-0 text-orb-muted">Empty space</p>
				{/each}
			{/if}
		</div>
	</div>
{/snippet}

{#if live && showLive}
	<aside
		class="game-frame absolute! inset-y-6 left-6 z-40 w-72 text-sm max-sm:hidden!"
		aria-label="Going on now"
	>
		<div class="flex min-h-0 flex-col gap-1 overflow-x-hidden overflow-y-auto p-3">
			<p class="game-label m-0 mb-1">Going on now</p>
			{#each events as event (event.id)}
				{@const system = SYSTEMS.find(({ id }) => id === event.system)}
				{#if system}
					<button
						class="game-menu-item flex h-auto! w-full items-center gap-2 py-1! leading-snug"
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
			<p class="game-label m-0 mt-3 mb-1">Travelling pilots</p>
			{#each roamers as { roamer, system, next, phase, until, fighting } (roamer.pilot.id)}
				<button
					class="game-menu-item flex h-auto! w-full flex-col items-start! py-1! leading-snug"
					onclick={() => {
						centerOn(system);
						showDetails(phase === 'jumping' && next ? next : system);
					}}
				>
					<span class={fighting ? 'map-fight' : 'text-(--game-roamer)'}>★ {roamer.pilot.name}</span>
					<span class="text-orb-subtle">
						{#if phase === 'jumping' && next}
							Jumping from {system.name} to {next.name}
						{:else if next}
							In {system.name}, off to {next.name} in {secondsLeft(until)}
						{:else}
							In {system.name}{fighting ? ', in a fight' : ''}
						{/if}
					</span>
				</button>
			{/each}
			{#if pilots.length}
				<p class="game-label m-0 mt-3 mb-1">Pilots online</p>
				{#each pilots as pilot (pilot.id)}
					{@const system = SYSTEMS.find(({ id }) => id === pilot.at?.system)}
					<button
						class="game-menu-item flex h-auto! w-full flex-col items-start! py-1! leading-snug"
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
				<Toggle label="Live" kind="switch" checked={showLive} onchange={(on) => (showLive = on)} />
				<Toggle
					label="Whole map"
					kind="switch"
					checked={showWhole}
					onchange={(on) => (showWhole = on)}
				/>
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
		bind:clientWidth={width}
		bind:clientHeight={height}
		{onpointerdown}
		{onpointermove}
		{onpointerup}
		onpointercancel={onpointerup}
		{onwheel}
		{onkeydown}
		oncontextmenu={(event) => {
			if (!(event.target as HTMLElement).closest('button')) openMenu(event, null);
		}}
	>
		<canvas
			bind:this={nebulaCanvas}
			class={[
				'pointer-events-none absolute max-w-none transition-opacity duration-700 motion-reduce:transition-none',
				nebulaReady ? 'opacity-100' : 'opacity-0'
			]}
			style:left="{corner.x}px"
			style:top="{corner.y}px"
			style:width="{bounds.width * zoom}px"
			style:height="{bounds.height * zoom}px"
			aria-hidden="true"
		></canvas>

		<svg class="pointer-events-none absolute inset-0 block" {width} {height} aria-hidden="true">
			<defs>
				{#each SYSTEMS as system (system.id)}
					<radialGradient id="sky-{system.id}">
						<stop offset="0" stop-color={toHex(skyTint(system))} stop-opacity="0.3" />
						<stop offset="1" stop-color={toHex(skyTint(system))} stop-opacity="0" />
					</radialGradient>
				{/each}
				<radialGradient id="map-hole">
					<stop offset="0.35" stop-color="black" stop-opacity="1" />
					<stop offset="1" stop-color="black" stop-opacity="0" />
				</radialGradient>
				{#each Object.entries(TONES) as [tone, color] (tone)}
					<radialGradient id="map-event-{tone}">
						<stop offset="0" style:stop-color={color} stop-opacity="0.8" />
						<stop offset="0.45" style:stop-color={color} stop-opacity="0.3" />
						<stop offset="1" style:stop-color={color} stop-opacity="0" />
					</radialGradient>
				{/each}
				<filter id="map-territory" x="-20%" y="-20%" width="140%" height="140%">
					<feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="soft" />
					<feColorMatrix
						in="soft"
						mode="matrix"
						values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"
						result="shape"
					/>
					<feComponentTransfer in="shape" result="fill">
						<feFuncA type="linear" slope="0.14" />
					</feComponentTransfer>
					<feMorphology in="shape" operator="erode" radius="1.2" result="inside" />
					<feComposite in="shape" in2="inside" operator="out" result="edge" />
					<feComponentTransfer in="edge" result="line">
						<feFuncA type="linear" slope="0.65" />
					</feComponentTransfer>
					<feMerge>
						<feMergeNode in="fill" />
						<feMergeNode in="line" />
					</feMerge>
				</filter>
				<mask id="map-fog">
					<rect {width} {height} fill="white" />
					{#each SYSTEMS.filter(seen) as system (system.id)}
						{@const { x, y } = place(system.map)}
						<circle cx={x} cy={y} r={(known(system) ? 95 : 60) * zoom} fill="url(#map-hole)" />
					{/each}
				</mask>
			</defs>

			{#each STARS as star, i (i)}
				{@const { x, y } = place(star, STAR_DEPTH)}
				{#if x > -2 && y > -2 && x < width + 2 && y < height + 2}
					<circle cx={x} cy={y} r={star.r} fill="white" opacity={star.alpha} />
				{/if}
			{/each}

			{#each visible as system (system.id)}
				{@const { x, y } = place(system.map)}
				<circle cx={x} cy={y} r={70 * zoom} fill="url(#sky-{system.id})" />
			{/each}

			{#if mode === 'regions'}
				{#each regionCenters as { region, members: all } (region.id)}
					{@const members = all.filter(onMap)}
					<g filter="url(#map-territory)" fill={toHex(region.color)}>
						{#each members as system (system.id)}
							{@const { x, y } = place(system.map)}
							<circle cx={x} cy={y} r={62 * zoom} />
						{/each}
						{#each links.filter(({ from, to }) => members.includes(from) && members.includes(to)) as { from, to } (from.id + to.id)}
							{@const [a, b] = [place(from.map), place(to.map)]}
							<line
								x1={a.x}
								y1={a.y}
								x2={b.x}
								y2={b.y}
								stroke={toHex(region.color)}
								stroke-width={50 * zoom}
							/>
						{/each}
					</g>
				{/each}
			{/if}

			{#each gates.filter(({ from, to }) => onMap(from) && onMap(to)) as { from, to } (from.id + to.id)}
				{@const [a, b] = [place(from.map), place(to.map)]}
				<line
					x1={a.x}
					y1={a.y}
					x2={b.x}
					y2={b.y}
					class="stroke-orb-highlight/60"
					stroke-width="1.5"
					stroke-dasharray="3 7"
				/>
			{/each}
			{#each links.filter(({ from, to }) => onMap(from) && onMap(to)) as { from, to } (from.id + to.id)}
				{@const [a, b] = [place(from.map), place(to.map)]}
				{@const on = isRoute(from, to)}
				{@const roaming = roamingBetween(from, to)}
				{#if roaming}
					<line
						x1={a.x}
						y1={a.y}
						x2={b.x}
						y2={b.y}
						class="stroke-(--game-roamer)"
						stroke-width="8"
						opacity="0.22"
					/>
				{/if}
				{#if on}
					<line
						x1={a.x}
						y1={a.y}
						x2={b.x}
						y2={b.y}
						class="stroke-(--game-course)"
						stroke-width="7"
						opacity="0.18"
					/>
				{/if}
				<line
					x1={a.x}
					y1={a.y}
					x2={b.x}
					y2={b.y}
					class={on
						? 'stroke-(--game-course)'
						: roaming
							? 'stroke-(--game-roamer)'
							: seen(from) || seen(to)
								? 'stroke-border-strong'
								: 'stroke-border-faint'}
					stroke-width={on || roaming ? 2.5 : 1.25}
				/>
			{/each}

			{#if mode === 'explored'}
				<rect {width} {height} fill="black" opacity="0.72" mask="url(#map-fog)" />
			{/if}

			{#each events as event (event.id)}
				{@const system = SYSTEMS.find(({ id }) => id === event.system)}
				{#if system && onMap(system)}
					{@const { x, y } = place(system.map)}
					<circle
						class="map-pulse"
						cx={x}
						cy={y}
						r={Math.max(26, 46 * zoom)}
						fill="url(#map-event-{EVENT_KINDS[event.kind].tone})"
					/>
				{/if}
			{/each}
		</svg>

		{#if zoom < 1}
			{#each MAP_NEBULAE as nebula (nebula.id)}
				{@const { x, y } = place({ x: nebula.x, y: nebula.y + nebula.radius * 0.75 })}
				<span
					class="pointer-events-none absolute -translate-x-1/2 text-sm tracking-[0.3em] whitespace-nowrap text-orb-subtle uppercase"
					style:left="{x}px"
					style:top="{y}px">{nebula.name}</span
				>
			{/each}
		{/if}
		{#if mode === 'regions'}
			{#each regionCenters.filter( ({ members }) => members.some(onMap) ) as { region, x: rx, y: ry } (region.id)}
				{@const { x, y } = place({ x: rx, y: ry })}
				<span
					class="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-lg tracking-[0.25em] whitespace-nowrap uppercase opacity-70"
					style:left="{x}px"
					style:top="{y - 34}px"
					style:color={toHex(region.color)}>{region.name}</span
				>
			{/each}
		{/if}

		{#each visible as system (system.id)}
			{@const { x, y } = place(system.map)}
			{@const onRoute = route.includes(system)}
			{@const color = colorOf(system)}
			{@const happening = eventsOf(system)}
			{@const visiting = roamersOf(system)}
			{@const playing = pilotsOf(system)}
			{@const fought = foughtIn(system)}
			{@const mark = visiting.length
				? fought
					? 'var(--orb-danger)'
					: 'var(--game-roamer)'
				: playing.length
					? 'var(--game-pilot)'
					: null}
			{@const wanted = missionsAt(system)}
			{@const noteCount = notesOn(system).length}
			{@const fogged = mode === 'explored' && !seen(system)}
			{#if x > -60 && y > -40 && x < width + 160 && y < height + 40}
				<button
					class="map-node absolute flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center border-0 bg-transparent p-0 shadow-none"
					style:left="{x}px"
					style:top="{y}px"
					aria-pressed={onRoute}
					aria-label="{system.name}{system === current ? ', you are here' : ''}{payersIn(system)
						.length
						? ', pays you tribute'
						: ''}"
					onclick={() => {
						showDetails(system);
						pick(system);
					}}
					oncontextmenu={(event) => openMenu(event, system)}
				>
					<span
						class={[
							'block rounded-full border-2',
							system === current ? 'h-4 w-4' : 'h-3 w-3',
							fought ? 'map-fight' : fogged && 'opacity-40'
						]}
						style:border-color={mark
							? mark
							: onRoute
								? 'var(--game-course)'
								: seen(system)
									? color
									: 'var(--orb-muted)'}
						style:background={mark
							? mark
							: onRoute
								? 'var(--game-course)'
								: known(system)
									? color
									: seen(system)
										? `color-mix(in srgb, ${color} 35%, transparent)`
										: 'transparent'}
						style:box-shadow={mark
							? `0 0 12px ${mark}`
							: known(system) && color !== 'white'
								? `0 0 10px ${color}`
								: 'none'}
					></span>
					{#if system === current}
						<span class="absolute h-7 w-7 rounded-full border border-white/80"></span>
					{/if}
					{#if system === picked}
						<span class="map-brackets absolute inset-0" aria-hidden="true"></span>
					{/if}
					{#if wanted.length}
						<span
							class="absolute -top-2.5 left-1/2 -translate-x-1/2 text-xs leading-none text-(--game-mission)"
							aria-hidden="true">▼</span
						>
					{/if}
					{#if route.length > 1 && onRoute}
						<span
							class="absolute -top-1.5 -right-1 text-sm text-(--game-course) tabular-nums"
							aria-hidden="true"
						>
							{route.indexOf(system) + 1}
						</span>
					{/if}
					{#if zoom >= NAMES_FROM || system === current || system === picked || onRoute || happening.length || visiting.length || playing.length || wanted.length || noteCount}
						<span
							class={[
								'absolute top-1/2 left-full -ml-1 flex -translate-y-1/2 flex-col items-start text-left text-sm leading-tight tracking-wider whitespace-nowrap',
								fogged && !fought && 'opacity-40'
							]}
						>
							<span
								class={[
									'uppercase',
									system === picked
										? 'text-white'
										: seen(system)
											? 'text-orb-highlight'
											: 'text-orb-muted'
								]}
							>
								{system.name}
							</span>
							{#each happening as event (event.id)}
								<span style:color={toneOf(event)}>{EVENT_KINDS[event.kind].name}</span>
							{/each}
							{#each visiting as { roamer, fighting } (roamer.pilot.id)}
								<span class={fighting ? 'map-fight' : 'text-(--game-roamer)'}
									>★ {roamer.pilot.name}{fighting ? ', in a fight' : ''}</span
								>
							{/each}
							{#each playing as pilot (pilot.id)}
								<span class="text-(--game-pilot)">★ {pilot.name}</span>
							{/each}
							{#each wanted as { mission } (mission.id)}
								<span class="text-(--game-mission)">{mission.title}</span>
							{/each}
							{#if noteCount}
								<span class="text-white">✎ {noteCount === 1 ? '1 note' : `${noteCount} notes`}</span
								>
							{/if}
						</span>
					{/if}
				</button>
			{/if}
		{/each}

		{#each jumping as one (one.roamer.pilot.id)}
			{@const at = inFlight(one)}
			<span
				class="pointer-events-none absolute flex -translate-x-1.5 -translate-y-1/2 items-center gap-2 text-sm tracking-wider whitespace-nowrap text-(--game-roamer)"
				style:left="{at.x}px"
				style:top="{at.y}px"
				aria-hidden="true"
			>
				<span class="map-flyer block h-3 w-3 rounded-full bg-(--game-roamer)"></span>
				★ {one.roamer.pilot.name}
			</span>
		{/each}

		{#if mode === 'regions' || mode === 'factions'}
			<div class="game-frame absolute! bottom-2 left-2 z-10 max-h-[45%] w-72 text-sm">
				<div class="flex min-h-0 flex-col overflow-x-hidden overflow-y-auto p-3">
					{#if mode === 'regions'}
						<p class="game-label m-0 mb-1 shrink-0">Regions</p>
						{#each REGIONS as region (region.id)}
							{@const home = regionCenters.find((one) => one.region === region)}
							<button
								class="game-menu-item flex h-auto! w-full shrink-0 items-center gap-2 py-1! leading-snug"
								onclick={() => home && (middle = { x: home.x, y: home.y })}
							>
								<span
									class="inline-block h-2.5 w-2.5 shrink-0"
									style:background={toHex(region.color)}
								></span>
								<span class="flex-1">{region.name}</span>
								<span class="text-orb-subtle">{KIND_NAMES[region.kind]}</span>
							</button>
						{/each}
					{:else}
						<p class="game-label m-0 mb-1 shrink-0">Factions</p>
						{#each RULERS as ruler (ruler ?? 'none')}
							<p class="m-0 flex shrink-0 items-center gap-2 py-1 leading-snug">
								<span
									class="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
									style:background={factionColor(ruler)}
								></span>
								<span class="flex-1">{ruler ? FACTIONS[ruler].name : 'Independent'}</span>
								<span class="text-orb-subtle tabular-nums"
									>{SYSTEMS.filter((system) => factionOf(system) === ruler).length}</span
								>
							</p>
						{/each}
					{/if}
				</div>
			</div>
		{/if}

		{#if detailsOpen}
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
				onclick={showAll}>⤢</button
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
		<p class="m-0 flex flex-wrap items-center gap-x-2 text-lg text-white">
			{picked.name}
			<span class="text-orb-subtle">· {note(picked)}</span>
			{#if pickedRegion}
				<span class="inline-flex items-center gap-2 text-base text-orb-muted">
					<span class="inline-block h-2.5 w-2.5" style:background={toHex(pickedRegion.color)}
					></span>
					{pickedRegion.name}
				</span>
			{/if}
		</p>
		<p class="m-0 hidden text-orb-subtle sm:block">
			Click systems to plot a course. Drag, scroll and right-click for more. Dotted lines are
			gateways.
		</p>
	{/snippet}
	{#snippet actions()}
		{#if route.length}
			<button class="game-btn-secondary" onclick={() => onroute([])}>Clear course</button>
		{/if}
		{#if onskip}
			<button class="game-btn-secondary" disabled={!route.length} onclick={onskip}
				>Jump to the end</button
			>
		{/if}
		<button class="game-btn-primary" disabled={!route.length} onclick={onjump}>
			Jump <kbd class="game-key">J</kbd>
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

	.map-flyer {
		box-shadow: 0 0 12px var(--game-roamer);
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
