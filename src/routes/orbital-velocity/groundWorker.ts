/// <reference lib="webworker" />
/*
 * Draws views from the ground away from the page, as compiling their shaders holds up whatever
 * thread does it in Firefox. It keeps the compiled shaders for the next landing.
 */
import { paintGround, type GroundJob } from './groundPainter';

export type GroundRequest = { id: number; job: GroundJob } | { stop: number };
export type GroundReply =
	| { id: number; picture: ImageBitmap | null }
	| { id: number; failed: string };

const canvas = new OffscreenCanvas(1, 1);
const gl = canvas.getContext('webgl2', {
	antialias: false,
	depth: false,
	preserveDrawingBuffer: true,
	powerPreference: 'high-performance'
});
const pause = () => new Promise<void>((resolve) => setTimeout(resolve));
const stopped = new Set<number>();
/** One picture at a time, as they share a canvas. */
let queue: Promise<unknown> = Promise.resolve();

async function run(id: number, job: GroundJob): Promise<ImageBitmap | null> {
	if (!gl || gl.isContextLost()) throw new Error('No WebGL 2 in workers');
	if (stopped.has(id)) return null;
	canvas.width = job.columns;
	canvas.height = job.rows;
	const done = await paintGround(gl, job, pause, () => stopped.has(id));
	if (gl.isContextLost()) throw new Error('The graphics card was lost');
	const picture = done ? canvas.transferToImageBitmap() : null;
	canvas.width = canvas.height = 1;
	return picture;
}

onmessage = ({ data }: MessageEvent<GroundRequest>) => {
	if ('stop' in data) return void stopped.add(data.stop);
	const { id, job } = data;
	queue = queue.then(async () => {
		let reply: GroundReply;
		try {
			reply = { id, picture: await run(id, job) };
		} catch (err) {
			reply = { id, failed: String(err) };
		}
		stopped.delete(id);
		postMessage(reply, { transfer: 'picture' in reply && reply.picture ? [reply.picture] : [] });
	});
};
