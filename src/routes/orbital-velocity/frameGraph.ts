export const GRAPH_WIDTH = 286;
export const GRAPH_HEIGHT = 40;
const SECONDS = 10;
const SLICE_MS = (SECONDS * 1000) / GRAPH_WIDTH;
/** Frames this much longer than usual count as a stutter. */
const LATE = 1.6;

export const STEADY = 'rgba(91, 192, 255, 0.55)';
export const SCRIPT = '#ffb84d';
export const OTHER = '#ff5c5c';

interface Slice {
	at: number;
	fps: number;
	color: string;
}

/**
 * Graphs the last 10 seconds of FPS, one pixel per 35 ms, each showing its slowest frame. Stutters
 * are orange when the game's own script took most of the frame, and red when the GPU or browser did.
 */
export class FrameGraph {
	private slices = new Array<Slice | undefined>(GRAPH_WIDTH);
	/** The usual time between frames, which depends on the screen. */
	private usual = 1000 / 60;

	/** Adds a frame that took `gap` ms to follow the last one, `work` ms of it in script. */
	record(now: number, gap: number, work: number): void {
		if (gap <= 0) return;
		if (gap < this.usual * LATE) this.usual += (gap - this.usual) * 0.05;
		else this.usual *= 1.002;
		const late = gap > this.usual * LATE;
		const color = !late ? STEADY : work > gap / 2 ? SCRIPT : OTHER;
		const fps = 1000 / gap;
		const last = Math.floor(now / SLICE_MS);
		const first = Math.max(last - GRAPH_WIDTH + 1, Math.floor((now - gap) / SLICE_MS) + 1);
		for (let at = Math.min(first, last); at <= last; at++) {
			const shown = this.slices[at % GRAPH_WIDTH];
			if (shown?.at !== at || fps < shown.fps) this.slices[at % GRAPH_WIDTH] = { at, fps, color };
		}
	}

	draw(ctx: CanvasRenderingContext2D, x: number, y: number, now: number): void {
		const top = Math.max(60, 1000 / this.usual);
		const last = Math.floor(now / SLICE_MS);
		for (const color of [STEADY, SCRIPT, OTHER]) {
			ctx.fillStyle = color;
			ctx.beginPath();
			for (const slice of this.slices) {
				if (!slice || slice.color !== color || last - slice.at >= GRAPH_WIDTH) continue;
				const height = Math.max(1, Math.min(1, slice.fps / top) * GRAPH_HEIGHT);
				ctx.rect(x + GRAPH_WIDTH - 1 - (last - slice.at), y + GRAPH_HEIGHT - height, 1, height);
			}
			ctx.fill();
		}
		ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
		for (const fps of [30, 60])
			if (fps < top - 5)
				ctx.fillRect(x, Math.round(y + GRAPH_HEIGHT * (1 - fps / top)), GRAPH_WIDTH, 1);
	}
}
