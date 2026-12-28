import { BEACONS } from '$lib/data/orbitalVelocity/beacons';
import type { Beacon, LinearColor } from '$lib/types/orbitalVelocity';
import { browserStorage } from './browserStorage';
import type { HudPalette } from './hud';
import type { Stage } from './stage';

const COLOR: LinearColor = [1, 0.62, 0.18];
/** The size of one in pixels, and the least of it there is on screen however far out the view is. */
const SIZE = 30;
const SMALLEST = 20;
/** Seconds from one flash of its lamp to the next, and how long a flash is. */
const BLINK = 2.4;
const FLASH = 0.5;

/** Which messages this browser has read, kept in it. */
const STORAGE_KEY = 'orbital-velocity:beacons';
const MOST_READ = 500;

interface Spot {
	x: number;
	y: number;
}

function loadRead(): string[] {
	try {
		const saved: unknown = JSON.parse(browserStorage().getItem(STORAGE_KEY) ?? '[]');
		return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [];
	} catch {
		return [];
	}
}

/** The message beacons in the system the ship is in. */
export class BeaconField {
	all: Beacon[] = [];
	private read: Set<string> | null = null;

	receive(beacons: Beacon[]): void {
		this.all = beacons;
	}

	clear(): void {
		this.all = [];
	}

	hasRead({ id }: Beacon): boolean {
		this.read ??= new Set(loadRead());
		return this.read.has(id);
	}

	markRead(beacon: Beacon): void {
		if (this.hasRead(beacon)) return;
		this.read!.add(beacon.id);
		try {
			browserStorage().setItem(STORAGE_KEY, JSON.stringify([...this.read!].slice(-MOST_READ)));
		} catch {
			// Then it's only remembered until the page closes.
		}
	}

	/** Someone else's beacon that the ship has come close to for the first time, which counts as reading it. */
	passed(ship: Spot, me: string): Beacon | null {
		const beacon = this.all.find(
			(one) =>
				one.by !== me &&
				Math.hypot(one.x - ship.x, one.y - ship.y) <= BEACONS.near &&
				!this.hasRead(one)
		);
		if (beacon) this.markRead(beacon);
		return beacon ?? null;
	}

	/** The beacon closest to a place, within `reach`. */
	at({ x, y }: Spot, reach: number): Beacon | null {
		let found: Beacon | null = null;
		for (const beacon of this.all) {
			const far = Math.hypot(beacon.x - x, beacon.y - y);
			if (far <= reach) [found, reach] = [beacon, far];
		}
		return found;
	}

	/** Adds them to a stage whose system origin is at (`cx`, `cy`), seen at a zoom of `near`. */
	draw(stage: Stage, cx: number, cy: number, near: number, seconds: number, calm: boolean): void {
		const size = Math.max(SIZE, SMALLEST / near);
		for (const { x, y } of this.all) {
			const own = Math.abs((x * 0.013 + y * 0.029) % 1);
			const since = (seconds + own * BLINK) % BLINK;
			const lamp = calm ? 0.6 : Math.max(0.12, 1 - since / FLASH);
			const pose = {
				heading: (own - 0.5) * 0.7,
				age: calm ? 0 : seconds,
				seed: own,
				lamp,
				motor: 0
			};
			stage.shotModels.add('beacon', cx + x, cy + y, { length: size, width: size }, COLOR, pose);
			stage.lights.glow(cx + x, cy + y, size * 1.3, COLOR, lamp * 0.45);
		}
	}

	/** Writes who left each of them under it, brighter until it's been read. */
	drawNames(
		ctx: CanvasRenderingContext2D,
		onScreen: (place: Spot) => [number, number],
		scaleAt: (place: Spot) => number,
		me: string,
		{ letters, outline, highlight, muted }: HudPalette
	): void {
		if (!this.all.length) return;
		ctx.save();
		ctx.font = `14px ${letters}`;
		ctx.textAlign = 'center';
		ctx.lineJoin = 'round';
		ctx.lineWidth = 3;
		ctx.strokeStyle = outline;
		for (const beacon of this.all) {
			const [x, y] = onScreen(beacon);
			const below = Math.max(SIZE * scaleAt(beacon), SMALLEST) / 2 + 16;
			const own = beacon.by === me;
			const text = own ? 'Your message' : `Message from ${beacon.name}`;
			ctx.fillStyle = own || this.hasRead(beacon) ? muted : highlight;
			ctx.strokeText(text, x, y + below);
			ctx.fillText(text, x, y + below);
		}
		ctx.restore();
	}
}
