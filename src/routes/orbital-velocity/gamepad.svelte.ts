import { buttonFor, isPadChoice } from '$lib/data/orbitalVelocity/padBindings';
import type { PadChoice } from '$lib/types/orbitalVelocity';
import { controls, keyWords } from './controls.svelte';

/** The buttons in the order that browsers give them in, for controllers with the standard layout. */
export const BUTTONS = [
	'a',
	'b',
	'x',
	'y',
	'lb',
	'rb',
	'lt',
	'rt',
	'view',
	'menu',
	'l3',
	'r3',
	'up',
	'down',
	'left',
	'right'
] as const;

export type PadButton = (typeof BUTTONS)[number];

export interface Stick {
	x: number;
	y: number;
}

/** What a controller is doing at one moment. */
export interface PadState {
	/** Up is negative, as on the screen. The middle of a stick is 0 for both. */
	left: Stick;
	right: Stick;
	down: ReadonlySet<PadButton>;
}

/** How far a stick has to be from its middle to count, as worn ones never quite get back there. */
const DEAD_ZONE = 0.2;
/** How far a trigger has to be pulled. */
const PULLED = 0.3;

const NAMES: Record<PadButton, string> = {
	a: 'A',
	b: 'B',
	x: 'X',
	y: 'Y',
	lb: 'LB',
	rb: 'RB',
	lt: 'LT',
	rt: 'RT',
	view: 'View',
	menu: 'Menu',
	l3: 'L3',
	r3: 'R3',
	up: '↑',
	down: '↓',
	left: '←',
	right: '→'
};

const SONY_NAMES: Partial<Record<PadButton, string>> = {
	a: '✕',
	b: '○',
	x: '□',
	y: '△',
	lb: 'L1',
	rb: 'R1',
	lt: 'L2',
	rt: 'R2',
	view: 'Create',
	menu: 'Options'
};

/**
 * Whether a controller was the last thing used, rather than the keyboard or mouse, and which kind.
 * `sticks` is off until a stick moves, as browsers don't say whether a controller has any.
 */
export const pad = $state({ active: false, sony: false, sticks: false });

export const padName = (button: PadButton): string =>
	(pad.sony && SONY_NAMES[button]) || NAMES[button];

/** The name of the button that the player has for what this one does to begin with. */
export const flightName = (button: PadButton): string => padName(buttonFor(controls.pad, button));

/** The button that does what each key does, and whether it has to be held for that. */
const KEY_BUTTONS: Record<string, [button: PadButton, hold?: boolean]> = {
	L: ['a'],
	B: ['a'],
	Y: ['b'],
	Tab: ['x'],
	K: ['x', true],
	Q: ['y'],
	M: ['view'],
	J: ['view', true],
	R: ['l3'],
	N: ['r3']
};
/** The buttons pressed with RB instead of a click on a stick, on controllers without sticks. */
const WITH_RB: Partial<Record<PadButton, PadButton>> = { l3: 'b', r3: 'x' };

/** What to press for a button, which takes two on a controller without sticks for some. */
function toPress(button: PadButton): string {
	const other = !pad.sticks && WITH_RB[button];
	return other ? `${flightName('rb')} + ${flightName(other)}` : flightName(button);
}

/** Names the player's own keys in a hint, or the controller's buttons while one is in use. */
export function padWords(text: string): string {
	return keyWords(text, (key) => {
		if (!pad.active || !Object.hasOwn(KEY_BUTTONS, key)) return undefined;
		const [button, hold] = KEY_BUTTONS[key];
		return { name: toPress(button), hold };
	});
}

function readStick(x = 0, y = 0): Stick {
	const far = Math.hypot(x, y);
	if (far < DEAD_ZONE) return { x: 0, y: 0 };
	const kept = Math.min(1, (far - DEAD_ZONE) / (1 - DEAD_ZONE)) / far;
	return { x: x * kept, y: y * kept };
}

export function readPad({ axes, buttons }: Pick<Gamepad, 'axes' | 'buttons'>): PadState {
	const down = BUTTONS.filter((_, at) => buttons[at]?.pressed || buttons[at]?.value > PULLED);
	return {
		left: readStick(axes[0], axes[1]),
		right: readStick(axes[2], axes[3]),
		down: new Set(down)
	};
}

const RESTING: PadState = { left: { x: 0, y: 0 }, right: { x: 0, y: 0 }, down: new Set() };

const isUsed = ({ left, right, down }: PadState) =>
	!!(down.size || left.x || left.y || right.x || right.y);

const connected = () =>
	[...navigator.getGamepads()].filter((one): one is Gamepad => one?.mapping === 'standard');

/** Gets the next button that's pressed, or null for the D-pad. Until it's let go the game gets nothing. */
let asked: ((button: PadChoice | null) => void) | null = null;
/** Whether every button has been let go since the last one counted. */
let letGo = true;

/** Waits for a button to be pressed. Returns what stops waiting. */
export function askForButton(onpress: (button: PadChoice | null) => void): () => void {
	asked = onpress;
	letGo = false;
	return () => {
		if (asked === onpress) asked = null;
	};
}

/** Whether what's pressed is for whoever asked for a button, rather than the game. */
function answers({ down }: PadState): boolean {
	if (!down.size) letGo = true;
	else if (letGo && asked) {
		const [button] = down;
		const answer = asked;
		asked = null;
		letGo = false;
		answer(isPadChoice(button) ? button : null);
	}
	return !!asked || !letGo;
}

/**
 * Calls `onframe` for every frame while a controller is connected. Without the focus it's as if nobody
 * touches it. Where there are several, the one that was used last counts.
 */
export function watchPad(onframe: (state: PadState, now: number) => void): () => void {
	let frame = 0;
	let index = -1;
	let id = '';

	function loop(now: number) {
		const pads = connected().map((one) => ({ one, state: readPad(one) }));
		if (!pads.length) {
			frame = 0;
			pad.active = false;
			return onframe(RESTING, now);
		}
		frame = requestAnimationFrame(loop);
		if (!document.hasFocus()) return onframe(RESTING, now);
		const last = pads.find(({ one }) => one.index === index) ?? pads[0];
		const current = isUsed(last.state) ? last : (pads.find(({ state }) => isUsed(state)) ?? last);
		index = current.one.index;
		if (current.one.id !== id) {
			id = current.one.id;
			pad.sticks = false;
		}
		const { left, right } = current.state;
		if (left.x || left.y || right.x || right.y) pad.sticks = true;
		if (isUsed(current.state)) {
			pad.active = true;
			pad.sony = /054c|playstation|dualshock|dualsense/i.test(current.one.id);
		}
		onframe(answers(current.state) ? RESTING : current.state, now);
	}

	const start = () => (frame ||= requestAnimationFrame(loop));
	const stop = (event: Event) => {
		if (event.isTrusted) pad.active = false;
	};
	const moved = (event: PointerEvent) => {
		if (event.movementX || event.movementY) stop(event);
	};
	addEventListener('gamepadconnected', start);
	addEventListener('keydown', stop, true);
	addEventListener('pointerdown', stop, true);
	addEventListener('pointermove', moved, true);
	if (connected().length) start();
	return () => {
		cancelAnimationFrame(frame);
		pad.active = false;
		removeEventListener('gamepadconnected', start);
		removeEventListener('keydown', stop, true);
		removeEventListener('pointerdown', stop, true);
		removeEventListener('pointermove', moved, true);
	};
}
