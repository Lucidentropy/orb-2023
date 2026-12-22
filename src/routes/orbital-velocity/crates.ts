import { GOODS } from '$lib/data/orbitalVelocity/goods';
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

interface Crate {
	x: number;
	y: number;
	vx: number;
	vy: number;
	good: GoodId;
	tons: number;
	age: number;
	turn: number;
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

	/**
	 * Moves the crates, and hands back the ones a ship at `me` flew over that it has `room` for.
	 * Returns `full` when it flew over one it couldn't take.
	 */
	step(
		dt: number,
		me: { x: number; y: number } | null,
		reach: number,
		room: number
	): { taken: { good: GoodId; tons: number }[]; full: boolean } {
		const taken: { good: GoodId; tons: number }[] = [];
		let full = false;
		let left = room;
		this.drifting = this.drifting.filter((crate) => {
			crate.age += dt;
			crate.x += crate.vx * dt;
			crate.y += crate.vy * dt;
			const slow = Math.max(0, 1 - DRAG * dt);
			crate.vx *= slow;
			crate.vy *= slow;
			crate.turn += dt * 0.6;
			if (crate.age > LIFE) return false;
			if (!me || crate.age < 0 || Math.hypot(crate.x - me.x, crate.y - me.y) > reach) return true;
			// One at a time, as the server takes them.
			if (taken.length) return true;
			if (crate.tons > left) {
				full = true;
				return true;
			}
			left -= crate.tons;
			taken.push({ good: crate.good, tons: crate.tons });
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
			ctx.globalAlpha = Math.max(0.15, Math.min(1, (LIFE - crate.age) / FADING));
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate(crate.turn);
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
