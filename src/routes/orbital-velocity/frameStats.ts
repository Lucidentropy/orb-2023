const REPORT_MS = 500;

/** Counts frames and sums them up twice a second, so the numbers hold still long enough to read. */
export class FrameStats {
	text = '';
	private since = performance.now();
	private previous = this.since;
	private frames = 0;
	private worst = 0;
	private work = 0;

	/** Call at the end of each frame. `started` is performance.now() from when the frame's work began. */
	record(started: number, detail: string): void {
		this.frames++;
		this.worst = Math.max(this.worst, started - this.previous);
		this.previous = started;
		this.work += performance.now() - started;
		const elapsed = started - this.since;
		if (elapsed < REPORT_MS) return;
		const fps = Math.round((this.frames * 1000) / elapsed);
		const work = (this.work / this.frames).toFixed(1);
		this.text = `${fps} FPS · worst ${this.worst.toFixed(0)} ms · script ${work} ms · ${detail}`;
		this.since = started;
		this.frames = this.worst = this.work = 0;
	}
}
