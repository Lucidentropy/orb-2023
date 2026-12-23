/// <reference lib="webworker" />
/*
 * Makes planets' maps away from the page. Compiling their shaders blocks whatever thread does it for
 * up to a fifth of a second each in Firefox, so the page only gets the finished pixels.
 */
import { Bakery, type BakeJob, type BakedMaps } from './planetBakery';
import type { Pause } from './pause';

export type BakeRequest = { id: number; job: BakeJob } | { id: number; warm: string[] };

/** Each map as its six faces, or null where it wasn't made. */
export type FaceMaps = BakedMaps<ArrayBuffer[]> & { normalIsColor: boolean };

export type BakeReply =
	| { id: number; maps: FaceMaps }
	| { id: number; warmed: true }
	| { id: number; failed: string };

/** Lets messages in between steps, nothing more: nobody is watching this thread. */
const step: Pause = Object.assign(() => new Promise<void>((resolve) => setTimeout(resolve)), {
	gentle: true
});

const gl = new OffscreenCanvas(1, 1).getContext('webgl2');
const usable = !!gl?.getExtension('EXT_color_buffer_float');
const bakery = gl && usable ? new Bakery(gl, step) : null;
/** One job at a time, as they share the graphics card with the page. */
let queue: Promise<unknown> = Promise.resolve();

function faces(texture: WebGLTexture | null, size: number): ArrayBuffer[] | null {
	if (!gl || !texture) return null;
	const target = gl.createFramebuffer();
	gl.bindFramebuffer(gl.FRAMEBUFFER, target);
	const list = Array.from({ length: 6 }, (_, face) => {
		gl.framebufferTexture2D(
			gl.FRAMEBUFFER,
			gl.COLOR_ATTACHMENT0,
			gl.TEXTURE_CUBE_MAP_POSITIVE_X + face,
			texture,
			0
		);
		const pixels = new Uint8Array(size * size * 4);
		gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
		return pixels.buffer;
	});
	gl.bindFramebuffer(gl.FRAMEBUFFER, null);
	gl.deleteFramebuffer(target);
	return list;
}

async function run(request: BakeRequest): Promise<BakeReply> {
	if (!bakery || !gl) return { id: request.id, failed: 'No WebGL 2 with float targets in workers' };
	if ('warm' in request) {
		await bakery.warm(request.warm);
		return { id: request.id, warmed: true };
	}
	const { job } = request;
	const made = await bakery.make(job);
	const normalIsColor = made.normal === made.color;
	const maps: FaceMaps = {
		color: faces(made.color, job.size),
		normal: normalIsColor ? null : faces(made.normal, job.size),
		clouds: job.clouds && faces(made.clouds, job.clouds.size),
		cities: job.cities && faces(made.cities, job.cities.size),
		normalIsColor
	};
	for (const texture of new Set([made.color, made.normal, made.clouds, made.cities]))
		gl.deleteTexture(texture);
	return { id: request.id, maps };
}

onmessage = ({ data }: MessageEvent<BakeRequest>) => {
	queue = queue.then(async () => {
		let reply: BakeReply;
		try {
			reply = await run(data);
		} catch (err) {
			reply = { id: data.id, failed: String(err) };
		}
		const buffers = 'maps' in reply ? Object.values(reply.maps).flatMap((map) => map || []) : [];
		postMessage(reply, { transfer: buffers.filter((one) => one instanceof ArrayBuffer) });
	});
};
