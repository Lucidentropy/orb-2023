import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { REGIONS } from '$lib/data/orbitalVelocity/regions';
import { toHex } from '$lib/orbitalVelocity/colors';
import { ZONE_MAP_REACH } from '$lib/data/orbitalVelocity/outfits';
import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { Outfit, OutfitEffects } from '$lib/types/orbitalVelocity';

/** The size of the view in CSS pixels, seconds since it started, and the interface's colors. */
interface Sketch {
	ctx: CanvasRenderingContext2D;
	w: number;
	h: number;
	t: number;
	ink: string;
	outfit: Outfit;
}

/** How something that isn't a weapon is shown at work. */
export type Scene =
	/** Something shoots at the ship, whose shield is up or down. */
	| { kind: 'guard'; shield: boolean }
	/** Missiles come in and get lost. */
	| { kind: 'jam' }
	/** Bots mend a damaged ship. */
	| { kind: 'mend' }
	| { kind: 'fly'; how: 'boost' | 'fast' | 'turn' | 'retro' | 'damp' | 'nose' | 'gather' }
	| { kind: 'jump'; moving: boolean }
	| { kind: 'hide'; quick: boolean; escorts: boolean }
	/** Drawn as a diagram, around the ship if there's one. */
	| { kind: 'sketch'; ship: boolean; draw: (sketch: Sketch) => void };

const TAU = Math.PI * 2;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
/** Seconds into a cycle that repeats, and how far through it that is. */
const cycle = (t: number, seconds: number) => (t % seconds) / seconds;

function dot({ ctx }: Sketch, x: number, y: number, radius: number, color: string, alpha = 1) {
	ctx.globalAlpha = alpha;
	ctx.fillStyle = color;
	ctx.beginPath();
	ctx.arc(x, y, radius, 0, TAU);
	ctx.fill();
	ctx.globalAlpha = 1;
}

function circle(
	{ ctx }: Sketch,
	x: number,
	y: number,
	radius: number,
	color: string,
	alpha = 1,
	dash: number[] = []
) {
	ctx.globalAlpha = alpha;
	ctx.strokeStyle = color;
	ctx.lineWidth = 1.5;
	ctx.setLineDash(dash);
	ctx.beginPath();
	ctx.arc(x, y, Math.max(0, radius), 0, TAU);
	ctx.stroke();
	ctx.setLineDash([]);
	ctx.globalAlpha = 1;
}

function label({ ctx }: Sketch, text: string, x: number, y: number, color: string, alpha = 1) {
	ctx.globalAlpha = alpha;
	ctx.fillStyle = color;
	ctx.font = "14px 'Ropa Sans', sans-serif";
	ctx.textAlign = 'center';
	ctx.fillText(text, x, y);
	ctx.globalAlpha = 1;
}

function brackets({ ctx }: Sketch, x: number, y: number, half: number, color: string) {
	const arm = half * 0.4;
	ctx.strokeStyle = color;
	ctx.lineWidth = 2;
	ctx.beginPath();
	for (const [sx, sy] of [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1]
	]) {
		ctx.moveTo(x + sx * half, y + sy * (half - arm));
		ctx.lineTo(x + sx * half, y + sy * half);
		ctx.lineTo(x + sx * (half - arm), y + sy * half);
	}
	ctx.stroke();
}

/** Things a ping finds, as shares of the view from its middle, with how heavy each is. */
const CONTACTS = [
	{ x: -0.3, y: -0.27, mass: 1, faction: 'blue', cargo: 'Machinery, 12 t' },
	{ x: 0.27, y: -0.33, mass: 0.35, faction: 'red', cargo: 'Nothing' },
	{ x: 0.35, y: 0.1, mass: 0.6, faction: 'gold', cargo: 'Ore, 40 t' },
	{ x: -0.36, y: 0.2, mass: 0.2, faction: 'teal', cargo: 'Food, 5 t' },
	{ x: 0.12, y: 0.36, mass: 0.8, faction: 'pirates', cargo: 'Arms, 8 t' }
] as const;

type Contact = (typeof CONTACTS)[number];

/** Everything around the ship, drifting a little. */
function contacts(sketch: Sketch, show: (contact: Contact, x: number, y: number) => void) {
	const { w, h, t } = sketch;
	CONTACTS.forEach((contact, index) =>
		show(
			contact,
			w / 2 + contact.x * w + Math.sin(t * 0.5 + index) * 8,
			h / 2 + contact.y * h + Math.cos(t * 0.4 + index * 2) * 8
		)
	);
}

/** A ping going out from the ship, and what it finds, which `show` draws once the ping has passed it. */
function ping(
	sketch: Sketch,
	show: (contact: Contact, x: number, y: number, alpha: number, index: number) => void,
	{ seconds = 3.6, reach = 1, usual = false } = {}
) {
	const { w, h, t, ink } = sketch;
	const [cx, cy] = [w / 2, h / 2];
	const through = cycle(t, seconds);
	const most = Math.hypot(w, h) * 0.5;
	const front = Math.min(1, through * 1.8) * most * reach;
	circle(sketch, cx, cy, front, ink, 0.8 * clamp(1.6 - through * 2.4));
	circle(sketch, cx, cy, front * 0.94, ink, 0.3 * clamp(1.6 - through * 2.4));
	if (usual) circle(sketch, cx, cy, most * 0.45, ink, 0.4, [4, 6]);
	CONTACTS.forEach((contact, index) => {
		const [x, y] = [cx + contact.x * w, cy + contact.y * h];
		const far = Math.hypot(x - cx, y - cy);
		if (front < far) return;
		show(contact, x, y, clamp((1 - through) * 3), index);
	});
}

function people(sketch: Sketch, count: number) {
	const { ctx, w, h, t, ink } = sketch;
	const columns = Math.ceil(Math.sqrt((count * w * 1.7) / h));
	const rows = Math.ceil(count / columns);
	const size = Math.min((w * 0.8) / columns / 0.6, (h * 0.75) / rows, 64);
	const [left, top] = [(w - columns * size * 0.6) / 2, (h - rows * size) / 2];
	const seated = Math.ceil(clamp(cycle(t, 5) * 1.8) * count);
	ctx.fillStyle = ink;
	for (let i = 0; i < count; i++) {
		const x = left + ((i % columns) + 0.5) * size * 0.6;
		const y = top + Math.floor(i / columns) * size;
		ctx.globalAlpha = i < seated ? 0.95 : 0.15;
		ctx.beginPath();
		ctx.arc(x, y + size * 0.24, size * 0.13, 0, TAU);
		ctx.fill();
		ctx.fillRect(x - size * 0.17, y + size * 0.42, size * 0.34, size * 0.42);
	}
	ctx.globalAlpha = 1;
}

/** A hold with room for ten boxes, and `extra` more that are added to it. */
function crates(sketch: Sketch, extra: number) {
	const { ctx, w, h, t, ink } = sketch;
	const columns = 5;
	const count = 10 + extra;
	const rows = Math.ceil(count / columns);
	const size = Math.min((w * 0.7) / columns, (h * 0.75) / rows, 48);
	const [left, floor] = [(w - columns * size) / 2, (h + rows * size) / 2];
	const through = cycle(t, 5) * 1.6;
	for (let i = 0; i < count; i++) {
		const added = i >= 10;
		const arrived = added ? clamp((through - (i - 10) / extra) * 6) : 1;
		if (!arrived) continue;
		const x = left + (i % columns) * size + 2;
		const y = floor - (Math.floor(i / columns) + 1) * size + 2 - (1 - arrived) * 40;
		ctx.globalAlpha = arrived * (added ? 1 : 0.4);
		ctx.strokeStyle = added ? 'white' : ink;
		ctx.lineWidth = 1.5;
		ctx.strokeRect(x, y, size - 4, size - 4);
		ctx.beginPath();
		ctx.moveTo(x, y);
		ctx.lineTo(x + size - 4, y + size - 4);
		ctx.moveTo(x + size - 4, y);
		ctx.lineTo(x, y + size - 4);
		ctx.globalAlpha *= 0.4;
		ctx.stroke();
	}
	ctx.globalAlpha = 1;
}

/** A map that fills in, one jump at a time from the middle or all of it in one color. */
function map(sketch: Sketch, color: string, jumps: number | null) {
	const { ctx, w, h, t, outfit } = sketch;
	const random = seededRandom(hashText(jumps ? 'map' : outfit.id));
	const places = Array.from({ length: 22 }, (_, i) => {
		const turn = i * 2.4 + random() * 0.6;
		const far = i ? 0.13 + 0.33 * Math.sqrt(i / 22) : 0;
		return { x: w / 2 + Math.cos(turn) * far * w, y: h / 2 + Math.sin(turn) * far * h, step: 0 };
	});
	const links: [number, number][] = [];
	places.forEach((place, i) => {
		if (!i) return;
		const near = places
			.slice(0, i)
			.map((other, at) => ({ at, far: Math.hypot(other.x - place.x, other.y - place.y) }))
			.sort((a, b) => a.far - b.far)[0];
		place.step = places[near.at].step + 1;
		links.push([near.at, i]);
	});
	const through = cycle(t, 5) * 1.7;
	const known = (i: number) => {
		if (jumps) return places[i].step <= jumps && through > places[i].step * 0.3;
		return through > i / places.length;
	};
	ctx.lineWidth = 1.5;
	ctx.strokeStyle = color;
	for (const [from, to] of links) {
		ctx.globalAlpha = known(from) && known(to) ? 0.7 : 0.1;
		ctx.beginPath();
		ctx.moveTo(places[from].x, places[from].y);
		ctx.lineTo(places[to].x, places[to].y);
		ctx.stroke();
	}
	places.forEach(({ x, y }, i) => dot(sketch, x, y, i ? 5 : 7, color, known(i) ? 1 : 0.18));
	if (jumps) circle(sketch, places[0].x, places[0].y, 13, 'white', 0.9);
}

function hops(sketch: Sketch) {
	const { ctx, w, h, t, ink } = sketch;
	const places = [0.42, 0.62, 0.36, 0.58, 0.45].map((y, i) => ({
		x: w * (0.14 + i * 0.18),
		y: h * y
	}));
	const last = places.length - 1;
	const through = Math.min(last, cycle(t, 6) * (last + 0.8));
	const at = Math.min(last - 1, Math.floor(through));
	const along = clamp((through - at - 0.35) / 0.65) ** 2;
	const [from, to] = [places[at], places[at + 1]];
	ctx.lineWidth = 1.5;
	ctx.strokeStyle = ink;
	ctx.globalAlpha = 0.5;
	ctx.beginPath();
	for (const { x, y } of places) ctx.lineTo(x, y);
	ctx.stroke();
	places.forEach(({ x, y }, i) => dot(sketch, x, y, 6, ink, i <= at + along ? 1 : 0.3));
	circle(sketch, places[last].x, places[last].y, 13, ink, 0.8);
	dot(sketch, from.x + (to.x - from.x) * along, from.y + (to.y - from.y) * along, 4, 'white');
}

/** Two probes coming down on opposite sides of a planet, and the ground each one scans. */
function probes(sketch: Sketch, grade: number) {
	const { ctx, w, h, t, ink } = sketch;
	const radius = Math.min(w, h) * 0.32;
	const [cx, cy] = [w / 2, h / 2];
	const pairs = [4, 3, 1][grade - 1] ?? 1;
	const at = cycle(t, 1.2 + pairs * 1.3) * (1.2 + pairs * 1.3);
	dot(sketch, cx, cy, radius, ink, 0.12);
	for (let pair = 0; pair < pairs; pair++) {
		const age = at - pair * 1.1;
		if (age <= 0) continue;
		const down = clamp(age / 0.9);
		const scanned = clamp((age - 0.9) / 0.7);
		const turn = -0.6 + (pair * Math.PI) / pairs;
		for (const side of [0, Math.PI]) {
			const angle = turn + side;
			const reach = radius * (1.65 - 0.65 * down);
			const swing = angle - (1 - down) * 1.2;
			const wide = (Math.PI / pairs / 2) * 1.04 * scanned;
			ctx.globalAlpha = 0.45;
			ctx.fillStyle = ink;
			ctx.beginPath();
			ctx.moveTo(cx, cy);
			ctx.arc(cx, cy, radius, angle - wide, angle + wide);
			ctx.fill();
			dot(sketch, cx + Math.cos(swing) * reach, cy + Math.sin(swing) * reach, 4, 'white');
		}
	}
	circle(sketch, cx, cy, radius, ink, 0.9);
}

/** The tanks as blocks, with the ones this adds in white. */
function tanks(sketch: Sketch, extra: number) {
	const { ctx, w, h, t } = sketch;
	const count = 4 + extra;
	const wide = Math.min(44, (w * 0.8) / count);
	const left = (w - wide * count) / 2;
	const full = clamp(cycle(t, 4) * 1.6) * count;
	for (let i = 0; i < count; i++) {
		ctx.fillStyle = i < 4 ? '#7ee08a' : 'white';
		ctx.globalAlpha = 0.15;
		ctx.fillRect(left + i * wide + 2, h - 44, wide - 4, 16);
		ctx.globalAlpha = 0.95;
		ctx.fillRect(left + i * wide + 2, h - 44, (wide - 4) * clamp(full - i), 16);
	}
	ctx.globalAlpha = 1;
}

/** How far from a planet a ship has to be to jump, without this and with it. */
function jumpLine(sketch: Sketch, share: number) {
	const { w, h, t, ink, ctx } = sketch;
	const [cx, cy] = [w / 2, h * 1.05];
	const far = h * 0.85;
	const near = far * Math.max(0.35, Math.cbrt(share));
	dot(sketch, cx, cy, h * 0.22, ink, 0.25);
	circle(sketch, cx, cy, far, ink, 0.35, [5, 7]);
	circle(sketch, cx, cy, near, 'white', 0.9, [5, 7]);
	label(sketch, 'Without it', cx + w * 0.3, cy - far * 0.76, ink, 0.8);
	const through = cycle(t, 3.4);
	const leaving = clamp((through - 0.6) * 4);
	const y = cy - h * 0.24 - (near - h * 0.24) * clamp(through / 0.6);
	const streak = leaving ? h * 1.2 * (1 - leaving) : 8;
	ctx.strokeStyle = 'white';
	ctx.globalAlpha = 1 - leaving;
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.moveTo(cx, y);
	ctx.lineTo(cx, y - streak);
	ctx.stroke();
	ctx.globalAlpha = 1;
}

/** People going through a door, one after another. */
function boarders(sketch: Sketch) {
	const { ctx, w, h, t, ink } = sketch;
	const [door, floor] = [w * 0.76, h * 0.62];
	const tall = h * 0.26;
	ctx.strokeStyle = ink;
	ctx.lineWidth = 2;
	ctx.strokeRect(door, floor - tall * 1.25, tall * 0.7, tall * 1.25);
	ctx.beginPath();
	ctx.moveTo(w * 0.06, floor);
	ctx.lineTo(w * 0.94, floor);
	ctx.stroke();
	for (let i = 0; i < 6; i++) {
		const through = cycle(t, 5) * 1.6 - i * 0.12;
		if (through <= 0) continue;
		const x = w * 0.08 + Math.min(1, through) * (door + tall * 0.35 - w * 0.08);
		const step = through < 1 ? Math.abs(Math.sin(through * 40)) * 4 : 0;
		ctx.globalAlpha = clamp((1.02 - through) * 12);
		ctx.fillStyle = 'white';
		ctx.beginPath();
		ctx.arc(x, floor - tall * 0.82 - step, tall * 0.12, 0, TAU);
		ctx.fill();
		ctx.fillRect(x - tall * 0.13, floor - tall * 0.66 - step, tall * 0.26, tall * 0.66);
	}
	ctx.globalAlpha = 1;
}

function diamond(
	{ ctx }: Sketch,
	x: number,
	y: number,
	half: number,
	color: string,
	full: boolean
) {
	ctx.beginPath();
	ctx.moveTo(x, y - half);
	ctx.lineTo(x + half, y);
	ctx.lineTo(x, y + half);
	ctx.lineTo(x - half, y);
	ctx.closePath();
	ctx.lineWidth = 2;
	ctx.strokeStyle = ctx.fillStyle = color;
	if (full) ctx.fill();
	else ctx.stroke();
}

function gather(sketch: Sketch) {
	const { w, h, t, ink } = sketch;
	for (let i = 0; i < 12; i++) {
		const through = cycle(t + i * 0.37, 3);
		const turn = i * 2.4;
		const far = (1 - through * through) * Math.min(w, h) * 0.48;
		const [x, y] = [w / 2 + Math.cos(turn) * far, h / 2 + Math.sin(turn) * far];
		sketch.ctx.globalAlpha = clamp(through * 5) * clamp((1 - through) * 6);
		diamond(sketch, x, y, 5, ink, i % 2 === 0);
	}
	sketch.ctx.globalAlpha = 1;
}

function gatherGas(sketch: Sketch) {
	const { w, h, t, ink } = sketch;
	for (let i = 0; i < 26; i++) {
		const through = cycle(t + i * 0.31, 2.6);
		const turn = i * 2.4 + through * 0.9;
		const far = (1 - through * through) * Math.min(w, h) * 0.5;
		const [x, y] = [w / 2 + Math.cos(turn) * far, h / 2 + Math.sin(turn) * far];
		const shown = clamp(through * 4) * clamp((1 - through) * 4);
		dot(sketch, x, y, 22 * (1 - through) + 3, ink, shown * 0.12);
		dot(sketch, x, y, 9 * (1 - through) + 2, ink, shown * 0.2);
	}
}

/** Lightning that comes down on a rod, again and again. */
function rod(sketch: Sketch) {
	const { ctx, w, h, t, ink } = sketch;
	const [x, top, foot] = [w / 2, h * 0.5, h * 0.85];
	const through = cycle(t, 2.4);
	const light = clamp(through * 20) * clamp(1 - through * 2.2);
	const random = seededRandom(Math.floor(t / 2.4) + 1);
	ctx.strokeStyle = ink;
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.moveTo(x, top);
	ctx.lineTo(x, foot);
	ctx.moveTo(x - w * 0.12, foot);
	ctx.lineTo(x + w * 0.12, foot);
	ctx.stroke();
	ctx.globalAlpha = light;
	ctx.beginPath();
	for (let i = 0; i <= 8; i++) {
		const out = (1 - i / 8) * (random() - 0.5) * w * 0.4;
		ctx.lineTo(x + out, (top * i) / 8);
	}
	ctx.stroke();
	ctx.globalAlpha = 1;
	dot(sketch, x, top, 26, ink, light * 0.3);
	dot(sketch, x, top, 6, ink, 0.5 + light * 0.5);
}

function interference(sketch: Sketch, cleared: number) {
	const { ctx, w, h, t, ink } = sketch;
	const clearing = clamp((cycle(t, 5) - 0.35) * 5) * clamp((1 - cycle(t, 5)) * 12);
	const random = seededRandom(Math.floor(t * 14));
	ctx.fillStyle = ink;
	const specks = Math.round(700 * (1 - cleared * clearing));
	for (let i = 0; i < specks; i++) {
		ctx.globalAlpha = 0.15 + random() * 0.4;
		ctx.fillRect(random() * w, random() * h, 2 + random() * 9, 2);
	}
	ctx.globalAlpha = 1;
	for (const { x, y } of CONTACTS)
		dot(sketch, w / 2 + x * w, h / 2 + y * h, 4, 'white', 0.1 + 0.9 * clearing);
}

/** The ship goes up, and its pod flies off in a straight line. */
function podAway(sketch: Sketch) {
	const { ctx, w, h, t, ink } = sketch;
	const through = cycle(t, 5);
	const reach = Math.min(w, h);
	const [x, y] = [w * 0.3, h * 0.65];
	const blast = clamp((through - 0.3) * 4);
	if (blast < 0.2) diamond(sketch, x, y, reach * 0.07, ink, true);
	if (blast > 0 && blast < 1) {
		dot(sketch, x, y, reach * 0.16 * blast, '#ff9a4a', (1 - blast) * 0.8);
		circle(sketch, x, y, reach * 0.3 * blast, 'white', 1 - blast);
	}
	const flown = clamp((through - 0.12) / 0.75);
	if (!flown) return;
	const [px, py] = [x + w * 0.45 * flown, y - h * 0.35 * flown];
	ctx.globalAlpha = 0.5 * clamp((1 - through) * 10);
	ctx.strokeStyle = ink;
	ctx.setLineDash([3, 6]);
	ctx.beginPath();
	ctx.moveTo(x, y);
	ctx.lineTo(px, py);
	ctx.stroke();
	ctx.setLineDash([]);
	dot(sketch, px, py, 6, 'white', clamp((1 - through) * 10));
}

const sketch = (draw: (sketch: Sketch) => void, ship = true): Scene => ({
	kind: 'sketch',
	ship,
	draw
});

/**
 * How each effect is shown. An outfit with several is shown by the first it has in this order. The
 * type check asks for an entry when the game gets a new effect.
 */
const SCENES: Record<keyof OutfitEffects, Scene> = {
	afterburner: { kind: 'fly', how: 'boost' },
	retroThrusters: { kind: 'fly', how: 'retro' },
	inertiaDampeners: { kind: 'fly', how: 'damp' },
	inertialess: { kind: 'fly', how: 'nose' },
	autoJump: sketch(hops, false),
	fuelRegen: { kind: 'fly', how: 'gather' },
	speed: { kind: 'fly', how: 'fast' },
	acceleration: { kind: 'fly', how: 'fast' },
	turning: { kind: 'fly', how: 'turn' },
	runningJump: { kind: 'jump', moving: true },
	jumpTime: { kind: 'jump', moving: false },
	jumpMass: sketch((s) => jumpLine(s, s.outfit.effects.jumpMass ?? 1), false),
	shield: { kind: 'guard', shield: true },
	shieldRecharge: { kind: 'guard', shield: true },
	health: { kind: 'guard', shield: false },
	resist: { kind: 'guard', shield: false },
	heatRoom: { kind: 'guard', shield: true },
	cooling: { kind: 'guard', shield: true },
	heatResist: { kind: 'guard', shield: true },
	coolantFlush: { kind: 'guard', shield: true },
	escapePod: sketch(podAway, false),
	healthRepair: { kind: 'mend' },
	jam: { kind: 'jam' },
	cloak: { kind: 'hide', quick: false, escorts: false },
	cloakEscorts: { kind: 'hide', quick: false, escorts: true },
	fade: { kind: 'hide', quick: true, escorts: false },
	scanMass: sketch((s) => contacts(s, ({ mass }, x, y) => dot(s, x, y, 3 + mass * 11, s.ink))),
	scanFaction: sketch((s) =>
		contacts(s, ({ faction }, x, y) => dot(s, x, y, 6, toHex(FACTIONS[faction].color)))
	),
	scanThreats: sketch((s) =>
		contacts(s, ({ faction }, x, y) => {
			const color = faction === 'pirates' ? '#e05a5a' : faction === 'gold' ? '#7ee08a' : s.ink;
			dot(s, x, y, 6, color);
		})
	),
	scanCargo: sketch((s) => {
		const at = CONTACTS[Math.floor(s.t / 1.8) % CONTACTS.length];
		for (const contact of CONTACTS) {
			const [x, y] = [s.w / 2 + contact.x * s.w, s.h / 2 + contact.y * s.h];
			dot(s, x, y, 6, s.ink, contact === at ? 1 : 0.4);
			if (contact !== at) continue;
			brackets(s, x, y, 15, 'white');
			label(s, contact.cargo, x, y + 32, 'white');
		}
	}),
	scanContraband: sketch((s) => {
		const turn = Math.floor(s.t / 1.8);
		const at = CONTACTS[turn % CONTACTS.length];
		for (const contact of CONTACTS) {
			const [x, y] = [s.w / 2 + contact.x * s.w, s.h / 2 + contact.y * s.h];
			dot(s, x, y, 6, s.ink, contact === at ? 1 : 0.4);
			if (contact !== at) continue;
			brackets(s, x, y, 15, 'white');
			label(s, turn % 2 ? 'Contraband' : 'Nothing illegal', x, y + 32, 'white');
		}
	}),
	seesCloaked: sketch((s) =>
		ping(s, (_, x, y, alpha, index) => {
			dot(s, x, y, 5, s.ink, alpha * (index % 2 ? 1 : 0.25));
			if (index % 2) return;
			circle(s, x, y, 11, 'white', alpha, [3, 4]);
			label(s, 'Cloaked', x, y + 28, 'white', alpha);
		})
	),
	pingPower: sketch((s) =>
		ping(s, (_, x, y, alpha) => dot(s, x, y, 5, s.ink, alpha), { usual: true })
	),
	pingRest: sketch((s) =>
		ping(s, (_, x, y, alpha) => dot(s, x, y, 5, s.ink, alpha), { seconds: 1.8 })
	),
	pingOre: sketch((s) =>
		ping(s, (_, x, y, alpha, index) => {
			dot(s, x, y, 13, '#8a8177', 0.7);
			s.ctx.globalAlpha = alpha;
			if (index !== 1) diamond(s, x, y, 9, 'white', index % 2 === 0);
			s.ctx.globalAlpha = 1;
		})
	),
	clearsInterference: sketch((s) => interference(s, s.outfit.effects.clearsInterference ?? 0)),
	scoop: sketch(gather),
	gasScoop: sketch(gatherGas),
	catchesLightning: sketch(rod),
	probes: sketch((s) => probes(s, s.outfit.effects.probes ?? 1), false),
	charts: sketch((s) => map(s, s.ink, s.outfit.effects.charts ?? 1), false),
	zoneMaps: sketch((s) => {
		const region = REGIONS.find(({ id }) => s.outfit.effects.zoneMaps?.includes(id));
		map(s, region ? toHex(region.color) : s.ink, ZONE_MAP_REACH);
	}, false),
	passengers: sketch((s) => people(s, s.outfit.effects.passengers ?? 0), false),
	cargo: sketch((s) => crates(s, Math.round(s.outfit.effects.cargo ?? 0)), false),
	space: sketch((s) => crates(s, Math.round((s.outfit.effects.space ?? 0) * 20)), false),
	boarding: sketch(boarders, false),
	fuel: sketch((s) => tanks(s, Math.max(1, Math.round((s.outfit.effects.fuel ?? 0) / 100))))
};

/** How an outfit without a weapon is shown at work. */
export function sceneOf({ effects }: Outfit): Scene {
	const effect = (Object.keys(SCENES) as (keyof OutfitEffects)[]).find((key) => effects[key]);
	return effect ? SCENES[effect] : sketch(() => {});
}
