import { afterPaint } from '$lib/client/afterPaint';
import { PERILS } from '$lib/data/orbitalVelocity/dissonant';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import type {
	Asteroid,
	AsteroidField,
	LinearColor,
	ShipState,
	StarSystem
} from '$lib/types/orbitalVelocity';
import type { ChaseCamera } from './chaseCamera';
import { chance } from './garble';
import { AsteroidRenderer } from './asteroidRenderer';
import type { Lights } from './lights';
import { sightIn, type Peril, type Rock } from './perils';
import type { Stage } from './stage';

const SNOW: LinearColor = [0.62, 0.66, 0.8];
const BOLT: LinearColor = [0.7, 0.75, 1];
const WATER: LinearColor = [0.1, 0.62, 0.7];
const ANGER: LinearColor = [1, 0.12, 0.08];
const FIRE: LinearColor = [1, 0.36, 0.06];
const PULSE: LinearColor = [1, 0.3, 0.68];
const CRACK: LinearColor = [1, 0.8, 0.3];
const FLARE: LinearColor = [0.62, 1, 0.45];
const DARK: LinearColor = [0, 0, 0];

/** How many times a second flickering things change, and with reduced motion. */
const FLICKER = { usual: 14, calm: 1.5 };
const FLAKES = { usual: 520, calm: 220 };
const ROCK_SHAPES = 8;

const LIGHT = { global: true, color: [1, 1, 1] as LinearColor, strength: 0, angle: 0 };
const FIELD = {
	seed: 4,
	counts: { huge: 0, large: 1, medium: 0, small: 0 },
	materials: { carbon: 1 },
	placed: []
} as unknown as AsteroidField;

/** A line that goes from side to side around the way between two places, the same for the same `seed`. */
export function jagged(
	[x0, y0, x1, y1]: [number, number, number, number],
	parts: number,
	sway: number,
	seed: number
): [number, number][] {
	const [dx, dy] = [x1 - x0, y1 - y0];
	const long = Math.hypot(dx, dy) || 1;
	return Array.from({ length: parts + 1 }, (_, i) => {
		const off = i && i < parts ? (chance(i, seed) - 0.5) * 2 * sway : 0;
		const along = i / parts;
		return [x0 + dx * along - (dy / long) * off, y0 + dy * along + (dx / long) * off];
	});
}

export function trace(
	lights: Lights,
	points: [number, number][],
	half: (share: number) => number,
	color: LinearColor,
	strength: number,
	solid = false
): void {
	for (let i = 1; i < points.length; i++) {
		const [[ax, ay], [bx, by]] = [points[i - 1], points[i]];
		const wide = half((i - 0.5) / (points.length - 1));
		if (wide <= 0) continue;
		if (solid) {
			lights.add('line', ax, ay, bx, by, wide, color, strength, true);
			continue;
		}
		// The soft ends of two parts add up to about as much light as the middle of one.
		const [dx, dy] = [bx - ax, by - ay];
		const inset = Math.min(0.45, (wide * 0.39) / (Math.hypot(dx, dy) || 1));
		const [ox, oy] = [dx * inset, dy * inset];
		lights.add('soft', ax + ox, ay + oy, bx - ox, by - oy, wide, color, strength);
	}
}

/** The part of a circle around (`x`, `y`) that passes a place, `reach` to either side. */
function arcBy(
	{ x, y }: { x: number; y: number },
	radius: number,
	at: { x: number; y: number },
	reach: number
): [number, number][] {
	const middle = Math.atan2(at.y - y, at.x - x);
	const wide = Math.min(Math.PI, reach / radius);
	return Array.from({ length: 41 }, (_, i) => {
		const angle = middle + (i / 20 - 1) * wide;
		return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
	});
}

/** How the dangers of dissonant space look. */
export class PerilLooks {
	private boulders: AsteroidRenderer | null = null;
	private shade: StarSystem | null = null;

	constructor(private stage: Stage) {}

	/** Gets the rocks ready that drift through the Void in a system. */
	prepare(system: StarSystem): void {
		if (this.boulders) return;
		this.shade = { ...system, objects: [], asteroids: FIELD, light: { ...LIGHT } };
		this.boulders = new AsteroidRenderer(this.stage, this.shade);
		this.boulders.start(afterPaint).catch((err) => {
			if (!this.stage.lost) console.error('[orbital-velocity] dark rocks failed:', err);
		});
	}

	/** Draws the rocks, each lit by nothing but the ship's lights. */
	drawRocks(
		rocks: Rock[],
		me: ShipState,
		length: number,
		[x, y, w, h]: [number, number, number, number],
		camera?: ChaseCamera
	): void {
		const { boulders, shade } = this;
		if (!boulders || !shade) return;
		const sight = sightIn(length);
		for (const { x: at, y: down, radius, seed } of rocks) {
			const [dx, dy] = [me.x - at, me.y - down];
			const near = Math.max(0, Math.min(1, (1.15 * sight - Math.hypot(dx, dy)) / (0.6 * sight)));
			Object.assign(shade.light, { angle: Math.atan2(dx, -dy), strength: near * 0.55 });
			const rock: Asteroid = {
				x: at,
				y: down,
				radius,
				shape: Math.floor(seed * ROCK_SHAPES),
				axis: [Math.cos(seed * 6), Math.sin(seed * 6), 0],
				spin: 0.3,
				phase: seed * 6,
				color: [0.11, 0.11, 0.13],
				material: 'carbon'
			};
			boulders.replace([rock]);
			boulders.draw(x, y, w, h, false, camera);
		}
	}

	/** Draws what goes under the ship, with the system's middle at 0, 0. */
	drawUnder(peril: Peril, me: ShipState, copy: ShipState | null, calm: boolean): void {
		const { lights } = this.stage;
		if (peril.kind === 'whirlpool') this.whirlpool(peril, calm);
		if (peril.kind === 'crack') this.crack(peril, calm);
		if (peril.kind === 'flare') this.flare(peril, me, calm);
		if (peril.kind === 'copy' && copy) {
			const wakes = Math.min(1, peril.age / PERILS.copy.warning);
			const reach = Math.max(60, SHIPS[copy.shipClass].stats.length * 1.4);
			lights.glow(copy.x, copy.y, reach, ANGER, wakes);
		}
		lights.draw();
	}

	/**
	 * Draws what goes over the ship. `burning` is how close the hull is to burning, and `fine` the size
	 * of a pixel on screen.
	 */
	drawOver(
		peril: Peril | null,
		me: ShipState,
		length: number,
		burning: number,
		{ seconds, fine, calm }: { seconds: number; fine: number; calm: boolean }
	): void {
		const tick = Math.floor(seconds * (calm ? FLICKER.calm : FLICKER.usual));
		if (burning > 0) this.flames(me, length, burning, tick, calm);
		if (peril?.kind === 'lightning') this.lightning(peril, tick, fine, calm);
		if (peril?.kind === 'pulse') this.pulse(peril, me, length, calm);
		this.stage.lights.draw();
	}

	private flames(me: ShipState, length: number, burning: number, tick: number, calm: boolean) {
		const { lights } = this.stage;
		for (let i = 0; i < 9; i++) {
			const flicker = calm ? 0.7 : 0.4 + chance(tick, i) * 0.6;
			const along = (chance(i, 3) - 0.5) * 0.75 * length;
			const across = (chance(i, 5) - 0.5) * 0.3 * length;
			const [s, c] = [Math.sin(me.angle), Math.cos(me.angle)];
			const [x, y] = [me.x + s * along + c * across, me.y - c * along + s * across];
			const size = length * (0.12 + chance(i, 7) * 0.14) + 4;
			lights.glow(x, y, size, FIRE, flicker * Math.min(1, burning) * 0.75);
		}
	}

	private lightning(
		{ age, x, y, radius, seed }: Peril,
		tick: number,
		fine: number,
		calm: boolean
	): void {
		const { lights } = this.stage;
		const { warning, lasts } = PERILS.lightning;
		const near = Math.min(1, age / warning);
		const left = age > warning ? 1 - (age - warning) / lasts : 1;
		const flakes = (calm ? FLAKES.calm : FLAKES.usual) * (0.25 + 0.75 * near) * left;
		for (let i = 0; i < flakes; i++) {
			const away = Math.sqrt(chance(tick, i)) * radius;
			const turn = chance(i, tick) * Math.PI * 2;
			const [fx, fy] = [x + Math.cos(turn) * away, y + Math.sin(turn) * away];
			const size = (1 + chance(tick + i, 9) * 6) * fine;
			lights.add('line', fx, fy, fx + size, fy, 0.8 * fine, SNOW, 0.35 + 0.5 * near);
		}
		lights.ring(x, y, radius / 0.86, SNOW, (0.08 + 0.22 * near) * left);
		if (age < warning) return;
		if (!calm) lights.glow(x, y, radius * 1.5, BOLT, left * 0.7);
		for (let i = 0; i < (calm ? 1 : 4); i++) {
			const own = Math.floor(seed * 1000) + i + (calm ? 0 : tick * 7);
			const from = chance(own, 1) * Math.PI * 2;
			const [cos, sin] = [Math.cos(from), Math.sin(from)];
			const points = jagged(
				[
					x + cos * radius * 2.4,
					y + sin * radius * 2.4,
					x - cos * radius * 0.4,
					y - sin * radius * 0.4
				],
				13,
				radius * 0.17,
				own
			);
			trace(lights, points, () => 9 * fine, BOLT, left * 0.45);
			trace(lights, points, () => 2.4 * fine, [1, 1, 1], left);
		}
	}

	private whirlpool({ age, x, y, radius, reach, seed }: Peril, calm: boolean): void {
		const { lights } = this.stage;
		const { warning, lasts } = PERILS.whirlpool;
		const left = Math.min(1, warning + lasts - age);
		const open = Math.min(1, age / warning) * Math.max(0, left);
		const turn = seed * 6 + age * (calm ? 0.35 : 1.6);
		const outer = Math.max(reach, radius * 2.5);
		for (let arm = 0; arm < 5; arm++) {
			const points = Array.from({ length: 19 }, (_, i): [number, number] => {
				const far = radius + (outer - radius) * (i / 18) ** 1.4;
				const angle = turn + (arm / 5) * Math.PI * 2 - Math.log(far / radius) * 2.1;
				return [x + Math.cos(angle) * far, y + Math.sin(angle) * far];
			});
			trace(lights, points, (share) => 3 + 13 * (1 - share), WATER, open * 0.4);
		}
		lights.add('line', x, y, x, y, radius * open, DARK, 0.9, true);
		lights.ring(x, y, (radius * open) / 0.86, WATER, 0.8 * open);
	}

	private crack({ age, x, y, radius, angle, seed }: Peril, calm: boolean): void {
		const { lights } = this.stage;
		const { warning, lasts, length } = PERILS.crack;
		const [dx, dy] = [(-Math.sin(angle) * length) / 2, (Math.cos(angle) * length) / 2];
		const own = Math.floor(seed * 1000);
		const points = jagged([x - dx, y - dy, x + dx, y + dy], 34, radius * 0.45, own);
		const near = Math.min(1, age / warning);
		const narrow = (share: number) => Math.sin(share * Math.PI) ** 0.5;
		const open = Math.max(0, Math.min(1, (age - warning) / 0.12, (warning + lasts - age) / 0.3));
		if (age < warning) {
			const beat = calm ? 1 : 0.8 + 0.2 * Math.sin(age * age * 5);
			trace(lights, points, (share) => narrow(share) * (6 + 16 * near), CRACK, near * 0.35 * beat);
			trace(
				lights,
				points,
				(share) => narrow(share) * (1.2 + near * 1.6),
				CRACK,
				0.35 + near * 0.6
			);
			return;
		}
		trace(lights, points, (share) => narrow(share) * radius * 2 * open, CRACK, calm ? 0.5 : 0.85);
		trace(lights, points, (share) => narrow(share) * radius * 0.85 * open, DARK, 1, true);
	}

	private flare({ age, x, y, radius, reach }: Peril, me: ShipState, calm: boolean): void {
		const { lights } = this.stage;
		const { warning, lasts } = PERILS.flare;
		const near = Math.min(1, age / warning);
		const star = { x, y };
		const left = age > warning ? Math.max(0, 1 - (age - warning) / lasts) : 1;
		lights.glow(x, y, radius * (1.4 + near * 0.8), FLARE, near * (calm ? 0.3 : 0.6) * left);
		trace(lights, arcBy(star, reach, me, 1600), () => 4, FLARE, (0.15 + 0.5 * near) * left);
		if (age < warning) {
			const comes = radius + (reach - radius) * near ** 3;
			trace(lights, arcBy(star, comes, me, 1600), () => 16, FLARE, 0.2 * near);
			return;
		}
		if (!calm) lights.glow(x, y, reach * 1.35, FLARE, left * left * 0.55);
		trace(lights, arcBy(star, reach, me, 1600), () => 60, FLARE, left * (calm ? 0.3 : 0.7));
	}

	private pulse({ age }: Peril, me: ShipState, length: number, calm: boolean): void {
		const { lights } = this.stage;
		const { warning, lasts } = PERILS.pulse;
		const least = Math.max(30, length * 0.6);
		const near = Math.min(1, age / warning);
		const left = age > warning ? 1 - (age - warning) / lasts : 1;
		const radius =
			age < warning ? least + 900 * (1 - near) ** 1.5 : least + (calm ? 60 : 500) * (1 - left);
		lights.ring(me.x, me.y, radius / 0.86, PULSE, near * near * (calm ? 0.3 : 0.6) * left);
	}
}
