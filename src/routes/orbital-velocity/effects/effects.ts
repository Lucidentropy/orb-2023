import { afterPaint } from '$lib/client/afterPaint';
import type { LinearColor, ParticleStyle } from '$lib/types/orbitalVelocity';
import { Particles, type Burst } from './particles';
import { Ribbons } from './ribbons';
import type { EffectView } from './shared';
import type { Trail } from './trail';
import { finishGpu, watchGpu } from '../gpuMeter';
import { graphics } from '../graphics';

/** How far outside the view something can be and still show, in pixels. */
const MARGIN = 250;

/**
 * Every glow, spark and trail in the game, on one canvas the size of the view. Each kind goes to the
 * graphics card in a single batch, so the cost hardly depends on how many there are. Places are in
 * the system's coordinates. Without WebGL 2 nothing is drawn.
 */
export class Effects {
	private canvas = document.createElement('canvas');
	private gl: WebGL2RenderingContext | null = null;
	private ribbons: Ribbons | null = null;
	private particles: Particles | null = null;
	private disposed = false;
	private now = performance.now();
	private x = 0;
	private y = 0;
	private width = 0;
	private height = 0;

	async start(): Promise<void> {
		await afterPaint();
		if (this.disposed) return;
		this.gl = this.canvas.getContext('webgl2', { antialias: false, depth: false });
		if (!this.gl) return;
		watchGpu(this.gl, 'effects');
		const ribbons = new Ribbons(this.gl);
		await afterPaint();
		if (this.disposed) return;
		this.particles = new Particles(this.gl);
		this.ribbons = ribbons;
		this.gl.enable(this.gl.BLEND);
		this.gl.blendFunc(this.gl.ONE, this.gl.ONE_MINUS_SRC_ALPHA);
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

	/** Shows a trail in this frame, around (`x`, `y`). It has to be added again for every frame. */
	trail(trail: Trail, x: number, y: number, width: number, color: LinearColor): void {
		this.ribbons?.add(trail, this.now, x, y, width, color);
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

	/** Draws everything onto a 2D canvas that has been scaled to CSS pixels. */
	draw(ctx: CanvasRenderingContext2D): void {
		const { gl, canvas, ribbons, particles, width, height } = this;
		if (!gl || !ribbons || !particles || gl.isContextLost()) {
			ribbons?.discard();
			return;
		}
		if ((ribbons.empty && !particles.alive) || !width || !height) return;
		const { width: columns, height: rows } = ctx.canvas;
		if (canvas.width !== columns || canvas.height !== rows) {
			canvas.width = columns;
			canvas.height = rows;
		}
		gl.viewport(0, 0, columns, rows);
		gl.clear(gl.COLOR_BUFFER_BIT);
		const view: EffectView = [this.x, this.y, 2 / width, -2 / height];
		ribbons.draw(view);
		particles.draw(view, this.now);
		finishGpu(gl);
		ctx.drawImage(canvas, 0, 0, width, height);
	}

	dispose(): void {
		this.disposed = true;
		void afterPaint().then(() => this.gl?.getExtension('WEBGL_lose_context')?.loseContext());
	}
}
