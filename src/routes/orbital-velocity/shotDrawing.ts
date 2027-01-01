import { SHOT_MODELS } from '$lib/data/orbitalVelocity/shotModels';
import { MUZZLES } from '$lib/data/orbitalVelocity/weaponEffects';
import type { LinearColor, MissileBody, Weapon } from '$lib/types/orbitalVelocity';
import type { Lights } from './lights';
import { shotModelOf } from './shotModels';
import type { Stage } from './stage';

/** What shots and blasts are drawn with. */
type ShotStage = Pick<Stage, 'lights' | 'blasts' | 'shotModels'>;

const WHITE: LinearColor = [1, 1, 1];
const PORTAL: LinearColor = [0.45, 0.35, 1];
const AMBER: LinearColor = [1, 0.5, 0.08];
const TORCH: LinearColor = [0.3, 0.75, 1];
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
	/** Only light, with no fire or wave. */
	flash?: boolean;
	/** The way it was heading when it broke up on a shield. Pieces of it fly back from there. */
	crunch?: number;
}

/** Seconds that a beam takes to fade. Until then it's at its full strength, so firing on looks steady. */
const BEAM_FADE = 0.04;

/** How long the flame of each missile body's motor is, in lengths of the missile. */
const FLAMES: Record<MissileBody, number> = {
	standard: 1.4,
	micro: 1.8,
	dart: 2.2,
	cruise: 0.8,
	sprint: 0,
	warhead: 1.2
};

/** How wide a missile, torpedo, mine or bomb is drawn, which can be less than what's needed to hit it. */
const drawnWidth = (weapon: Weapon) =>
	weapon.width * (SHOT_MODELS[shotModelOf(weapon) ?? 'standard'].girth ?? 1);

/** Blasts at least this far across send out a shockwave. */
const HEAVY_BLAST = 90;

/**
 * Rockets, missiles and torpedoes: the model of its body, and the flame of its motor behind it. The
 * shot's own place is the tip of its nose.
 */
function drawMotor(
	{ lights, shotModels }: ShotStage,
	x0: number,
	y0: number,
	shot: DrawnShot
): void {
	const { weapon, age, seed } = shot;
	const { length, color, shot: look } = weapon;
	const angle = shot.angle + shot.sway;
	const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
	const tint = shownAs(color);
	const heavy = look === 'torpedo';
	const model = shotModelOf(weapon) ?? 'standard';
	const width = drawnWidth(weapon);
	const flameWidth = width * (SHOT_MODELS[model].girth ? 0.55 : 0.8);
	const waiting = !!weapon.sprint && !shot.lit;
	const back = (far: number, out = 0): [number, number] => [
		x0 - sin * far + cos * out,
		y0 + cos * far + sin * out
	];
	const [bx, by] = back(length);
	// Torpedoes blink slowly on the nose, so they can be followed, and a missile that isn't lit yet counts down.
	let lamp = 1;
	if (heavy) lamp = 0.5 + 0.5 * Math.sin(age * 5);
	else if (waiting) lamp = Math.sin(age * 26 + seed * 6) > 0 ? 1 : 0.2;
	shotModels.add(model, x0, y0, weapon, tint, {
		heading: angle,
		age,
		seed,
		// Winged ones lean into their turns.
		bank: model === 'cruise' ? shot.sway * 1.5 : 0,
		lamp,
		motor: waiting ? 0 : 0.7 + Math.random() * 0.3
	});
	if (heavy) {
		const flame = length * (0.7 + Math.random() * 0.15);
		const [fx, fy] = back(length + flame);
		const [gx, gy] = back(length + width * 1.5);
		lights.add('tongue', bx, by, fx, fy, flameWidth, tint, 1);
		lights.add('tongue', bx, by, (bx + fx) / 2, (by + fy) / 2, flameWidth / 2, WHITE, 0.8);
		lights.glow(gx, gy, width * 3, tint, 0.5);
		lights.glow(x0, y0, width * 1.4, tint, 0.1 + 0.4 * lamp);
		return;
	}
	if (waiting) {
		// Not lit yet: puffs of cold gas turn it.
		const [nx, ny] = back(length * 0.5);
		lights.glow(bx, by, width * 1.6, tint, 0.6 * lamp);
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
	const flame = length * FLAMES[weapon.body ?? (look === 'rocket' ? 'warhead' : 'standard')];
	const [fx, fy] = back(length + flame * (1 + Math.random() * 0.35));
	const [gx, gy] = back(length + width * 1.5);
	lights.add('tongue', bx, by, fx, fy, flameWidth, tint, 1);
	lights.add('tongue', bx, by, (bx + fx) / 2, (by + fy) / 2, flameWidth / 2, WHITE, 0.8);
	lights.glow(gx, gy, width * 2.4, tint, 0.45);
}

/** How far the light of a shot reaches around it, in pixels. */
const lightOf = ({ width, blast = 0 }: Weapon) => Math.min(150, 30 + width * 9 + blast * 0.3);

/**
 * Adds one shot, where the middle of the system is at (`cx`, `cy`). With `glows` it also throws a
 * faint light on whatever is around it.
 */
export function drawShot(
	stage: ShotStage,
	cx: number,
	cy: number,
	shot: DrawnShot,
	glows = true
): void {
	const { lights } = stage;
	drawBody(stage, cx, cy, shot);
	const { weapon, left } = shot;
	if (!glows || weapon.shot === 'dark') return;
	const dim = weapon.acceleration || shotModelOf(weapon) ? 0.4 : 1;
	const fade = Math.min(1, left / 0.12);
	lights.glow(cx + shot.x, cy + shot.y, lightOf(weapon), shownAs(weapon.color), 0.075 * dim * fade);
}

function drawBody(stage: ShotStage, cx: number, cy: number, shot: DrawnShot): void {
	const { lights, shotModels } = stage;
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
			return drawMotor(stage, x0, y0, shot);
		case 'bomb': {
			// A canister turning over as it falls behind, with a light that races.
			const pulse = 0.6 + 0.4 * Math.sin(age * 12);
			const heading = seed * 6.28 + age * 0.4;
			shotModels.add('bomb', x0, y0, weapon, tint, { heading, age, seed, lamp: pulse, motor: 0 });
			lights.glow(x0, y0, width * 1.8, tint, pulse * 0.45);
			return;
		}
		case 'mine': {
			// Dim most of the time, with a sharp blink once a second.
			const blink = Math.max(0, Math.sin(age * Math.PI * 2 + seed * 6)) ** 12;
			const pose = { heading: seed * 6.28, age, seed, lamp: 0.12 + blink, motor: 0 };
			shotModels.add('mine', x0, y0, weapon, tint, pose);
			lights.glow(x0, y0, width * (1 + blink * 2.4), tint, 0.1 + blink * 0.8);
			lights.glow(x0, y0, width * 0.4, WHITE, blink * 0.5);
			return;
		}
		case 'drone': {
			const blink = 0.4 + 0.6 * Math.max(0, Math.sin(age * 9 + seed * 6));
			const pose = { heading: shot.angle, age, seed, lamp: blink * fade, motor: 0.6 };
			shotModels.add('drone', x0, y0, weapon, tint, pose);
			lights.glow(x0, y0, width * 1.3, tint, blink * 0.35 * fade);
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
/** The way back that a fighter's pilot left open, which shrinks as it runs out. */
export function drawPortal(
	lights: Lights,
	cx: number,
	cy: number,
	{ x, y, left }: { x: number; y: number; left: number }
): void {
	const size = 16 + Math.min(1, left / 90) * 14;
	const [px, py] = [cx + x, cy + y];
	const turn = left * 2.4;
	lights.glow(px, py, size * 1.5, PORTAL, 0.35);
	lights.ring(px, py, size, PORTAL, 1);
	lights.ring(px, py, size * (0.45 + 0.1 * Math.sin(left * 5)), PORTAL, 0.6);
	for (let arm = 0; arm < 3; arm++) {
		const at = turn + (arm * Math.PI * 2) / 3;
		const [ax, ay] = [Math.cos(at) * size, Math.sin(at) * size];
		lights.add('soft', px + ax * 0.45, py + ay * 0.45, px + ax, py + ay, 3, PORTAL, 0.9);
	}
}

/** An amber light going around on a ship that's at work. */
export function drawBeacon(lights: Lights, x: number, y: number, way: number): void {
	const toward = Math.max(0, Math.sin(way)) ** 4;
	lights.glow(x, y, 6 + toward * 12, AMBER, 0.35 + toward * 0.5);
	lights.glow(x, y, 2.2, WHITE, 0.4 + toward * 0.6);
	for (const side of [0, Math.PI]) {
		const [dx, dy] = [Math.cos(way + side) * 20, -Math.sin(way + side) * 20];
		lights.add('soft', x, y, x + dx, y + dy, 5, AMBER, 0.3);
	}
}

/** The flame in a claw that's cutting something loose: a white-hot point that spits. */
export function drawTorch(lights: Lights, x: number, y: number, size: number): void {
	const flare = 0.7 + Math.random() * 0.5;
	lights.glow(x, y, size * 7 * flare, TORCH, 0.45);
	lights.glow(x, y, size * 3 * flare, TORCH, 0.9);
	lights.glow(x, y, size * 1.4, WHITE, 1);
	for (let spit = 0; spit < 4; spit++) {
		const way = Math.random() * Math.PI * 2;
		const long = size * (1.5 + Math.random() * 4);
		const [dx, dy] = [Math.cos(way) * long, Math.sin(way) * long];
		lights.add('soft', x, y, x + dx, y + dy, size * 0.45, spit % 2 ? WHITE : TORCH, 0.9);
	}
}

export function drawBeam(
	lights: Lights,
	cx: number,
	cy: number,
	beam: DrawnBeam,
	seconds: number
): void {
	const { weapon, left, struck } = beam;
	const { width, shot: look } = weapon;
	// The ship's own arm does this one.
	if (look === 'grab') return;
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

/** A number from 0 to 1 that's always the same for the same blast and `n`. */
function chance(seed: number, n: number): number {
	const value = Math.sin(seed * 91.7 + n * 12.9898) * 43758.5453;
	return value - Math.floor(value);
}

/**
 * The way a blast's wave faces, with z toward the viewer: turned any way around, and leaned over
 * between `least` and `most` of the way to edge on.
 */
function facingOf(seed: number, n: number, least = 0.35, most = 0.8): LinearColor {
	const turn = chance(seed, n) * Math.PI * 2;
	const lean = ((least + (most - least) * chance(seed, n + 0.5)) * Math.PI) / 2;
	return [Math.cos(turn) * Math.sin(lean), Math.sin(turn) * Math.sin(lean), Math.cos(lean)];
}

/**
 * The shockwave of a heavy warhead: a white flash that fills the blast, a wave racing out past it in
 * one plane with a second behind it in another, pieces thrown every way, and light on everything near.
 */
function drawShockwave(
	{ lights, blasts }: ShotStage,
	x: number,
	y: number,
	blast: number,
	seed: number,
	age: number,
	tint: LinearColor
): void {
	const weight = Math.min(1.6, blast / 160);
	const out = 1 - (1 - age) ** 3;
	const dying = (1 - age) ** 2;
	lights.glow(x, y, blast * 1.5, WHITE, Math.max(0, 1 - age * 5) * 1.6 * weight);
	lights.glow(x, y, blast * 5, tint, dying * 0.22 * weight);
	const pale = tint.map((part) => part * 0.5 + 0.5) as LinearColor;
	const wave = 0.13 + 0.87 * out;
	blasts.ring(x, y, blast * 1.9, pale, wave, seed, dying ** 1.5 * 1.1, 0.035, facingOf(seed, 1));
	const late = Math.max(0, age - 0.18) / 0.82;
	if (late > 0) {
		const behind = 0.13 + 0.87 * (1 - (1 - late) ** 3);
		const facing = facingOf(seed, 2, 0.2, 0.75);
		blasts.ring(x, y, blast * 1.4, FIRE, behind, seed + 3, (1 - late) ** 3 * 0.9, 0.05, facing);
	}
	// Glowing pieces fly off every way, each at its own speed with a streak fading behind it. Those
	// coming at the viewer or going away cover less ground.
	const PIECES = 22;
	for (let piece = 0; piece < PIECES; piece++) {
		const turn = chance(seed, 30 + piece) * Math.PI * 2;
		const toward = chance(seed, 50 + piece) * 1.9 - 0.95;
		const flat = Math.sqrt(1 - toward * toward);
		const quick = chance(seed, 70 + piece);
		const reach = blast * (0.8 + 1.7 * quick) * flat;
		const head = reach * (1 - (1 - age) ** (2 + 2 * chance(seed, 90 + piece)));
		const tail = Math.max(0, head - reach * (0.2 + 0.35 * quick) * (1 - age) - blast * 0.04);
		const wide = Math.max(
			1.5,
			blast * 0.045 * (0.5 + chance(seed, 110 + piece)) * (1 + 0.4 * toward)
		);
		const glow = dying * (0.6 + 0.9 * chance(seed, 130 + piece));
		const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
		const [hx, hy] = [x + sin * head, y - cos * head];
		lights.add('haze', hx, hy, x + sin * tail, y - cos * tail, wide, FIRE, glow);
		lights.glow(hx, hy, wide * 1.6, piece % 3 ? FIRE : WHITE, glow * 1.2);
	}
}

/**
 * What's left of a missile or mine that broke up on a shield: bits of casing that tumble back the
 * way it came, one of them still burning.
 */
function drawPieces(
	{ lights }: ShotStage,
	x: number,
	y: number,
	boom: DrawnBoom,
	seed: number
): void {
	const { weapon, seconds } = boom;
	const age = 1 - boom.left / seconds;
	const since = age * seconds;
	const back = (boom.crunch ?? 0) + Math.PI;
	const shrink = Math.min(1, (1 - age) * 3);
	const pieces = 4 + Math.floor(chance(seed, 200) * 4);
	for (let piece = 0; piece < pieces; piece++) {
		const turn = back + (chance(seed, 210 + piece) - 0.5) * 2.8;
		const far = (45 + 150 * chance(seed, 230 + piece)) * since;
		const spin = chance(seed, 250 + piece) * 6.3 + (chance(seed, 270 + piece) - 0.5) * 18 * since;
		const long = weapon.length * (0.07 + 0.11 * chance(seed, 290 + piece));
		const wide =
			Math.max(0.8, drawnWidth(weapon) * (0.16 + 0.2 * chance(seed, 310 + piece))) * shrink;
		const [px, py] = [x + Math.sin(turn) * far, y - Math.cos(turn) * far];
		const [dx, dy] = [Math.sin(spin) * long, -Math.cos(spin) * long];
		// It catches the light as it turns over.
		const shade = (0.22 + 0.3 * chance(seed, 330 + piece)) * (0.75 + 0.25 * Math.sin(spin * 2));
		const steel: LinearColor = [shade, shade * 1.02, shade * 1.1];
		if (piece === 0) lights.glow(px, py, wide * 4, FIRE, (1 - age) ** 2 * 0.9);
		lights.add('line', px - dx, py - dy, px + dx, py + dy, wide, steel, 1, true);
	}
}

/** Adds something going off: its light, and its fire and waves. */
export function drawBoom(stage: ShotStage, cx: number, cy: number, boom: DrawnBoom): void {
	const { lights, blasts } = stage;
	const { weapon, blast, left, seconds } = boom;
	const seed = boom.seed ?? chance(boom.x * 0.013, boom.y * 0.017);
	const age = 1 - left / seconds;
	const tint = shownAs(weapon.color);
	const [x, y] = [cx + boom.x, cy + boom.y];
	const dying = (1 - age) ** 2;
	if (weapon.type === 'emp') {
		// Hardly any fire: rings racing out every which way, and a flicker in the middle.
		const out = 0.12 + 0.88 * (1 - (1 - age) ** 2);
		for (const [ring, reach] of [1.25, 1, 0.78].entries()) {
			const facing = facingOf(seed, ring * 3, 0.15, 0.8);
			const strength = dying * (1.5 - ring * 0.3);
			blasts.ring(x, y, blast * reach, tint, out, seed + ring, strength, 0.04, facing);
		}
		if (!blasts.ready) lights.ring(x, y, blast * (0.15 + 1.1 * age), tint, dying * 1.3);
		lights.glow(x, y, blast * 0.9, tint, dying * 0.35 * (0.6 + Math.random() * 0.8));
		lights.glow(x, y, blast * 0.2 * (1 - age), WHITE, (1 - age) ** 3 * 2);
		return;
	}
	if (boom.flash || !blasts.ready) {
		lights.glow(x, y, blast * (0.4 + 0.8 * age), tint, dying * 1.4);
		lights.glow(x, y, blast * 0.35 * (1 - age), WHITE, (1 - age) ** 3 * 2);
		return;
	}
	const fiery = weapon.type === 'explosive';
	const heavy = blast >= HEAVY_BLAST && boom.crunch === undefined;
	if (heavy) drawShockwave(stage, x, y, blast, seed, age, tint);
	// The light it throws around, and the flash in the middle of it.
	lights.glow(x, y, blast * (0.5 + 0.95 * age), tint, dying * 0.5);
	lights.glow(x, y, blast * 0.4 * (1 - age), WHITE, (1 - age) ** 3 * 2);
	const fire = fiery ? 1 : 0;
	blasts.ball(x, y, blast * 0.8, tint, age, seed, 1.25, fire);
	// Smaller bursts go off around the first, each a little later and its own way out.
	const bursts = Math.min(6, Math.floor((2 + blast / 45) * (fiery ? 1 : 0.5)));
	for (let burst = 0; burst < bursts; burst++) {
		const turn = chance(seed, burst) * Math.PI * 2;
		const toward = chance(seed, burst + 10) * 1.4 - 0.7;
		const own = (age - chance(seed, burst + 20) * 0.3) / (0.6 + 0.25 * chance(seed, burst + 30));
		if (own < 0 || own >= 1) continue;
		const reach = blast * (0.22 + 0.32 * chance(seed, burst + 40)) * (0.6 + 0.4 * own);
		const far = reach * Math.sqrt(1 - toward * toward);
		const size = blast * (0.27 + 0.23 * chance(seed, burst + 50));
		const [bx, by] = [x + Math.cos(turn) * far, y + Math.sin(turn) * far];
		blasts.ball(bx, by, size, tint, own, seed + burst * 0.37, 1.1, fire);
	}
	if (boom.crunch !== undefined) drawPieces(stage, x, y, boom, seed);
	if (fiery && !heavy) {
		const out = 0.2 + 0.8 * Math.sqrt(age);
		blasts.ring(
			x,
			y,
			blast * 1.3,
			FIRE,
			out,
			seed,
			dying * 0.7,
			0.05,
			facingOf(seed, 7, 0.25, 0.75)
		);
	}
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
