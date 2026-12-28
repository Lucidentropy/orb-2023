import { Bakery, type BakeJob, type BakedMaps } from './planetBakery';
import type { BakeReply, BakeRequest, FaceMaps } from './planetBakeWorker';
import type { Pause } from './pause';
import type { Stage } from './stage';

/** Waits for a reply from the worker, or null where it can't make maps. */
let worker: {
	post: (request: Omit<BakeRequest, 'id'>) => Promise<BakeReply | null>;
	stop: () => void;
} | null = null;
let workerFailed = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined';

function bakeWorker() {
	if (worker || workerFailed) return worker;
	let next = 0;
	const waiting = new Map<number, (reply: BakeReply | null) => void>();
	const thread = new Worker(new URL('./planetBakeWorker.ts', import.meta.url), { type: 'module' });
	const end = () => {
		worker = null;
		for (const resolve of waiting.values()) resolve(null);
		waiting.clear();
		thread.terminate();
	};
	const giveUp = () => {
		workerFailed = true;
		end();
	};
	thread.onerror = giveUp;
	thread.onmessage = ({ data }: MessageEvent<BakeReply>) => {
		const resolve = waiting.get(data.id);
		waiting.delete(data.id);
		if (!('failed' in data)) return resolve?.(data);
		console.warn('[orbital-velocity] baking planets on the page instead:', data.failed);
		resolve?.(null);
		giveUp();
	};
	worker = {
		post: (request) =>
			new Promise((resolve) => {
				const id = next++;
				waiting.set(id, resolve);
				thread.postMessage({ ...request, id });
			}),
		stop: () => {
			if (waiting.size) end();
		}
	};
	return worker;
}

/** Compiles the shaders for these kinds of ground ahead of time, where that doesn't hold up the page. */
export function warmPlanetShaders(fragments: string[]): void {
	void bakeWorker()?.post({ warm: fragments });
}

/** Drops everything the worker still has to do. Planets that are still wanted ask for their maps again. */
export function stopPlanetWork(): void {
	worker?.stop();
}

/** Hands a map to the graphics card a face at a time, as each takes a while in some browsers. */
async function upload(
	stage: Stage,
	buffers: ArrayBuffer[],
	size: number,
	pause: Pause,
	stopped: () => boolean
): Promise<WebGLTexture> {
	const { gl } = stage;
	const texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_CUBE_MAP, texture);
	gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.log2(size) + 1, gl.RGBA8, size, size);
	gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
	for (const [face, buffer] of buffers.entries()) {
		await pause();
		if (stopped()) return texture;
		gl.bindTexture(gl.TEXTURE_CUBE_MAP, texture);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
		const side = gl.TEXTURE_CUBE_MAP_POSITIVE_X + face;
		const pixels = new Uint8Array(buffer);
		gl.texSubImage2D(side, 0, 0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
	}
	await pause();
	gl.bindTexture(gl.TEXTURE_CUBE_MAP, texture);
	gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
	return texture;
}

/**
 * Makes a planet's maps, in the worker where the browser allows it, or on the page otherwise.
 * `color` is the color map that cities are made from when the job doesn't make one.
 */
export async function bakeMaps(
	stage: Stage,
	job: BakeJob,
	pause: Pause,
	stopped: () => boolean,
	color: WebGLTexture | null = null
): Promise<BakedMaps<WebGLTexture>> {
	// Cities read a color map, and only the worker's own can be read there.
	const inWorker = !job.cities || !!job.ground;
	let reply: BakeReply | null = null;
	while (inWorker && !reply && !workerFailed && !stopped())
		reply = (await bakeWorker()?.post({ job })) ?? null;
	if (!reply || !('maps' in reply)) {
		if (stopped()) return { color: null, normal: null, clouds: null, cities: null };
		return new Bakery(stage.gl, pause, stopped).make(job, color);
	}
	const { maps } = reply as { maps: FaceMaps };
	const made: BakedMaps<WebGLTexture> = { color: null, normal: null, clouds: null, cities: null };
	for (const name of ['color', 'normal', 'clouds', 'cities'] as const) {
		const buffers = maps[name];
		if (!buffers) continue;
		if (stopped()) break;
		const own = name === 'cities' || name === 'clouds' ? job[name] : null;
		const size = own?.size ?? job.size;
		made[name] = await upload(stage, buffers, size, pause, stopped);
	}
	if (maps.normalIsColor) made.normal = made.color;
	return made;
}
