<script lang="ts">
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import GameFrame from '$lib/components/GameFrame.svelte';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import { setSharedEdits } from '$lib/data/orbitalVelocity/gameEdits';
	import {
		movesOf,
		savedMoves,
		SCALES,
		surfaceOf,
		type PartChange,
		type PartMove
	} from '$lib/data/orbitalVelocity/partMoves';
	import { SHIP_CREATOR_PATH } from '$lib/data/orbitalVelocity/screens';
	import { isShipClass, SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import type { ShipClassId, ShipLook } from '$lib/types/orbitalVelocity';
	import { orbitBy, type Orbit } from '../ship-creator/orbit';
	import TuneTabs from '../ui/TuneTabs.svelte';
	import { FrameStats } from '../frameStats';
	import { gpuReport } from '../gpuMeter';
	import { shipLength } from './framing';
	import './studio.css';
	import { animationsOf, type Animation } from './animations';
	import Animations from './Animations.svelte';
	import MoveArrows from './MoveArrows.svelte';
	import {
		bringPartsBack,
		cancelStep,
		canRedo,
		canUndo,
		changeParts,
		isChanged,
		putPartsBack,
		redoStep,
		removedParts,
		startStep,
		undoStep
	} from './partEdits';
	import { changesOf, edited, namesOf, placer, STEPS, type PartEdit, type Step } from './partGroup';
	import PartMenu, { type MenuItem } from './PartMenu.svelte';
	import PartPanel from './PartPanel.svelte';
	import Performance, { DETAILS, type Detail } from './Performance.svelte';
	import { sceneOf } from './sceneOf';
	import Section from './Section.svelte';
	import ShipTuner, { hasDraft } from './ShipTuner.svelte';
	import {
		describe,
		floorPaths,
		lowestPoint,
		meshParts,
		middleOf,
		partPath,
		partsAt,
		partsIn,
		projector,
		squareSize,
		withPicks,
		type Pick as PartPick,
		type PickedPart
	} from './pickPart';
	import type { ShipView } from './shipView';
	import TestFlight from './TestFlight.svelte';
	import Variations from './Variations.svelte';
	import ViewPicker, { ANGLES, type Angle } from './ViewPicker.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	untrack(() => setSharedEdits(data.edits));

	const ZOOM = { min: 0.05, max: 8 };
	const GROUPS = ['Regular', 'NPC', 'Special'] as const;
	const groupOf = (id: ShipClassId): (typeof GROUPS)[number] =>
		SHIPS[id].special ? 'Special' : SHIPS[id].npcOnly ? 'NPC' : 'Regular';

	/** Bumped when a ship is edited, as the game's data changes in place. */
	let version = $state(0);
	const asked = page.url.searchParams.get('ship');
	const allowed = (id: ShipClassId) => !data.ships || data.ships.includes(id);
	let picked = $state<ShipClassId>(isShipClass(asked) && allowed(asked) ? asked : 'shuttle');
	const ships = $derived.by(() => {
		void version;
		return Object.values(SHIPS)
			.filter(({ id }) => allowed(id))
			.map(({ id, name, meters }) => ({ id, name, meters, group: groupOf(id) }))
			.sort((a, b) => a.name.localeCompare(b.name));
	});
	const ship = $derived(ships.find(({ id }) => id === picked)!);
	const size = $derived(sizeClassOf(SHIPS[picked]));

	function pick(id: ShipClassId) {
		picked = id;
		picks = [];
		offset = [0, 0];
		zoom = 1;
		const url = new URL(page.url);
		url.searchParams.set('ship', id);
		replaceState(url, page.state);
	}

	const variations = new SvelteMap<ShipClassId, Record<string, number>>();
	const look = $derived.by((): ShipLook => {
		void version;
		const own = SHIPS[picked].look;
		return { ...own, details: { ...own.details, ...variations.get(picked) } };
	});
	const possible = $derived.by(() => {
		void version;
		return animationsOf(picked);
	});
	let chosen = $state.raw<readonly Animation[]>([]);
	const animations = $derived(new Set(chosen.filter((one) => possible.includes(one))));
	let picks = $state.raw<PartPick[]>([]);
	const TOOLS = [
		['select', 'Select', '', 'M6 3l12 9-5.5 1L16 19l-2.5 1.5-3.5-6L6 18z'],
		['move', 'Move', 'G', 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3'],
		['scale', 'Scale', 'S', 'M4 13h7v7H4zM11 13L20 4M14 4h6v6'],
		['turn', 'Turn the view', '', 'M20 12a8 8 0 1 1-2.5-5.8M18 2v4.5h-4.5']
	] as const;
	let tool = $state<(typeof TOOLS)[number][0]>('move');
	/** Bumped when one of the ship's parts has changed. */
	let moved = $state(0);
	/** Bumped when its wear and dirt have changed. */
	let grimed = $state(0);
	/** How long the ship took to build last time, in milliseconds. */
	let meshTime = 0;
	const parts = $derived.by(() => {
		void moved;
		const start = performance.now();
		const made = meshParts(picked, look);
		meshTime = performance.now() - start;
		return made;
	});
	/** Stays where it is while parts are moved. */
	const floor = $derived.by(() => {
		void look;
		return untrack(() => lowestPoint(parts));
	});
	const group = $derived(describe(parts, picks));
	const middle = $derived(middleOf(parts, picks));
	const unsaved = $derived.by(() => {
		void moved;
		return movesOf(picked) !== savedMoves(picked);
	});

	const VIEW_KEYS = [
		['Right drag', 'Turn'],
		['Shift+right drag', 'Pan'],
		['Wheel', 'Zoom']
	];
	const MODEL_KEYS = [
		['Click', 'Select'],
		['Drag', 'Box select'],
		['Shift', 'Add'],
		['Ctrl', 'Take away'],
		['G', 'Move'],
		['S', 'Scale'],
		['Arrows, Page Up/Down', 'Nudge'],
		['X', 'Delete'],
		['Z', 'Wireframe'],
		...VIEW_KEYS
	];
	const MODAL_KEYS = [
		['X Y Z', 'Along an axis'],
		['0–9', 'Type an amount'],
		['Shift', 'Slower'],
		['Click', 'Confirm'],
		['Esc', 'Cancel']
	];
	const FLYING_KEYS = [
		['WASD', 'Fly'],
		['Shift', 'Afterburner'],
		['Hold mouse', 'Steer'],
		['Wheel', 'Zoom']
	];

	const TABS = [
		['model', 'Model'],
		['movement', 'Movement'],
		['stats', 'Stats'],
		['text', 'Text']
	] as const;
	type Tab = (typeof TABS)[number][0];
	let tab = $state<Tab>('model');
	const flying = $derived(tab === 'movement');
	const tabs = $derived(TABS.filter(([id]) => id !== 'text' || data.text));
	const waiting = $derived(
		tabs.map(([id]) => id).filter((id) =>
			id === 'model' ? unsaved || hasDraft(picked, 'look') : hasDraft(picked, id)
		)
	);

	let view = $state<Angle | null>('Angled');
	let orbit = $state.raw<Orbit>(ANGLES.Angled);
	let zoom = $state(1);
	let offset = $state.raw<[number, number]>([0, 0]);
	let drag = $state.raw<{
		id: number;
		x: number;
		y: number;
		from: [number, number];
		does: 'turn' | 'slide' | 'box';
		far: number;
	} | null>(null);
	const box = $derived.by((): [number, number, number, number] | null => {
		if (drag?.does !== 'box' || drag.far < 4) return null;
		const { left, top } = surface.getBoundingClientRect();
		const [ax, ay, bx, by] = [
			drag.from[0] - left,
			drag.from[1] - top,
			drag.x - left,
			drag.y - top
		];
		return [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)];
	});
	let surface: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	let shown = $state.raw<ShipView | null>(null);
	let width = $state(0);
	let height = $state(0);
	let trouble = $state('');

	function setView(next: Angle) {
		view = next;
		orbit = ANGLES[next];
		offset = [0, 0];
	}

	function startDrag(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (drag || !shown || event.button > 2) return;
		if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
		event.preventDefault();
		event.currentTarget.setPointerCapture(event.pointerId);
		const boxes = tab === 'model' && event.button === 0 && tool !== 'turn';
		drag = {
			id: event.pointerId,
			x: event.clientX,
			y: event.clientY,
			from: [event.clientX, event.clientY],
			does: boxes ? 'box' : event.shiftKey ? 'slide' : 'turn',
			far: 0
		};
	}

	function move(event: PointerEvent) {
		if (drag?.id !== event.pointerId) return;
		const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y];
		const far = drag.far + Math.hypot(dx, dy);
		drag = { ...drag, x: event.clientX, y: event.clientY, far };
		if (far < 4 || drag.does === 'box') return;
		if (drag.does === 'slide') offset = [offset[0] + dx, offset[1] + dy];
		else {
			orbit = orbitBy(orbit, dx, dy, Math.min(width, height));
			view = null;
		}
	}

	function endDrag(event: PointerEvent) {
		if (drag?.id !== event.pointerId) return;
		const clicked = event.type === 'pointerup' && drag.far < 4;
		const boxed = event.type === 'pointerup' ? box : null;
		drag = null;
		const adds = event.shiftKey || event.ctrlKey;
		if (boxed) {
			const inside = partsIn(parts, width, height, framing, boxed);
			const gone = new Set(inside.map(({ id }) => id));
			if (event.ctrlKey) picks = picks.filter(({ id }) => !gone.has(id));
			else picks = event.shiftKey ? withPicks(picks, inside) : inside;
			return;
		}
		if (!clicked || tab !== 'model') return;
		const view = surface.getBoundingClientRect();
		const [x, y] = [event.clientX - view.left, event.clientY - view.top];
		const found = partsAt(parts, width, height, framing, x, y);
		if (event.button === 2) {
			if (!found.some(({ id }) => isPicked(id))) picks = found.slice(0, 1);
			menu = { x: event.clientX, y: event.clientY, found };
		} else if (!adds) picks = found.slice(0, 1);
		else if (found.length) {
			const [one] = found;
			picks = isPicked(one.id) ? picks.filter(({ id }) => id !== one.id) : [...picks, one];
		}
	}

	const isPicked = (one: string) => picks.some(({ id }) => id === one);

	const QUICK = 30;
	let ghost = $state.raw<PartEdit | null>(null);
	let held: { group: PickedPart[]; changes: Map<string, PartChange>; about: PartMove } | null = null;
	const handle = $derived.by((): PartMove => {
		if (!ghost || !('by' in ghost)) return middle;
		const { by } = ghost;
		return middle.map((one, axis) => one + by[axis]) as PartMove;
	});

	const hold = () => ({ group, changes: changesOf(picked, group), about: middle });

	function startPull() {
		startStep(picked);
		held = hold();
	}

	function pull(edit: PartEdit) {
		if (!held) return;
		if (meshTime > QUICK) {
			ghost = edit;
			return;
		}
		changeParts(picked, edited(held.group, held.changes, edit));
		moved++;
	}

	function endPull() {
		if (held && ghost) {
			changeParts(picked, edited(held.group, held.changes, ghost));
			moved++;
		}
		ghost = null;
		held = null;
	}

	function edit(change: PartEdit) {
		const { group, changes } = hold();
		asStep(() => changeParts(picked, edited(group, changes, change)));
	}

	const NUDGES: Record<string, [across: number, up: number]> = {
		arrowleft: [-1, 0],
		arrowright: [1, 0],
		arrowup: [0, 1],
		arrowdown: [0, -1]
	};
	let step = $state<Step>('Medium');
	let nudged = 0;

	/** Moves what's picked along the axis that looks closest to the arrow's way, or up and down for the page keys. */
	function nudge(key: string, again: boolean) {
		const now = performance.now();
		if (again && now - nudged < meshTime * 3) return;
		nudged = now;
		const by: PartMove = [0, 0, 0];
		if (key in NUDGES) {
			const [across, up] = NUDGES[key];
			const project = projector(width, height, framing);
			const [x, y] = project(...middle);
			const ways = [0, 1, 2].map((axis) => {
				const ahead = middle.map((far, i) => (i === axis ? far + 0.01 : far)) as PartMove;
				const [ax, ay] = project(...ahead);
				return [ax - x, y - ay];
			});
			const flat = Math.abs(ways[0][0]) >= Math.abs(ways[1][0]) ? 0 : 1;
			const deep = Math.abs(ways[1 - flat][1]) >= Math.abs(ways[2][1]) * 0.3 ? 1 - flat : 2;
			const axis = across ? flat : deep;
			by[axis] = STEPS[step] * (across || up) * (Math.sign(ways[axis][across ? 0 : 1]) || 1);
		} else by[2] = STEPS[step] * (key === 'pageup' ? 1 : -1);
		if (!again) startStep(picked);
		changeParts(picked, edited(group, changesOf(picked, group), { by }));
		moved++;
	}

	type Axis = 0 | 1 | 2;
	const LETTERS = ['X', 'Y', 'Z'] as const;
	const AXIS_COLORS = ['#ff5d5d', '#6fe06f', '#5aa9ff'];
	const SLOW = 0.1;
	const GRAIN = 0.0005;
	let mouse: [number, number] = [0, 0];
	let modal = $state.raw<{
		does: 'move' | 'scale';
		axis: Axis | null;
		typed: string;
		moved: [number, number];
		from: [number, number];
		at: [number, number];
	} | null>(null);

	function startModal(does: 'move' | 'scale') {
		if (!group.length || drag || held) return;
		const box = surface.getBoundingClientRect();
		const project = projector(width, height, framing);
		const [x, y] = project(...middle);
		startPull();
		modal = {
			does,
			axis: null,
			typed: '',
			moved: [0, 0],
			from: [mouse[0] - box.left - x, mouse[1] - box.top - y],
			at: mouse
		};
	}

	function modalEdit({ does, axis, typed, moved: [dx, dy], from }: NonNullable<typeof modal>): PartEdit {
		const about = held!.about;
		const on = (value: number, rest: number) =>
			[0, 1, 2].map((one) => (one === axis ? value : rest)) as PartMove;
		const amount = Number(typed);
		const isTyped = !!typed && Number.isFinite(amount);
		if (does === 'scale') {
			const reach = Math.max(20, Math.hypot(...from));
			const share = isTyped ? amount : Math.hypot(from[0] + dx, from[1] + dy) / reach;
			const scale = Math.min(SCALES.max, Math.max(SCALES.min, share));
			return { about, scale: axis === null ? [scale, scale, scale] : on(scale, 1) };
		}
		if (isTyped) {
			const far = (amount * 2) / ship.meters;
			return { by: axis === null ? [far, 0, 0] : on(far, 0) };
		}
		const project = projector(width, height, framing);
		const [x, y] = project(...about);
		const rates = [0, 1, 2].map((one) => {
			const ahead = about.map((far, i) => (i === one ? far + 0.01 : far)) as PartMove;
			const [ax, ay] = project(...ahead);
			return [(ax - x) / 0.01, (ay - y) / 0.01];
		});
		const pixels = shipLength(width, height, zoom) / 2;
		const snapped = (far: number) => Math.round(far / GRAIN) * GRAIN;
		if (axis === null)
			return { by: rates.map(([rx, ry]) => snapped((rx * dx + ry * dy) / pixels ** 2)) as PartMove };
		const [rx, ry] = rates[axis];
		return { by: on(snapped((rx * dx + ry * dy) / Math.max(rx * rx + ry * ry, (pixels / 5) ** 2)), 0) };
	}

	function changeModal(change: Partial<NonNullable<typeof modal>>) {
		if (!modal) return;
		modal = { ...modal, ...change };
		pull(modalEdit(modal));
	}

	function moveModal(event: PointerEvent) {
		if (!modal) return;
		const slow = event.shiftKey ? SLOW : 1;
		const [x, y] = modal.at;
		changeModal({
			at: [event.clientX, event.clientY],
			moved: [
				modal.moved[0] + (event.clientX - x) * slow,
				modal.moved[1] + (event.clientY - y) * slow
			]
		});
	}

	function endModal(keeps: boolean) {
		if (!modal) return;
		modal = null;
		if (keeps) {
			endPull();
			return;
		}
		ghost = null;
		held = null;
		cancelStep(picked);
		moved++;
	}

	function modalKey(event: KeyboardEvent) {
		if (!modal || event.ctrlKey || event.metaKey) return;
		const axis = LETTERS.indexOf(event.key.toUpperCase() as 'X');
		if (event.key === 'Enter' || event.key === ' ') endModal(true);
		else if (event.key === 'Escape') endModal(false);
		else if (axis >= 0) changeModal({ axis: modal.axis === axis ? null : (axis as Axis) });
		else if (event.key === 'Backspace') changeModal({ typed: modal.typed.slice(0, -1) });
		else if (event.key === '-') {
			const { typed } = modal;
			changeModal({ typed: typed.startsWith('-') ? typed.slice(1) : `-${typed}` });
		} else if (/^[0-9.]$/.test(event.key)) changeModal({ typed: modal.typed + event.key });
		else return;
		event.preventDefault();
	}

	const modalNote = $derived.by(() => {
		if (!modal) return '';
		const { does, axis, typed } = modal;
		const along = axis === null ? '' : ` along ${LETTERS[axis]}`;
		const amount = typed ? `: ${typed}${does === 'move' ? ' m' : ' times'}` : '';
		return `${does === 'move' ? 'Moving' : 'Scaling'}${along}${amount}`;
	});

	const guide = $derived.by(() => {
		if (!modal || modal.axis === null) return null;
		const project = projector(width, height, framing);
		const { axis } = modal;
		const [a, b] = [-2, 2].map((far) =>
			project(...(handle.map((one, i) => (i === axis ? one + far : one)) as PartMove))
		);
		return { a, b, color: AXIS_COLORS[axis] };
	});

	let menu = $state.raw<{ x: number; y: number; found: PartPick[] } | null>(
		null
	);
	let material = $state.raw<Pick<PartChange, 'color' | 'surface' | 'gloss'> | null>(null);

	function asStep(change: () => void) {
		startStep(picked);
		change();
		moved++;
	}

	function undo() {
		undoStep(picked);
		moved++;
	}

	function redo() {
		redoStep(picked);
		moved++;
	}

	function center() {
		if (!group.length) return;
		const [x, y] = projector(width, height, framing)(...middle);
		offset = [offset[0] + width / 2 - x, offset[1] + height / 2 - y];
	}

	const items = $derived.by((): MenuItem[] => {
		void moved;
		if (!menu) return [];
		const removed = removedParts(picked);
		const history: MenuItem[] = [
			{ label: 'Undo', key: 'Ctrl Z', apart: true, disabled: !canUndo(picked), run: undo },
			{ label: 'Redo', key: 'Ctrl Shift Z', disabled: !canRedo(picked), run: redo },
			{
				label: removed ? `Bring back removed parts (${removed})` : 'Bring back removed parts',
				disabled: !removed,
				run: () => asStep(() => bringPartsBack(picked))
			}
		];
		if (!group.length)
			return [
				{ label: 'Select all', key: 'A', run: selectAll },
				{ label: 'Frame all', key: 'Home', run: frameAll },
				...history
			];
		const ids = group.map(({ id }) => id);
		const many = group.length > 1;
		const shape = group[0].part;
		const behind = menu.found[menu.found.findIndex(({ id }) => id === ids[0]) + 1];
		const solid = group.filter(({ part }) => !('cloth' in part));
		return [
			{ label: 'Move', key: 'G', run: () => startModal('move') },
			{ label: 'Scale', key: 'S', run: () => startModal('scale') },
			{ label: 'Clear position', key: 'Alt G', apart: true, run: () => clear('by') },
			{ label: 'Clear scale', key: 'Alt S', run: () => clear('scale') },
			{
				label: 'Clear everything',
				disabled: !ids.some((id) => isChanged(picked, id)),
				run: () => asStep(() => putPartsBack(picked, ids))
			},
			{
				label: 'Copy material',
				apart: true,
				disabled: many || !solid.length,
				run: () =>
					(material = { color: shape.color, surface: surfaceOf(shape), gloss: shape.gloss ?? 0 })
			},
			{
				label: 'Paste material',
				disabled: !solid.length || !material,
				run: () => changeAll(solid, material!)
			},
			{
				label: many ? 'Copy part IDs' : 'Copy part ID',
				run: () =>
					void navigator.clipboard.writeText(namesOf(picked, group)).catch(() => undefined)
			},
			{
				label: 'Select the part behind',
				apart: true,
				disabled: many || !behind,
				run: () => (picks = [behind])
			},
			{ label: 'Select all', key: 'A', run: selectAll },
			{ label: 'Select none', key: 'Alt A', run: () => (picks = []) },
			{ label: 'Frame selected', key: 'Numpad .', run: center },
			...history,
			{ label: many ? `Delete ${group.length} parts` : 'Delete', key: 'X', apart: true, run: remove }
		];
	});

	function selectAll() {
		picks = withPicks(
			[],
			parts.flatMap(({ id, part }) => [
				{ id, left: part.mirror === 'only', both: part.mirror === true }
			])
		);
	}

	function frameAll() {
		offset = [0, 0];
		zoom = 1;
	}

	function clear(what: 'by' | 'scale') {
		changeAll(group, what === 'by' ? { by: [0, 0, 0] } : { scale: undefined });
	}

	function changeAll(some: PickedPart[], change: Partial<PartChange>) {
		const changes = [...changesOf(picked, some)];
		asStep(() =>
			changeParts(picked, new Map(changes.map(([id, before]) => [id, { ...before, ...change }])))
		);
	}

	function remove() {
		changeAll(group, { removed: true });
		picks = [];
	}

	const VIEW_CODES: Record<string, Angle> = { 1: 'Front', 3: 'Side', 7: 'Top', 9: 'Below', 0: 'Angled' };

	function keydown(event: KeyboardEvent) {
		if (modal) {
			modalKey(event);
			return;
		}
		if (tab !== 'model' || menu || drag || held || event.defaultPrevented) return;
		if ((event.target as HTMLElement).closest('input, textarea, select')) return;
		const key = event.key.toLowerCase();
		const view = /^(?:Digit|Numpad)(\d)$/.exec(event.code)?.[1];
		if (event.ctrlKey || event.metaKey) {
			if (key === 'y' || (key === 'z' && event.shiftKey)) {
				if (canRedo(picked)) redo();
			} else if (key === 'z') {
				if (canUndo(picked)) undo();
			} else return;
		} else if (event.altKey) {
			if (key === 'a') picks = [];
			else if (key === 'g' && group.length) clear('by');
			else if (key === 's' && group.length) clear('scale');
			else return;
		} else if (group.length && (key in NUDGES || key === 'pageup' || key === 'pagedown')) {
			nudge(key, event.repeat);
		} else if (key === 'g') startModal('move');
		else if (key === 's') startModal('scale');
		else if (key === 'a') selectAll();
		else if (key === 'z') wireframe = !wireframe;
		else if ((key === 'x' || key === 'delete') && group.length) remove();
		else if (key === 'escape') picks = [];
		else if (key === 'home') frameAll();
		else if (event.code === 'NumpadDecimal' || key === '.') center();
		else if (view && VIEW_CODES[view]) setView(VIEW_CODES[view]);
		else return;
		event.preventDefault();
	}

	const framing = $derived({ ...orbit, zoom, x: offset[0], y: offset[1] });
	const grid = $derived(floorPaths(floor, ship.meters, width, height, framing));

	/** Zooms on the middle of the view. */
	function magnify(by: number) {
		const next = Math.max(ZOOM.min, Math.min(ZOOM.max, zoom * by));
		offset = [(offset[0] * next) / zoom, (offset[1] * next) / zoom];
		zoom = next;
	}

	function wheel(event: WheelEvent) {
		event.preventDefault();
		const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1);
		magnify(Math.exp(-Math.max(-180, Math.min(180, delta)) * 0.0015));
	}

	const stats = new FrameStats();
	const METER_KEY = 'orbital-velocity-ship-studio-meter';
	const COUNT_MS = 250;
	/** How long the gear takes to fold away after it's switched off. */
	const SETTLE_MS = 3000;
	let settled = 0;
	let detail = $state<Detail>('Full');
	let running = $state(true);
	let wireframe = $state(false);
	let drawn = $state.raw({ draws: 0, triangles: 0, lines: 0 });
	const level = $derived(
		detail === 'As in game' ? null : DETAILS.findIndex(([name]) => name === detail)
	);

	function count() {
		const { draws, triangles, lines } = gpuReport();
		if (draws !== drawn.draws || triangles !== drawn.triangles || lines !== drawn.lines)
			drawn = { draws, triangles, lines };
	}

	function toggleMeter() {
		running = !running;
		try {
			localStorage.setItem(METER_KEY, running ? 'on' : 'off');
		} catch {
			return;
		}
	}

	const SIDE_KEY = 'orbital-velocity-ship-studio-side';
	let onRight = $state(false);

	function switchSide() {
		onRight = !onRight;
		try {
			localStorage.setItem(SIDE_KEY, onRight ? 'right' : 'left');
		} catch {
			return;
		}
	}

	onMount(() => {
		try {
			onRight = localStorage.getItem(SIDE_KEY) === 'right';
			running = localStorage.getItem(METER_KEY) !== 'off';
		} catch {
			onRight = false;
		}
		let active = true;
		const counting = setInterval(count, COUNT_MS);
		const lost = () => (trouble = 'The view lost its graphics context. Reload to reopen it.');
		canvas.addEventListener('webglcontextlost', lost);
		surface.addEventListener('wheel', wheel, { passive: false });
		import('./shipView')
			.then(({ ShipView }) => ShipView.create(canvas, () => active))
			.then((made) => {
				if (active) shown = made;
			})
			.catch((error: unknown) => {
				if (active) trouble = error instanceof Error ? error.message : 'Could not start the view.';
			});
		return () => {
			active = false;
			clearInterval(counting);
			canvas.removeEventListener('webglcontextlost', lost);
			surface.removeEventListener('wheel', wheel);
			shown?.dispose();
		};
	});

	$effect(() => {
		if (!shown || !width || !height || trouble || flying) return;
		void moved;
		void grimed;
		const [drawer, id, worn, now, fine] = [shown, picked, look, framing, level];
		const [moving, again, wires] = [animations, running, wireframe];
		let frame = requestAnimationFrame(function draw() {
			try {
				stats.begin();
				drawer.draw(id, worn, width, height, now, fine, wires, moving);
				stats.end(() => sceneOf(width, height), null);
				if (moving.size) settled = performance.now() + SETTLE_MS;
				if (again || performance.now() < settled) frame = requestAnimationFrame(draw);
			} catch (error) {
				console.error('[orbital-velocity] ship studio:', error);
				trouble = 'Could not draw the ship.';
			}
		});
		return () => cancelAnimationFrame(frame);
	});
</script>

<svelte:window onkeydown={keydown} onpointermove={(event) => (mouse = [event.clientX, event.clientY])} />

<PageMeta title="Ship Studio" description="View and edit Orbital Velocity ships." noindex />

<GameFrame>
	<div class={['game-ui studio h-full', onRight && 'on-right']}>
		<header class="top">
			<h1>Ship Studio</h1>
			<select
				class="ship game-field"
				aria-label="Ship"
				value={picked}
				onchange={(e) => pick(e.currentTarget.value as ShipClassId)}
			>
				{#each GROUPS.filter( (one) => ships.some(({ group }) => group === one) ) as group (group)}
					<optgroup label={group}>
						{#each ships.filter((one) => one.group === group) as { id, name } (id)}
							<option value={id}>{name}</option>
						{/each}
					</optgroup>
				{/each}
			</select>
			<TuneTabs {tabs} bind:tab alerts={waiting} sticky={false} />
			<div class="ml-auto flex items-center gap-1.5">
				<button
					class="switch-side game-btn-secondary game-btn-small"
					title="Move this panel to the {onRight ? 'left' : 'right'}"
					aria-label="Move this panel to the {onRight ? 'left' : 'right'}"
					onclick={switchSide}
				>
					<svg class={[onRight && 'to-left']} viewBox="0 0 20 16" aria-hidden="true">
						<path d="M1 1h18v14H1zM13 1v14M4 8h6M7.5 5.5L10 8l-2.5 2.5" />
					</svg>
				</button>
				<a class="game-btn-secondary game-btn-small" href={SHIP_CREATOR_PATH}>Procedural ships</a>
				<a class="game-btn-secondary game-btn-small" href="/orbital-velocity">Main menu</a>
			</div>
		</header>
		<aside class="editor z-10 flex min-h-0 min-w-0 flex-col" aria-label="Edit the ship">
			<div class="min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-2" style:scrollbar-gutter="stable">
				{#key `${picked} ${tab}`}
					{#if tab === 'model'}
						<PartPanel
							ship={picked}
							{group}
							{middle}
							bind:step
							onedit={edit}
							onstart={startPull}
							onpull={pull}
							onend={endPull}
							version={moved}
							onmove={() => moved++}
							onsave={() => version++}
							onclose={() => (picks = [])}
						/>
						<Animations {possible} bind:chosen />
						<Variations
							ship={picked}
							values={look.details}
							onchange={(values) => {
								if (values) variations.set(picked, values);
								else variations.delete(picked);
							}}
						/>
						<Section title="Wear and dirt">
							<ShipTuner
								ship={picked}
								part="look"
								admin={data.admin}
								onchange={() => grimed++}
								onsave={() => grimed++}
							/>
						</Section>
					{:else}
						<ShipTuner ship={picked} part={tab} admin={data.admin} onsave={() => version++} />
					{/if}
				{/key}
			</div>
		</aside>

		<section
			class="hangar relative z-0 m-0 min-w-0 overflow-hidden rounded-none border-0 p-0"
			aria-label="Ship"
			bind:clientWidth={width}
			bind:clientHeight={height}
		>
			<div
				class={['orbit-surface absolute inset-0', drag ? 'cursor-grabbing' : 'cursor-grab']}
				role="group"
				aria-label="Drag to turn the ship"
				bind:this={surface}
				onpointerdown={startDrag}
				onpointermove={move}
				onpointerup={endDrag}
				onpointercancel={endDrag}
				onlostpointercapture={endDrag}
				oncontextmenu={(event) => event.preventDefault()}
			>
				{#if !flying}
					<svg class="floor pointer-events-none absolute inset-0 size-full" aria-hidden="true">
						<path d={grid.squares} />
						<path class="across" d={grid.across} />
						<path class="along" d={grid.along} />
					</svg>
				{/if}
				<canvas
					bind:this={canvas}
					class={[
						'absolute inset-0 size-full transition-opacity motion-reduce:transition-none',
						!shown && 'opacity-0'
					]}
					aria-hidden="true"
				></canvas>
				{#if group.length && tab === 'model'}
					<svg class="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
						<defs>
							<path
								id="picked-parts"
								d={partPath(
									parts,
									group,
									width,
									height,
									framing,
									ghost && placer(group, ghost)
								)}
							/>
							<mask id="around-picked" maskUnits="userSpaceOnUse" x="0" y="0" {width} {height}>
								<rect {width} {height} fill="white" />
								<use href="#picked-parts" fill="black" />
							</mask>
						</defs>
						{#key picks}
							<use class="outline-part" href="#picked-parts" />
						{/key}
						<g class="picked-edge" mask="url(#around-picked)">
							<use class="shade" href="#picked-parts" />
							<use href="#picked-parts" />
						</g>
						{#if guide}
							<line
								x1={guide.a[0]}
								y1={guide.a[1]}
								x2={guide.b[0]}
								y2={guide.b[1]}
								stroke={guide.color}
							/>
						{/if}
						{#if !modal && drag?.does !== 'box' && (tool === 'move' || tool === 'scale')}
							<MoveArrows
								{tool}
								at={handle}
								{width}
								{height}
								{framing}
								onstart={startPull}
								onpull={(by) => pull({ by })}
								onscale={(scale) => held && pull({ scale, about: held.about })}
								onend={endPull}
							/>
						{/if}
					</svg>
				{/if}
				{#if box}
					<div
						class="pick-box pointer-events-none absolute"
						style:left="{box[0]}px"
						style:top="{box[1]}px"
						style:width="{box[2] - box[0]}px"
						style:height="{box[3] - box[1]}px"
					></div>
				{/if}
			</div>
			{#if flying}
				{#key picked}
					<TestFlight id={picked} {width} {height} {stats} />
				{/key}
			{:else if trouble || !shown}
				<p
					class="pointer-events-none absolute inset-0 m-0 grid place-items-center p-6 text-center text-orb-muted"
					role="status"
				>
					{trouble || 'Loading the ship…'}
				</p>
			{/if}
			<div class="pointer-events-none absolute top-4 left-4">
				<p class="m-0 font-display text-2xl leading-tight text-white">{ship.name}</p>
				<p class="m-0 mt-1 text-xs text-orb-muted">
					Size {size.letter} · {size.name} · {ship.meters.toLocaleString('en-US')} m
				</p>
				<dl class="counts">
					{#if wireframe && !flying}
						<dt>Lines</dt>
						<dd>{drawn.lines.toLocaleString('en-US')}</dd>
					{:else}
						<dt>Triangles</dt>
						<dd>{drawn.triangles.toLocaleString('en-US')}</dd>
					{/if}
					<dt>Draw calls</dt>
					<dd>{drawn.draws.toLocaleString('en-US')}</dd>
					<dt>Parts</dt>
					<dd>{parts.length.toLocaleString('en-US')}</dd>
				</dl>
				{#if tab === 'model'}
					<div class="tools pointer-events-auto mt-3" role="toolbar" aria-label="Tools">
						{#each TOOLS as [id, label, key, path] (id)}
							<button
								title={key ? `${label} (${key})` : label}
								aria-label={label}
								aria-pressed={tool === id}
								onclick={() => (tool = id)}
							>
								<svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
							</button>
						{/each}
					</div>
				{/if}
			</div>
			{#if !flying}
				<div class="absolute top-4 right-4 z-10">
					<ViewPicker
						ship={picked}
						{look}
						version={moved}
						room={height - 28}
						angle={view}
						onpick={setView}
					/>
				</div>
			{/if}
			<div class="absolute bottom-10 left-4 z-10">
				<Performance
					{stats}
					detail={flying ? null : detail}
					ondetail={(next) => (detail = next)}
					{wireframe}
					onwireframe={(next) => (wireframe = next)}
					running={running || flying}
					onrunning={toggleMeter}
				/>
			</div>
			<div class="status pointer-events-none absolute inset-x-0 bottom-0" role="note">
				{#if modal}<b>{modalNote}</b>{/if}
				{#each modal ? MODAL_KEYS : flying ? FLYING_KEYS : tab === 'model' ? MODEL_KEYS : VIEW_KEYS as [key, does] (key)}
					<span><kbd>{key}</kbd> {does}</span>
				{/each}
				{#if !flying}
					<span class="ml-auto">Grid {squareSize(ship.meters).toLocaleString('en-US')} m</span>
				{/if}
			</div>
		</section>
	</div>
</GameFrame>

{#if modal}
	<div
		class="modal"
		role="presentation"
		onpointermove={moveModal}
		onpointerdown={(event) => {
			event.preventDefault();
			endModal(event.button === 0);
		}}
		oncontextmenu={(event) => event.preventDefault()}
	></div>
{/if}

{#if menu}
	<PartMenu
		x={menu.x}
		y={menu.y}
		title={group.length > 1
			? `${group.length} parts`
			: group.length
				? `Part ${group[0].id}`
				: ship.name}
		{items}
		onclose={() => (menu = null)}
	/>
{/if}

<style>
	.studio {
		display: grid;
		grid-template-areas: 'top' 'view' 'editor';
		grid-template-rows: auto 28rem auto;
		overflow: auto;
	}

	.top {
		display: flex;
		flex-wrap: wrap;
		grid-area: top;
		align-items: center;
		gap: 0.375rem 0.75rem;
		border-bottom: 1px solid #02070e;
		background: #030a13;
		padding: 0.25rem 0.5rem;
	}

	h1 {
		margin: 0;
		color: white;
		font: 600 0.875rem system-ui, sans-serif;
	}

	.ship {
		width: 12rem;
	}

	.orbit-surface {
		touch-action: none;
		user-select: none;
	}

	.floor {
		fill: none;
		stroke: #1b4560;
		stroke-width: 1;
	}

	.across {
		stroke: #a8434e;
		stroke-width: 1.5;
	}

	.along {
		stroke: #638f28;
		stroke-width: 1.5;
	}

	.tools {
		display: grid;
		width: 2.25rem;
		gap: 1px;
	}

	.tools button {
		display: grid;
		height: 2.25rem;
		place-items: center;
		border: 0;
		background: #0c2034;
		padding: 0;
		color: #66ccff;
		cursor: pointer;
	}

	.tools button:first-child {
		border-radius: 5px 5px 0 0;
	}

	.tools button:last-child {
		border-radius: 0 0 5px 5px;
	}

	.tools button:is(:hover, :focus-visible) {
		outline: none;
		background: #174466;
	}

	.tools button[aria-pressed='true'] {
		background: #66ccff;
		color: #04121f;
	}

	.tools svg {
		width: 1.375rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.75;
		stroke-linejoin: round;
	}

	.counts {
		display: grid;
		width: max-content;
		grid-template-columns: auto auto;
		margin: 0.5rem 0 0;
		column-gap: 0.75rem;
		font-size: 0.75rem;
		line-height: 1.5;
	}

	.counts dt {
		color: #a5bfd4;
	}

	.counts dd {
		margin: 0;
		color: white;
		font-variant-numeric: tabular-nums;
	}

	.status {
		display: flex;
		height: 1.75rem;
		align-items: center;
		gap: 0.875rem;
		overflow: hidden;
		background: #030a13;
		padding: 0 0.75rem;
		color: #7f9bb3;
		font-size: 0.75rem;
		white-space: nowrap;
	}

	.status :is(kbd, b) {
		color: #e8f5ff;
		font-family: inherit;
	}

	.modal {
		position: fixed;
		z-index: 60;
		inset: 0;
		cursor: move;
		touch-action: none;
	}

	.pick-box {
		border: 1px dashed white;
		background: rgb(255 255 255 / 0.06);
	}

	.outline-part {
		fill: #ffd54a;
		opacity: 0;
		animation: find-part 0.6s ease-out;
	}

	.picked-edge {
		fill: none;
		stroke: #ffd54a;
		stroke-width: 5;
		stroke-linejoin: round;
	}

	.picked-edge .shade {
		stroke: #030a13;
		stroke-width: 10;
	}

	@keyframes find-part {
		from {
			opacity: 0.6;
		}
	}

	.editor {
		grid-area: editor;
		background: #081523;
	}

	.hangar {
		grid-area: view;
		background: #050d17;
	}

	.switch-side {
		display: none;
	}

	.switch-side svg {
		width: 1.125rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}

	.switch-side .to-left {
		transform: scaleX(-1);
	}

	@media (min-width: 60rem) {
		.switch-side {
			display: inline-grid;
			place-items: center;
		}

		.studio {
			grid-template-areas: 'top top' 'editor view';
			grid-template-columns: 22rem minmax(0, 1fr);
			grid-template-rows: auto minmax(0, 1fr);
			overflow: hidden;
		}

		.on-right {
			grid-template-areas: 'top top' 'view editor';
			grid-template-columns: minmax(0, 1fr) 22rem;
		}
	}
</style>
