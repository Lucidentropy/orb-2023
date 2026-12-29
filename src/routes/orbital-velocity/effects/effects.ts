import { afterPaint } from '$lib/client/afterPaint';
import type { ParticleStyle } from '$lib/types/orbitalVelocity';
import { Particles, type Burst } from './particles';
import { Ribbons, type TrailColor } from './ribbons';
import type { EffectView } from './shared';
import type { Trail } from './trail';
import { finishGpu, startGpu } from '../gpuMeter';
import { graphics } from '../graphics';
import type { Stage } from '../stage';

/** How far outside the view something can be and still show, in pixels. */
const MARGIN = 250;

/**
 * Every glow, spark and trail in the game. Each kind goes to the graphics card in a single batch, so
 * the cost hardly depends on how many there are. Places are in the system's coordinates.
 */
export class Effects {
	private ribbons: Ribbons | null = null;
	private particles: Particles | null = null;
	private disposed = false;
	private now = performance.now();
	private x = 0;
	private y = 0;
	private width = 0;
	private height = 0;

	constructor(private stage: Stage) {}

	async start(): Promise<void> {
		await afterPaint();
		if (this.disposed) return;
		const ribbons = new Ribbons(this.stage.gl);
		await afterPaint();
		if (this.disposed) return;
		this.particles = new Particles(this.stage.gl);
		this.ribbons = ribbons;
	}

	get count(): number {
		return this.particles?.alive ?? 0;
	}

	/** Starts a frame that shows `w` by `h` CSS pixels around (`x`, `y`). Call it before adding to it. */
	begin(x: number, y: number, w: number, h: number): void {
		[this.x, this.y, this.width, this.height] = [x, y, w, h];
		this.now = performance.now();
		this.particles?.expire(this.now);
	}

	sees(x: number, y: number): boolean {
		return (
			Math.abs(x - this.x) < this.width / 2 + MARGIN &&
			Math.abs(y - this.y) < this.height / 2 + MARGIN
		);
	}

	/**
	 * Shows a trail in this frame, around (`x`, `y`) and at `size` times its own size. It has to be
	 * added again for every frame.
	 */
	trail(trail: Trail, x: number, y: number, width: number, color: TrailColor, size = 1): void {
		this.ribbons?.add(trail, this.now, x, y, width, color, size);
	}

	/** Throws out particles, which then look after themselves. */
	burst(style: ParticleStyle, burst: Burst): void {
		if (!this.sees(burst.x, burst.y)) return;
		// Rounds up or down at random, or a steady stream of one at a time would never get thinner.
		const count = Math.floor((burst.count * graphics.sparks) / 100 + Math.random());
		this.particles?.add(style, this.now, { ...burst, count });
	}

	/** Removes every particle, as when leaving the system they're in. */
	clear(): void {
		this.particles?.clear();
	}

	/** Draws everything over the whole stage. */
	draw(): void {
		const { stage, ribbons, particles, width, height } = this;
		const { gl } = stage;
		if (!ribbons || !particles) return;
		if ((ribbons.empty && !particles.alive) || !width || !height) return;
		startGpu(gl, 'effects');
		stage.startFull();
		const view: EffectView = [this.x, this.y, 2 / width, -2 / height];
		ribbons.draw(view);
		particles.draw(view, this.now);
		finishGpu(gl);
	}

	/** Ends a frame that isn't shown, in place of `draw`. */
	skip(): void {
		this.ribbons?.clear();
	}

	dispose(): void {
		this.disposed = true;
	}
}
