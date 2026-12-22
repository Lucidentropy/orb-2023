import { FrameGraph, GRAPH_HEIGHT, GRAPH_WIDTH } from './frameGraph';
import { beginGpuFrame, endGpuFrame, gpuReport } from './gpuMeter';

const REPORT_MS = 500;
const LINE = 16;
/** Frames kept for the slowest 1%, about 10 seconds' worth at 144 a second. */
const KEPT = 1440;

/** Chrome's count of the memory scripts use, which other browsers don't have. */
function scriptMemory(): number | null {
	const { memory } = performance as { memory?: { usedJSHeapSize: number } };
	return memory ? memory.usedJSHeapSize / 2 ** 20 : null;
}

/** The last half second's frames, summed up. Times are in milliseconds. */
export interface FrameSummary {
	fps: number;
	/** The average FPS of the slowest 1% of recent frames. */
	low: number;
	worst: number;
	script: number;
	/** Null where the browser can't time the GPU. */
	gpu: number | null;
	draws: number;
	triangles: number;
}

/** Counts frames and sums them up twice a second, so the numbers hold still long enough to read. */
export class FrameStats {
	private graph = new FrameGraph();
	summary: FrameSummary = {
		fps: 0,
		low: 0,
		worst: 0,
		script: 0,
		gpu: null,
		draws: 0,
		triangles: 0
	};
	private headline = '';
	private lines: string[] = [];
	private started = performance.now();
	private since = this.started;
	private previous = this.started;
	private frames = 0;
	private worst = 0;
	private work = 0;
	private lastWork = 0;
	private gaps = new Float32Array(KEPT);
	private kept = 0;

	/** Call before the frame's work. */
	begin(): void {
		this.started = performance.now();
		beginGpuFrame(this.started);
	}

	/** Call once the frame's work is done. `detail` is only asked for when the numbers change. */
	end(detail: () => string): void {
		endGpuFrame();
		const { started } = this;
		const gap = started - this.previous;
		this.previous = started;
		// The last frame's work is what held this one up.
		this.graph.record(started, gap, this.lastWork);
		this.gaps[this.kept++ % KEPT] = gap;
		this.frames++;
		this.worst = Math.max(this.worst, gap);
		this.lastWork = performance.now() - started;
		this.work += this.lastWork;
		const elapsed = started - this.since;
		if (elapsed >= REPORT_MS) this.report(elapsed, detail());
	}

	private report(elapsed: number, detail: string): void {
		const gaps = this.gaps.slice(0, Math.min(this.kept, KEPT)).sort();
		const slow = gaps.subarray(Math.floor(gaps.length * 0.99));
		const low = (slow.length * 1000) / slow.reduce((sum, gap) => sum + gap, 0);
		const fps = Math.round((this.frames * 1000) / elapsed);
		this.headline = `${fps} FPS · 1% low ${Math.round(low)} · worst ${this.worst.toFixed(0)} ms`;

		const { times, draws, triangles, canvases, megabytes } = gpuReport();
		const script = `script ${(this.work / this.frames).toFixed(1)} ms`;
		const total = times?.reduce((sum, [, ms]) => sum + ms, 0) ?? null;
		const { worst } = this;
		const work = this.work / this.frames;
		this.summary = { fps, low, worst, script: work, gpu: total, draws, triangles };
		const parts = times
			?.filter(([, ms]) => ms >= 0.05)
			.slice(0, 3)
			.map(([label, ms]) => `${label} ${ms.toFixed(1)}`);
		const heap = scriptMemory();
		this.lines = [
			total === null ? script : `GPU ${total.toFixed(2)} ms · ${script}`,
			...(parts?.length ? [parts.join(' · ')] : []),
			`${draws} draws · ${triangles.toLocaleString()} triangles`,
			`~${megabytes.toFixed(0)} MB in ${canvases} WebGL ${canvases === 1 ? 'canvas' : 'canvases'}`,
			...(heap === null ? [] : [`${heap.toFixed(0)} MB script memory`]),
			...detail.split('\n')
		];
		this.since = this.started;
		this.frames = this.worst = this.work = 0;
	}

	/** Draws the plate with its top right corner at (`right`, `top`). */
	draw(
		ctx: CanvasRenderingContext2D,
		right: number,
		top: number,
		{ highlight, letters, panel }: { highlight: string; letters: string; panel: string }
	): void {
		const x = right - GRAPH_WIDTH - 6;
		const graphTop = top + 22;
		const linesTop = graphTop + GRAPH_HEIGHT;
		ctx.save();
		ctx.fillStyle = panel;
		ctx.fillRect(x - 6, top, GRAPH_WIDTH + 12, linesTop - top + this.lines.length * LINE + 8);
		ctx.font = `13px ${letters}`;
		ctx.textAlign = 'left';
		ctx.fillStyle = highlight;
		ctx.fillText(this.headline, x, top + 15);
		this.lines.forEach((line, i) => ctx.fillText(line, x, linesTop + (i + 1) * LINE));
		this.graph.draw(ctx, x, graphTop, performance.now());
		ctx.restore();
	}
}
