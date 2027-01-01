import type { PilotHelmet } from '$lib/types/orbitalVelocity';
import { isCalm } from './graphics';
import { pixelHelmet } from './helmetPixels';
import { borrowStudio, PORTRAIT, returnStudio, type HelmetStudio } from './helmetRenderer';

/** Pixels across a head, each of which shows as two. */
const SIZE = 26;
const FRAME_MS = 1000 / 15;
/** How long the studio is kept after the last picture was asked for, in ms. */
const KEPT = 60_000;

interface Picture {
	canvas: HTMLCanvasElement | undefined;
	ready: boolean;
	drawnAt: number;
}

/** Talking heads to draw on another canvas. They only move while they're being asked for. */
export class HelmetPictures {
	private pictures = new WeakMap<PilotHelmet, Picture>();
	/** Undefined until it's open, and null where there's no WebGL. */
	private studio: HelmetStudio | null | undefined;
	private opening = false;
	private askedAt = 0;

	/** Undefined until the picture is made, and null where it can't be. */
	of(helmet: PilotHelmet): HTMLCanvasElement | null | undefined {
		const now = performance.now();
		this.askedAt = now;
		if (this.studio?.lost) this.release();
		const { studio } = this;
		if (studio === null) return null;
		if (!studio) return void this.open();
		let picture = this.pictures.get(helmet);
		if (!picture) {
			const made: Picture = { canvas: undefined, ready: false, drawnAt: -Infinity };
			void studio.ready(helmet.id).then(() => (made.ready = true));
			this.pictures.set(helmet, (picture = made));
		}
		if (!picture.ready) return undefined;
		const first = picture.drawnAt === -Infinity;
		if (first || (!isCalm() && now - picture.drawnAt >= FRAME_MS)) {
			picture.drawnAt = now;
			picture.canvas = pixelHelmet(studio, helmet, this.poseAt(now / 1000), SIZE);
		}
		return picture.canvas;
	}

	dispose(): void {
		if (this.studio) this.release();
	}

	/** Looks around a little and nods along with what's being said. */
	private poseAt(time: number) {
		if (isCalm()) return PORTRAIT;
		const nod = Math.sin(time * 9) * Math.sin(time * 2.3) * 0.05;
		return {
			...PORTRAIT,
			headTurn: PORTRAIT.headTurn + Math.sin(time * 0.9) * 0.16 + Math.sin(time * 2.1) * 0.06,
			headTilt: PORTRAIT.headTilt + nod,
			time
		};
	}

	private async open(): Promise<void> {
		if (this.opening) return;
		this.opening = true;
		try {
			this.studio = await borrowStudio();
		} catch (error) {
			console.error(error);
			this.studio = null;
		}
		this.opening = false;
		if (this.studio) this.watch();
		else returnStudio();
	}

	/** Gives the studio back once nobody has talked for a while. */
	private watch(): void {
		const { studio } = this;
		setTimeout(() => {
			if (!studio || this.studio !== studio) return;
			if (performance.now() - this.askedAt < KEPT) this.watch();
			else this.release();
		}, KEPT);
	}

	private release(): void {
		this.studio = undefined;
		this.pictures = new WeakMap();
		returnStudio();
	}
}
