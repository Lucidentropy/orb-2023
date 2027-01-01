import { ARTIFACT_MAKERS } from '$lib/data/orbitalVelocity/artifacts';
import { SIGNAL_KINDS, SIGNALS } from '$lib/data/orbitalVelocity/signals';
import { distanceText } from '$lib/orbitalVelocity/units';
import type { LinearColor, PingStats, ShipClassId, Signal } from '$lib/types/orbitalVelocity';
import type { HudPalette } from './hud';
import { traceRing, type Placing } from './radarScale';
import type { Stage } from './stage';

/** The size of one in pixels, and the least of it there is on screen however far out the view is. */
const SIZE = 38;
const SMALLEST = 24;
/** Seconds after arriving that the radar picks something up, until an echo can be back, and what each pixel adds to that. */
const NOTICE = 5;
const ECHO = 0.8;
const ECHO_PIXEL = 1 / 1400;
/** Seconds between two tries at picking the same thing up. */
const AGAIN = 1;

interface Spot {
	x: number;
	y: number;
}

/** The ring around where a ping was sent from that something is on, from its inner to its outer edge. */
export interface EchoRing extends Spot {
	near: number;
	far: number;
}

interface Tracked {
	signal: Signal;
	rings: EchoRing[];
	/** Its place is known, by its echoes or by seeing it. */
	found: boolean;
}

const COLORS: Record<Signal['kind'], LinearColor> = {
	artifact: ARTIFACT_MAKERS.quiet.color,
	strongbox: [0.95, 0.75, 0.3],
	recorder: [1, 0.45, 0.2],
	wreck: [0.5, 0.8, 1],
	equipment: [1, 0.35, 0.7]
};
const MODELS = {
	artifact: 'relic',
	strongbox: 'strongbox',
	recorder: 'recorder',
	equipment: 'recorder'
} as const;

const away = (one: Spot, other: Spot) => Math.hypot(one.x - other.x, one.y - other.y);

/** Hidden signals in the system the ship is in, and what its pings have told about them. */
export class SignalTracker {
	private tracked = new Map<string, Tracked>();
	private echoes: { id: string; from: Spot; in: number; heard: boolean }[] = [];
	/** What the pilot has been told is out there, so that they only hear of each once. */
	private told = new Set<string>();
	private notice = 0;
	private triedAt = -Infinity;
	private time = 0;

	/** Takes the server's list of what's in the system, and keeps what's known about those still on it. */
	receive(signals: Signal[]): void {
		const known = this.tracked;
		this.tracked = new Map(
			signals.map((signal) => [
				signal.id,
				{ ...(known.get(signal.id) ?? { rings: [], found: false }), signal }
			])
		);
		this.notice = this.time + NOTICE;
	}

	clear(): void {
		this.tracked.clear();
		this.echoes = [];
	}

	/** The rings to look for something on. */
	get rings(): EchoRing[] {
		return [...this.tracked.values()].flatMap(({ found, rings }) => (found ? [] : rings));
	}

	/** Those whose place is known. */
	get found(): Signal[] {
		return [...this.tracked.values()].flatMap(({ found, signal }) => (found ? [signal] : []));
	}

	/** All of them, found or not. */
	get hidden(): Signal[] {
		return [...this.tracked.values()].map(({ signal }) => signal);
	}

	/** A ping has gone out, which everything that isn't found yet answers after a moment. */
	ping({ x, y }: Spot, { reach }: Pick<PingStats, 'reach'>): void {
		const hears = Math.max(SIGNALS.hearsLeast, reach * SIGNALS.hears);
		for (const { signal, found } of this.tracked.values()) {
			if (found) continue;
			const far = away(signal, { x, y });
			this.echoes.push({
				id: signal.id,
				from: { x, y },
				in: ECHO + Math.min(far, hears) * ECHO_PIXEL,
				heard: far <= hears
			});
		}
	}

	/** Moves on by `dt` seconds with the ship at `ship`, and returns what there is to tell its pilot. */
	step(dt: number, ship: Spot): string[] {
		this.time += dt;
		const news: string[] = [];
		for (const one of this.tracked.values()) {
			if (one.found || away(one.signal, ship) > SIGNALS.near) continue;
			one.found = true;
			this.told.add(one.signal.id);
			const { kind } = one.signal;
			const then = kind === 'wreck' ? 'look inside' : 'pick it up';
			news.push(`${SIGNAL_KINDS[kind].name} is adrift here. Fly over it to ${then}`);
		}
		for (const echo of this.echoes) echo.in -= dt;
		for (const echo of this.echoes.filter((echo) => echo.in <= 0)) {
			const one = this.tracked.get(echo.id);
			if (one && !one.found) news.push(this.answer(one, echo));
		}
		this.echoes = this.echoes.filter((echo) => echo.in > 0);
		if (this.time >= this.notice)
			for (const { signal, found } of this.tracked.values()) {
				if (found || this.told.has(signal.id)) continue;
				this.told.add(signal.id);
				news.push('The radar picks up a faint signal and loses it again. A ping (R) might find it');
			}
		return news;
	}

	private answer(one: Tracked, { from, heard }: { from: Spot; heard: boolean }): string {
		this.told.add(one.signal.id);
		if (!heard) return 'Something answered the ping, too far off to place. Try from somewhere else';
		const far = away(one.signal, from);
		const about = `about ${distanceText(Math.round(far / 100) * 100)} away`;
		if (far <= SIGNALS.close) {
			one.found = true;
			return `An echo from close by, ${about}. It’s marked on your radar`;
		}
		if (one.rings.some((ring) => away(ring, from) < SIGNALS.apart))
			return 'The same echo as before. Ping from further away to narrow it down';
		// Off by a little, always the same for the same spot, so that pinging again doesn't help.
		const off = Math.sin(from.x * 0.013 + from.y * 0.029) * SIGNALS.error * 0.8;
		const middle = far * (1 + off);
		const wide = far * SIGNALS.error;
		one.rings.push({ ...from, near: middle - wide, far: middle + wide });
		if (one.rings.length >= SIGNALS.echoes) {
			one.found = true;
			return 'That pins it down. It’s marked on your radar';
		}
		return one.rings.length > 1
			? `Another echo, ${about}. It’s where the rings on your radar cross`
			: `An echo, ${about}, somewhere on the ring on your radar. Ping from another spot to narrow it down`;
	}

	/** The one a ship can pick up, at most once a second. `hull` is half the ship's length. */
	inReach(ship: Spot, hull: number): Signal | null {
		if (this.time - this.triedAt < AGAIN) return null;
		const signal = this.found.find((one) => away(one, ship) <= hull + SIGNALS.takes);
		if (signal) this.triedAt = this.time;
		return signal ?? null;
	}

	/** Adds those the ship is close to, to a stage whose system origin is at (`cx`, `cy`), seen at a zoom of `near`. */
	draw(stage: Stage, cx: number, cy: number, near: number, seconds: number, calm: boolean): void {
		const size = Math.max(SIZE, SMALLEST / near);
		for (const { id, kind, x, y } of this.found) {
			const color = COLORS[kind];
			const own = (id.length * 0.37 + Math.abs(x) * 0.013) % 1;
			const lamp = calm ? 0.7 : 0.55 + Math.sin(seconds * 1.7) * 0.35;
			if (kind === 'wreck') {
				stage.lights.glow(cx + x, cy + y, size * 2, color, lamp * 0.25);
				continue;
			}
			const pose = { heading: own * 0.8, age: calm ? 0 : seconds, seed: own, lamp, motor: 0 };
			stage.shotModels.add(
				MODELS[kind],
				cx + x,
				cy + y,
				{ length: size, width: size },
				color,
				pose
			);
			stage.lights.glow(cx + x, cy + y, size * 1.6, color, lamp * 0.4);
		}
	}

	/** Writes what each of them is under it. */
	drawNames(
		ctx: CanvasRenderingContext2D,
		onScreen: (place: Spot) => [number, number],
		scaleAt: (place: Spot) => number,
		{ letters, outline, highlight }: HudPalette
	): void {
		const { found } = this;
		if (!found.length) return;
		ctx.save();
		ctx.font = `14px ${letters}`;
		ctx.textAlign = 'center';
		ctx.lineJoin = 'round';
		ctx.lineWidth = 3;
		ctx.strokeStyle = outline;
		ctx.fillStyle = highlight;
		for (const signal of found) {
			const [x, y] = onScreen(signal);
			const below = Math.max(SIZE * scaleAt(signal), SMALLEST) / 2 + 18;
			const { name } = SIGNAL_KINDS[signal.kind];
			ctx.strokeText(name, x, y + below);
			ctx.fillText(name, x, y + below);
		}
		ctx.restore();
	}
}

/** How a lost ship looks where it drifts. */
export const LOST_SHIP = {
	shipClass: 'scout' as ShipClassId,
	accent: [0.35, 0.3, 0.06] as LinearColor,
	angle: 2.2,
	damage: 0.55,
	/** The share of it that's still there. */
	left: 0.7
};

/** Draws echo rings on a radar or map. */
export function drawEchoes(
	ctx: CanvasRenderingContext2D,
	rings: EchoRing[],
	placing: Placing,
	color: string
): void {
	if (!rings.length) return;
	ctx.save();
	ctx.fillStyle = ctx.strokeStyle = color;
	for (const ring of rings) {
		const { near, far } = ring;
		ctx.beginPath();
		traceRing(ctx, placing, ring, far);
		traceRing(ctx, placing, ring, near);
		ctx.globalAlpha = 0.22;
		ctx.fill('evenodd');
		ctx.globalAlpha = 0.6;
		ctx.beginPath();
		traceRing(ctx, placing, ring, (near + far) / 2);
		ctx.stroke();
	}
	ctx.restore();
}

/** Marks a signal whose place is known: a diamond `half` pixels to each side. */
export function drawSignalMark(ctx: CanvasRenderingContext2D, x: number, y: number, half: number) {
	ctx.beginPath();
	ctx.moveTo(x, y - half);
	ctx.lineTo(x + half, y);
	ctx.lineTo(x, y + half);
	ctx.lineTo(x - half, y);
	ctx.closePath();
	ctx.stroke();
}
