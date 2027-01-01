import { PAD_CHOICES, buttonFor } from '$lib/data/orbitalVelocity/padBindings';
import type { PadBindings } from '$lib/types/orbitalVelocity';
import type { PadButton, PadState, Stick } from './gamepad.svelte';

/**
 * `talk` is a hail, where the pilot goes on flying while the D-pad picks what to say. `off` is while
 * nothing can be pressed.
 */
export type PadMode = 'fly' | 'talk' | 'radial' | 'menu' | 'off';
export type Direction = 'up' | 'down' | 'left' | 'right';

/** What a press does in flight. */
export type PadAction =
	| 'use'
	| 'hail'
	| 'next'
	| 'list'
	| 'radial'
	| 'map'
	| 'jump'
	| 'ping'
	| 'hostile'
	| 'menu';

type FlightKey = 'left' | 'right' | 'thrust' | 'reverse' | 'fire' | 'boost';

export interface PadRadial {
	aim: (x: number, y: number) => void;
	/** Y is let go, which uses what's pointed at after a longer press. */
	letGo: () => void;
	choose: () => void;
	goBack: () => void;
}

export interface PadMenu {
	move: (direction: Direction) => void;
	choose: () => void;
	/** Opens the right-click menu of what has the focus. */
	more: () => void;
	back: () => void;
	tab: (step: 1 | -1) => void;
	/** `zoom` is 1, 0 or -1, for a map. */
	scroll: (x: number, y: number, zoom: number, seconds: number) => void;
	/** Called every frame, to give something the focus if nothing has it. */
	settle: (now: number) => void;
	map: () => void;
	menu: () => void;
}

export interface PadGame {
	mode: () => PadMode;
	/** Changes whenever something else is in front, so a press meant for one doesn't reach the next. */
	front: () => string;
	keys: Record<FlightKey, boolean>;
	/** The buttons the player moved, which only count in flight. */
	bindings: () => PadBindings;
	/** Without sticks the D-pad flies the ship, and RB is held for what else it does. */
	sticks: () => boolean;
	/** Where the left stick or D-pad points in flight, or null. With `go` the ship flies there too. */
	steer: (stick: Stick | null, go: boolean) => void;
	/** Whether the D-pad works like the arrow keys, instead of the ship going where it points. */
	likeKeys: () => boolean;
	slot: (slot: number, down: boolean) => void;
	act: (action: PadAction) => void;
	/** Zooms in, or out below 0. A stick all the way up adds up to 1 in a second. */
	zoom: (amount: number) => void;
	radial: () => PadRadial | undefined;
	menu: PadMenu;
}

type Flight = [key: FlightKey, button: PadButton][];
const FLIGHT: Flight = [
	['thrust', 'lt'],
	['reverse', 'lb'],
	['fire', 'rt'],
	['boost', 'rb']
];
const TRIGGERS: Flight = [
	['reverse', 'lt'],
	['fire', 'rt']
];
const BRAKE: Flight = [['reverse', 'rb']];
const FLIGHT_BY_DPAD: Flight = [
	['left', 'left'],
	['right', 'right'],
	['thrust', 'up'],
	['reverse', 'down']
];
const FLIGHT_BUTTONS = FLIGHT.map(([, button]) => button);
/** The D-pad, clockwise from the top. */
const SLOTS: PadButton[] = ['up', 'right', 'down', 'left'];
const DIRECTIONS: Direction[] = ['up', 'down', 'left', 'right'];
/** The buttons that do something else during a hail. */
const TALK: PadButton[] = ['a', 'b', ...DIRECTIONS];
/** The buttons that do something else with RB held, on a controller without sticks. */
const WITH_RB: PadButton[] = ['a', 'b', 'x', 'y', 'lb', ...DIRECTIONS];

/** Milliseconds a button is held before it does the other thing it can do. */
const HOLD_MS = 400;
/** Milliseconds a direction is held before it repeats, and between repeats. */
const REPEAT_AFTER = 400;
const REPEAT_MS = 110;
/** How far a stick goes before it moves through a menu, or points at something in the ring. */
const PUSH = 0.5;

/** Turns what the controller is doing into flying, and into moving through whatever is in front. */
export class PadDriver {
	private before: ReadonlySet<PadButton> = new Set();
	/** Held since something else was in front, so they do nothing until they're let go. */
	private stale = new Set<PadButton>();
	/** The left stick was used for something else, and has to get back to the middle first. */
	private stickStale = false;
	private mode: PadMode = 'off';
	private front = '';
	private flown = new Set<FlightKey>();
	private slots = new Set<number>();
	private holding: { button: PadButton; since: number } | null = null;
	private going: { direction: Direction; next: number } | null = null;
	private last = 0;

	constructor(private game: PadGame) {}

	step(given: PadState, now: number): void {
		const { game } = this;
		const state = game.mode() === 'menu' ? given : moved(given, game.bindings());
		const { left, right } = state;
		const seconds = Math.min(0.1, (now - this.last) / 1000);
		this.last = now;
		this.notice(state);
		for (const button of [...this.stale]) if (!state.down.has(button)) this.stale.delete(button);
		if (!left.x && !left.y) this.stickStale = false;

		const { mode } = this;
		const down = new Set([...state.down].filter((button) => !this.stale.has(button)));
		const pressed = (button: PadButton) => down.has(button) && !this.before.has(button);
		const steering = mode === 'fly' || mode === 'talk';

		this.pull(down, steering || mode === 'radial');
		this.fireSlots(down, pressed);
		const pushed = steering && !this.stickStale && (left.x || left.y) ? left : null;
		const flown = !pushed && this.byDpad(down) && !game.likeKeys() ? dpadOf(down) : null;
		game.steer(pushed ?? flown, !!flown);
		if (steering) {
			if (right.y) game.zoom(-right.y * seconds);
			const nearer = this.withRb(down) ? Number(down.has('y')) - Number(down.has('a')) : 0;
			if (nearer && mode === 'fly') game.zoom(nearer * seconds);
			this.fly(pressed, down, now);
		} else this.holding = null;

		if (mode === 'radial') this.ring(state, pressed);
		if (mode === 'menu' || mode === 'talk') {
			const pushed = mode === 'menu' && !this.stickStale ? pushOf(left) : null;
			this.navigate(DIRECTIONS.find((one) => down.has(one)) ?? pushed, now);
			game.menu.settle(now);
			if (pressed('a')) game.menu.choose();
			else if (pressed('b')) game.menu.back();
		} else this.going = null;
		if (mode === 'menu') {
			const zoom = Number(down.has('rt')) - Number(down.has('lt'));
			if (right.x || right.y || zoom) game.menu.scroll(right.x, right.y, zoom, seconds);
			if (pressed('x')) game.menu.more();
			else if (pressed('lb')) game.menu.tab(-1);
			else if (pressed('rb')) game.menu.tab(1);
			else if (pressed('view')) game.menu.map();
			else if (pressed('menu')) game.menu.menu();
		}
		this.before = state.down;
	}

	/** Sets aside what's held down when something else comes to the front. */
	private notice({ down }: PadState) {
		const [mode, front] = [this.game.mode(), this.game.front()];
		if (mode === this.mode && front === this.front) return;
		const was = this.mode;
		[this.mode, this.front] = [mode, front];
		// Y is still down when it opens the ring, and letting go of it picks something there.
		if (mode === 'radial' && was === 'fly') return;
		const inFlight = [was, mode].every((one) => one === 'fly' || one === 'talk');
		if (!inFlight) this.stickStale = true;
		const kept = inFlight || (was === 'radial' && mode === 'fly') ? FLIGHT_BUTTONS : [];
		for (const button of down)
			if (!kept.includes(button) && (!inFlight || TALK.includes(button))) this.stale.add(button);
	}

	/** Set again every frame, as the game lets go of its keys whenever a window takes the focus. */
	private pull(down: ReadonlySet<PadButton>, flying: boolean) {
		const held = new Set<FlightKey>();
		if (flying) for (const [key, button] of this.flight(down)) if (down.has(button)) held.add(key);
		for (const key of held) this.game.keys[key] = true;
		for (const key of this.flown) if (!held.has(key)) this.game.keys[key] = false;
		this.flown = held;
	}

	private withRb = (down: ReadonlySet<PadButton>) => !this.game.sticks() && down.has('rb');

	private byDpad = (down: ReadonlySet<PadButton>) =>
		this.mode === 'fly' && !this.game.sticks() && !this.withRb(down);

	private flight(down: ReadonlySet<PadButton>): Flight {
		if (this.game.sticks()) return FLIGHT;
		if (this.withRb(down)) {
			// Alone it brakes, but not while it's held for something else.
			const alone = !WITH_RB.some((button) => down.has(button));
			return [...TRIGGERS, ['boost', 'lb'], ...(alone ? BRAKE : [])];
		}
		const dpad = this.byDpad(down) && this.game.likeKeys() ? FLIGHT_BY_DPAD : [];
		return [...TRIGGERS, ['fire', 'lb'], ...dpad];
	}

	private fireSlots(down: ReadonlySet<PadButton>, pressed: (button: PadButton) => boolean) {
		const flying = this.mode === 'fly' && (this.game.sticks() || this.withRb(down));
		for (const [slot, button] of SLOTS.entries()) {
			if (flying && pressed(button)) {
				this.slots.add(slot);
				this.game.slot(slot, true);
			} else if (!(flying && down.has(button)) && this.slots.delete(slot))
				this.game.slot(slot, false);
		}
	}

	private fly(pressed: (button: PadButton) => boolean, down: ReadonlySet<PadButton>, now: number) {
		const { game, holding } = this;
		if (holding) {
			const [tap, hold]: PadAction[] = holding.button === 'x' ? ['next', 'list'] : ['map', 'jump'];
			const held = down.has(holding.button);
			if (held && now - holding.since < HOLD_MS) return;
			this.holding = null;
			if (held) this.stale.add(holding.button);
			return game.act(held ? hold : tap);
		}
		if (this.withRb(down) && (['a', 'b', 'x', 'y'] as const).some((one) => down.has(one))) {
			if (pressed('x')) game.act('hostile');
			else if (pressed('b') && this.mode === 'fly') game.act('ping');
			return;
		}
		const either = (['x', 'view'] as const).find(pressed);
		if (either) this.holding = { button: either, since: now };
		else if (pressed('l3')) game.act('ping');
		else if (pressed('r3')) game.act('hostile');
		else if (pressed('menu')) game.act('menu');
		else if (this.mode === 'talk') return;
		else if (pressed('y')) game.act('radial');
		else if (pressed('a')) game.act('use');
		else if (pressed('b')) game.act('hail');
	}

	private ring({ left, right, down }: PadState, pressed: (button: PadButton) => boolean) {
		const ring = this.game.radial();
		if (!ring) return;
		const stick = Math.hypot(left.x, left.y) >= PUSH ? left : right;
		// A stick that's let go of leaves what it pointed at lit, for A or for letting go of Y.
		const dpad = dpadOf(down);
		if (Math.hypot(stick.x, stick.y) >= PUSH) ring.aim(stick.x, stick.y);
		else if (dpad) ring.aim(dpad.x, dpad.y);
		if (pressed('a')) ring.choose();
		else if (pressed('b')) ring.goBack();
		else if (this.before.has('y') && !down.has('y')) ring.letGo();
	}

	private navigate(direction: Direction | null, now: number) {
		if (!direction) this.going = null;
		else if (this.going?.direction !== direction) {
			this.going = { direction, next: now + REPEAT_AFTER };
			this.game.menu.move(direction);
		} else if (now >= this.going.next) {
			this.going.next = now + REPEAT_MS;
			this.game.menu.move(direction);
		}
	}
}

/** Every button as the one whose place it has taken. */
function moved(state: PadState, bindings: PadBindings): PadState {
	const down = new Set<PadButton>(DIRECTIONS.filter((one) => state.down.has(one)));
	for (const job of PAD_CHOICES) if (state.down.has(buttonFor(bindings, job))) down.add(job);
	return { ...state, down };
}

function dpadOf(down: ReadonlySet<PadButton>): Stick | null {
	const x = Number(down.has('right')) - Number(down.has('left'));
	const y = Number(down.has('down')) - Number(down.has('up'));
	return x || y ? { x, y } : null;
}

function pushOf({ x, y }: Stick): Direction | null {
	if (Math.max(Math.abs(x), Math.abs(y)) < PUSH) return null;
	if (Math.abs(x) > Math.abs(y)) return x > 0 ? 'right' : 'left';
	return y > 0 ? 'down' : 'up';
}
