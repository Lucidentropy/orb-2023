import type { ConnectionReport } from '$lib/client/connectionMeter';
import { FrameGraph } from './frameGraph';
import { beginGpuFrame, endGpuFrame, gpuReport } from './gpuMeter';
import { LatencyGraph } from './latencyGraph';

const REPORT_MS = 500;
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

/** What was in view in the last frame. */
export interface SceneCounts {
	/** The view, in real pixels. */
	columns: number;
	rows: number;
	asteroids: number;
	particles: number;
	zoom: number;
	/** The own ship's length on screen, in pixels. */
	shipLength: number;
}

/** Everything the performance window shows. */
export interface PerformanceReport {
	frames: FrameSummary;
	/** The renderers that use the most GPU time, and how much. */
	slowest: [string, number][];
	canvases: number;
	megabytes: number;
	/** Null where the browser doesn't tell. */
	scriptMegabytes: number | null;
	scene: SceneCounts;
	/** Null while there's no connection. */
	connection: ConnectionReport | null;
	/** How long the connection has been open, in milliseconds. */
	connectedFor: number;
}

/** Counts frames and sums them up twice a second, so the numbers hold still long enough to read. */
export class FrameStats {
	readonly frameGraph = new FrameGraph();
	readonly latencyGraph = new LatencyGraph();
	summary: FrameSummary = {
		fps: 0,
		low: 0,
		worst: 0,
		script: 0,
		gpu: null,
		draws: 0,
		triangles: 0
	};
	/** Null until the first half second is over. */
	report: PerformanceReport | null = null;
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

	/** Call once the frame's work is done. `scene` is only asked for when the numbers change. */
	end(scene: () => SceneCounts, connection: ConnectionReport | null): void {
		endGpuFrame();
		const { started } = this;
		const gap = started - this.previous;
		this.previous = started;
		// The last frame's work is what held this one up.
		this.frameGraph.record(started, gap, this.lastWork);
		this.latencyGraph.record(started, connection);
		this.gaps[this.kept++ % KEPT] = gap;
		this.frames++;
		this.worst = Math.max(this.worst, gap);
		this.lastWork = performance.now() - started;
		this.work += this.lastWork;
		const elapsed = started - this.since;
		if (elapsed >= REPORT_MS) this.sumUp(elapsed, scene(), connection);
	}

	private sumUp(elapsed: number, scene: SceneCounts, connection: ConnectionReport | null): void {
		const gaps = this.gaps.slice(0, Math.min(this.kept, KEPT)).sort();
		const slow = gaps.subarray(Math.floor(gaps.length * 0.99));
		const low = (slow.length * 1000) / slow.reduce((sum, gap) => sum + gap, 0);
		const fps = Math.round((this.frames * 1000) / elapsed);

		const { times, draws, triangles, canvases, megabytes } = gpuReport();
		const total = times?.reduce((sum, [, ms]) => sum + ms, 0) ?? null;
		const { worst } = this;
		const work = this.work / this.frames;
		this.summary = { fps, low, worst, script: work, gpu: total, draws, triangles };
		this.report = {
			frames: this.summary,
			slowest: times?.filter(([, ms]) => ms >= 0.05).slice(0, 3) ?? [],
			canvases,
			megabytes,
			scriptMegabytes: scriptMemory(),
			scene,
			connection,
			connectedFor: connection ? this.started - connection.openedAt : 0
		};
		this.since = this.started;
		this.frames = this.worst = this.work = 0;
	}
}
