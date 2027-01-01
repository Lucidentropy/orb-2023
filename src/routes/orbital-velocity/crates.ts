import { GOODS } from '$lib/data/orbitalVelocity/goods';
import { LODE_COLORS } from '$lib/data/orbitalVelocity/mining';
import { rockFindName } from '$lib/data/orbitalVelocity/rockFinds';
import { spareName } from '$lib/data/orbitalVelocity/spares';
import { fromHex } from '$lib/orbitalVelocity/colors';
import { CRATE_DRAG, CRATE_LIFE, HAUL, MOST_ADRIFT } from '$lib/orbitalVelocity/drift';
import { hashText } from '$lib/orbitalVelocity/random';
import type {
	AdriftCrate,
	CrateMotion,
	GoodId,
	LinearColor,
	RockFind,
	Spare
} from '$lib/types/orbitalVelocity';
import { shownAs } from './shotDrawing';
import type { Stage } from './stage';

/** The last seconds of a crate, which it spends fading. */
const FADING = 12;
/** Seconds before a crate the pilot put out themselves can be picked up again. */
const OWN_WAIT = 4;
/** How fast lumps are thrown out of a rock, in pixels per second. */
const THROW = 70;
/** The share of the way a crate goes at once to where another pilot has it. */
const CATCH_UP = 0.6;
const SIZE = 9;
/** The size of a crate with next to nothing in it and of a full one, and the least of it there is on screen, in pixels. */
const CRATE_SIZES = [9, 19];
const FULL = 40;
const SMALLEST = 7;
/** The same for something rare out of a rock. */
const FIND = { size: 34, smallest: 22 };
/** How long a tractor beam's pull lasts after it lets go, in seconds. */
const HAUL_SECONDS = 0.3;
const LOOSE_LIFE = 75;
const LOOSE_WAIT = 0.6;
const LUMP = 2;
const MOST_LUMPS = 6;
const PULL = { far: 90, near: 420, gives: 5 };
const LUMP_SHAPE = [
	[-0.9, -0.3],
	[-0.2, -1],
	[0.8, -0.6],
	[1, 0.3],
	[0.1, 0.9],
	[-0.8, 0.6]
];

export interface Crate {
	/** What the server knows it by. Lumps out of rocks are only here, and have none. */
	id?: string;
	x: number;
	y: number;
	vx: number;
	vy: number;
	good: GoodId;
	tons: number;
	/** Equipment, for a crate that has that in it and none of the good. */
	spare?: Spare;
	/** Something special out of a rock, in place of any goods. */
	find?: RockFind;
	/** Whether it was cut off a wreck. */
	salvaged?: boolean;
	age: number;
	turn: number;
	loose?: boolean;
	/** The pull of the tractor beam it's in, and the seconds until that wears off. */
	hauled?: { pull: number; left: number };
}

interface Scooper {
	x: number;
	y: number;
	vx: number;
	vy: number;
	reach: number;
	pull: number;
}

const COLORS: Partial<Record<GoodId, string>> = {
	...LODE_COLORS,
	water: '#4d9de0',
	food: '#7fb653',
	textiles: '#c56f9d',
	chemicals: '#e0c341',
	machinery: '#d9822b',
	electronics: '#3fb8a5',
	medical: '#e8e8ec',
	luxuries: '#9a6bd6',
	arms: '#6f7d4e',
	stims: '#d64550',
	fruit: '#f0a030',
	compost: '#7a5c3c',
	wine: '#96304f',
	vintage: '#7a1f3d',
	vinegar: '#c9b46b'
};
const PLAIN: LinearColor = [0.6, 0.6, 0.62];
const GEAR = shownAs(fromHex('#ffc83d'));
const PRIZE = shownAs(fromHex('#c77dff'));
const paints = new Map<GoodId, LinearColor>();

/** What's in a crate, by name. */
export const crateName = ({ good, spare, find }: Pick<Crate, 'good' | 'spare' | 'find'>): string =>
	find ? rockFindName(find) : spare ? spareName(spare) : GOODS[good].name;

/** The same with how much of it there is. */
export const crateText = (crate: Crate): string =>
	crate.find ? crateName(crate) : `${crateName(crate)} · ${crate.tons} t`;

function paintOf(good: GoodId): LinearColor {
	let paint = paints.get(good);
	if (!paint) paints.set(good, (paint = COLORS[good] ? shownAs(fromHex(COLORS[good])) : PLAIN));
	return paint;
}

const sizeOf = ({ tons }: Crate) =>
	CRATE_SIZES[0] + (CRATE_SIZES[1] - CRATE_SIZES[0]) * Math.cbrt(Math.min(1, tons / FULL));

function lump(ctx: CanvasRenderingContext2D, { good, tons }: Crate, size: number, usual: string) {
	const half = size * (0.35 + Math.min(tons, 8) * 0.06);
	ctx.beginPath();
	for (const [x, y] of LUMP_SHAPE) ctx.lineTo(x * half, y * half);
	ctx.closePath();
	ctx.fillStyle = LODE_COLORS[good] ?? usual;
	ctx.fill();
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
	ctx.lineWidth = 1;
	ctx.stroke();
}

/** Cargo drifting in space. Crates are the server's and the same for everyone, and lumps out of rocks are only in this browser. */
export class Crates {
	private drifting: Crate[] = [];

	/** Adds crates the server says are adrift, in place of the ones known so far if it's `all` of them. */
	receive(crates: AdriftCrate[], all: boolean, me: string): void {
		if (all) this.drifting = this.drifting.filter(({ loose }) => loose);
		for (const { id, by, age, x, y, vx, vy, ...load } of crates) {
			this.remove(id);
			const turn = ((hashText(id) % 1000) / 1000) * Math.PI;
			const waited = by === me ? age - OWN_WAIT : age;
			const { good, tons, spare, find, salvaged } = load;
			const motion = { x, y, vx, vy };
			this.drifting.push({ id, good, tons, spare, find, salvaged, ...motion, age: waited, turn });
		}
		if (this.drifting.length > MOST_ADRIFT)
			this.drifting.splice(0, this.drifting.length - MOST_ADRIFT);
	}

	remove(id: string): void {
		this.drifting = this.drifting.filter((crate) => crate.id !== id);
	}

	/** Moves a crate toward where another pilot's tractor beam has it. */
	move(id: string, { x, y, vx, vy }: CrateMotion): void {
		const crate = this.drifting.find((one) => one.id === id);
		if (!crate) return;
		crate.x += (x - crate.x) * CATCH_UP;
		crate.y += (y - crate.y) * CATCH_UP;
		Object.assign(crate, { vx, vy });
	}

	drop(
		{ x, y, radius }: { x: number; y: number; radius: number },
		good: GoodId,
		tons: number,
		heavier = 1
	) {
		const count = Math.min(MOST_LUMPS, Math.ceil(tons / (LUMP * heavier)));
		for (let i = 0; i < count; i++) {
			const way = Math.random() * Math.PI * 2;
			const speed = THROW * (0.3 + Math.random() * 0.7);
			this.drifting.push({
				x: x + Math.sin(way) * radius * 0.4,
				y: y - Math.cos(way) * radius * 0.4,
				vx: Math.sin(way) * speed,
				vy: -Math.cos(way) * speed,
				good,
				tons: Math.floor((tons + i) / count),
				age: 0,
				turn: Math.random() * Math.PI,
				loose: true
			});
		}
	}

	/** Has a tractor beam of this strength hold on to a crate for a moment. */
	haul(crate: Crate, pull: number): void {
		crate.hauled = { pull, left: HAUL_SECONDS };
	}

	private reel(crate: Crate, me: Scooper, dt: number): void {
		const { hauled } = crate;
		if (!hauled) return;
		hauled.left -= dt;
		if (hauled.left <= 0) crate.hauled = undefined;
		const [dx, dy] = [me.x - crate.x, me.y - crate.y];
		const far = Math.hypot(dx, dy) || 1;
		const speed = far > me.reach ? HAUL.speed + hauled.pull * HAUL.perPull : 0;
		const gives = Math.min(1, HAUL.gives * dt);
		crate.vx += (me.vx + (dx / far) * speed - crate.vx) * gives;
		crate.vy += (me.vy + (dy / far) * speed - crate.vy) * gives;
	}

	withId(id: string): Crate | undefined {
		return this.drifting.find((crate) => crate.id === id);
	}

	/** Whether a crate is still adrift. */
	has(crate: Crate): boolean {
		return this.drifting.includes(crate);
	}

	/** The crate closest to a place, within `reach`, of those that `fits` says yes to. */
	nearest(
		{ x, y }: { x: number; y: number },
		reach = Infinity,
		fits: (crate: Crate) => boolean = () => true
	): Crate | null {
		let found: Crate | null = null;
		for (const crate of this.drifting) {
			if (crate.loose) continue;
			const far = Math.hypot(crate.x - x, crate.y - y);
			if (far <= reach && fits(crate)) [found, reach] = [crate, far];
		}
		return found;
	}

	/** Every crate, for the radar. */
	get crates(): Crate[] {
		return this.drifting.filter(({ loose }) => !loose);
	}

	private suck(lump: Crate, me: Scooper, dt: number): void {
		const [dx, dy] = [me.x - lump.x, me.y - lump.y];
		const far = Math.hypot(dx, dy) || 1;
		const left = (far - me.reach) / me.pull;
		if (left > 1) return;
		const speed = PULL.far + PULL.near * (1 - Math.max(0, left));
		const gives = Math.min(1, PULL.gives * dt);
		lump.vx += (me.vx + (dx / far) * speed - lump.vx) * gives;
		lump.vy += (me.vy + (dy / far) * speed - lump.vy) * gives;
	}

	/**
	 * Moves the crates, and hands back the ones `me` flew over or pulled in that it has `room` for.
	 * Returns `full` when it came to one it couldn't take. `ready` is whether it can take one right now.
	 */
	step(
		dt: number,
		me: Scooper | null,
		ready: boolean,
		room: (crate: Crate) => number
	): { taken: Crate[]; full: boolean } {
		const taken: Crate[] = [];
		let full = false;
		this.drifting = this.drifting.filter((crate) => {
			crate.age += dt;
			const { loose, tons } = crate;
			if (loose && me?.pull && crate.age > LOOSE_WAIT && tons <= room(crate))
				this.suck(crate, me, dt);
			if (me) this.reel(crate, me, dt);
			crate.x += crate.vx * dt;
			crate.y += crate.vy * dt;
			const slow = Math.max(0, 1 - CRATE_DRAG * dt);
			crate.vx *= slow;
			crate.vy *= slow;
			if (loose) crate.turn += dt * 0.6;
			if (crate.age > (loose ? LOOSE_LIFE : CRATE_LIFE)) return false;
			if (!me || !ready || (crate.age < (loose ? LOOSE_WAIT : 0) && !crate.hauled)) return true;
			if (Math.hypot(crate.x - me.x, crate.y - me.y) > me.reach) return true;
			// One at a time, as the server takes them.
			if (taken.length) return true;
			if (tons > room(crate)) {
				full = true;
				return true;
			}
			taken.push(crate);
			return false;
		});
		return { taken, full };
	}

	/** Adds the crates to a stage whose system origin is at (`cx`, `cy`), seen at a zoom of `near`. */
	addModels(stage: Stage, cx: number, cy: number, near: number, calm: boolean): void {
		for (const crate of this.drifting) {
			if (crate.loose) continue;
			const left = Math.min(1, (CRATE_LIFE - crate.age) / FADING);
			const seed = crate.turn / Math.PI;
			if (crate.find) {
				const size = Math.max(FIND.size, FIND.smallest / near) * left;
				const [x, y] = [cx + crate.x, cy + crate.y];
				stage.shotModels.add(
					'card' in crate.find ? 'stars-card' : 'stray-helmet',
					x,
					y,
					{ length: size, width: size },
					PRIZE,
					{ heading: seed * 0.8, age: calm ? 0 : crate.age, seed: 0, lamp: 0.8, motor: 0 }
				);
				stage.lights.glow(x, y, size * 1.6, PRIZE, 0.4 * left);
				continue;
			}
			const size = Math.max(sizeOf(crate), SMALLEST / near) * left;
			stage.shotModels.add(
				'crate',
				cx + crate.x,
				cy + crate.y,
				{ length: size, width: size },
				crate.spare ? GEAR : paintOf(crate.good),
				{
					heading: crate.turn,
					age: calm ? 0 : (crate.age + OWN_WAIT) * (0.6 + seed),
					seed,
					lamp: 0,
					motor: 0
				}
			);
		}
	}

	/** Draws the lumps out of rocks over the game, and what's in the `named` crates and rare finds under them, except the `targeted` one. */
	draw(
		ctx: CanvasRenderingContext2D,
		onScreen: (place: { x: number; y: number }) => [number, number],
		scaleAt: (place: { x: number; y: number }) => number,
		color: string,
		letters: string,
		named: ReadonlySet<Crate | null>,
		targeted: Crate | null
	): void {
		if (!this.drifting.length) return;
		ctx.save();
		ctx.fillStyle = color;
		ctx.font = `12px ${letters}`;
		ctx.textAlign = 'center';
		for (const crate of this.drifting) {
			if (!crate.loose && (crate === targeted || (!crate.find && !named.has(crate)))) continue;
			const [x, y] = onScreen(crate);
			if (x < -40 || y < -40 || x > ctx.canvas.width + 40 || y > ctx.canvas.height + 40) continue;
			const near = scaleAt(crate);
			if (!crate.loose) {
				const size = crate.find
					? Math.max(FIND.size * near, FIND.smallest) / 2
					: Math.max(sizeOf(crate) * near, SMALLEST);
				ctx.fillText(crateText(crate), x, y + size + 14);
				continue;
			}
			ctx.save();
			ctx.globalAlpha = Math.max(0.15, Math.min(1, (LOOSE_LIFE - crate.age) / FADING));
			ctx.translate(x, y);
			ctx.rotate(crate.turn);
			lump(ctx, crate, Math.max(4, SIZE * Math.min(1.5, near * 1.6)), color);
			ctx.restore();
		}
		ctx.restore();
	}

	get count(): number {
		return this.drifting.length;
	}

	clear(): void {
		this.drifting = [];
	}
}
