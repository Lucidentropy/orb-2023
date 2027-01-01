<script lang="ts">
	import EntryDetails from './ui/EntryDetails.svelte';
	import Human from './ui/Human.svelte';
	import HumanHeight from './HumanHeight.svelte';
	import { reachOfPicture, type Reach } from './shipReach';
	import ScreenHeader from './ui/ScreenHeader.svelte';
	import { onMount, tick, untrack, type Snippet } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { fade, fly } from 'svelte/transition';
	import { codexSections } from '$lib/data/orbitalVelocity/codex';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { STAGES } from '$lib/data/orbitalVelocity/loads';
	import { humanHeight, metersLong } from '$lib/data/orbitalVelocity/humanHeight';
	import { SHIP_MAKERS } from '$lib/data/orbitalVelocity/makers';
	import { PICTURES, SHEET_SCALES, shipPicture } from '$lib/data/orbitalVelocity/pictures';
	import {
		CAREERS,
		careerShips,
		fallsShort,
		MISSION_TIERS,
		SHARED_MISSIONS,
		type ClassMission
	} from '$lib/data/orbitalVelocity/careers';
	import { buffsOf } from '$lib/data/orbitalVelocity/classBuffs';
	import { SHIP_TIERS } from '$lib/data/orbitalVelocity/shipCareers';
	import { shipPrice } from '$lib/data/orbitalVelocity/prices';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { hangarBay, shipBars } from '$lib/data/orbitalVelocity/shipBars';
	import { SHIP_ACCENTS, SHIPS, tierOf } from '$lib/data/orbitalVelocity/ships';
	import { classLabel, classRange, SIZE_CLASSES, sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import type {
		Capacity,
		ShipClass,
		ShipClassId,
		ShipState,
		ShipView
	} from '$lib/types/orbitalVelocity';
	import { CAREER_ICONS } from './careerIcons';
	import { isCalm } from './graphics';
	import type { Cover } from './loadingScreen.svelte';
	import { npcLook, type NpcLook } from './npcLooks';
	import { Pinch } from './pinch';
	import { saveCodexEdit } from './saveTuning';
	import { SHEET_POSE } from './shipPoses';
	import { drawPoster, POSTER_WIDER, posterRoom } from './shipPoster';
	import ShipSky from './ShipSky.svelte';
	import { ShipRenderer } from './shipRenderer';
	import { Stage } from './stage';
	import StatBars from './ui/StatBars.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';
	import { VIEW_TILT } from './view';

	/** Width of the sheet the ships are laid out on, and the space around it and between ships. */
	const SHEET = 2300;
	const GAP = 60;
	/** The least width a ship gets, for its name. */
	const NARROWEST = 170;
	/** Space above each group for its heading, under each row for the names, and between groups. */
	const HEADING = 90;
	const NAMES = 86;
	/** More space under each row for what each ship is for, which only admins see. */
	const PURPOSES = 44;
	/** More space under each ship with a career for each line of its stats, and the least width it gets for them. */
	const STAT_LINE = 42;
	const STATS_WIDE = 330;
	const BETWEEN = 30;
	/** Length of a square of the grid, and how many squares there are between the brighter lines. */
	const SQUARE = 100;
	const BRIGHT = 5;
	/** The least pixels the title covers at the top of the view, and those the buttons cover at the bottom. */
	const TOP = 116;
	const BOTTOM = 72;
	/** Height of the fade under the title, which ships can show through. */
	const HEADER_FADE = 40;
	/** Names are left out when the sheet is smaller than this, as they'd run into each other. */
	const NAMED = 0.42;
	/**
	 * How much the sheet is enlarged with careers on it, which can't be zoomed. At 1 the ships are the size
	 * they fly at, and text needs less of the sheet than when it's opened smaller, by `CAREERS_TEXT`.
	 */
	const CAREERS_ZOOM = 1;
	const CAREERS_TEXT = 0.56;
	/** Pixels a heading needs to fit beside the sheet. */
	const HEADING_WIDTH = 410;
	/** How much further than it opened the sheet is enlarged by the time its edges can reach the middle. */
	const LOOSENS = 0.2;
	/** The most the sheet is enlarged. */
	const LARGEST = 12;
	/** Text stops growing with the sheet once it's enlarged this much. */
	const LARGEST_TEXT = 1.5;
	/** Pixels an arrow key moves the sheet. */
	const NUDGE = 160;
	/** Pixels the pointer moves before a click becomes a drag. */
	const SLACK = 5;
	/** The fastest the sheet keeps going after a drag, in pixels a second. */
	const FASTEST = 4000;
	/** The most a small ship is enlarged when it's picked. */
	const CLOSEST = 12;
	/** Width of the details beside the ships, and how wide the view has to be for them to fit there. */
	const DETAILS = 400;
	const WIDE = 900;
	const ROOMY = 1200;
	const HOLDS: Record<Capacity, string> = {
		cargo: 'Cargo',
		passengers: 'Passengers',
		fuel: 'Fuel'
	};
	/** Radians a second a picked ship turns, and radians it turns for each pixel of a drag. */
	const SPIN = 0.225;
	const DRAG_TURN = 0.009;
	/** The camera swings between these leans, from above to a little below, and back in this many seconds. */
	const SWING = [VIEW_TILT, (112 * Math.PI) / 180];
	const SWING_TIME = 26;
	/** How long into the swing the camera leans this far. */
	function swingAt(tilt: number): number {
		const share = Math.max(0, Math.min(1, (tilt - SWING[0]) / (SWING[1] - SWING[0])));
		return (Math.acos(1 - 2 * share) / (Math.PI * 2)) * SWING_TIME;
	}
	/** Seconds after a drag before a ship turns by itself again. */
	const REST = 1.5;
	/** How far the wheel zooms a picked ship out and in, against the size it opens at. */
	const WHEEL_ZOOM = [0.6, 8];
	/** How much a picture is enlarged before a sharper one takes its place, and how many load at once. */
	const SOFTEST = 1.05;
	const LOADING = 4;
	/** Milliseconds to wait for the pictures before opening without them. */
	const PATIENCE = 6000;

	/** What admins can show in place of the regular ships, and testers the careers. */
	const VIEWS = [
		['special', 'Special ships'],
		['careers', 'Ship classes']
	] as const;

	interface Props {
		/** Hides the screen until it's lifted. */
		cover: Cover | null;
		/** Shows what only admins see, such as what each ship is for. */
		admin: boolean;
		/** The regular ships, only the special ones, or the regular ones grouped by career. */
		view?: ShipView;
		onview?: (view: ShipView) => void;
		onclose: () => void;
	}

	let { cover, admin, view: showing = 'regular', onview, onclose }: Props = $props();

	$effect(() => {
		if (opened || trouble) cover?.lift();
		else cover?.report(progress);
	});

	const leadOf = ({ escortOf, launchedBy }: ShipClass) => escortOf ?? launchedBy;

	const byCareer = untrack(() => showing === 'careers');

	/** Every ship shown from shortest to longest, each escort with the ship it flies with. */
	const slots = untrack(() =>
		codexSections({ admin, dates: null, explored: [] })
			.find(({ id }) => id === 'ships')!
			.entries.map((entry) => ({ entry, ship: SHIPS[entry.id as ShipClassId] }))
			.filter(
				({ ship }) =>
					!!(SHIPS[leadOf(ship) ?? ship.id] ?? ship).special === (showing === 'special')
			)
			.sort((a, b) => a.ship.meters - b.ship.meters)
	);
	type Slot = (typeof slots)[number];
	const NOTES = [
		{ id: 'purpose', label: 'Intended purpose' },
		{ id: 'reference', label: 'Reference' }
	] as const;
	type Notes = Record<(typeof NOTES)[number]['id'], string>;
	/** What each ship is for and what inspired it, by its ID. */
	const notes = $state<Record<string, Notes>>(
		Object.fromEntries(
			slots.map(({ entry: { id, values } }) => [
				id,
				{ purpose: String(values?.purpose ?? ''), reference: String(values?.reference ?? '') }
			])
		)
	);
	const captionOf = (id: string) => notes[id].purpose || notes[id].reference;
	const under = untrack(() => NAMES + (admin ? PURPOSES : 0));

	/** The escorts of each ship that has any on the sheet, which lie under it unless it's sorted by career. */
	const escorts = new Map<number, number[]>();
	slots.forEach(({ ship }, i) => {
		const lead = slots.findIndex((slot) => slot.ship.id === leadOf(ship));
		if (lead >= 0 && !byCareer) escorts.set(lead, [...(escorts.get(lead) ?? []), i]);
	});
	const escorting = new Set([...escorts.values()].flat());
	const roleOf = (i: number) => {
		const { ship } = slots[i];
		const lead = leadOf(ship);
		return (byCareer || escorting.has(i)) && lead
			? `${SHIPS[lead].name} ${ship.escortOf ? 'escort' : 'fighter'}`
			: '';
	};

	interface StatLine {
		label: string;
		text: string;
		/** How much more it is than on the ship before it in the career. */
		gain: number;
		/** Whether it's less than the career needs. */
		short: boolean;
	}

	const amount = (value: number) => value.toLocaleString('en-US');

	/** The stats that matter in its career, for each ship that has one. */
	const careerStats: Partial<Record<ShipClassId, StatLine[]>> = byCareer
		? Object.fromEntries(
				CAREERS.flatMap((career) =>
					careerShips(career).map((ship, i, all) => [
						ship.id,
						[
							{ label: 'Price', text: formatCredits(shipPrice(ship.id)), gain: 0, short: false },
							...career.stats.map((stat) => ({
								label: stat.label,
								text: amount(stat.value(ship)) + (stat.unit ? ` ${stat.unit}` : ''),
								gain: i ? stat.value(ship) - stat.value(all[i - 1]) : 0,
								short: fallsShort(stat, ship)
							}))
						]
					])
				)
			)
		: {};

	/** Where a ship's middle is on the sheet, the room it has across, and the space for text under it. */
	interface Place extends Reach {
		x: number;
		y: number;
		room: number;
		under: number;
	}

	interface Group {
		id: string;
		name: string;
		lengths: string;
		x: number;
		y: number;
		width: number;
	}

	interface Sheet {
		width: number;
		height: number;
		places: Place[];
		groups: Group[];
		/** Every ship from left to right, row by row. */
		order: number[];
	}

	const isNpcs = ({ npcOnly, escortOf }: ShipClass) => !!(npcOnly || escortOf);

	/** The ships that aren't escorts, in the groups they're laid out in. */
	function groupShips(alone: number[]) {
		if (!byCareer)
			return SIZE_CLASSES.map((sizeClass) => ({
				id: sizeClass.id as string,
				name: classLabel(sizeClass),
				lengths: classRange(sizeClass),
				members: alone.filter((i) => sizeClassOf(slots[i].ship).id === sizeClass.id)
			}));
		return [
			...CAREERS.map((career) => ({
				id: career.id as string,
				name: career.name,
				lengths: career.about,
				members: careerShips(career).flatMap((ship) =>
					alone.filter((i) => slots[i].ship === ship)
				)
			})),
			{
				id: 'npc',
				name: 'NPC only',
				lengths: '',
				members: alone.filter((i) => isNpcs(slots[i].ship))
			},
			{
				id: 'none',
				name: 'Other craft',
				lengths: '',
				members: alone.filter(
					(i) =>
						!careerStats[slots[i].ship.id] && !isNpcs(slots[i].ship)
				)
			}
		];
	}

	/**
	 * Lays the ships out in a group for each size class or career. Escorts lie under the ship they fly with, wherever that is. Rows are `wider` times as wide.
	 */
	function layOut(reaches: Reach[], wider = 1): Sheet {
		const places: Place[] = [];
		const groups: Group[] = [];
		const order: number[] = [];
		const alone = slots.flatMap((_, i) => (escorting.has(i) ? [] : [i]));
		const shown = alone;
		const text = byCareer && wider === 1 ? CAREERS_TEXT : 1;
		const linesOf = ({ id }: ShipClass) =>
			(careerStats[id]?.length ?? 0) + (byCareer && SHIP_TIERS[id] ? 1 : 0);
		const escortRoom = (i: number) => Math.max(reaches[i].left + reaches[i].right, NARROWEST);
		/** The width of a ship's escorts side by side. */
		const escortsRoom = (i: number) =>
			(escorts.get(i) ?? []).reduce((sum, escort) => sum + escortRoom(escort) + GAP, -GAP);
		const roomFor = (i: number) =>
			Math.max(
				reaches[i].left + reaches[i].right,
				byCareer ? STATS_WIDE * text : NARROWEST,
				escortsRoom(i)
			);

		/** Fills rows with ships from `y` down, and returns where the last one ends. */
		const fill = (members: number[], start: number, most: number, y: number) => {
			const rows: number[][] = [[]];
			let used = 0;
			for (const i of members) {
				const room = roomFor(i);
				if (used && used + GAP + room > most) {
					rows.push([]);
					used = 0;
				}
				rows.at(-1)!.push(i);
				used += (used ? GAP : 0) + room;
			}
			for (const row of rows) {
				const rooms = row.map(roomFor);
				const below = (under + Math.max(...row.map((i) => linesOf(slots[i].ship))) * STAT_LINE) * text;
				const spare = byCareer
					? GAP
					: (most - rooms.reduce((sum, room) => sum + room, 0)) / row.length;
				y += Math.max(...row.map((i) => reaches[i].top + reaches[i].bottom));
				let x = start;
				const middles: number[] = [];
				row.forEach((i, n) => {
					const { left, right, bottom } = reaches[i];
					const middle = x + (rooms[n] + spare) / 2;
					middles[n] = middle;
					places[i] = {
						...reaches[i],
						x: middle + (left - right) / 2,
						y: y - bottom,
						room: rooms[n],
						under: below
					};
					x += rooms[n] + spare;
				});
				y += below;
				// Escorts go in a row of their own, right under the ship they fly with.
				const flying = row.flatMap((i) => escorts.get(i) ?? []);
				order.push(...row, ...flying);
				if (!flying.length) continue;
				y += Math.max(...flying.map((i) => reaches[i].top + reaches[i].bottom));
				row.forEach((lead, n) => {
					let x = middles[n] - escortsRoom(lead) / 2;
					for (const i of escorts.get(lead) ?? []) {
						const { left, right, bottom } = reaches[i];
						const room = escortRoom(i);
						places[i] = {
							...reaches[i],
							x: x + room / 2 + (left - right) / 2,
							y: y - bottom,
							room,
							under
						};
						x += room + GAP;
					}
				});
				y += under;
			}
			return y;
		};

		const sections = groupShips(shown);
		// Careers wrap at the edge of the view, except on the poster, where each fits in one row.
		const wraps = byCareer && wider === 1;
		const longest =
			byCareer && !wraps
				? sections.map(({ members }) => members.reduce((sum, i) => sum + roomFor(i) + GAP, 0))
				: shown.map((i) => roomFor(i) + (wraps ? GAP : 0));
		const most = Math.max(
			(wraps ? width / CAREERS_ZOOM : SHEET * wider) - GAP * 2,
			...longest
		);
		let y = 0;
		sections.forEach(({ id, name, lengths, members }) => {
			if (!members.length) return;
			groups.push({ id, name, lengths, x: GAP, y, width: most });
			const details = wraps ? (detailHeights[id] ?? 0) : 0;
			y = fill(members, GAP, most, y + HEADING * text + details) + BETWEEN;
		});
		return { width: most + GAP * 2, height: y - BETWEEN, places, groups, order };
	}

	let root: HTMLElement;
	let width = $state(0);
	let height = $state(0);
	let headerHeight = $state(0);
	/** Pixels the title covers at the top of the view, which are more when its hint wraps. */
	let covered = $state(TOP);
	/** The size of the view when the sheet was last fitted to it. */
	let fitted = [0, 0];
	let sheet = $state.raw<Sheet | null>(null);
	let trouble = $state('');
	/** How far the screen is through loading, from 0 to 1, and whether it's done and showing the ships. */
	let progress = $state(0);
	let opened = $state(false);
	/** Whether ships can be drawn in 3D, and the picked ship once it can be. */
	let drawable = $state(false);
	let solid = $state<number | null>(null);
	/** Ships that have their large picture up, and those it's loading for. */
	const sharp = $state<Record<number, boolean>>({});
	const sharpening = new Set<number>();
	let picked = $state<number | null>(null);
	let full = $state(STAGES);
	const fullText = $derived(full === STAGES ? 'Full' : full ? `${full}/${STAGES}` : 'Empty');
	let variation = $state.raw<NpcLook | null>(null);

	function randomize({ ship }: Slot) {
		const painted = Object.values(FACTIONS).filter(({ liveries }) => liveries.length);
		const owner = ship.faction
			? FACTIONS[ship.faction]
			: ship.flags.takesLivery
				? painted[Math.floor(Math.random() * painted.length)]
				: null;
		const id = String(Math.floor(Math.random() * 1e9));
		const { look, marking } = npcLook(ship, id, owner?.id);
		variation = { look, marking: marking ?? owner?.color ?? null };
	}

	let dragging = $state(false);
	/** Whether the picked ship is shown from the front next to a person. */
	let measuring = $state(false);

	/** The ship that's drawn live, which stays so until it lies on the sheet again. */
	let turning = $state<number | null>(null);
	let pose = { ...SHEET_POSE };
	/** Seconds it has turned by itself, how fast it does from 0 to 1, and seconds left before it starts again. */
	let turned = 0;
	let pace = 0;
	let rest = 0;

	/** What's in the middle of the view, how much it's enlarged, and how far it's moved aside for the details. */
	let view = $state({ x: 0, y: 0, zoom: 1, shift: 0, rise: 0 });
	let goal = { x: 0, y: 0, zoom: 1 };
	/** How much the sheet was enlarged before a ship was picked. */
	let sheetZoom = 1;
	/** How far across and down the sheet keeps going after a drag, in lengths a second. */
	let speed = [0, 0];

	const wide = $derived(width >= WIDE);
	const slot = $derived(picked === null ? null : slots[picked]);
	const varies = $derived(
		!!slot &&
			!slot.ship.special &&
			(slot.ship.flags.takesLivery ||
				slot.ship.flags.allowRandomPalette ||
				!!Object.keys(slot.ship.model.details).length)
	);
	const facts = $derived(
		slot
			? [
					['Length', metersLong(slot.ship)],
					...slot.entry.facts.filter(([label]) =>
						['Flies with', 'Escorts', 'Tier', 'Price', 'Retro thrusters'].includes(label)
					),
					['Hangar bay', hangarBay(slot.ship)]
				]
			: []
	);

	/** Text on the sheet grows as the sheet shrinks, and shrinks once it's far enlarged, so it stays readable. */
	const textScale = $derived(
		view.zoom > LARGEST_TEXT ? LARGEST_TEXT / view.zoom : Math.max(1, 0.86 / view.zoom)
	);
	/** Where the sheet's top left corner is, in pixels from the view's. */
	const corner = $derived([
		width / 2 + view.shift - view.x * view.zoom,
		height / 2 + view.rise - view.y * view.zoom
	]);

	/** How tall the details under each career's heading are, by its ID, which the ships have to clear. */
	const detailHeights = $state<Record<string, number>>({});
	$effect(() => {
		void Object.values(detailHeights);
		untrack(() => {
			if (byCareer && sheet) sheet = layOut(slots.map(reachOf));
		});
	});

	/** Whether the sheet is too small for text among the ships, and whether headings fit beside it then. */
	const tiny = $derived(view.zoom < NAMED - 0.001);
	const beside = $derived(tiny && corner[0] + GAP * view.zoom > HEADING_WIDTH);

	/** How much the sheet is enlarged when the screen opens. */
	const opening = (across: number) =>
		byCareer ? CAREERS_ZOOM : Math.max(NAMED, Math.min(1, width / across));

	/**
	 * Keeps the edges of the sheet at the edges of the view, and centers it where it's smaller, or puts
	 * careers on the left. Zoomed in further than it opened, its edges can go as far as the middle of the
	 * view, unless it's `snug`.
	 */
	function within({ x, y, zoom }: typeof goal, snug = false): typeof goal {
		const keep = (value: number, least: number, most: number) =>
			least > most
				? byCareer
					? least
					: (least + most) / 2
				: Math.max(least, Math.min(most, value));
		const [across, down] = [width / 2 / zoom, height / 2 / zoom];
		const [side, end] = [sheet?.width ?? SHEET, sheet?.height ?? 0];
		const loose = snug ? 0 : Math.max(0, Math.min(1, (zoom / opening(side) - 1) / LOOSENS));
		return {
			x: keep(x, across * (1 - loose), side - across * (1 - loose)),
			y: keep(y, (down - covered / zoom) * (1 - loose), end - (down - BOTTOM / zoom) * (1 - loose)),
			zoom
		};
	}

	/** The least the sheet can be shrunk, which shows all of it. */
	const smallest = () =>
		Math.min(
			width / (sheet?.width ?? SHEET),
			(height - covered - BOTTOM) / (sheet?.height ?? 1),
			NAMED
		);

	/** Zooms the sheet, keeping what's (`x`, `y`) pixels from the middle of the view in place. */
	function zoomSheet(by: number, x = 0, y = 0) {
		if (byCareer) return;
		const zoom = Math.max(smallest(), Math.min(LARGEST, goal.zoom * by));
		const moved = 1 / goal.zoom - 1 / zoom;
		speed = [0, 0];
		goal = within({ x: goal.x + x * moved, y: goal.y + y * moved, zoom });
	}

	function moveSheet(x: number, y: number) {
		goal = within({ ...goal, x: goal.x + x / goal.zoom, y: goal.y + y / goal.zoom });
	}

	/** Enlarges small ships most, and shrinks those too long for the view until they fit. */
	function zoomFor({ ship: { stats } }: Slot): number {
		const across = wide ? width - DETAILS : width;
		const fits = Math.min(across * 0.9, height * 1.15) / (stats.length * 1.05);
		const room = Math.min(across * 0.55, height * (wide ? 0.8 : 0.38));
		return Math.min(CLOSEST, fits, Math.max(1.25, room / stats.length));
	}

	function pick(index: number) {
		if (!sheet) return;
		if (picked === null) sheetZoom = goal.zoom;
		picked = index;
		full = STAGES;
		variation = null;
		draft = { ...notes[slots[index].ship.id] };
		noteProblem = '';
		speed = [0, 0];
		const { x, y } = sheet.places[index];
		goal = { x, y, zoom: zoomFor(slots[index]) };
		void build(index);
	}

	/** Picks the ship `by` places further along the rows, going around at the ends. */
	function step(by: number) {
		if (!sheet || picked === null) return;
		const { order } = sheet;
		pick(order[(order.indexOf(picked) + by + order.length) % order.length]);
	}

	/** Builds the picked ship in 3D. Its picture stays up until that's done. */
	async function build(index: number) {
		if (!drawable) return;
		await ships!.prepare(slots[index].ship.id);
		if (!gone && picked === index) solid = index;
	}

	/** What's in the fields for the picked ship's notes. */
	let draft = $state<Notes>({ purpose: '', reference: '' });
	let noteProblem = $state('');

	const changedNotes = ({ ship }: Slot): Partial<Notes> =>
		Object.fromEntries(
			NOTES.map(({ id }) => [id, draft[id].trim()]).filter(
				([id, text]) => text && text !== notes[ship.id][id as keyof Notes]
			)
		);

	async function saveNotes(slot: Slot) {
		const changed = changedNotes(slot);
		noteProblem = '';
		try {
			await saveCodexEdit(slot.entry, changed);
			Object.assign(notes[slot.ship.id], changed);
		} catch (err) {
			noteProblem = `Couldn't save: ${err instanceof Error ? err.message : err}`;
		}
	}

	function close() {
		picked = null;
		full = STAGES;
		variation = null;
		measuring = false;
		goal = within({ ...goal, zoom: sheetZoom });
		root.focus({ preventScroll: true });
	}

	const ARROWS: Record<string, [number, number]> = {
		ArrowLeft: [-1, 0],
		ArrowRight: [1, 0],
		ArrowUp: [0, -1],
		ArrowDown: [0, 1]
	};

	function onkeydown(event: KeyboardEvent) {
		const { key } = event;
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		if (event.target instanceof HTMLInputElement && key !== 'Escape') return;
		if (picked !== null) {
			if (key === 'Escape') {
				if (measuring) measuring = false;
				else close();
			} else if (key === 'ArrowRight' || key === 'ArrowLeft')
				step(ARROWS[key][0]);
			else return;
		} else if (key in ARROWS) {
			speed = [0, 0];
			moveSheet(ARROWS[key][0] * NUDGE, ARROWS[key][1] * NUDGE);
		} else if (key === 'Home' || key === 'End') {
			speed = [0, 0];
			goal = within({ ...goal, y: key === 'Home' ? -Infinity : Infinity }, true);
		} else if (key === '+' || key === '=') zoomSheet(1.25);
		else if (key === '-') zoomSheet(0.8);
		else return;
		event.preventDefault();
	}

	function onwheel(event: WheelEvent) {
		event.preventDefault();
		const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 32 : 1;
		if (byCareer && picked === null) {
			speed = [0, 0];
			return moveSheet(event.deltaX * unit, event.deltaY * unit);
		}
		zoomAt(Math.exp(-event.deltaY * unit * 0.0015), event.clientX, event.clientY);
	}

	/** Zooms the picked ship, or the sheet around a point on the page. */
	function zoomAt(by: number, x: number, y: number) {
		if (picked !== null) {
			const opened = zoomFor(slots[picked]);
			const [least, most] = WHEEL_ZOOM.map((share) => share * opened);
			goal.zoom = Math.max(least, Math.min(most, goal.zoom * by));
			return;
		}
		const { left, top } = root.getBoundingClientRect();
		zoomSheet(by, x - left - width / 2, y - top - height / 2);
	}

	const pinch = new Pinch();
	const touch = new MediaQuery('pointer: coarse');

	let drag: { id: number; from: [number, number]; last: [number, number]; at: number } | null =
		null;

	function onpointerdown(event: PointerEvent) {
		if (pinch.down(event)) {
			drag = null;
			dragging = true;
			speed = [0, 0];
			return;
		}
		if (event.button || drag) return;
		const at: [number, number] = [event.clientX, event.clientY];
		drag = { id: event.pointerId, from: at, last: at, at: event.timeStamp };
		speed = [0, 0];
	}

	function onpointermove(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (pinch.on) {
			const { by, x, y } = pinch.move(event);
			return zoomAt(by, x, y);
		}
		if (drag?.id !== event.pointerId) return;
		if (!event.buttons) return endDrag(event);
		if (!dragging) {
			const [x, y] = [event.clientX - drag.from[0], event.clientY - drag.from[1]];
			if (Math.hypot(x, y) < SLACK) return;
			// Taken only once it moves, so that clicks still reach the ships.
			event.currentTarget.setPointerCapture(event.pointerId);
			dragging = true;
			root.focus({ preventScroll: true });
			if (picked === null) goal = { x: view.x, y: view.y, zoom: view.zoom };
		}
		const [lastX, lastY] = drag.last;
		drag.last = [event.clientX, event.clientY];
		if (picked !== null) {
			pose.angle -= (event.clientX - lastX) * DRAG_TURN;
			pose.tilt -= (event.clientY - lastY) * DRAG_TURN;
			pose.tilt = Math.max(0, Math.min(Math.PI, pose.tilt));
			return;
		}
		const moved = [lastX - event.clientX, lastY - event.clientY];
		const seconds = Math.max(1, event.timeStamp - drag.at) / 1000;
		speed = speed.map((was, i) => was * 0.6 + (moved[i] / goal.zoom / seconds) * 0.4);
		moveSheet(moved[0], moved[1]);
		[view.x, view.y] = [goal.x, goal.y];
		drag.at = event.timeStamp;
	}

	function endDrag(event: PointerEvent) {
		pinch.up(event);
		if (!drag && !pinch.on) dragging = false;
		if (drag?.id !== event.pointerId) return;
		if (!dragging || isCalm() || event.timeStamp - drag.at > 80) speed = [0, 0];
		const fastest = FASTEST / goal.zoom;
		speed = speed.map((value) => Math.max(-fastest, Math.min(fastest, value)));
		drag = null;
		dragging = false;
	}

	$effect(() => {
		// Fits the new size of the view.
		void [width, height, headerHeight, sheet, picked];
		untrack(() => {
			if (!sheet) return;
			if (picked !== null) goal.zoom = zoomFor(slots[picked]);
			else {
				if (byCareer && fitted[0] && fitted[0] !== width) sheet = layOut(slots.map(reachOf));
				const was = covered;
				covered = Math.max(TOP, headerHeight - HEADER_FADE);
				let [x, y] = [goal.x, goal.y - (covered - was) / goal.zoom];
				if (byCareer && fitted[0]) {
					x += (width - fitted[0]) / 2 / goal.zoom;
					y += (height - fitted[1]) / 2 / goal.zoom;
				}
				goal = within({ x, y, zoom: Math.max(smallest(), goal.zoom) });
				fitted = [width, height];
			}
		});
	});

	/** Eases the view to where it's going. */
	function follow() {
		let frame = 0;
		let last = performance.now();
		const move = (now: number) => {
			const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
			last = now;
			if (!drag && (speed[0] || speed[1])) {
				goal = within({ ...goal, x: goal.x + speed[0] * dt, y: goal.y + speed[1] * dt });
				speed = speed.map((value) => value * Math.exp(-dt * 3));
				if (Math.hypot(...speed) * goal.zoom < 8) speed = [0, 0];
			}
			const open = picked !== null;
			const goals = {
				...goal,
				shift: open && wide ? -DETAILS / 2 : 0,
				rise: open && !wide ? 20 - height * 0.2 : 0
			};
			const share = isCalm() ? 1 : 1 - Math.exp(-dt * 9);
			for (const key of ['x', 'y', 'zoom', 'shift', 'rise'] as const) {
				const left = goals[key] - view[key];
				if (left) view[key] = Math.abs(left) < 0.002 ? goals[key] : view[key] + left * share;
			}
			turn(dt);
			drawLive();
			sharpen();
			frame = requestAnimationFrame(move);
		};
		frame = requestAnimationFrame(move);
		return () => cancelAnimationFrame(frame);
	}

	/** Puts up the large pictures of the ships in view once the sheet is enlarged past what the usual ones have. */
	function sharpen() {
		if (!sheet || picked !== null) return;
		const pixels = view.zoom * (window.devicePixelRatio || 1);
		if (pixels < SHEET_SCALES.sheet * SOFTEST) return;
		for (let i = 0; i < slots.length && sharpening.size < LOADING; i++) {
			const url = shipPicture(slots[i].ship.id, 'large');
			if (!url || sharp[i] !== undefined || sharpening.has(i) || !inView(i)) continue;
			sharpening.add(i);
			const image = new Image();
			image.src = url;
			image
				.decode()
				.then(
					() => (sharp[i] = true),
					() => (sharp[i] = false)
				)
				.finally(() => sharpening.delete(i));
		}
	}

	/** Whether any of a ship's picture is on the screen. */
	function inView(index: number) {
		const { x, y, left, right, top, bottom } = sheet!.places[index];
		const [atX, atY] = [corner[0] + x * view.zoom, corner[1] + y * view.zoom];
		return (
			atX + right * view.zoom > 0 &&
			atX - left * view.zoom < width &&
			atY + bottom * view.zoom > 0 &&
			atY - top * view.zoom < height
		);
	}

	/** Moves the live ship: around by itself while it's picked, and back into place once it isn't. */
	function turn(dt: number) {
		if (picked !== null && solid !== picked) {
			turning = null;
			return;
		}
		if (picked !== null && turning !== picked) {
			pose = { ...SHEET_POSE };
			turned = swingAt(SHEET_POSE.tilt);
			pace = rest = 0;
		}
		const index = picked ?? turning;
		if (index === null) return;
		if (picked === null) {
			const share = isCalm() ? 1 : 1 - Math.exp(-dt * 9);
			const around = SHEET_POSE.angle - pose.angle;
			pose.angle += (around - Math.round(around / (Math.PI * 2)) * Math.PI * 2) * share;
			pose.tilt += (SHEET_POSE.tilt - pose.tilt) * share;
			const off =
				Math.abs(Math.sin((pose.angle - SHEET_POSE.angle) / 2)) +
				Math.abs(view.zoom / goal.zoom - 1);
			if (off + Math.abs(pose.tilt - SHEET_POSE.tilt) < 0.02) {
				turning = null;
				return;
			}
		} else if (dragging) {
			rest = REST;
			pace = 0;
		} else if (rest > 0) rest -= dt;
		else if (!isCalm()) {
			pace += (1 - pace) * (1 - Math.exp(-dt * 2));
			turned += dt * pace;
			pose.angle += SPIN * dt * pace;
			const swing = 0.5 - 0.5 * Math.cos((turned / SWING_TIME) * Math.PI * 2);
			const tilt = SWING[0] + (SWING[1] - SWING[0]) * swing;
			pose.tilt += (tilt - pose.tilt) * (1 - Math.exp(-dt * 1.5 * pace));
		}
		turning = index;
	}

	let screen: HTMLCanvasElement;
	let stage: Stage | null = null;
	let ships: ShipRenderer | null = null;

	/**
	 * Draws a ship in the middle of what's being drawn, leaned as it's posed. The live one is kept
	 * apart, so it can turn on its own.
	 */
	function drawShip({ ship }: Slot, { angle, tilt }: typeof pose, id: string = ship.id) {
		// Undoes how the renderer evens out headings for the game's own view, so the ship turns steadily.
		const heading = Math.atan2(Math.sin(angle) / Math.cos(VIEW_TILT), Math.cos(angle));
		const state: ShipState = {
			shipClass: ship.id,
			x: 0,
			y: 0,
			vx: 0,
			vy: 0,
			angle: heading,
			thrust: false,
			boost: false,
			retro: false,
			landed: null,
			jumping: false
		};
		const paint = {
			accent: SHIP_ACCENTS.own,
			faction:
				(id !== ship.id && variation?.marking) ||
				(ship.faction ? FACTIONS[ship.faction].color : SHIP_ACCENTS.own)
		};
		ships!.viewTilt = tilt;
		ships!.leaning = false;
		ships!.draw(id, state, 0, 0, paint);
	}

	/** Draws a ship onto a canvas of its own. */
	function print(
		canvas: HTMLCanvasElement,
		index: number,
		reach: Reach,
		scale: number,
		as: typeof pose
	) {
		canvas.width = Math.ceil((reach.left + reach.right) * scale);
		canvas.height = Math.ceil((reach.top + reach.bottom) * scale);
		const ctx = canvas.getContext('2d')!;
		ctx.setTransform(scale, 0, 0, scale, 0, 0);
		stage!.print(ctx, () => {
			stage!.translate(reach.left, reach.top);
			drawShip(slots[index], as);
		});
		return ctx;
	}

	/**
	 * Finds how far a ship reaches from its middle by drawing it small, `detail` pixels to its
	 * length, and looking at the pixels.
	 */
	function measure(canvas: HTMLCanvasElement, index: number, as: typeof pose, detail = 160): Reach {
		const { length } = slots[index].ship.stats;
		const half = length * 0.75;
		const scale = detail / length;
		const ctx = print(
			canvas,
			index,
			{ left: half, right: half, top: half, bottom: half },
			scale,
			as
		);
		return reachOfPicture(ctx, half, scale);
	}

	/** Draws the picked ship straight on the screen, in place of its picture. */
	function drawLive() {
		if (!stage || !sheet) return;
		if (turning === null) return ships?.keep(new Set());
		const slot = slots[turning];
		const id = variation || full < STAGES ? `own-${slot.ship.id}` : 'live';
		ships!.keep(new Set([id]));
		if (variation) ships!.dress(id, variation.look);
		if (variation || full < STAGES) ships!.fill(id, full);
		const scale = window.devicePixelRatio || 1;
		const [w, h] = [Math.round(width * scale), Math.round(height * scale)];
		if (screen.width !== w) screen.width = w;
		if (screen.height !== h) screen.height = h;
		stage.begin(scale);
		const { x, y } = sheet.places[turning];
		stage.within(() => {
			stage!.translate(corner[0] + x * view.zoom, corner[1] + y * view.zoom);
			stage!.zoom(view.zoom);
			drawShip(slot, pose, id);
		});
	}

	/** Measures the picked ship posed `as`, with `detail` pixels to its length. */
	function measurePicked(as: typeof pose, detail: number): Reach {
		const canvas = document.createElement('canvas');
		canvas.getContext('2d', { willReadFrequently: true });
		return measure(canvas, picked!, as, detail);
	}

	function printPicked(canvas: HTMLCanvasElement, reach: Reach, scale: number, as: typeof pose) {
		if (!stage || stage.lost || picked === null) return;
		ships!.finest = true;
		print(canvas, picked, reach, scale, as);
		ships!.finest = false;
	}

	const pictures: HTMLImageElement[] = [];
	let gone = false;

	/** How far a ship's picture reaches from its middle, or about how far for one that hasn't any yet. */
	function reachOf({ ship: { id, stats } }: Slot): Reach {
		const half = stats.length * 0.45;
		return (
			PICTURES.ships[id]?.reach ?? { left: half, right: half, top: half / 2, bottom: half / 2 }
		);
	}

	function failed(err: unknown) {
		console.error('[orbital-velocity] ship line-up failed:', err);
		trouble = "The ships couldn't be drawn.";
	}

	let sky: ShipSky;
	let skyReady = $state(false);
	let printing = $state(false);

	/** Opens a PNG of every ship in a new window. */
	async function openPoster() {
		// Opened before the drawing starts, as browsers block windows that open long after a click.
		const opened = window.open('', '_blank');
		if (!opened) {
			trouble = 'The browser blocked the poster’s window. Allow pop-ups here and try again.';
			return;
		}
		trouble = '';
		printing = true;
		opened.document.title = 'Ship catalog poster';
		opened.document.body.style.cssText = 'background:#000;color:#efe2c0;font:1.25rem sans-serif';
		opened.document.body.textContent = 'Drawing the poster…';
		try {
			await Promise.all(slots.map(({ ship }) => ships!.prepare(ship.id)));
			const small = document.createElement('canvas');
			small.getContext('2d', { willReadFrequently: true });
			const reaches = slots.map((_, i) => measure(small, i, SHEET_POSE));
			const laid = layOut(reaches.map(posterRoom), POSTER_WIDER);
			const blob = await drawPoster({
				...laid,
				square: SQUARE,
				bright: BRIGHT,
				ships: slots.map(({ ship, entry }, i) => ({
					ship,
					name: entry.name,
					purpose: ship.purpose ?? ship.reference ?? '',
					role: roleOf(i),
					reach: reaches[i],
					x: laid.places[i].x,
					y: laid.places[i].y
				})),
				print: (canvas, i, scale) => {
					if (gone || !stage || stage.lost) throw new Error('The Ship catalog was closed');
					ships!.finest = true;
					print(canvas, i, reaches[i], scale, SHEET_POSE);
					ships!.finest = false;
				},
				sky: (ctx) => sky.paint(ctx)
			});
			opened.location.replace(URL.createObjectURL(blob));
		} catch (err) {
			opened.close();
			console.error('[orbital-velocity] ship poster failed:', err);
			trouble = "The poster couldn't be drawn.";
		} finally {
			printing = false;
		}
	}

	onMount(() => {
		root.focus({ preventScroll: true });
		const open = async () => {
			await tick();
			sheet = layOut(slots.map(reachOf));
			goal = within({ x: 0, y: -Infinity, zoom: opening(sheet.width) }, true);
			Object.assign(view, goal);
			await tick();
			const shown = slots.flatMap((_, i) => (inView(i) && pictures[i] ? [pictures[i]] : []));
			let loaded = 0;
			const loading = shown.map((picture) =>
				picture
					.decode()
					.catch(() => {})
					.then(() => (progress = ++loaded / shown.length))
			);
			await Promise.race([
				Promise.all(loading),
				new Promise((resolve) => setTimeout(resolve, PATIENCE))
			]);
			progress = 1;
			opened = true;
		};
		const start = async () => {
			await open();
			if (gone) return;
			stage = Stage.create(screen, true);
			if (!stage) {
				trouble =
					"Turning the ships needs WebGL 2, which this browser has turned off or doesn't have.";
				return;
			}
			ships = new ShipRenderer(stage, SHIPS);
			await ships.start([]);
			if (gone) return;
			drawable = true;
			if (picked !== null) await build(picked);
		};
		start().catch(failed);
		return () => {
			gone = true;
			ships?.dispose();
			stage?.dispose();
			stage = null;
		};
	});
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section
	bind:this={root}
	bind:clientWidth={width}
	bind:clientHeight={height}
	class={[
		'lineup absolute inset-0 z-30 m-0 overflow-hidden rounded-none border-0 p-0 outline-none',
		byCareer && 'careers'
	]}
	aria-label="Ship catalog"
	tabindex="-1"
	{onkeydown}
	{@attach follow}
>
	<ShipSky bind:this={sky} bind:ready={skyReady} x={view.x} y={view.y} />
	<div
		class={[
			'absolute inset-0 touch-none select-none',
			dragging ? 'cursor-grabbing' : 'cursor-grab'
		]}
		role="group"
		aria-label="Every ship at the size it flies at, grouped by {byCareer ? 'class' : 'size'}"
		{onwheel}
		{onpointerdown}
		{onpointermove}
		onpointerup={endDrag}
		onpointercancel={endDrag}
	>
		<div
			class={['grid-lines absolute inset-0', picked !== null && 'opacity-40']}
			style:--square="{SQUARE * view.zoom}px"
			style:--bright="{SQUARE * BRIGHT * view.zoom}px"
			style:background-position="{corner[0]}px {corner[1]}px"
			aria-hidden="true"
		></div>
		{#if sheet}
			<div
				class="absolute top-0 left-0 size-0 origin-top-left"
				style:transform="translate({corner[0]}px, {corner[1]}px) scale({view.zoom})"
				style:--text-scale={textScale}
				in:fade={{ duration: isCalm() ? 0 : 400 }}
			>
				{#each sheet.groups as { id, name, lengths, x, y, width: across } (id)}
					<div
						class={['group-line pointer-events-none absolute', picked !== null && 'opacity-0']}
						style:left="{x}px"
						style:top="{y}px"
						style:width="{byCareer ? Math.max(across, width / CAREERS_ZOOM - x * 2) : across}px"
					>
						<h3
							class={[
								'group-name m-0 flex w-fit items-center gap-3 whitespace-nowrap',
								beside && 'beside',
								tiny && !beside && 'opacity-0'
							]}
						>
							<span class="group-mark" aria-hidden="true"></span>
							<span class="text-xl tracking-[0.25em] text-(--game-heading) uppercase">{name}</span>
							{#if lengths}
								<span class="group-range text-sm tracking-wider text-orb-muted">{lengths}</span>
							{/if}
						</h3>
						{#if byCareer}
							{@render details(id)}
						{/if}
					</div>
				{/each}
				{#each slots as { ship, entry }, i (ship.id)}
					{@const { x, y, left, right, top, bottom, room, under } = sheet.places[i]}
					{@const role = roleOf(i)}
					{@const stats = careerStats[ship.id]}
					{@const tier = byCareer ? SHIP_TIERS[ship.id] : undefined}
					<button
						class={['ship absolute', picked !== null && picked !== i && 'opacity-15']}
						style:left="{x + (right - left - room) / 2}px"
						style:top="{y - top}px"
						style:width="{room}px"
						style:height="{top + bottom + under}px"
						aria-label="{entry.name}, {sizeClassOf(ship).name}, {metersLong(ship)} long{role
							? `, ${role}`
							: ''}{ship.special ? ', special' : ''}{tier ? `, tier ${tier} of 6` : ''}"
						aria-pressed={picked === i}
						onclick={() => (picked === i ? close() : pick(i))}
						onfocus={(e) => {
							if (picked === null && e.currentTarget.matches(':focus-visible'))
								goal = within({ ...goal, x, y });
						}}
					>
						<img
							class={[
								'pointer-events-none absolute top-0 left-1/2 max-w-none -translate-x-1/2',
								turning === i && 'invisible'
							]}
							style:width="{left + right}px"
							style:height="{top + bottom}px"
							src={shipPicture(ship.id, sharp[i] ? 'large' : 'sheet')}
							alt=""
							draggable="false"
							{@attach (picture) => void (pictures[i] = picture)}
						/>
						<span
							class={[
								'name pointer-events-none absolute left-1/2 text-lg leading-tight whitespace-nowrap',
								ship.special && !byCareer ? 'text-warning' : 'text-white',
								(picked !== null || tiny) && 'opacity-0'
							]}
							style:top="calc({top + bottom}px + 10px * min(1, var(--text-scale)))"
							aria-hidden="true"
						>
							{entry.name}
							{#if tier}
								<span class="block text-center text-sm" style:color="var(--game-tier-{tier})"
									>{'★'.repeat(tier)}<span class="opacity-25">{'★'.repeat(6 - tier)}</span></span
								>
							{/if}
							{#if role}
								<span class="block text-sm font-normal text-orb-muted">{role}</span>
							{/if}
							{#if captionOf(ship.id) || stats}
								<span
									class="absolute top-full left-1/2 flex -translate-x-1/2 flex-col items-center gap-1 text-xs font-normal text-orb-muted"
								>
									<span class="w-32 text-center whitespace-normal">{captionOf(ship.id)}</span>
									{#if stats}
										<span class="grid grid-cols-[auto_auto_auto] gap-x-2 text-sm tabular-nums">
											{#each stats as { label, text, gain, short } (label)}
												<span>{label}</span>
												<span class={['text-right', short ? 'text-warning' : 'text-white']}>{text}</span>
												<span
													class={gain < 0 ? 'text-(--orb-danger)' : 'text-(--orb-success)'}
													>{gain ? `${gain > 0 ? '+' : '−'}${amount(Math.abs(gain))}` : ''}</span
												>
											{/each}
										</span>
									{/if}
								</span>
							{/if}
						</span>
					</button>
				{/each}
			</div>
		{/if}
		<canvas
			bind:this={screen}
			class={['pointer-events-none absolute inset-0 size-full', turning === null && 'invisible']}
			aria-hidden="true"
		></canvas>
	</div>

	{#snippet detail(label: string, tone: string, body: Snippet)}
		<div class="min-w-0">
			<dt class={['font-semibold', tone]}>{label}</dt>
			<dd class="m-0 text-white">{@render body()}</dd>
		</div>
	{/snippet}

	{#snippet details(id: string)}
		{@const career = CAREERS.find((one) => one.id === id)}
		{#if career}
			{@const { edge, edgeBuilt, planned = [], missions, access } = career}
			{@const buffs = buffsOf(career.id)}
			{@const best = Math.max(...careerShips(career).map(tierOf))}
			{@const tiers = MISSION_TIERS.filter(({ from }) => from <= best).map(({ from, to }) => ({
				from,
				label: from === to ? `Tier ${from}` : `Tier ${from}-${Math.min(to, best)}`
			}))}
			<div class="max-w-7xl pt-3 text-sm leading-snug" bind:offsetHeight={detailHeights[id]}>
				<div class="flex gap-4">
					<span
						class="flex size-10 shrink-0 items-center justify-center border border-(--orb-border-faint) text-orb-highlight"
					>
						<StatusIcon icon={CAREER_ICONS[career.id]} class="size-6" />
					</span>
					<dl class="details m-0 grid min-w-0 flex-1 gap-x-8 gap-y-3">
						{#snippet bonus()}
							{#each buffs as { id, name, short } (id)}
								<p class="m-0 not-first:mt-1.5">
									<span class="font-semibold text-(--orb-success)">{name}:</span>
									{short}
								</p>
							{/each}
							{#if edgeBuilt && !buffs.length}<p class="m-0">{edge}</p>{/if}
						{/snippet}
						{#snippet ideas()}
							{#each edge && !edgeBuilt ? [edge, ...planned] : planned as idea (idea)}
								<p class="m-0">{idea}</p>
							{/each}
						{/snippet}
						{#snippet kinds(list: ClassMission[])}
							{#each list as { name, about, built }, i (name)}
								{i ? ', ' : ''}<span
									class={built === 'class'
										? 'text-(--orb-success)'
										: built
											? ''
											: 'text-(--game-mission) italic'}>{name}</span
								>{#if about}{' '}({about}){/if}
							{/each}
						{/snippet}
						{#snippet exclusive()}
							{#each tiers as { from, label } (from)}
								{@const list = from === 1 ? missions.open : from === 4 ? missions.high : undefined}
								<p class="m-0">
									{label}:
									{#if list}{@render kinds(list)}{:else}{@render unknown()}{/if}
								</p>
							{/each}
						{/snippet}
						{#snippet unlocks()}
							{#each tiers as { from, label } (from)}
								<p class="m-0">
									{label}:
									{#if from === 1}
										Always available
									{:else if from === 4 && access}
										<em class="text-(--game-mission)">{access}</em>
									{:else}
										{@render unknown()}
									{/if}
								</p>
							{/each}
						{/snippet}
						{#snippet unknown()}<em class="text-orb-muted">Unknown</em>{/snippet}
						{#if edgeBuilt || buffs.length}
							{@render detail('Class bonuses', 'text-(--orb-success)', bonus)}
						{/if}
						{#if planned.length || (edge && !edgeBuilt)}
							{@render detail('Planned bonuses', 'text-orb-highlight', ideas)}
						{/if}
						{@render detail('Missions', 'text-(--game-mission)', exclusive)}
						{@render detail('Access', 'text-(--game-mission)', unlocks)}
					</dl>
				</div>
				{#if career.id === 'nomad'}
					<div class="max-w-4xl pt-3">
						<p class="m-0 text-white">
							<span class="font-semibold text-(--game-mission)">Missions for every ship:</span>
							{SHARED_MISSIONS.join(', ')}. A class’s own missions come on top and pay more.
						</p>
						<p class="m-0 text-orb-muted">
							The classes are a draft. Bonuses and missions in
							<span class="text-(--orb-success)">green</span> are in the game now. Planned bonuses aren’t
							yet, missions in white can be taken by any ship for now, and anything in
							<em class="text-(--game-mission)">yellow</em> is an idea.
						</p>
					</div>
				{/if}
			</div>
		{/if}
	{/snippet}

	<ScreenHeader
		bind:height={headerHeight}
		title={byCareer ? 'Ship classes' : 'Ship catalog'}
		hint={trouble ||
			(!opened
				? 'Loading…'
				: picked !== null
					? solid !== picked && !drawable
						? 'Loading…'
						: `Drag to turn the ship, ${touch.current ? 'pinch' : 'scroll'} to zoom.`
					: byCareer
						? ''
						: `Every ship at the size it flies at, where big ones are shrunk the most. Drag to move, ${touch.current ? 'pinch' : 'scroll'} to zoom.`)}
		alert={!!trouble}
		{onclose}
	>
		{#snippet tools()}
			{#if onview}
				{#each VIEWS.filter(([id]) => admin || id === 'careers') as [id, label] (id)}
					<button
						class={[
							'game-btn-secondary',
							id === 'careers' ? 'game-tone-tester' : 'game-tone-admin'
						]}
						aria-pressed={showing === id}
						onclick={() => onview(showing === id ? 'regular' : id)}
						>{showing === id ? 'Regular ships' : label}</button
					>
				{/each}
			{/if}
			<button
				class="game-btn-secondary max-sm:hidden"
				disabled={!drawable || !skyReady || printing}
				onclick={openPoster}>{printing ? 'Drawing poster…' : 'Generate poster'}</button
			>
		{/snippet}
	</ScreenHeader>

	{#if sheet && picked !== null}
		<div
			class="pointer-events-none absolute left-4 z-10 flex -translate-y-1/2 justify-between"
			style:right={wide ? `calc(${DETAILS}px + 1.5rem)` : '1rem'}
			style:top={wide ? '50%' : 'calc(30% + 20px)'}
			transition:fade={{ duration: isCalm() ? 0 : 100 }}
		>
			<button
				class="game-btn-secondary game-btn-icon pointer-events-auto"
				aria-label="Previous ship"
				title="Previous ship (←)"
				onclick={() => step(-1)}>◀</button
			>
			<button
				class="game-btn-secondary game-btn-icon pointer-events-auto"
				aria-label="Next ship"
				title="Next ship (→)"
				onclick={() => step(1)}>▶</button
			>
		</div>
	{/if}

	{#if slot && sheet && picked !== null}
		<aside
			class={[
				'z-10',
				wide
					? 'game-frame absolute! top-18 right-4 bottom-16 w-96 p-4'
					: 'absolute inset-x-4 bottom-16 flex max-h-2/5 flex-col [text-shadow:0_0_4px_black,0_0_10px_black]'
			]}
			aria-label="About the {slot.entry.name}"
			transition:fly={{ x: wide ? 40 : 0, y: wide ? 0 : 40, duration: isCalm() ? 0 : 200 }}
		>
			<div class="flex min-h-0 flex-col gap-3 overflow-x-hidden overflow-y-auto pr-2">
				<p class="m-0 text-orb-muted tabular-nums">
					{sheet.order.indexOf(picked) + 1} of {slots.length}
				</p>
				<EntryDetails
					name={slot.entry.name}
					tags={[
						{ label: sizeClassOf(slot.ship).name },
						...(slot.ship.escortOf ? [{ label: 'Escort' }] : []),
						...(slot.ship.launchedBy ? [{ label: roleOf(picked) }] : []),
						...(slot.ship.special ? [{ label: 'Special', warning: true }] : [])
					]}
					description={slot.entry.description}
					note="Built by {SHIP_MAKERS[slot.ship.maker].name}. {SHIP_MAKERS[slot.ship.maker]
						.description}"
					{facts}
				/>
				{#if admin}
					<form
						class="game-tone-admin flex flex-col gap-2"
						onsubmit={(event) => {
							event.preventDefault();
							void saveNotes(slot);
						}}
					>
						{#each NOTES as { id, label } (id)}
							<label class="game-labelled">
								<span class="game-label">{label}</span>
								<input class="game-field" maxlength="60" bind:value={draft[id]} />
							</label>
						{/each}
						{#if noteProblem}
							<p class="game-error m-0">{noteProblem}</p>
						{/if}
						<button
							class="game-btn-secondary game-btn-small self-start"
							type="submit"
							disabled={!Object.keys(changedNotes(slot)).length}>Save</button
						>
					</form>
				{/if}
				<StatBars stats={shipBars(slot.ship)} />
			</div>
		</aside>
	{/if}

	{#if slot && picked !== null && solid === picked}
		<button
			class={[
				'human-height absolute z-10 flex items-end gap-3 text-base text-orb-highlight',
				wide ? 'right-108 bottom-6 pt-3 pr-6 pb-3.5 pl-4' : 'bottom-2 left-3 pt-2.5 pr-5 pb-3 pl-3'
			]}
			aria-pressed={measuring}
			transition:fade={{ duration: isCalm() ? 0 : 100 }}
			onclick={() => (measuring = true)}
		>
			<Human class={['text-white', wide ? 'h-14' : 'h-8']} />
			Human Height
		</button>
	{/if}

	{#if slot && (slot.ship.model.capacity || varies) && solid === picked}
		<div
			class="absolute z-10 flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-4"
			style:left={wide ? `calc(50% - ${DETAILS / 2}px)` : '50%'}
			style:bottom={wide ? (width >= ROOMY ? '2.5rem' : '7rem') : 'calc(40% + 4.5rem)'}
			transition:fade={{ duration: isCalm() ? 0 : 100 }}
		>
			{#if slot.ship.model.capacity}
				<label class="flex w-64 min-w-0 items-center gap-3">
					<span class="game-label">{HOLDS[slot.ship.model.capacity.of]}</span>
					<input
						class="min-w-0 flex-1 accent-orb-highlight"
						type="range"
						min="0"
						max={STAGES}
						step="1"
						aria-valuetext={fullText}
						bind:value={full}
					/>
					<span class="w-12 text-white tabular-nums" aria-hidden="true">{fullText}</span>
				</label>
			{/if}
			{#if varies}
				<button
					class="game-btn-secondary game-btn-small shrink-0"
					title="Show another look this ship can have"
					onclick={() => randomize(slot)}>Randomize</button
				>
			{/if}
		</div>
	{/if}

	{#if measuring && slot && picked !== null}
		<HumanHeight
			name={slot.entry.name}
			human={humanHeight(slot.ship)}
			measure={measurePicked}
			print={printPicked}
			onclose={() => (measuring = false)}
		/>
	{/if}

	<div class="absolute right-4 bottom-4 z-10 flex gap-2">
		{#if picked !== null}
			<button
				class="game-btn-secondary"
				transition:fade={{ duration: isCalm() ? 0 : 100 }}
				onclick={close}>All ships</button
			>
		{/if}
	</div>
</section>

<style>
	.lineup {
		background: radial-gradient(ellipse at center, var(--orb-bg-deep, #0a1220), black 75%);
	}

	.grid-lines {
		--line: color-mix(in srgb, var(--orb-highlight) 17%, transparent);
		--line-bright: color-mix(in srgb, var(--orb-highlight) 36%, transparent);
		background-image:
			linear-gradient(to right, var(--line-bright) 1px, transparent 1px),
			linear-gradient(to bottom, var(--line-bright) 1px, transparent 1px),
			linear-gradient(to right, var(--line) 1px, transparent 1px),
			linear-gradient(to bottom, var(--line) 1px, transparent 1px);
		background-size:
			var(--bright) var(--bright),
			var(--bright) var(--bright),
			var(--square) var(--square),
			var(--square) var(--square);
		transition: opacity 0.25s ease;
	}

	.group-line {
		height: calc(1px * var(--text-scale));
		background: linear-gradient(
			to right,
			var(--orb-highlight),
			color-mix(in srgb, var(--orb-highlight) 30%, transparent) 30%,
			transparent
		);
		transition: opacity 0.2s ease;
	}

	.careers {
		--header-solid: calc(100% - 2.5rem);
	}

	.careers .grid-lines {
		--line: color-mix(in srgb, var(--orb-highlight) 7%, transparent);
		--line-bright: color-mix(in srgb, var(--orb-highlight) 14%, transparent);
	}

	.careers .group-line {
		height: calc(3px * var(--text-scale));
		background: linear-gradient(
			to right,
			var(--orb-highlight),
			color-mix(in srgb, var(--orb-highlight) 45%, transparent)
		);
		box-shadow: 0 0 12px color-mix(in srgb, var(--orb-highlight) 45%, transparent);
	}

	.group-name {
		padding-top: 0.625rem;
		font-family: 'Rajdhani', var(--font-display);
		font-weight: 600;
		transform: scale(var(--text-scale));
		transform-origin: top left;
		text-shadow: 0 0 4px black;
	}

	.group-name.beside {
		flex-direction: row-reverse;
		padding-right: 1rem;
		transform: translateX(-100%) scale(var(--text-scale));
		transform-origin: top right;
	}

	.details {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr));
	}

	.group-mark {
		width: 0.5rem;
		height: 0.5rem;
		rotate: 45deg;
		border: 1px solid var(--orb-highlight);
		background: color-mix(in srgb, var(--orb-highlight) 35%, transparent);
		box-shadow: 0 0 6px color-mix(in srgb, var(--orb-highlight) 60%, transparent);
	}

	.group-range {
		padding-left: 0.75rem;
		border-left: 1px solid var(--orb-border);
	}

	.group-name.beside .group-range {
		padding-right: 0.75rem;
		padding-left: 0;
		border-right: 1px solid var(--orb-border);
		border-left: 0;
	}

	.ship {
		padding: 0;
		border: 0;
		background: none;
		cursor: inherit;
		transition: opacity 0.25s ease;
	}

	.ship:hover img {
		filter: brightness(1.25);
	}

	.human-height {
		border: 1px solid var(--orb-border);
		border-top: 0;
		border-left: 0;
		background: none;
		font-family: 'Rajdhani', var(--font-display);
		font-weight: 600;
		letter-spacing: 0.05em;
		text-transform: uppercase;
	}

	.human-height:is(:hover, :focus-visible) {
		border-color: var(--orb-highlight);
		color: white;
	}

	.ship:focus-visible {
		outline: 1px solid var(--orb-highlight);
	}

	.name {
		font-family: 'Rajdhani', var(--font-display);
		font-weight: 600;
		letter-spacing: 0.03em;
		transform: translateX(-50%) scale(var(--text-scale));
		transform-origin: top center;
		text-shadow: 0 0 4px black;
		transition: opacity 0.2s ease;
	}

	@media (prefers-reduced-motion: reduce) {
		.grid-lines,
		.group-line,
		.ship,
		.name {
			transition: none;
		}
	}
</style>
