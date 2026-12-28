<script lang="ts">
	import EntryDetails from './ui/EntryDetails.svelte';
	import Human from './ui/Human.svelte';
	import HumanHeight from './HumanHeight.svelte';
	import { reachOfPicture, type Reach } from './shipReach';
	import ScreenHeader from './ui/ScreenHeader.svelte';
	import { dev } from '$app/environment';
	import { onMount, tick, untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { fade, fly } from 'svelte/transition';
	import { codexSections } from '$lib/data/orbitalVelocity/codex';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { humanHeight, metersLong } from '$lib/data/orbitalVelocity/humanHeight';
	import { SHIP_MAKERS } from '$lib/data/orbitalVelocity/makers';
	import { PICTURES, SHEET_SCALES, shipPicture } from '$lib/data/orbitalVelocity/pictures';
	import { hangarBay, shipBars } from '$lib/data/orbitalVelocity/shipBars';
	import { SHIP_ACCENTS, SHIPS } from '$lib/data/orbitalVelocity/ships';
	import {
		classLabel,
		classRange,
		SIZE_CLASSES,
		sizeClassOf
	} from '$lib/data/orbitalVelocity/sizeClasses';
	import type { ShipClass, ShipClassId, ShipState } from '$lib/types/orbitalVelocity';
	import { isCalm } from './graphics';
	import type { Cover } from './loadingScreen.svelte';
	import { Pinch } from './pinch';
	import { saveCodexEdit } from './saveTuning';
	import { SHEET_POSE } from './shipPoses';
	import { drawPoster, POSTER_WIDER, posterRoom } from './shipPoster';
	import ShipSky from './ShipSky.svelte';
	import { ShipRenderer } from './shipRenderer';
	import { Stage } from './stage';
	import StatBars from './ui/StatBars.svelte';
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
	const BETWEEN = 30;
	/** Length of a square of the grid, and how many squares there are between the brighter lines. */
	const SQUARE = 100;
	const BRIGHT = 5;
	/** Pixels at the top and bottom of the view that the title and the buttons cover. */
	const TOP = 116;
	const BOTTOM = 72;
	/** Names are left out when the sheet is smaller than this, as they'd run into each other. */
	const NAMED = 0.42;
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
	/** Radians a second a picked ship turns, and radians it turns for each pixel of a drag. */
	const SPIN = 0.45;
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

	interface Props {
		/** Hides the screen until it's lifted. */
		cover: Cover | null;
		/** Lets the special ships be shown in place of the regular ones. */
		admin: boolean;
		/** Shows only the special ships, and their escorts. */
		special?: boolean;
		onspecial?: (special: boolean) => void;
		onclose: () => void;
	}

	let { cover, admin, special = false, onspecial, onclose }: Props = $props();

	$effect(() => {
		if (opened || trouble) cover?.lift();
		else cover?.report(progress);
	});

	const leadOf = ({ escortOf, launchedBy }: ShipClass) => escortOf ?? launchedBy;

	/** Every ship shown from shortest to longest, each escort with the ship it flies with. */
	const slots = untrack(() =>
		codexSections(admin)
			.find(({ id }) => id === 'ships')!
			.entries.map((entry) => ({ entry, ship: SHIPS[entry.id as ShipClassId] }))
			.filter(({ ship }) => !!(SHIPS[leadOf(ship) ?? ship.id] ?? ship).special === special)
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

	/** The escorts of each ship that has any on the sheet, which lie under it rather than in a group. */
	const escorts = new Map<number, number[]>();
	slots.forEach(({ ship }, i) => {
		const lead = slots.findIndex((slot) => slot.ship.id === leadOf(ship));
		if (lead >= 0) escorts.set(lead, [...(escorts.get(lead) ?? []), i]);
	});
	const escorting = new Set([...escorts.values()].flat());
	const roleOf = (i: number) => {
		const { ship } = slots[i];
		const lead = leadOf(ship);
		return escorting.has(i) && lead
			? `${SHIPS[lead].name} ${ship.escortOf ? 'escort' : 'fighter'}`
			: '';
	};

	/** Where a ship's middle is on the sheet, and the room it has across. */
	interface Place extends Reach {
		x: number;
		y: number;
		room: number;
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

	/**
	 * Lays the ships out in a group for each size class. Escorts lie under the ship they fly with, wherever that is. Rows are `wider` times as wide.
	 */
	function layOut(reaches: Reach[], wider = 1): Sheet {
		const places: Place[] = [];
		const groups: Group[] = [];
		const order: number[] = [];
		const alone = slots.flatMap((_, i) => (escorting.has(i) ? [] : [i]));
		const shown = alone;
		const narrowest = NARROWEST;
		const escortRoom = (i: number) => Math.max(reaches[i].left + reaches[i].right, NARROWEST);
		/** The width of a ship's escorts side by side. */
		const escortsRoom = (i: number) =>
			(escorts.get(i) ?? []).reduce((sum, escort) => sum + escortRoom(escort) + GAP, -GAP);
		const roomFor = (i: number) =>
			Math.max(reaches[i].left + reaches[i].right, narrowest, escortsRoom(i));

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
				const spare = (most - rooms.reduce((sum, room) => sum + room, 0)) / row.length;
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
						room: rooms[n]
					};
					x += rooms[n] + spare;
				});
				y += under;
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
							room
						};
						x += room + GAP;
					}
				});
				y += under;
			}
			return y;
		};

		const most = Math.max(SHEET * wider - GAP * 2, ...shown.map(roomFor));
		let y = 0;
		SIZE_CLASSES.forEach((sizeClass) => {
			const { id } = sizeClass;
			const members = shown.filter((i) => sizeClassOf(slots[i].ship).id === id);
			if (!members.length) return;
			groups.push({
				id,
				name: classLabel(sizeClass),
				lengths: classRange(sizeClass),
				x: GAP,
				y,
				width: most
			});
			y = fill(members, GAP, most, y + HEADING) + BETWEEN;
		});
		return { width: most + GAP * 2, height: y - BETWEEN, places, groups, order };
	}

	let root: HTMLElement;
	let width = $state(0);
	let height = $state(0);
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

	/** Whether the sheet is too small for text among the ships, and whether headings fit beside it then. */
	const tiny = $derived(view.zoom < NAMED - 0.001);
	const beside = $derived(tiny && corner[0] + GAP * view.zoom > HEADING_WIDTH);

	/** How much the sheet is enlarged when the screen opens. */
	const opening = (across: number) => Math.max(NAMED, Math.min(1, width / across));

	/**
	 * Keeps the edges of the sheet at the edges of the view, and centers it where it's smaller. Zoomed in
	 * further than it opened, its edges can go as far as the middle of the view, unless it's `snug`.
	 */
	function within({ x, y, zoom }: typeof goal, snug = false): typeof goal {
		const keep = (value: number, least: number, most: number) =>
			least > most ? (least + most) / 2 : Math.max(least, Math.min(most, value));
		const [across, down] = [width / 2 / zoom, height / 2 / zoom];
		const [side, end] = [sheet?.width ?? SHEET, sheet?.height ?? 0];
		const loose = snug ? 0 : Math.max(0, Math.min(1, (zoom / opening(side) - 1) / LOOSENS));
		return {
			x: keep(x, across * (1 - loose), side - across * (1 - loose)),
			y: keep(y, (down - TOP / zoom) * (1 - loose), end - (down - BOTTOM / zoom) * (1 - loose)),
			zoom
		};
	}

	/** The least the sheet can be shrunk, which shows all of it. */
	const smallest = () =>
		Math.min(
			width / (sheet?.width ?? SHEET),
			(height - TOP - BOTTOM) / (sheet?.height ?? 1),
			NAMED
		);

	/** Zooms the sheet, keeping what's (`x`, `y`) pixels from the middle of the view in place. */
	function zoomSheet(by: number, x = 0, y = 0) {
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
		void [width, height];
		untrack(() => {
			if (!sheet) return;
			if (picked !== null) goal.zoom = zoomFor(slots[picked]);
			else goal = within({ ...goal, zoom: Math.max(smallest(), goal.zoom) });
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
	function drawShip({ ship }: Slot, { angle, tilt }: typeof pose, live = false) {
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
			faction: ship.faction ? FACTIONS[ship.faction].color : SHIP_ACCENTS.own
		};
		ships!.viewTilt = tilt;
		ships!.leaning = false;
		ships!.draw(live ? 'live' : ship.id, state, 0, 0, paint);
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
		if (!stage || !sheet || turning === null) return;
		const scale = window.devicePixelRatio || 1;
		const [w, h] = [Math.round(width * scale), Math.round(height * scale)];
		if (screen.width !== w) screen.width = w;
		if (screen.height !== h) screen.height = h;
		stage.begin(scale);
		const { x, y } = sheet.places[turning];
		stage.within(() => {
			stage!.translate(corner[0] + x * view.zoom, corner[1] + y * view.zoom);
			stage!.zoom(view.zoom);
			drawShip(slots[turning!], pose, true);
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
	class="lineup absolute inset-0 z-30 m-0 overflow-hidden rounded-none border-0 p-0 outline-none"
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
		aria-label="Every ship at the size it flies at, grouped by size class"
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
						style:width="{across}px"
					>
						<h3
							class={[
								'group-name m-0 flex w-fit items-center gap-3 whitespace-nowrap',
								beside && 'beside',
								tiny && !beside && 'opacity-0'
							]}
						>
							<span class="group-mark" aria-hidden="true"></span>
							<span class="text-xl tracking-[0.25em] text-white uppercase">{name}</span>
							{#if lengths}
								<span class="group-range text-sm tracking-wider text-orb-muted">{lengths}</span>
							{/if}
						</h3>
					</div>
				{/each}
				{#each slots as { ship, entry }, i (ship.id)}
					{@const { x, y, left, right, top, bottom, room } = sheet.places[i]}
					{@const role = roleOf(i)}
					<button
						class={['ship absolute', picked !== null && picked !== i && 'opacity-15']}
						style:left="{x + (right - left - room) / 2}px"
						style:top="{y - top}px"
						style:width="{room}px"
						style:height="{top + bottom + under}px"
						aria-label="{entry.name}, {sizeClassOf(ship).name}, {metersLong(ship)} long{role
							? `, ${role}`
							: ''}{ship.special ? ', special' : ''}"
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
								ship.special ? 'text-warning' : 'text-white',
								(picked !== null || tiny) && 'opacity-0'
							]}
							style:top="calc({top + bottom}px + 10px * min(1, var(--text-scale)))"
							aria-hidden="true"
						>
							{entry.name}
							{#if role}
								<span class="block text-sm font-normal text-orb-muted">{role}</span>
							{/if}
							{#if captionOf(ship.id)}
								<span
									class="absolute top-full left-1/2 w-32 -translate-x-1/2 text-center text-xs font-normal whitespace-normal text-orb-muted"
									>{captionOf(ship.id)}</span
								>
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

	<ScreenHeader
		title="Ship catalog"
		hint={trouble ||
			(!opened
				? 'Loading…'
				: picked !== null
					? solid !== picked && !drawable
						? 'Loading…'
						: `Drag to turn the ship, ${touch.current ? 'pinch' : 'scroll'} to zoom.`
					: `Every ship at the size it flies at, where big ones are shrunk the most. Drag to move, ${touch.current ? 'pinch' : 'scroll'} to zoom.`)}
		alert={!!trouble}
		{onclose}
	>
		{#snippet tools()}
			{#if dev && admin}
				{#await import('./RebuildPictures.svelte') then { default: RebuildPictures }}
					<RebuildPictures />
				{/await}
			{/if}
			{#if onspecial}
				<button
					class="game-btn-secondary game-tone-admin"
					aria-pressed={special}
					onclick={() => onspecial(!special)}>{special ? 'Regular ships' : 'Special ships'}</button
				>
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
