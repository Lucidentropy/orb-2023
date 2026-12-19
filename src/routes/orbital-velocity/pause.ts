/** Lets the browser draw between steps of slow work. */
export interface Pause {
	(): Promise<void>;
	/** Work should go one small step at a time, as something is moving on screen. */
	gentle?: boolean;
}

/** The shortest pause, for when loading fast matters more than a smooth picture. */
export const nextFrame: Pause = () =>
	new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

/** The least time between gentle steps, in milliseconds, and the longest to wait for a smooth frame. */
const STEP_MS = 12;
const PATIENCE_MS = 150;
/** Work waiting for its turn. */
const queue: (() => void)[] = [];
/** The usual time between frames. It follows a faster rate at once and a slower one little by little. */
let usual = 1000 / 60;
let lastFrame = 0;
let lastStep = 0;

/** Lets one waiting step go ahead, once the frames have recovered from the one before. */
function takeTurns(now: number): void {
	const gap = now - lastFrame;
	lastFrame = now;
	const smooth = gap < usual * 1.4;
	usual = Math.min(gap, usual * 1.02);
	const since = now - lastStep;
	if (since > STEP_MS && (smooth || since > PATIENCE_MS)) {
		lastStep = now;
		const step = queue.shift();
		if (step) setTimeout(step);
	}
	if (queue.length) requestAnimationFrame(takeTurns);
}

/** Spreads work over frames one step at a time, to load things while the game goes on. Everything that waits shares the same line. */
export const gentle: Pause = () =>
	new Promise((resolve) => {
		if (queue.push(resolve) === 1) requestAnimationFrame(takeTurns);
	});
gentle.gentle = true;
