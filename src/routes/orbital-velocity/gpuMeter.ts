/** How often a frame is timed. Timing isn't free, so most frames go without. */
const SAMPLE_MS = 100;
/** How much each new sample moves the shown time, so it holds still enough to read. */
const SMOOTHING = 0.15;

interface TimerExtension {
	TIME_ELAPSED_EXT: number;
	GPU_DISJOINT_EXT: number;
}

interface Watched {
	gl: WebGL2RenderingContext;
	timer: TimerExtension | null;
	/** What's being timed right now. */
	query: { label: string; query: WebGLQuery } | null;
	/** Bytes in each texture and buffer, worked out from the sizes asked for. */
	memory: Map<WebGLTexture | WebGLBuffer | WebGLRenderbuffer, number>;
}

/** The timings of one frame, which the GPU finishes a few frames later. */
type Sample = { watched: Watched; label: string; query: WebGLQuery }[];

export interface GpuReport {
	/** Milliseconds a frame for each kind of thing, slowest first, or null where the browser won't say. */
	times: [string, number][] | null;
	draws: number;
	triangles: number;
	lines: number;
	canvases: number;
	megabytes: number;
}

const contexts = new Map<WebGL2RenderingContext, Watched>();
const smoothed = new Map<string, number>();
const waiting: Sample[] = [];
let sample: Sample | null = null;
let lastSample = 0;
let inFrame = false;
let draws = 0;
let triangles = 0;
let lines = 0;

/** A front and a back buffer, then four samples of color and depth where edges are smoothed. */
function canvasBytes(gl: WebGL2RenderingContext): number {
	const { antialias, depth } = gl.getContextAttributes() ?? {};
	const perPixel = 8 + (antialias ? 16 : 0) + (depth ? (antialias ? 16 : 4) : 0);
	return gl.drawingBufferWidth * gl.drawingBufferHeight * perPixel;
}

function countDraw(mode: number, vertices: number, copies = 1): void {
	if (!inFrame) return;
	draws++;
	if (mode === WebGL2RenderingContext.LINES) {
		lines += (vertices / 2) * copies;
		return;
	}
	const strip = mode === WebGL2RenderingContext.TRIANGLE_STRIP;
	triangles += (strip ? Math.max(0, vertices - 2) : vertices / 3) * copies;
}

/** Counts what a context draws and keeps in memory by wrapping its methods. */
export function watchGpu(gl: WebGL2RenderingContext): void {
	const memory: Watched['memory'] = new Map();
	const timer: TimerExtension | null = gl.getExtension('EXT_disjoint_timer_query_webgl2');
	const watched: Watched = { gl, timer, query: null, memory };
	contexts.set(gl, watched);

	const own = WebGL2RenderingContext.prototype;
	gl.drawArrays = (mode, first, count) => {
		countDraw(mode, count);
		own.drawArrays.call(gl, mode, first, count);
	};
	gl.drawElements = (mode, count, type, offset) => {
		countDraw(mode, count);
		own.drawElements.call(gl, mode, count, type, offset);
	};
	gl.drawArraysInstanced = (mode, first, count, copies) => {
		countDraw(mode, count, copies);
		own.drawArraysInstanced.call(gl, mode, first, count, copies);
	};

	const keep = (binding: number, bytes: number) => {
		const bound = gl.getParameter(binding);
		if (bound) memory.set(bound, bytes);
	};
	gl.texStorage2D = (target, levels, format, width, height) => {
		own.texStorage2D.call(gl, target, levels, format, width, height);
		const cube = target === gl.TEXTURE_CUBE_MAP;
		const bytes = width * height * (format === gl.RGBA16F ? 8 : 4) * (cube ? 6 : 1);
		keep(
			cube ? gl.TEXTURE_BINDING_CUBE_MAP : gl.TEXTURE_BINDING_2D,
			levels > 1 ? (bytes * 4) / 3 : bytes
		);
	};
	gl.renderbufferStorageMultisample = (target, samples, format, width, height) => {
		own.renderbufferStorageMultisample.call(gl, target, samples, format, width, height);
		keep(gl.RENDERBUFFER_BINDING, width * height * 4 * Math.max(1, samples));
	};
	const bufferData = gl.bufferData.bind(gl) as (
		target: number,
		data: number | ArrayBufferView,
		usage: number
	) => void;
	gl.bufferData = (target: number, data: unknown, usage: number) => {
		const given = data as number | ArrayBufferView;
		bufferData(target, given, usage);
		keep(
			target === gl.ELEMENT_ARRAY_BUFFER
				? gl.ELEMENT_ARRAY_BUFFER_BINDING
				: gl.ARRAY_BUFFER_BINDING,
			typeof given === 'number' ? given : given.byteLength
		);
	};
	gl.deleteTexture = (texture) => {
		if (texture) memory.delete(texture);
		own.deleteTexture.call(gl, texture);
	};
	gl.deleteRenderbuffer = (buffer) => {
		if (buffer) memory.delete(buffer);
		own.deleteRenderbuffer.call(gl, buffer);
	};
	gl.deleteBuffer = (buffer) => {
		if (buffer) memory.delete(buffer);
		own.deleteBuffer.call(gl, buffer);
	};
}

/** Times what's drawn until `finishGpu`, under a name. */
export function startGpu(gl: WebGL2RenderingContext, label: string): void {
	const watched = contexts.get(gl);
	if (!sample || !watched?.timer || watched.query) return;
	watched.query = { label, query: gl.createQuery() };
	gl.beginQuery(watched.timer.TIME_ELAPSED_EXT, watched.query.query);
}

export function finishGpu(gl: WebGL2RenderingContext): void {
	const watched = contexts.get(gl);
	if (!watched?.query || !watched.timer) return;
	gl.endQuery(watched.timer.TIME_ELAPSED_EXT);
	sample?.push({ watched, ...watched.query });
	watched.query = null;
}

/** Adds up the oldest timed frame, if the GPU has finished it. */
function collect(): void {
	const live = waiting[0]?.filter(({ watched }) => !watched.gl.isContextLost());
	const ready = live?.every(({ watched: { gl }, query }) =>
		gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)
	);
	if (!live || !ready) return;
	waiting.shift();
	const spent = new Map<string, number>();
	let disjoint = false;
	for (const { watched, label, query } of live) {
		const { gl, timer } = watched;
		disjoint = gl.getParameter(timer!.GPU_DISJOINT_EXT) || disjoint;
		const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
		spent.set(label, (spent.get(label) ?? 0) + ms);
		gl.deleteQuery(query);
	}
	if (disjoint) return;
	for (const label of new Set([...smoothed.keys(), ...spent.keys()])) {
		const old = smoothed.get(label);
		const ms = spent.get(label) ?? 0;
		smoothed.set(label, old === undefined ? ms : old + (ms - old) * SMOOTHING);
	}
}

export function beginGpuFrame(now: number): void {
	inFrame = true;
	draws = triangles = lines = 0;
	collect();
	if (now - lastSample < SAMPLE_MS || waiting.length > 3) return;
	lastSample = now;
	sample = [];
}

export function endGpuFrame(): void {
	inFrame = false;
	if (sample) waiting.push(sample);
	sample = null;
}

/** What the last frame drew, and what every canvas still in use keeps in memory. */
export function gpuReport(): GpuReport {
	let bytes = 0;
	let timed = false;
	for (const [gl, { memory, timer }] of contexts) {
		if (gl.isContextLost()) {
			contexts.delete(gl);
			continue;
		}
		timed ||= !!timer;
		bytes += canvasBytes(gl);
		for (const size of memory.values()) bytes += size;
	}
	return {
		times: timed ? [...smoothed].sort((a, b) => b[1] - a[1]) : null,
		draws,
		triangles: Math.round(triangles),
		lines,
		canvases: contexts.size,
		megabytes: bytes / 2 ** 20
	};
}
