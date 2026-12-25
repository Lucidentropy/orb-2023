import { GOODS } from '$lib/data/orbitalVelocity/goods';
import { LODE_COLORS } from '$lib/data/orbitalVelocity/mining';
import { cratesOf } from '$lib/data/orbitalVelocity/plunder';
import type { GoodId } from '$lib/types/orbitalVelocity';

/** Seconds a crate drifts before it's lost, and the last of them it spends fading. */
const LIFE = 150;
const FADING = 12;
/** Seconds before a crate the pilot put out themselves can be picked up again. */
const OWN_WAIT = 4;
/** How fast crates are thrown out, in pixels per second, and how quickly they slow. */
const THROW = 70;
const DRAG = 0.35;
const SIZE = 9;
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

interface Crate {
	x: number;
	y: number;
	vx: number;
	vy: number;
	good: GoodId;
	tons: number;
	age: number;
	turn: number;
	loose?: boolean;
}

interface Scooper {
	x: number;
	y: number;
	vx: number;
	vy: number;
	reach: number;
	pull: number;
}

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

/** Cargo drifting in space: put out of a hold, spilled from a wreck, or broken off a rock. Only in this browser. */
export class Crates {
	private drifting: Crate[] = [];

	/** Throws a load out around a place, split into crates. `own` ones can't be picked straight back up. */
	spill(
		at: { x: number; y: number; vx?: number; vy?: number },
		good: GoodId,
		tons: number,
		own = false
	): void {
		for (const load of cratesOf(tons)) {
			const way = Math.random() * Math.PI * 2;
			const speed = THROW * (0.4 + Math.random() * 0.6);
			this.drifting.push({
				x: at.x,
				y: at.y,
				vx: (at.vx ?? 0) * 0.6 + Math.sin(way) * speed,
				vy: (at.vy ?? 0) * 0.6 - Math.cos(way) * speed,
				good,
				tons: load,
				age: own ? -OWN_WAIT : 0,
				turn: Math.random() * Math.PI
			});
		}
	}

	drop({ x, y, radius }: { x: number; y: number; radius: number }, good: GoodId, tons: number) {
		const count = Math.min(MOST_LUMPS, Math.ceil(tons / LUMP));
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
		room: (good: GoodId) => number
	): { taken: { good: GoodId; tons: number }[]; full: boolean } {
		const taken: { good: GoodId; tons: number }[] = [];
		let full = false;
		this.drifting = this.drifting.filter((crate) => {
			crate.age += dt;
			const { loose, good, tons } = crate;
			if (loose && me?.pull && crate.age > LOOSE_WAIT && tons <= room(good))
				this.suck(crate, me, dt);
			crate.x += crate.vx * dt;
			crate.y += crate.vy * dt;
			const slow = Math.max(0, 1 - DRAG * dt);
			crate.vx *= slow;
			crate.vy *= slow;
			crate.turn += dt * 0.6;
			if (crate.age > (loose ? LOOSE_LIFE : LIFE)) return false;
			if (!me || !ready || crate.age < (loose ? LOOSE_WAIT : 0)) return true;
			if (Math.hypot(crate.x - me.x, crate.y - me.y) > me.reach) return true;
			// One at a time, as the server takes them.
			if (taken.length) return true;
			if (tons > room(good)) {
				full = true;
				return true;
			}
			taken.push({ good, tons });
			return false;
		});
		return { taken, full };
	}

	/** Draws them over the game, with what's in the ones close to the middle of the view. */
	draw(
		ctx: CanvasRenderingContext2D,
		onScreen: (place: { x: number; y: number }) => [number, number],
		near: number,
		color: string,
		letters: string
	): void {
		if (!this.drifting.length) return;
		ctx.save();
		ctx.strokeStyle = ctx.fillStyle = color;
		ctx.lineWidth = 1.5;
		ctx.font = `12px ${letters}`;
		ctx.textAlign = 'center';
		const size = Math.max(4, SIZE * Math.min(1.5, near * 1.6));
		for (const crate of this.drifting) {
			const [x, y] = onScreen(crate);
			if (x < -40 || y < -40 || x > ctx.canvas.width + 40 || y > ctx.canvas.height + 40) continue;
			ctx.globalAlpha = Math.max(
				0.15,
				Math.min(1, ((crate.loose ? LOOSE_LIFE : LIFE) - crate.age) / FADING)
			);
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate(crate.turn);
			if (crate.loose) {
				lump(ctx, crate, size, color);
				ctx.restore();
				continue;
			}
			ctx.strokeRect(-size / 2, -size / 2, size, size);
			ctx.beginPath();
			ctx.moveTo(-size / 2, 0);
			ctx.lineTo(size / 2, 0);
			ctx.stroke();
			ctx.restore();
			ctx.fillText(`${GOODS[crate.good].name} · ${crate.tons} t`, x, y + size + 12);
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
