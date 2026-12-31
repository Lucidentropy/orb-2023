import { FISHING } from '$lib/data/orbitalVelocity/fishing';
import { between, type Random } from '$lib/orbitalVelocity/random';
import type { LinearColor } from '$lib/types/orbitalVelocity';
import type { Stage } from './stage';

const LINE_COLOR: LinearColor = [0.7, 0.85, 1];
const THRUST_COLOR: LinearColor = [0.55, 0.8, 1];
const FISH_COLOR: LinearColor = [0.35, 1, 0.85];
const BAND_COLOR: LinearColor = [1, 0.32, 0.16];
/** The bobber's size in pixels, and the least of it there is on screen however far out the view is. */
const SIZE = 20;
const SMALLEST = 17;
/** Seconds a nibble shows, the line takes to come in, and a lost bobber takes to go out. */
const NIBBLE = 0.8;
const REEL = 0.45;
const FADE = 0.35;
/** How far a bite drags the bobber out, in pixels, and how far the line hangs to one side. */
const DRAG = 24;
const SLACK = 46;
const PIECES = 24;

interface Spot {
	x: number;
	y: number;
}

/** What something does as it has a look: ripples space, shoves the bobber, or darts past it. */
type Nibble = { at: number; how: 'ripple' | 'shove' | 'dart'; way: number };
const WAYS: Nibble['how'][] = ['ripple', 'shove', 'dart'];

interface Line {
	phase: 'flying' | 'floating' | 'reeling' | 'fading';
	/** Seconds in this phase. */
	age: number;
	/** Where the bobber set off from or is reeled in from, and where it settles. */
	from: Spot;
	to: Spot;
	/** Where it is now. */
	at: Spot;
	/** Seconds the flight takes. */
	time: number;
	nibbles: Nibble[];
	/** When it bites, in seconds of floating. */
	bites: number;
	/** Seconds there are to click once it does. */
	holds: number;
	caught: boolean;
}

const eased = (share: number) => share * share * (3 - 2 * share);
const away = (from: Spot, to: Spot) => {
	const [x, y] = [to.x - from.x, to.y - from.y];
	const far = Math.hypot(x, y);
	return far ? { x: x / far, y: y / far, far } : { x: 0, y: -1, far };
};

/**
 * A line cast from the ship: the bobber's flight, what nibbles at it, the bite, and the click that
 * catches it. It's only in this browser, like shots. Everything goes by the game's own clock.
 */
export class Fishing {
	private line: Line | null = null;

	constructor(private random: Random = Math.random) {}

	get busy(): boolean {
		return !!this.line;
	}

	/** Whether something is on the line right now. */
	get biting(): boolean {
		const { line } = this;
		return line?.phase === 'floating' && line.age >= line.bites;
	}

	/** Sends a bobber from a ship toward a place, or as far that way as the line goes. `hull` is half the ship's length. */
	cast(ship: Spot, place: Spot, hull: number, nomad = false): void {
		const { random } = this;
		const pace = nomad ? FISHING.nomad : { waits: 1, bite: 1 };
		const way = away(ship, place);
		const far = Math.max(hull + FISHING.closest, Math.min(hull + FISHING.range, way.far));
		const nibbles: Nibble[] = [];
		const [least, most] = FISHING.nibbles;
		const count = least + Math.floor(random() * (most - least + 1));
		let at = between(random, FISHING.settles) * pace.waits;
		for (let i = 0; i < count; i++) {
			const how = WAYS[Math.floor(random() * WAYS.length)];
			nibbles.push({ at, how, way: random() * Math.PI * 2 });
			at += between(random, FISHING.between) * pace.waits;
		}
		this.line = {
			phase: 'flying',
			age: 0,
			from: { x: ship.x, y: ship.y },
			to: { x: ship.x + way.x * far, y: ship.y + way.y * far },
			at: { x: ship.x, y: ship.y },
			time: Math.max(FISHING.shortest, far / FISHING.speed),
			nibbles,
			bites: at,
			holds: FISHING.bite * pace.bite,
			caught: false
		};
	}

	/** Moves everything on. Says when a fish got away, or when the ship went too far and the line snapped. */
	step(dt: number, ship: Spot, hull: number): 'missed' | 'snapped' | null {
		const { line } = this;
		if (!line) return null;
		line.age += dt;
		const { phase, age, from, to } = line;
		if (phase === 'fading') {
			if (age >= FADE) this.line = null;
			return null;
		}
		if (phase === 'reeling') {
			const share = Math.min(1, age / REEL) ** 2;
			line.at = { x: from.x + (ship.x - from.x) * share, y: from.y + (ship.y - from.y) * share };
			if (share >= 1) this.line = null;
			return null;
		}
		if (away(ship, line.at).far > hull + FISHING.snaps) {
			this.turnTo('fading');
			return 'snapped';
		}
		if (phase === 'flying') {
			const share = eased(Math.min(1, age / line.time));
			line.at = { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
			if (age >= line.time) this.turnTo('floating');
			return null;
		}
		if (age < line.bites + line.holds) return null;
		this.turnTo('fading');
		return 'missed';
	}

	/** A bobber that can be clicked, and how far something may have dragged it from there. */
	get bobber(): (Spot & { drag: number }) | null {
		const { line } = this;
		if (!line || line.phase === 'reeling' || line.phase === 'fading') return null;
		return { x: line.at.x, y: line.at.y, drag: this.biting ? DRAG : 0 };
	}

	/** Whether a place is within `reach` of a bobber that can be clicked. */
	covers(place: Spot, reach: number): boolean {
		const { bobber } = this;
		return !!bobber && away(bobber, place).far <= reach + bobber.drag;
	}

	/** Pulls the line in. True if there was a fish on it. */
	reel(): boolean {
		const { line, biting } = this;
		if (!line) return false;
		line.from = line.at;
		line.caught = biting;
		this.turnTo('reeling');
		return biting;
	}

	clear(): void {
		this.line = null;
	}

	private turnTo(phase: Line['phase']): void {
		if (!this.line) return;
		this.line.phase = phase;
		this.line.age = 0;
	}

	/** Adds the line and the bobber to a stage whose system origin is at (`cx`, `cy`), seen at a zoom of `near`. */
	draw(stage: Stage, cx: number, cy: number, ship: Spot, near: number, calm: boolean): void {
		const { line, biting } = this;
		if (!line) return;
		const { lights, shotModels } = stage;
		const { phase, age } = line;
		const size = Math.max(SIZE, SMALLEST / near);
		const thin = 1 / near;
		const out = away(ship, line.at);
		let [x, y] = [cx + line.at.x, cy + line.at.y];
		let heading = Math.atan2(out.x, -out.y);
		let slack = SLACK * Math.min(1, out.far / FISHING.range);
		let lamp = Math.sin(age * 4) > 0.6 ? 1 : 0.15;
		const strength = phase === 'fading' ? 1 - age / FADE : 1;

		if (phase === 'flying') {
			const share = age / line.time;
			const burn = Math.abs(share - 0.5) * 2;
			const back = share < 0.5 ? 1 : -1;
			const start = size * 0.3 * back;
			const end = start + size * 1.5 * burn * back;
			lights.add(
				'tongue',
				x - out.x * start,
				y - out.y * start,
				x - out.x * end,
				y - out.y * end,
				size * 0.13,
				THRUST_COLOR,
				0.9
			);
			slack *= 1 - share * 0.5;
		} else if (phase === 'floating') {
			if (!calm) {
				slack *= 0.8 + 0.2 * Math.sin(age * 0.9);
				heading += Math.sin(age * 0.8) * 0.12;
			}
			for (const { at, how, way } of line.nibbles) {
				const share = (age - at) / NIBBLE;
				if (share < 0 || share >= 1) continue;
				const [wx, wy] = [Math.cos(way), Math.sin(way)];
				if (how === 'ripple')
					for (const late of [0, 0.25]) {
						const spread = Math.max(0, share - late) / (1 - late);
						if (spread)
							lights.ring(x, y, size * (0.5 + spread * 1.5), FISH_COLOR, (1 - spread) * 0.45);
					}
				else if (how === 'dart') {
					const along = (share * 2 - 1) * size * 2.6;
					const [px, py] = [x + wx * along - wy * size * 0.7, y + wy * along + wx * size * 0.7];
					const seen = Math.sin(share * Math.PI);
					const tail = size * 1.1;
					lights.add(
						'tongue',
						px,
						py,
						px - wx * tail,
						py - wy * tail,
						size * 0.12,
						FISH_COLOR,
						seen * 0.6
					);
				}
				if (how !== 'ripple') {
					const push = Math.sin(share * Math.PI) * size * (how === 'shove' ? 0.28 : 0.1);
					const shake = calm ? 1 : Math.cos(share * 26);
					x += wx * push * shake;
					y += wy * push * shake;
				}
			}
			if (biting) {
				const held = age - line.bites;
				const jerk = calm ? 0 : Math.cos(held * 24) * 7 * Math.exp(-held * 1.6);
				const pull = DRAG * (1 - Math.exp(-held * 12)) + jerk;
				x += out.x * pull;
				y += out.y * pull;
				slack = 0;
				lamp = 1;
				for (const late of [0, 0.3, 0.6]) {
					const spread = (held - late) / 0.65;
					if (spread > 0 && spread < 1)
						lights.ring(x, y, size * (0.5 + spread * 2.6), FISH_COLOR, (1 - spread) * 0.9);
				}
				lights.glow(x, y, size * 1.7, FISH_COLOR, 0.7);
			}
		} else if (phase === 'reeling') {
			slack = 0;
			if (line.caught) lights.glow(x, y, size * 1.5, FISH_COLOR, 0.8);
		}

		this.addString(stage, cx + ship.x, cy + ship.y, x, y, size * 0.28, slack, {
			half: thin * (biting ? 0.9 : 0.6),
			strength: strength * (biting ? 0.95 : 0.55),
			solid: phase !== 'fading'
		});
		if (phase === 'fading') {
			lights.glow(x, y, size * (0.6 + age), LINE_COLOR, strength * 0.6);
			return;
		}
		const pose = { heading, age: calm ? 0 : age, seed: 0.1, lamp, motor: 0 };
		shotModels.add('sputnik', x, y, { length: size, width: size }, BAND_COLOR, pose);
		if (lamp === 1) lights.glow(x, y, size * 0.45, BAND_COLOR, 0.35);
	}

	/**
	 * The line from the ship to the edge of the bobber, hanging `slack` pixels to one side. Its pieces
	 * overlap, so it's `solid`, or they would show as beads.
	 */
	private addString(
		{ lights }: Stage,
		x0: number,
		y0: number,
		x1: number,
		y1: number,
		edge: number,
		slack: number,
		{ half, strength, solid }: { half: number; strength: number; solid: boolean }
	): void {
		const way = away({ x: x0, y: y0 }, { x: x1, y: y1 });
		if (way.far <= edge) return;
		const long = way.far - edge;
		let [px, py] = [x0, y0];
		const pieces = slack ? PIECES : 1;
		for (let i = 1; i <= pieces; i++) {
			const share = i / pieces;
			const hang = slack * 4 * share * (1 - share);
			const x = x0 + way.x * long * share - way.y * hang;
			const y = y0 + way.y * long * share + way.x * hang;
			lights.add('line', px, py, x, y, half, LINE_COLOR, strength, solid);
			[px, py] = [x, y];
		}
	}
}
