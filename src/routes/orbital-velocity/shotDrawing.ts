import { MUZZLES } from '$lib/data/orbitalVelocity/weaponEffects';
import type { LinearColor, MissileBody, Weapon } from '$lib/types/orbitalVelocity';
import type { Lights } from './lights';

const WHITE: LinearColor = [1, 1, 1];
const STEEL: LinearColor = [0.55, 0.55, 0.6];
const FIRE: LinearColor = [1, 0.62, 0.25];
const BLACK: LinearColor = [0.01, 0.01, 0.014];
const HOT_METAL: LinearColor = [0.95, 0.42, 0.16];
const EMBER: LinearColor = [1, 0.1, 0.02];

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
	/** For missiles that drift before they light up: whether they have. */
	lit?: boolean;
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
	/** 0 to 1, its own for every blast. */
	seed?: number;
}

/** Seconds that a beam takes to fade. Until then it's at its full strength, so firing on looks steady. */
const BEAM_FADE = 0.04;

/**
 * How each missile body is built, in shares of its length and width: how long its nose cone is, how
 * far its tail fins and its wings stand out, how long its flame is, and whether it has a band in
 * the weapon's color behind the nose.
 */
const BODIES: Record<
	MissileBody,
	{ nose: number; fins: number; wings: number; flame: number; band: boolean }
> = {
	standard: { nose: 0.3, fins: 1.5, wings: 0, flame: 1.4, band: true },
	micro: { nose: 0.4, fins: 0, wings: 0, flame: 1.8, band: false },
	dart: { nose: 0.55, fins: 1.1, wings: 0, flame: 2.2, band: false },
	cruise: { nose: 0.22, fins: 1.3, wings: 2.6, flame: 0.8, band: true },
	sprint: { nose: 0.6, fins: 0.9, wings: 0, flame: 0, band: true },
	warhead: { nose: 0.18, fins: 1.6, wings: 0, flame: 1.2, band: true }
};

const DARK_STEEL: LinearColor = [0.3, 0.31, 0.36];
const SHEEN: LinearColor = [0.82, 0.83, 0.88];
/** Blasts at least this far across send out a shockwave. */
const HEAVY_BLAST = 90;

/**
 * Rockets, missiles and torpedoes: a nose cone, a body with fins and maybe wings, and the flame of
 * its motor behind it. The shot's own place is the tip of its nose.
 */
function drawMotor(lights: Lights, x0: number, y0: number, shot: DrawnShot): void {
	const { weapon, age, seed } = shot;
	const { length, width, color, shot: look } = weapon;
	const angle = shot.angle + shot.sway;
	const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
	const tint = shownAs(color);
	const heavy = look === 'torpedo';
	const body = BODIES[weapon.body ?? (look === 'rocket' ? 'warhead' : 'standard')];
	const back = (far: number, out = 0): [number, number] => [
		x0 - sin * far + cos * out,
		y0 + cos * far + sin * out
	];
	const [bx, by] = back(length);
	if (heavy) {
		const flame = length * (0.7 + Math.random() * 0.15);
		const [fx, fy] = back(length + flame);
		const [gx, gy] = back(length + width * 1.5);
		lights.add('tongue', bx, by, fx, fy, width * 0.8, tint, 1);
		lights.add('tongue', bx, by, (bx + fx) / 2, (by + fy) / 2, width * 0.4, WHITE, 0.8);
		lights.glow(gx, gy, width * 3, tint, 0.5);
		// A solid casing with a rounded nose in the warhead's color, and a line of light along it.
		const [hx, hy] = back(width * 0.5);
		const [sx, sy] = back(width * 1.6);
		lights.add('line', hx, hy, bx, by, width / 2, STEEL, 1, true);
		lights.add('line', hx, hy, sx, sy, width / 2, dimmed(tint), 1, true);
		const [lx, ly] = back(width * 1.6, -width * 0.2);
		const [mx, my] = back(length, -width * 0.2);
		lights.add('line', lx, ly, mx, my, width * 0.12, SHEEN, 1, true);
		// A slow blink on the nose, so it can be followed on its way.
		const blink = 0.5 + 0.5 * Math.sin(age * 5);
		lights.glow(x0, y0, width * 1.4, tint, 0.15 + 0.45 * blink);
		return;
	}
	const nose = length * body.nose;
	const [nx, ny] = back(nose);
	// A solid body: fins and wings first, the casing over them, a pointed nose in the warhead's color.
	const thin = Math.max(0.6, width * 0.2);
	if (body.fins)
		for (const side of [-1, 1]) {
			const [rx, ry] = back(length - width * 1.2, (side * width) / 2);
			const [tx, ty] = back(length + width * 0.5, side * width * body.fins);
			lights.add('line', rx, ry, tx, ty, thin, DARK_STEEL, 1, true);
		}
	if (body.wings)
		for (const side of [-1, 1]) {
			const [rx, ry] = back(length * 0.45, (side * width) / 4);
			const [tx, ty] = back(length * 0.72, side * width * body.wings);
			lights.add('tongue', rx, ry, tx, ty, width * 0.55, DARK_STEEL, 1, true);
		}
	lights.add('line', nx, ny, bx, by, width / 2, STEEL, 1, true);
	lights.add('tongue', nx, ny, x0, y0, width / 2, dimmed(tint), 1, true);
	if (body.band) {
		const [ex, ey] = back(nose + Math.max(1.5, width * 0.7));
		lights.add('line', nx, ny, ex, ey, width / 2, dimmed(tint), 1, true);
	}
	const [lx, ly] = back(nose, -width * 0.2);
	const [mx, my] = back(length, -width * 0.2);
	lights.add('line', lx, ly, mx, my, Math.max(0.3, width * 0.12), SHEEN, 1, true);
	if (weapon.sprint && !shot.lit) {
		// Not lit yet: puffs of cold gas turn it, and a light on its tail counts down.
		const blink = Math.sin(age * 26 + seed * 6) > 0 ? 1 : 0.2;
		lights.glow(bx, by, width * 1.6, tint, 0.7 * blink);
		const puff = Math.random() * Math.PI * 2;
		lights.glow(nx + Math.cos(puff) * width, ny + Math.sin(puff) * width, width * 1.2, WHITE, 0.2);
		return;
	}
	if (weapon.sprint) {
		// Lit, it leaves a line of light like a railgun's slug.
		const [fx, fy] = back(length + 150);
		lights.add('tongue', bx, by, fx, fy, width * 1.6, tint, 0.9);
		lights.add('tongue', bx, by, (bx + fx) / 2, (by + fy) / 2, width * 0.7, WHITE, 1);
		lights.glow(bx, by, width * 5, tint, 0.7);
		return;
	}
	const flame = length * body.flame * (1 + Math.random() * 0.35);
	const [fx, fy] = back(length + flame);
	const [gx, gy] = back(length + width * 1.5);
	lights.add('tongue', bx, by, fx, fy, width * 0.8, tint, 1);
	lights.add('tongue', bx, by, (bx + fx) / 2, (by + fy) / 2, width * 0.4, WHITE, 0.8);
	lights.glow(gx, gy, width * 2.4, tint, 0.45);
}

/** A weapon's color as paint rather than light, for the parts of a missile that carry it. */
const dimmed = (tint: LinearColor) => tint.map((part) => part * 0.75) as LinearColor;

/** How far the light of a shot reaches around it, in pixels. */
const lightOf = ({ width, blast = 0 }: Weapon) => Math.min(150, 30 + width * 9 + blast * 0.3);

/**
 * Adds one shot, where the middle of the system is at (`cx`, `cy`). With `glows` it also throws a
 * faint light on whatever is around it.
 */
export function drawShot(
	lights: Lights,
	cx: number,
	cy: number,
	shot: DrawnShot,
	glows = true
): void {
	drawBody(lights, cx, cy, shot);
	const { weapon, left } = shot;
	if (!glows || weapon.shot === 'dark') return;
	const dim = weapon.acceleration || weapon.shot === 'mine' || weapon.shot === 'bomb' ? 0.4 : 1;
	const fade = Math.min(1, left / 0.12);
	lights.glow(cx + shot.x, cy + shot.y, lightOf(weapon), shownAs(weapon.color), 0.075 * dim * fade);
}

function drawBody(lights: Lights, cx: number, cy: number, shot: DrawnShot): void {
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
			lights.add('line', x0, y0, x0, y0, width * 0.45, DARK_STEEL, 1, true);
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
			lights.add('line', x0, y0, x1, y1, width / 2, STEEL, 1, true);
			lights.glow(x0, y0, width * 1.6, tint, 0.35 * fade);
			return;
		case 'shell': {
			// The shell itself is dark. What shows is the tracer burning in its base.
			const [tx, ty] = [x1 - sin * length * 2.2, y1 + cos * length * 2.2];
			lights.add('line', x0, y0, x1, y1, width / 2, STEEL, 1, true);
			lights.add('tongue', x1, y1, tx, ty, width * 0.7, tint, 0.9 * fade);
			lights.glow(x1, y1, width * 2.6, tint, 0.5 * fade);
			lights.glow(x1, y1, width * 0.8, WHITE, 0.8 * fade);
			return;
		}
		case 'dark': {
			// No light in it: a black bar, and a black line back to the gun that thins away behind it.
			const [ox, oy] = [cx + shot.x0, cy + shot.y0];
			const share = Math.max(0, left / weapon.life);
			lights.add('soft', ox, oy, x0, y0, width * 0.9 * share, BLACK, 1, true);
			lights.add('line', x0, y0, x1, y1, width * 0.7, BLACK, 1, true);
			return;
		}
		case 'hot': {
			// Metal glowing from the barrel: dull red with heat coming off it, and no white in it.
			const [tx, ty] = [x0 - sin * shown * 2.4, y0 + cos * shown * 2.4];
			lights.add('soft', x0, y0, tx, ty, width * 1.5, EMBER, 0.4 * fade);
			lights.add('soft', x0, y0, x1, y1, width * 2, tint, 0.8 * fade);
			lights.add('line', x0, y0, x1, y1, width * 0.45, HOT_METAL, 1, true);
			lights.glow(x0, y0, width * 3.6, EMBER, 0.4 * fade);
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
		case 'phase': {
			// It flickers in and out as it goes, a ring around a core of another color.
			const there = 0.55 + 0.45 * Math.sin(age * 38 + seed * 9);
			const inner = shownAs(weapon.colors?.[0] ?? color);
			lights.ring(x0, y0, width * 1.7, tint, 0.9 * fade * there);
			lights.glow(x0, y0, width * 1.1, inner, 0.9 * fade);
			lights.glow(x0, y0, width * 0.45, WHITE, fade);
			for (const far of [2.4, 4.6]) {
				const [tx, ty] = [x0 - sin * width * far, y0 + cos * width * far];
				lights.ring(tx, ty, width * (1.9 - far * 0.28), tint, 0.4 * fade * (1 - there * 0.6));
			}
			return;
		}
		case 'flechette':
			// A sliver that's only seen by the glint along it.
			lights.add('soft', x0, y0, x1, y1, width * 2.2, tint, 0.55 * fade);
			lights.add('line', x0, y0, x1, y1, Math.max(0.4, width * 0.4), WHITE, 0.95 * fade);
			return;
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
	const [nx, ny] = [-dy / long, dx / long];
	const at = (along: number, off = 0): [number, number] => [
		ax + dx * along + nx * off,
		ay + dy * along + ny * off
	];
	const tints = [tint, ...(weapon.colors ?? []).map(shownAs)];
	// What it throws on everything along its way.
	if (look !== 'repulsor' && look !== 'tractor')
		lights.add('soft', ax, ay, bx, by, 26 + width * 9, tint, 0.05 * fade);
	if (look === 'melt') {
		// A thick, soft pour of heat that wavers, with hotter knots running down it.
		const hot = tints[1] ?? WHITE;
		const PIECES = 8;
		let [px, py] = [ax, ay];
		for (let piece = 1; piece <= PIECES; piece++) {
			const sway = Math.sin(seconds * 17 + piece * 1.9) * width * 0.45 * (piece < PIECES ? 1 : 0);
			const [x, y] = at(piece / PIECES, sway);
			lights.add('soft', px, py, x, y, width * 3.2, tint, 0.8 * fade);
			lights.add('soft', px, py, x, y, width * 1.3, hot, 0.9 * fade);
			[px, py] = [x, y];
		}
		for (let knot = 0; knot < 3; knot++) {
			const [x, y] = at((seconds * 2.6 + knot / 3) % 1);
			lights.glow(x, y, width * 2.6, hot, 0.7 * fade);
		}
		if (struck) {
			lights.glow(bx, by, width * (6 + Math.random() * 4), tint, 0.8 * fade);
			lights.glow(bx, by, width * 2.4, WHITE, 0.9 * fade);
		}
		return;
	}
	if (look === 'prism') {
		// Every color at once: bands that run down the beam, around a white thread.
		const BANDS = 14;
		for (let band = 0; band < BANDS; band++) {
			const turn = (((band / BANDS) * 2 - seconds * 1.8) % 1) + 1;
			const place = (turn % 1) * tints.length;
			const [from, to] = [
				tints[Math.floor(place) % tints.length],
				tints[Math.ceil(place) % tints.length]
			];
			const mix = place % 1;
			const shade = from.map((part, i) => part + (to[i] - part) * mix) as LinearColor;
			const [x, y] = at(band / BANDS);
			const [x2, y2] = at((band + 1) / BANDS);
			lights.add('soft', x, y, x2, y2, width * 3.6, shade, 0.85 * fade);
		}
		tints.forEach((shade, i) => {
			const off = Math.sin(seconds * 5 + i * 1.7) * width * 1.5;
			const [x, y] = at(0.04, off * 0.3);
			const [x2, y2] = at(1, off);
			lights.add('soft', x, y, x2, y2, width * 0.7, shade, 0.5 * fade);
		});
		lights.add('soft', ax, ay, bx, by, width * 0.8, WHITE, 0.95 * fade);
		if (struck) {
			const flare = tints[Math.floor(seconds * 12) % tints.length];
			lights.glow(bx, by, width * 7, flare, 0.7 * fade);
			lights.glow(bx, by, width * 2, WHITE, 0.9 * fade);
		}
		return;
	}
	if (look === 'needle') {
		// Hardly there at the barrel, and tightening to a hard point at the end of its reach.
		lights.add('soft', ax, ay, bx, by, width * 2.4, tint, 0.5 * fade);
		lights.add('line', ax, ay, bx, by, Math.max(0.5, width * 0.4), WHITE, 0.9 * fade);
		for (let bead = 0; bead < 5; bead++) {
			const along = (seconds * 3.4 + bead / 5) % 1;
			const [x, y] = at(along);
			lights.glow(x, y, width * (1.2 + along * 2.6), tint, 0.8 * fade);
		}
		const focus = Math.min(1, long / Math.max(weapon.reach ?? long, 1));
		lights.glow(bx, by, width * (3 + 9 * focus), tint, (0.3 + 0.6 * focus) * fade);
		if (struck) lights.glow(bx, by, width * (1 + 3 * focus), WHITE, fade);
		return;
	}
	if (look === 'helix') {
		// Two strands in two colors, wound around each other and turning.
		const other = tints[1] ?? WHITE;
		const PIECES = 18;
		const turns = Math.max(2, long / 46);
		for (const [strand, shade] of [tint, other].entries()) {
			let [px, py] = [ax, ay];
			for (let piece = 1; piece <= PIECES; piece++) {
				const along = piece / PIECES;
				const wind = Math.sin(along * turns * Math.PI * 2 - seconds * 14 + strand * Math.PI);
				const [x, y] = at(along, wind * width * 1.5 * Math.sin(along * Math.PI));
				lights.add('soft', px, py, x, y, width * 1.1, shade, 0.9 * fade);
				[px, py] = [x, y];
			}
		}
		lights.add('soft', ax, ay, bx, by, width * 0.5, WHITE, 0.6 * fade);
		if (struck) {
			lights.glow(bx, by, width * 6, Math.sin(seconds * 30) > 0 ? tint : other, 0.8 * fade);
			lights.glow(bx, by, width * 2, WHITE, 0.9 * fade);
		}
		return;
	}
	if (look === 'tractor') {
		// A cone of light that narrows toward the ship holding it, with rungs sliding back along it.
		const pale = tints[1] ?? WHITE;
		const wide = (along: number) => width * (0.5 + 1.6 * along);
		lights.add('soft', ax, ay, bx, by, width * 2.6, tint, 0.14 * fade);
		for (const side of [-1, 1]) {
			const [x, y] = at(0, side * wide(0));
			const [x2, y2] = at(1, side * wide(1));
			lights.add('soft', x, y, x2, y2, 1.4, tint, 0.55 * fade);
		}
		for (let rung = 0; rung < 7; rung++) {
			const along = 1 - ((seconds * 1.3 + rung / 7) % 1);
			const [x, y] = at(along, -wide(along));
			const [x2, y2] = at(along, wide(along));
			lights.add('soft', x, y, x2, y2, 1.2, pale, 0.6 * Math.sin(along * Math.PI) * fade);
		}
		if (struck) lights.ring(bx, by, width * (2.4 + 0.8 * Math.sin(seconds * 9)), pale, 0.5 * fade);
		return;
	}
	if (look === 'repair') {
		// A calm line with small crosses drifting down it to whatever it's mending.
		const pale = tints[1] ?? WHITE;
		lights.add('soft', ax, ay, bx, by, width * 3, tint, 0.4 * fade);
		lights.add('soft', ax, ay, bx, by, width * 0.9, pale, 0.8 * fade);
		for (let mark = 0; mark < 6; mark++) {
			const along = (seconds * 0.9 + mark / 6) % 1;
			const arm = width * 1.3;
			const off = Math.sin(mark * 2.4) * width * 1.2;
			const [x, y] = at(along, off);
			const glint = 0.9 * Math.sin(along * Math.PI) * fade;
			lights.add('line', x - arm, y, x + arm, y, 0.7, pale, glint);
			lights.add('line', x, y - arm, x, y + arm, 0.7, pale, glint);
		}
		if (struck) lights.glow(bx, by, width * (7 + 2 * Math.sin(seconds * 5)), tint, 0.5 * fade);
		return;
	}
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

/**
 * The shockwave of a heavy warhead: a white flash that fills the blast, a thick wave racing out past
 * it with a second one behind, spikes of fire thrown from the middle, and light on everything near.
 */
function drawShockwave(
	lights: Lights,
	x: number,
	y: number,
	{ blast, seed = 0 }: DrawnBoom,
	age: number,
	tint: LinearColor
): void {
	const weight = Math.min(1.6, blast / 160);
	const out = 1 - (1 - age) ** 3;
	const dying = (1 - age) ** 2;
	lights.glow(x, y, blast * 1.5, WHITE, Math.max(0, 1 - age * 5) * 1.6 * weight);
	lights.glow(x, y, blast * 5, tint, dying * 0.22 * weight);
	// Rings drawn a little apart read as one thick wave.
	const front = blast * (0.3 + 1.9 * out);
	for (const [step, strength] of [0, 0.035, 0.07].entries())
		lights.ring(x, y, front * (1 - strength), step ? tint : WHITE, dying * (1.5 - step * 0.45));
	const late = Math.max(0, age - 0.18) / 0.82;
	const behind = blast * (0.2 + 1.3 * (1 - (1 - late) ** 3));
	if (late > 0) {
		lights.ring(x, y, behind, FIRE, (1 - late) ** 2 * 1.1);
		lights.ring(x, y, behind * 0.96, FIRE, (1 - late) ** 2 * 0.7);
	}
	const SPIKES = 11;
	for (let spike = 0; spike < SPIKES; spike++) {
		const turn =
			seed * 6.28 + (spike / SPIKES) * Math.PI * 2 + Math.sin(seed * 40 + spike * 7) * 0.25;
		const long = blast * (0.6 + 0.9 * Math.abs(Math.sin(seed * 90 + spike * 3.1))) * (0.35 + out);
		const from = blast * 0.12 * out;
		const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
		lights.add(
			'tongue',
			x + sin * from,
			y - cos * from,
			x + sin * long,
			y - cos * long,
			blast * 0.07 * (1 - age),
			spike % 3 ? FIRE : WHITE,
			dying * 1.1
		);
	}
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
	if (blast >= HEAVY_BLAST) drawShockwave(lights, x, y, boom, age, tint);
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
