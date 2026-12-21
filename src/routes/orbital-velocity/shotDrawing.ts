import { MUZZLES } from '$lib/data/orbitalVelocity/weaponEffects';
import type { LinearColor, Weapon } from '$lib/types/orbitalVelocity';
import type { Lights } from './lights';

const WHITE: LinearColor = [1, 1, 1];
const STEEL: LinearColor = [0.55, 0.55, 0.6];
const FIRE: LinearColor = [1, 0.62, 0.25];

/** A color as it shows on screen, which is what lights are given. */
export const shownAs = (color: LinearColor) =>
	color.map((part) => part ** (1 / 2.2)) as LinearColor;

/** A shot on its way, as far as drawing it goes. */
export interface DrawnShot {
	weapon: Weapon;
	x: number;
	y: number;
	/** Where it was fired from. */
	x0: number;
	y0: number;
	angle: number;
	/** How far its weaving has it turned from that, for missiles that weave. */
	sway: number;
	/** Seconds since it was fired, and until it's gone. */
	age: number;
	left: number;
	/** 0 to 1, its own for every shot, so that no two flicker alike. */
	seed: number;
}

export interface DrawnBeam {
	weapon: Weapon;
	x0: number;
	y0: number;
	x1: number;
	y1: number;
	left: number;
	/** Whether it ends on something, rather than running out. */
	struck: boolean;
}

export interface DrawnBoom {
	weapon: Weapon;
	x: number;
	y: number;
	/** How far it reaches, in pixels. */
	blast: number;
	left: number;
	/** Seconds it lasts in all. */
	seconds: number;
}

/** Seconds that a beam takes to fade. Until then it's at its full strength, so firing on looks steady. */
const BEAM_FADE = 0.04;

/** Rockets, missiles and torpedoes: a body, and the flame of its motor behind it. */
function drawMotor(lights: Lights, x0: number, y0: number, shot: DrawnShot): void {
	const { weapon, age } = shot;
	const { length, width, color, shot: look } = weapon;
	const angle = shot.angle + shot.sway;
	const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
	const [bx, by] = [x0 - sin * length, y0 + cos * length];
	const heavy = look === 'torpedo';
	const flame = length * (heavy ? 0.7 + Math.random() * 0.15 : 1.4 + Math.random() * 0.5);
	const [fx, fy] = [bx - sin * flame, by + cos * flame];
	const tint = shownAs(color);
	lights.add('line', x0, y0, bx, by, width / 2, STEEL, 0.9);
	lights.add('tongue', bx, by, fx, fy, width * 0.8, tint, 1);
	lights.add('tongue', bx, by, (bx + fx) / 2, (by + fy) / 2, width * 0.4, WHITE, 0.8);
	lights.glow(bx, by, width * 3, tint, 0.5);
	if (!heavy) return;
	// A slow blink on the nose, so it can be followed on its way.
	const blink = 0.5 + 0.5 * Math.sin(age * 5);
	lights.add('soft', x0, y0, bx, by, width * 0.35, [0.8, 0.8, 0.85], 0.5);
	lights.glow(x0, y0, width * 2.2, tint, 0.25 + 0.55 * blink);
}

/** Adds one shot, where the middle of the system is at (`cx`, `cy`). */
export function drawShot(lights: Lights, cx: number, cy: number, shot: DrawnShot): void {
	const { weapon, age, left, seed } = shot;
	const { length, width, color, shot: look } = weapon;
	const tint = shownAs(color);
	const [x0, y0] = [cx + shot.x, cy + shot.y];
	const [sin, cos] = [Math.sin(shot.angle), Math.cos(shot.angle)];
	// It comes out of the barrel bit by bit, and fades as it runs out.
	const shown = Math.min(length, age * Math.max(weapon.speed, 200));
	const fade = Math.min(1, left / 0.12);
	const [x1, y1] = [x0 - sin * shown, y0 + cos * shown];
	switch (look) {
		case 'rocket':
		case 'missile':
		case 'torpedo':
			return drawMotor(lights, x0, y0, shot);
		case 'bomb': {
			const pulse = 0.6 + 0.4 * Math.sin(age * 12);
			lights.glow(x0, y0, width * 1.6, tint, pulse);
			lights.glow(x0, y0, width * 0.5, WHITE, 0.9);
			return;
		}
		case 'mine': {
			// Dim most of the time, with a sharp blink once a second.
			const blink = Math.max(0, Math.sin(age * Math.PI * 2 + seed * 6)) ** 12;
			lights.glow(x0, y0, width * 0.7, STEEL, 0.7);
			lights.glow(x0, y0, width * (1 + blink * 2.4), tint, 0.25 + blink);
			lights.glow(x0, y0, width * 0.4, WHITE, blink);
			return;
		}
		case 'pulse':
			lights.add('soft', x0, y0, x1, y1, width * 7, tint, 0.25 * fade);
			lights.add('soft', x0, y0, x1, y1, width * 2.6, tint, fade);
			lights.add('soft', x0, y0, x1, y1, width * 1.2, WHITE, fade);
			lights.glow(x0, y0, width * 3.2, tint, 0.55 * fade);
			return;
		case 'slug': {
			// A hot round, and the streak the eye keeps of where it was.
			const [tx, ty] = [x0 - sin * shown * 3, y0 + cos * shown * 3];
			lights.add('soft', x0, y0, tx, ty, width * 1.4, tint, 0.2 * fade);
			lights.add('soft', x0, y0, x1, y1, width * 2.4, tint, 0.9 * fade);
			lights.add('soft', x0, y0, x1, y1, width * 0.9, WHITE, fade);
			return;
		}
		case 'flak':
			lights.add('line', x0, y0, x1, y1, width / 2, STEEL, 0.8 * fade);
			lights.glow(x0, y0, width * 1.6, tint, 0.35 * fade);
			return;
		case 'shell': {
			// The shell itself is dark. What shows is the tracer burning in its base.
			const [tx, ty] = [x1 - sin * length * 2.2, y1 + cos * length * 2.2];
			lights.add('line', x0, y0, x1, y1, width / 2, STEEL, 0.85);
			lights.add('tongue', x1, y1, tx, ty, width * 0.7, tint, 0.9 * fade);
			lights.glow(x1, y1, width * 2.6, tint, 0.5 * fade);
			lights.glow(x1, y1, width * 0.8, WHITE, 0.8 * fade);
			return;
		}
		case 'rail': {
			// Too fast to see: a line of light all the way back to the gun, which fades behind it.
			const [ox, oy] = [cx + shot.x0, cy + shot.y0];
			const share = Math.max(0, left / weapon.life);
			lights.add('soft', ox, oy, x0, y0, width * 5, tint, 0.14 * share);
			lights.add('soft', ox, oy, x0, y0, width * 1.3, tint, 0.55 * share);
			lights.add('soft', x0, y0, x1, y1, width * 3.2, tint, fade);
			lights.add('soft', x0, y0, x1, y1, width, WHITE, fade);
			lights.glow(x0, y0, width * 5, tint, 0.5 * fade);
			return;
		}
		case 'plasma': {
			// A ball that boils as it goes, with a short tail.
			const boil = 0.85 + 0.15 * Math.sin(age * 34 + seed * 20);
			const [tx, ty] = [x0 - sin * width * 5, y0 + cos * width * 5];
			lights.add('tongue', x0, y0, tx, ty, width * 0.9, tint, 0.6 * fade);
			lights.glow(x0, y0, width * 2.6 * boil, tint, 0.9 * fade);
			lights.glow(x0, y0, width * 5, tint, 0.18 * fade);
			lights.glow(x0, y0, width * 1.1 * boil, WHITE, 0.85 * fade);
			return;
		}
		case 'ion': {
			lights.glow(x0, y0, width * 2.2, tint, 0.8 * fade);
			lights.glow(x0, y0, width * 0.8, WHITE, 0.9 * fade);
			// Arcs that jump out of it, new ones every frame.
			for (let arc = 0; arc < 3; arc++) {
				const turn = Math.random() * Math.PI * 2;
				const far = width * (1.2 + Math.random() * 1.8);
				const [ax, ay] = [x0 + Math.cos(turn) * far, y0 + Math.sin(turn) * far];
				lights.add('line', x0, y0, ax, ay, 0.5, WHITE, 0.7 * fade);
				lights.add('soft', x0, y0, ax, ay, 2, tint, 0.5 * fade);
			}
			return;
		}
		default:
			lights.add('soft', x0, y0, x1, y1, width * 9, tint, 0.22 * fade);
			lights.add('soft', x0, y0, x1, y1, width * 3, tint, fade);
			lights.add('soft', x0, y0, x1, y1, width * 1.4, WHITE, 0.95 * fade);
	}
}

/** Adds one beam, where the middle of the system is at (`cx`, `cy`). `seconds` only keeps things moving. */
export function drawBeam(
	lights: Lights,
	cx: number,
	cy: number,
	beam: DrawnBeam,
	seconds: number
): void {
	const { weapon, left, struck } = beam;
	const { width, shot: look } = weapon;
	const fade = Math.min(1, left / BEAM_FADE);
	const tint = shownAs(weapon.color);
	const [ax, ay, bx, by] = [cx + beam.x0, cy + beam.y0, cx + beam.x1, cy + beam.y1];
	const [dx, dy] = [bx - ax, by - ay];
	const long = Math.hypot(dx, dy) || 1;
	if (look === 'repulsor') {
		// Nothing to see but the push itself: rings that widen as they travel out.
		lights.add('soft', ax, ay, bx, by, width * 1.6, tint, 0.1 * fade);
		for (let ring = 0; ring < 4; ring++) {
			const along = (seconds * 2.2 + ring / 4) % 1;
			const [x, y] = [ax + dx * along, ay + dy * along];
			lights.ring(x, y, width * (0.7 + along * 1.6), tint, 0.45 * (1 - along) * fade);
		}
		return;
	}
	if (look === 'mining') {
		// A working beam isn't steady: it wanders a little and the cut flares.
		const [nx, ny] = [-dy / long, dx / long];
		const PIECES = 6;
		let [px, py] = [ax, ay];
		for (let piece = 1; piece <= PIECES; piece++) {
			const off = piece < PIECES ? (Math.random() - 0.5) * width * 1.1 : 0;
			const [x, y] = [ax + (dx * piece) / PIECES + nx * off, ay + (dy * piece) / PIECES + ny * off];
			lights.add('soft', px, py, x, y, width * 2.6, tint, 0.75 * fade);
			lights.add('soft', px, py, x, y, width * 0.8, WHITE, 0.9 * fade);
			[px, py] = [x, y];
		}
		lights.add('soft', ax, ay, bx, by, width * 9, tint, 0.1 * fade);
		if (struck) {
			lights.glow(bx, by, width * (5 + Math.random() * 5), tint, 0.7 * fade);
			lights.glow(bx, by, width * 2, WHITE, 0.9 * fade);
		}
		return;
	}
	if (look === 'lance') {
		// All of it at once: blinding at first, then a thinning line as it cools.
		const share = Math.min(1, left / weapon.life);
		const hot = share * share;
		lights.add('soft', ax, ay, bx, by, width * 16, tint, 0.2 * share);
		lights.add('soft', ax, ay, bx, by, width * (1.5 + 3.5 * hot), tint, 0.95 * share);
		lights.add('soft', ax, ay, bx, by, width * (0.4 + 1.6 * hot), WHITE, share);
		lights.glow(ax, ay, width * 5, tint, 0.6 * share);
		if (struck) {
			lights.glow(bx, by, width * (6 + 8 * hot), tint, 0.8 * share);
			lights.glow(bx, by, width * 3 * hot, WHITE, share);
		}
		return;
	}
	lights.add('soft', ax, ay, bx, by, width * 12, tint, 0.16 * fade);
	lights.add('soft', ax, ay, bx, by, width * 3.4, tint, 0.85 * fade);
	lights.add('soft', ax, ay, bx, by, width * 1.5, WHITE, 0.95 * fade);
	lights.glow(bx, by, width * 7, tint, 0.6 * fade);
}

/** Adds the light of something going off. */
export function drawBoom(lights: Lights, cx: number, cy: number, boom: DrawnBoom): void {
	const { weapon, blast, left, seconds } = boom;
	const age = 1 - left / seconds;
	const tint = shownAs(weapon.color);
	const [x, y] = [cx + boom.x, cy + boom.y];
	const dying = (1 - age) ** 2;
	if (weapon.type === 'emp') {
		// Hardly any fire: two rings racing out, and a flicker in the middle.
		lights.ring(x, y, blast * (0.15 + 1.1 * age), tint, dying * 1.3);
		lights.ring(x, y, blast * (0.1 + 0.7 * age), WHITE, dying * 0.7);
		lights.glow(x, y, blast * 0.9, tint, dying * 0.35 * (0.6 + Math.random() * 0.8));
		lights.glow(x, y, blast * 0.2 * (1 - age), WHITE, (1 - age) ** 3 * 2);
		return;
	}
	lights.glow(x, y, blast * (0.4 + 0.8 * age), tint, dying * 1.4);
	lights.glow(x, y, blast * 0.35 * (1 - age), WHITE, (1 - age) ** 3 * 2);
	if (weapon.type !== 'explosive') return;
	// A fireball that outlasts the flash, and the wave that runs ahead of it.
	lights.glow(x, y, blast * (0.25 + 0.5 * age), FIRE, (1 - age) ** 1.4 * 0.9);
	lights.ring(x, y, blast * (0.3 + 1.0 * Math.sqrt(age)), FIRE, dying * 0.6);
}

/**
 * Adds the light at the end of a barrel that just fired, at (`x`, `y`) pointing along `heading`.
 * `size` is about the weapon's own, and `share` goes from 1 to 0 as it fades.
 */
export function drawFlash(
	lights: Lights,
	x: number,
	y: number,
	heading: number,
	size: number,
	weapon: Weapon,
	share: number
): void {
	const { tongue, sides, ring, heat } = MUZZLES[weapon.shot];
	const strength = share * share * (3 - 2 * share);
	const tint = shownAs(weapon.color);
	const bright = Math.min(weapon.flash ?? 1, 2.5);
	lights.glow(x, y, size * 1.3, tint, strength * 0.6);
	lights.glow(x, y, size * 0.45, WHITE, strength * (0.2 + 0.5 * heat));
	// The light it throws on the hull and whatever is near. Brighter weapons reach further.
	lights.glow(x, y, size * 7 * bright, tint, strength * 0.07 * bright);
	const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
	if (tongue) {
		const far = size * tongue;
		lights.add('haze', x, y, x + sin * far, y - cos * far, size * 0.6, tint, strength * 0.35);
		if (heat > 0.8)
			lights.add(
				'tongue',
				x,
				y,
				x + sin * far * 0.7,
				y - cos * far * 0.7,
				size * 0.3,
				WHITE,
				strength * 0.9
			);
	}
	if (sides)
		for (const side of [-1, 1]) {
			const far = size * sides * side;
			lights.add('tongue', x, y, x + cos * far, y + sin * far, size * 0.28, tint, strength * 0.8);
		}
	if (ring) lights.ring(x, y, size * (0.5 + (1 - share) * 2.4), tint, strength * 0.5);
}
