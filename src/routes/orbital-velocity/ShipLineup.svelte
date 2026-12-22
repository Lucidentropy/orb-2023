<script lang="ts">
	import EntryDetails from './ui/EntryDetails.svelte';
	import Human from './ui/Human.svelte';
	import HumanHeight from './HumanHeight.svelte';
	import Segmented from './ui/Segmented.svelte';
	import ScreenHeader from './ui/ScreenHeader.svelte';
	import { onMount, tick, untrack } from 'svelte';
	import { fade, fly } from 'svelte/transition';
	import { codexSections } from '$lib/data/orbitalVelocity/codex';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { SHIP_MAKERS } from '$lib/data/orbitalVelocity/makers';
	import { hangarBay, shipBars } from '$lib/data/orbitalVelocity/shipBars';
	import { SHIP_ACCENTS, SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { SIZE_CLASSES, sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import type { ShipClassId, ShipState } from '$lib/types/orbitalVelocity';
	import { isCalm } from './graphics';
	import { nextFrame } from './pause';
	import PrevNext from './ui/PrevNext.svelte';
	import { saveCodexEdit } from './saveTuning';
	import { loadSheet, saveSheet, sheetKey } from './shipPictureCache';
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
	const HEADING_WIDTH = 210;
	/** How much further than it opened the sheet is enlarged by the time its edges can reach the middle. */
	const LOOSENS = 0.2;
	/** The most the sheet is enlarged. */
	const LARGEST = 1.5;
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
	/** The heading of ships that point right. */
	const RIGHT = Math.PI / 2;
	/** The angles the sheet can show ships from. The camera leans by `tilt` from straight above. */
	const ANGLES = [
		{ id: 'top', name: 'Top', pose: { angle: RIGHT, tilt: 0 } },
		{
			id: 'quarter',
			name: 'Three-quarter',
			pose: { angle: RIGHT + (35 * Math.PI) / 180, tilt: (55 * Math.PI) / 180 }
		},
		{ id: 'side', name: 'Side', pose: { angle: RIGHT, tilt: Math.PI / 2 } }
	];
	/** Seconds the ships take to turn from one angle to another. */
	const TURN_TIME = 1.1;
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

	interface Props {
		/** Lets the special ships be shown in place of the regular ones. */
		admin: boolean;
		/** Shows only the special ships, and their escorts. */
		special?: boolean;
		onspecial?: (special: boolean) => void;
		onclose: () => void;
	}

	let { admin, special = false, onspecial, onclose }: Props = $props();

	/** Every ship shown from shortest to longest, each escort with the ship it flies with. */
	const slots = untrack(() =>
		codexSections(admin)
			.find(({ id }) => id === 'ships')!
			.entries.map((entry) => ({ entry, ship: SHIPS[entry.id as ShipClassId] }))
			.filter(
				({ ship }) =>
					!!(ship.escortOf ? (SHIPS[ship.escortOf] ?? ship) : ship).special === special
			)
			.sort((a, b) => a.ship.stats.length - b.ship.stats.length)
	);
	type Slot = (typeof slots)[number];
	/** What each ship is for, by its ID. */
	const purposes = $state<Record<string, string>>(
		Object.fromEntries(slots.map(({ entry }) => [entry.id, String(entry.values?.purpose ?? '')]))
	);
	const under = untrack(() => NAMES + (admin ? PURPOSES : 0));

	/** The escorts of each ship that has any on the sheet, which lie under it rather than in a group. */
	const escorts = new Map<number, number[]>();
	slots.forEach(({ ship }, i) => {
		const lead = slots.findIndex((slot) => slot.ship.id === ship.escortOf);
		if (lead >= 0) escorts.set(lead, [...(escorts.get(lead) ?? []), i]);
	});
	const escorting = new Set([...escorts.values()].flat());

	/** How far a ship's picture reaches from the ship's middle. */
	interface Reach {
		left: number;
		right: number;
		top: number;
		bottom: number;
	}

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
	}

	/**
	 * Lays the ships out in a group for each size class. Escorts lie under the ship they fly with, wherever that is. Rows are `wider` times as wide.
	 */
	function layOut(reaches: Reach[], wider = 1): Sheet {
		const places: Place[] = [];
		const groups: Group[] = [];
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

		const most = Math.max(
			SHEET * wider - GAP * 2,
			...shown.map(roomFor)
		);
		let y = 0;
		SIZE_CLASSES.forEach(({ id, name, below }, at) => {
			const members = shown.filter((i) => sizeClassOf(slots[i].ship).id === id);
			if (!members.length) return;
			const from = SIZE_CLASSES[at - 1]?.below;
			const lengths = !from
				? `Under ${below}`
				: below === Infinity
					? `${from.toLocaleString('en-US')} and up`
					: `${from.toLocaleString('en-US')} to ${below.toLocaleString('en-US')}`;
			groups.push({ id, name, lengths, x: GAP, y, width: most });
			y = fill(members, GAP, most, y + HEADING) + BETWEEN;
		});
		return { width: most + GAP * 2, height: y - BETWEEN, places, groups };
	}

	/** A sheet part of the way from one layout to another. */
	function blend(from: Sheet, to: Sheet, share: number): Sheet {
		const mix = (a: number, b: number) => a + (b - a) * share;
		return {
			width: mix(from.width, to.width),
			height: mix(from.height, to.height),
			places: to.places.map((place, i) => {
				const old = from.places[i];
				return {
					x: mix(old.x, place.x),
					y: mix(old.y, place.y),
					left: mix(old.left, place.left),
					right: mix(old.right, place.right),
					top: mix(old.top, place.top),
					bottom: mix(old.bottom, place.bottom),
					room: mix(old.room, place.room)
				};
			}),
			groups: to.groups.map((group, i) => {
				const old = from.groups[i];
				return {
					...group,
					x: mix(old.x, group.x),
					y: mix(old.y, group.y),
					width: mix(old.width, group.width)
				};
			})
		};
	}

	let root: HTMLElement;
	let width = $state(0);
	let height = $state(0);
	let sheet = $state.raw<Sheet | null>(null);
	let trouble = $state('');
	/** How far the screen is through loading, from 0 to 1, and whether it's done and showing the ships. */
	let progress = $state(0);
	let opened = $state(false);
	/** Whether the ships can be drawn, which can be after the sheet opens from saved pictures. */
	let drawable = $state(false);
	/** Ships whose pictures were drawn in full detail, for the closest the sheet zooms. */
	let fine: boolean[] = [];
	let picked = $state<number | null>(null);
	let dragging = $state(false);
	/** Whether the picked ship is shown from the front next to a person. */
	let measuring = $state(false);

	/** The ship that's drawn live, which stays so until it lies on the sheet again. */
	let turning = $state<number | null>(null);
	let angle = $state.raw(ANGLES[1]);
	/** How the ships on the sheet are posed now, which changes while they turn to another angle. */
	let lying = untrack(() => ({ ...angle.pose }));
	let pose = { ...lying };
	/** Ships whose pictures don't show how they lie now, so they're drawn live instead. */
	let stale = $state.raw<boolean[]>([]);
	/** All the ships turning to another angle, and how far along that is from 0 to 1. */
	let change: {
		from: { sheet: Sheet; pose: typeof lying };
		to: { sheet: Sheet; pose: typeof lying };
		done: number;
		/** The ship that stays at the same height in the view, unless the sheet is at its top. */
		anchor: number | null;
	} | null = null;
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
					['Length', slot.ship.stats.length.toLocaleString('en-US')],
					...slot.entry.facts.filter(([label]) =>
						['Flies with', 'Escorts', 'Tier', 'Price', 'Retro thrusters'].includes(label)
					),
					['Hangar bay', hangarBay(slot.ship)]
				]
			: []
	);

	/** Text on the sheet grows as the sheet shrinks, so it stays readable. */
	const textScale = $derived(Math.max(1, 0.86 / view.zoom));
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
		const room = Math.min(across * 0.55, height * (wide ? 0.8 : 0.35));
		return Math.min(CLOSEST, fits, Math.max(1.25, room / stats.length));
	}

	function pick(index: number) {
		if (!sheet) return;
		if (picked === null) sheetZoom = goal.zoom;
		picked = index;
		purpose = purposes[slots[index].ship.id];
		purposeProblem = '';
		speed = [0, 0];
		const { x, y } = sheet.places[index];
		goal = { x, y, zoom: zoomFor(slots[index]) };
	}

	/** What's in the field for the picked ship's purpose. */
	let purpose = $state('');
	let purposeProblem = $state('');

	async function savePurpose({ entry }: Slot) {
		const text = purpose.trim();
		purposeProblem = '';
		try {
			await saveCodexEdit(entry, { purpose: text });
			purposes[entry.id] = text;
		} catch (err) {
			purposeProblem = `Couldn't save: ${err instanceof Error ? err.message : err}`;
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
			}
			else if (key === 'ArrowRight' || key === 'ArrowLeft')
				pick((picked + ARROWS[key][0] + slots.length) % slots.length);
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

	function onwheel(event: WheelEvent & { currentTarget: HTMLElement }) {
		event.preventDefault();
		const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 32 : 1;
		const by = Math.exp(-event.deltaY * unit * 0.0015);
		if (picked !== null) {
			const opened = zoomFor(slots[picked]);
			const [least, most] = WHEEL_ZOOM.map((share) => share * opened);
			goal.zoom = Math.max(least, Math.min(most, goal.zoom * by));
			return;
		}
		const { left, top } = event.currentTarget.getBoundingClientRect();
		zoomSheet(by, event.clientX - left - width / 2, event.clientY - top - height / 2);
	}

	let drag: { id: number; from: [number, number]; last: [number, number]; at: number } | null =
		null;

	function onpointerdown(event: PointerEvent) {
		if (event.button || drag) return;
		const at: [number, number] = [event.clientX, event.clientY];
		drag = { id: event.pointerId, from: at, last: at, at: event.timeStamp };
		speed = [0, 0];
	}

	function onpointermove(event: PointerEvent & { currentTarget: HTMLElement }) {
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
			turnAll(dt);
			const open = picked !== null;
			const goals = {
				...goal,
				shift: open && wide ? -DETAILS / 2 : 0,
				rise: open && !wide ? -height * 0.2 : 0
			};
			const share = isCalm() ? 1 : 1 - Math.exp(-dt * 9);
			for (const key of ['x', 'y', 'zoom', 'shift', 'rise'] as const) {
				const left = goals[key] - view[key];
				if (left) view[key] = Math.abs(left) < 0.002 ? goals[key] : view[key] + left * share;
			}
			turn(dt);
			drawLive();
			if (!change) refresh();
			frame = requestAnimationFrame(move);
		};
		frame = requestAnimationFrame(move);
		return () => cancelAnimationFrame(frame);
	}

	/** Turns every ship toward the angle that was chosen, moving them to their new places on the way. */
	function turnAll(dt: number) {
		if (!change || !sheet) return;
		const { from, to, anchor } = change;
		change.done = isCalm() ? 1 : Math.min(1, change.done + dt / TURN_TIME);
		const share = 0.5 - 0.5 * Math.cos(change.done * Math.PI);
		const before = anchor === null ? 0 : sheet.places[anchor].y;
		sheet = change.done < 1 ? blend(from.sheet, to.sheet, share) : to.sheet;
		lying = {
			angle: from.pose.angle + (to.pose.angle - from.pose.angle) * share,
			tilt: from.pose.tilt + (to.pose.tilt - from.pose.tilt) * share
		};
		if (picked !== null) {
			const { x, y } = sheet.places[picked];
			goal = { ...goal, x, y };
		} else {
			const moved = anchor === null ? -Infinity : sheet.places[anchor].y - before;
			goal = within({ ...goal, y: goal.y + moved }, anchor === null);
			view.y = anchor === null ? goal.y : view.y + moved;
		}
		if (change.done === 1) change = null;
	}

	/**
	 * Draws a picture that's out of date again, as many as fit in a frame while loading. Zoomed in all
	 * the way, it then redraws the ships in view one at a time in full detail.
	 */
	function refresh() {
		if (!sheet || !ships?.ready) return;
		const scale = window.devicePixelRatio || 1;
		const until = performance.now() + (opened ? 0 : 12);
		let index = stale.indexOf(true);
		if (index >= 0) {
			const drawn = new Set<number>();
			do {
				if (!pictures[index]) break;
				print(pictures[index], index, sheet.places[index], scale, lying);
				fine[index] = false;
				drawn.add(index);
				index = stale.findIndex((is, i) => is && !drawn.has(i));
			} while (index >= 0 && performance.now() < until);
			stale = stale.map((is, i) => is && !drawn.has(i));
			if (!opened) {
				const left = stale.filter(Boolean).length;
				progress = 0.6 + 0.4 * (1 - left / slots.length);
				opened = !left;
				if (opened && angle === ANGLES[1] && !change) {
					const reaches = sheet.places.map(({ left, right, top, bottom }) => ({
						left,
						right,
						top,
						bottom
					}));
					saveSheet(savedName, savedKey(), reaches, pictures);
				}
			}
			return;
		}
		if (goal.zoom < LARGEST - 0.001 || Math.abs(view.zoom - goal.zoom) > 0.01) return;
		const sharpen = slots.findIndex((_, i) => !fine[i] && pictures[i] && inView(i));
		if (sharpen < 0) return;
		ships.finest = true;
		print(pictures[sharpen], sharpen, sheet.places[sharpen], scale * LARGEST, lying);
		ships.finest = false;
		fine[sharpen] = true;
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
		if (!stage || !ships?.ready) return;
		if (picked !== null && turning !== picked) {
			pose = { ...lying };
			turned = swingAt(lying.tilt);
			pace = rest = 0;
		}
		const index = picked ?? turning;
		if (index === null) return;
		if (picked === null) {
			const share = isCalm() ? 1 : 1 - Math.exp(-dt * 9);
			const around = lying.angle - pose.angle;
			pose.angle += (around - Math.round(around / (Math.PI * 2)) * Math.PI * 2) * share;
			pose.tilt += (lying.tilt - pose.tilt) * share;
			const off =
				Math.abs(Math.sin((pose.angle - lying.angle) / 2)) + Math.abs(view.zoom / goal.zoom - 1);
			if (off + Math.abs(pose.tilt - lying.tilt) < 0.02) {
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
	const pictures: HTMLCanvasElement[] = [];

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

	/** Draws a ship as it lies on the sheet, onto a canvas of its own. */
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
		const { width: w, height: h } = canvas;
		const { data } = ctx.getImageData(0, 0, w, h);
		let [left, right, top, bottom] = [w, 0, h, 0];
		for (let y = 0; y < h; y++) {
			for (let x = 0; x < w; x++) {
				if (data[(y * w + x) * 4 + 3] < 8) continue;
				left = Math.min(left, x);
				right = Math.max(right, x);
				top = Math.min(top, y);
				bottom = Math.max(bottom, y);
			}
		}
		if (left > right) return { left: half, right: half, top: half / 2, bottom: half / 2 };
		// A pixel more on every side, for what fell between the pixels.
		return {
			left: half - (left - 1) / scale,
			right: (right + 2) / scale - half,
			top: half - (top - 1) / scale,
			bottom: (bottom + 2) / scale - half
		};
	}

	/** Draws the ships that are moving straight on the screen, right over their pictures. */
	function drawLive() {
		if (!stage || !ships?.ready || !sheet || !opened) return;
		if (turning === null && !stale.includes(true)) return;
		const scale = window.devicePixelRatio || 1;
		const [w, h] = [Math.round(width * scale), Math.round(height * scale)];
		if (screen.width !== w) screen.width = w;
		if (screen.height !== h) screen.height = h;
		stage.begin(scale);
		const draw = (index: number, as: typeof pose, live: boolean) => {
			const { x, y, left, right, top, bottom } = sheet!.places[index];
			const [atX, atY] = [corner[0] + x * view.zoom, corner[1] + y * view.zoom];
			const reach = Math.max(left, right, top, bottom) * view.zoom;
			if (!live && (atX + reach < 0 || atX - reach > width)) return;
			if (!live && (atY + reach < 0 || atY - reach > height)) return;
			stage!.within(() => {
				stage!.translate(atX, atY);
				stage!.zoom(view.zoom);
				if (!live && picked !== null) stage!.alpha = 0.15;
				drawShip(slots[index], as, live);
			});
		};
		stale.forEach((is, i) => {
			if (is && i !== turning) draw(i, lying, false);
		});
		if (turning !== null) draw(turning, pose, true);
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

	let arranged = 0;
	let gone = false;

	/** Lays out the sheet for an angle, then turns the ships to it. */
	async function arrange({ pose: to }: (typeof ANGLES)[number]) {
		const run = ++arranged;
		const small = document.createElement('canvas');
		small.getContext('2d', { willReadFrequently: true });
		const reaches: Reach[] = [];
		for (let i = 0; i < slots.length; i++) {
			reaches.push(measure(small, i, to));
			if (!sheet) progress = 0.2 + 0.4 * ((i + 1) / slots.length);
			if (i % 4 === 3) await nextFrame();
			if (gone || run !== arranged) return;
		}
		const laid = layOut(reaches);
		stale = slots.map(() => true);
		if (!sheet) {
			sheet = laid;
			goal = within({ x: 0, y: -Infinity, zoom: opening(laid.width) }, true);
			Object.assign(view, goal);
			return;
		}
		const atTop = goal.y <= within({ ...goal, y: -Infinity }, true).y + 1;
		const away = ({ x, y }: Place) => Math.hypot(x - goal.x, y - goal.y);
		const { places } = sheet;
		const anchor = places.reduce(
			(best, place, i) => (away(place) < away(places[best]) ? i : best),
			0
		);
		change = {
			from: { sheet, pose: { ...lying } },
			to: { sheet: laid, pose: to },
			done: 0,
			anchor: atTop ? null : anchor
		};
	}

	/** Which sheet is saved in the browser, and what it has to match to be used again. */
	const savedName = untrack(() => (special ? 'special' : 'ships'));
	const savedKey = () =>
		sheetKey([ANGLES[1].pose, SHIP_ACCENTS, FACTIONS, slots.map(({ ship }) => ship)]);

	/** Opens the sheet from pictures saved by an earlier visit, if they're still good. */
	async function restore(): Promise<boolean> {
		const saved = await loadSheet<Reach>(savedName, savedKey());
		if (!saved || saved.pictures.length !== slots.length || angle !== ANGLES[1]) return false;
		const images = await Promise.all(saved.pictures.map((blob) => createImageBitmap(blob)));
		if (gone || sheet) return true;
		sheet = layOut(saved.reaches);
		stale = slots.map(() => false);
		goal = within({ x: 0, y: -Infinity, zoom: opening(sheet.width) }, true);
		Object.assign(view, goal);
		await tick();
		images.forEach((image, i) => {
			const canvas = pictures[i];
			canvas.width = image.width;
			canvas.height = image.height;
			canvas.getContext('2d')!.drawImage(image, 0, 0);
			image.close();
		});
		progress = 1;
		opened = true;
		return true;
	}

	function look(from: (typeof ANGLES)[number]) {
		if (from === angle) return;
		angle = from;
		if (ships?.ready) arrange(from).catch(failed);
	}

	function failed(err: unknown) {
		console.error('[orbital-velocity] ship line-up failed:', err);
		trouble = "The ships couldn't be drawn.";
	}

	let sky: ShipSky;
	let skyReady = $state(false);
	let printing = $state(false);

	/** Opens a PNG of every ship as it is now, in three-quarter view, in a new window. */
	async function openPoster() {
		// Opened before the drawing starts, as browsers block windows that open long after a click.
		const opened = window.open('', '_blank');
		if (!opened) {
			trouble = 'The browser blocked the poster’s window. Allow pop-ups here and try again.';
			return;
		}
		trouble = '';
		printing = true;
		opened.document.title = 'Ships poster';
		opened.document.body.style.cssText = 'background:#000;color:#efe2c0;font:1.25rem sans-serif';
		opened.document.body.textContent = 'Drawing the poster…';
		try {
			const { pose: as } = ANGLES[1];
			const small = document.createElement('canvas');
			small.getContext('2d', { willReadFrequently: true });
			const reaches = slots.map((_, i) => measure(small, i, as));
			const laid = layOut(reaches.map(posterRoom), POSTER_WIDER);
			const blob = await drawPoster({
				...laid,
				square: SQUARE,
				bright: BRIGHT,
				ships: slots.map(({ ship, entry }, i) => ({
					ship,
					name: entry.name,
					purpose: ship.purpose ?? '',
					lead: escorting.has(i) && ship.escortOf ? SHIPS[ship.escortOf].name : '',
					reach: reaches[i],
					x: laid.places[i].x,
					y: laid.places[i].y
				})),
				print: (canvas, i, scale) => {
					if (gone || !stage || stage.lost) throw new Error('The Ships screen was closed');
					ships!.finest = true;
					print(canvas, i, reaches[i], scale, as);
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
		const start = async () => {
			stage = Stage.create(screen, true);
			if (!stage) {
				trouble =
					"Showing the ships needs WebGL 2, which this browser has turned off or doesn't have.";
				return;
			}
			ships = new ShipRenderer(stage, SHIPS);
			progress = 0.05;
			const restored = await restore().catch(() => false);
			if (gone) return;
			await ships.start(slots.map(({ ship }) => ship.id));
			if (!restored) progress = 0.2;
			if (gone || !ships.ready) return;
			drawable = true;
			if (!restored || angle !== ANGLES[1]) await arrange(angle);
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
	aria-label="Ships"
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
		aria-label="Every ship at the same scale, grouped by size class"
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
					{@const lead = escorting.has(i) && ship.escortOf ? SHIPS[ship.escortOf].name : ''}
					<button
						class={['ship absolute', picked !== null && picked !== i && 'opacity-15']}
						style:left="{x + (right - left - room) / 2}px"
						style:top="{y - top}px"
						style:width="{room}px"
						style:height="{top + bottom + under}px"
						aria-label="{entry.name}, {sizeClassOf(ship).name}, {ship.stats.length} long{lead
							? `, escort of the ${lead}`
							: ''}{ship.special ? ', special' : ''}"
						aria-pressed={picked === i}
						onclick={() => (picked === i ? close() : pick(i))}
						onfocus={(e) => {
							if (picked === null && e.currentTarget.matches(':focus-visible'))
								goal = within({ ...goal, x, y });
						}}
					>
						<canvas
							class={[
								'absolute top-0 left-1/2 max-w-none -translate-x-1/2',
								(turning === i || stale[i]) && 'invisible'
							]}
							style:width="{left + right}px"
							style:height="{top + bottom}px"
							aria-hidden="true"
							{@attach (canvas) => void (pictures[i] = canvas)}
						></canvas>
						<span
							class={[
								'name pointer-events-none absolute left-1/2 text-lg leading-tight whitespace-nowrap',
								ship.special ? 'text-warning' : 'text-white',
								(picked !== null || tiny) && 'opacity-0'
							]}
							style:top="{top + bottom + 10}px"
							aria-hidden="true"
						>
							{entry.name}
							{#if lead}
								<span class="block text-sm font-normal text-orb-muted">{lead} escort</span>
							{/if}
							{#if purposes[ship.id]}
								<span
									class="absolute top-full left-1/2 w-32 -translate-x-1/2 text-center text-xs font-normal whitespace-normal text-orb-muted"
									>{purposes[ship.id]}</span
								>
							{/if}
						</span>
					</button>
				{/each}
			</div>
		{/if}
		<canvas
			bind:this={screen}
			class={[
				'pointer-events-none absolute inset-0 size-full',
				turning === null && !stale.includes(true) && 'invisible'
			]}
			aria-hidden="true"
		></canvas>
	</div>

	{#if !opened && !trouble}
		<div
			class="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-black/70"
			out:fade={{ duration: isCalm() ? 0 : 300 }}
		>
			<div class="flex w-72 max-w-[80%] flex-col gap-2 text-sm text-orb-muted">
				<div class="flex justify-between gap-4">
					<span>Loading the {special ? 'special ' : ''}ships</span>
					<span>{Math.round(progress * 100)}%</span>
				</div>
				<div
					class="game-progress"
					role="progressbar"
					aria-label="Loading the ships"
					aria-valuenow={Math.round(progress * 100)}
				>
					<div class="game-progress-bar" style:width="{progress * 100}%"></div>
				</div>
			</div>
		</div>
	{/if}

	<ScreenHeader
		title="Ships"
		hint={trouble ||
			(!opened
				? 'Loading…'
				: picked !== null
					? 'Drag to turn the ship, scroll to zoom.'
					: `Every ship at the same scale. Each square is ${SQUARE} across. Drag to move, scroll to zoom.`)}
		alert={!!trouble}
		{onclose}
	>
		{#snippet tools()}
			{#if onspecial}
				<button
					class="game-btn-secondary"
					aria-pressed={special}
					onclick={() => onspecial(!special)}>{special ? 'Regular ships' : 'Special ships'}</button
				>
			{/if}
			<button
				class="game-btn-secondary"
				disabled={!sheet || !drawable || !skyReady || printing}
				onclick={openPoster}>{printing ? 'Drawing poster…' : 'Generate poster'}</button
			>
		{/snippet}
	</ScreenHeader>

	{#if slot && picked !== null}
		<aside
			class={[
				'game-frame absolute! z-10 p-4',
				wide ? 'top-18 right-4 bottom-16 w-96' : 'inset-x-3 bottom-16 max-h-1/2'
			]}
			aria-label="About the {slot.entry.name}"
			transition:fly={{ x: wide ? 40 : 0, y: wide ? 0 : 40, duration: isCalm() ? 0 : 200 }}
		>
			<div class="flex min-h-0 flex-col gap-3 overflow-x-hidden overflow-y-auto pr-2">
				<PrevNext index={picked} count={slots.length} noun="ship" onpick={pick} />
				<EntryDetails
					name={slot.entry.name}
					tags={[
						{ label: sizeClassOf(slot.ship).name },
						...(slot.ship.escortOf ? [{ label: 'Escort' }] : []),
						...(slot.ship.special ? [{ label: 'Special', warning: true }] : [])
					]}
					description={slot.entry.description}
					note="Built by {SHIP_MAKERS[slot.ship.maker].name}. {SHIP_MAKERS[slot.ship.maker]
						.description}"
					{facts}
				/>
				{#if admin && !slot.ship.special}
					<form
						class="flex flex-col gap-2"
						onsubmit={(event) => {
							event.preventDefault();
							void savePurpose(slot);
						}}
					>
						<label class="game-labelled">
							<span class="game-label">Intended purpose</span>
							<input class="game-field" maxlength="60" bind:value={purpose} />
						</label>
						{#if purposeProblem}
							<p class="game-error m-0">{purposeProblem}</p>
						{/if}
						<button
							class="game-btn-secondary game-btn-small self-start"
							type="submit"
							disabled={!purpose.trim() || purpose.trim() === purposes[slot.ship.id]}>Save</button
						>
					</form>
				{/if}
				<StatBars stats={shipBars(slot.ship)} />
			</div>
		</aside>
	{/if}

	{#if sheet && picked === null}
		<div class="absolute bottom-4 left-4 z-10">
			<Segmented
				label="Angle"
				options={ANGLES.map(({ id, name }) => ({ id, label: name }))}
				value={angle.id}
				onpick={(id) => look(ANGLES.find((option) => option.id === id)!)}
			/>
		</div>
	{/if}

	{#if slot && picked !== null && opened && drawable}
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

	.ship:hover canvas {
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
