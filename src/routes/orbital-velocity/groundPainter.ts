import { compileInBackground, compilesInBackground } from './compileProgram';
import { BUILDINGS, GLOBE_SIZE, GLOBES, groundPasses, type GroundKind } from './groundShaders';
import type { Pause } from './pause';
import type { Uniforms } from './planetTypes';

const VERTEX = `#version 300 es
void main() {
	gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0, 0.0, 1.0);
}`;

/** How many pixels are drawn at a time at first, and the fewest rows. */
const STRIP_PIXELS = 30_000;
const FEWEST_ROWS = 8;
/** Strips get taller when one takes less than the first of these, in ms, and shorter past the second. */
const STRIP_MS = [14, 30];

/** Everything it takes to draw a view from the ground, which can be sent to a worker. */
export interface GroundJob {
	kind: GroundKind;
	values: Uniforms;
	/** The place, size and type of each building. */
	buildings: number[];
	/** Where the other planets in the sky are and half the size of their pictures, which are in a row. */
	globes: { places: number[]; pictures: Uint8ClampedArray } | null;
	columns: number;
	rows: number;
}

function setUniforms(gl: WebGL2RenderingContext, program: WebGLProgram, job: GroundJob): void {
	const { values, buildings, columns, rows } = job;
	for (const [name, value] of Object.entries({ ...values, uSize: [columns, rows] })) {
		const at = gl.getUniformLocation(program, name);
		if (typeof value === 'number') gl.uniform1f(at, value);
		else if (value.length === 2) gl.uniform2fv(at, value);
		else if (value.length === 3) gl.uniform3fv(at, value);
		else gl.uniform4fv(at, value);
	}
	const list = new Float32Array(BUILDINGS * 4);
	list.set(buildings);
	gl.uniform4fv(gl.getUniformLocation(program, 'uBuildings'), list);
	const globes = new Float32Array(GLOBES * 4);
	globes.set(job.globes?.places ?? []);
	gl.uniform4fv(gl.getUniformLocation(program, 'uGlobes'), globes);
}

/** Whole numbers, as every graphics card can draw those. The shaders keep the bits of their floats in them. */
function resultTexture(gl: WebGL2RenderingContext, format: number, job: GroundJob): WebGLTexture {
	const texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texStorage2D(gl.TEXTURE_2D, 1, format, job.columns, job.rows);
	for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
		gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
	return texture;
}

function globeTexture(gl: WebGL2RenderingContext, { globes }: GroundJob): WebGLTexture {
	const texture = gl.createTexture();
	const [width, height] = globes ? [GLOBE_SIZE * GLOBES, GLOBE_SIZE] : [1, 1];
	const pixels = globes ? new Uint8Array(globes.pictures.buffer) : new Uint8Array(4);
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
	gl.generateMipmap(gl.TEXTURE_2D);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
	for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
		gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
	return texture;
}

/** Waits for the graphics card, so it never has more than one strip waiting while the game needs it. */
async function caughtUp(gl: WebGL2RenderingContext, pause: Pause): Promise<void> {
	const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
	gl.flush();
	do await pause();
	while (fence && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED);
	gl.deleteSync(fence);
}

/**
 * Draws a view from the ground on the canvas of `gl`, which has to be as large as the job says and
 * keep its picture. Returns false if it was stopped.
 */
export async function paintGround(
	gl: WebGL2RenderingContext,
	job: GroundJob,
	pause: Pause,
	stopped: () => boolean
): Promise<boolean> {
	const { columns, rows } = job;
	const passes = groundPasses(job.kind);
	const compile = (fragment: string) => compileInBackground(gl, VERTEX, fragment);
	const ready = compilesInBackground(gl)
		? await Promise.all(passes.map(({ fragment }) => compile(fragment)))
		: null;
	const target = gl.createFramebuffer();
	const results = new Map<string, WebGLTexture>();
	const globes = globeTexture(gl, job);
	const over = () => stopped() || gl.isContextLost();
	gl.enable(gl.SCISSOR_TEST);
	gl.viewport(0, 0, columns, rows);
	let tall = Math.max(FEWEST_ROWS, Math.round(STRIP_PIXELS / columns));

	for (const [i, { fragment, makes }] of passes.entries()) {
		if (over()) break;
		const program = ready?.[i] ?? (await compile(fragment));
		gl.useProgram(program);
		setUniforms(gl, program, job);
		for (const [unit, [name, texture]] of [...results].entries()) {
			gl.activeTexture(gl.TEXTURE0 + unit);
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.uniform1i(gl.getUniformLocation(program, name), unit);
		}
		gl.activeTexture(gl.TEXTURE0 + results.size);
		gl.bindTexture(gl.TEXTURE_2D, globes);
		gl.uniform1i(gl.getUniformLocation(program, 'uGlobePictures'), results.size);
		gl.activeTexture(gl.TEXTURE0 + results.size + 1);
		const made = makes && resultTexture(gl, makes === 'uSeen' ? gl.RGBA32UI : gl.RG32UI, job);
		gl.bindFramebuffer(gl.FRAMEBUFFER, made ? target : null);
		if (made) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made, 0);
		for (let bottom = 0; bottom < rows && !over(); ) {
			const from = performance.now();
			gl.scissor(0, bottom, columns, tall);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			bottom += tall;
			await caughtUp(gl, pause);
			const took = performance.now() - from;
			if (took < STRIP_MS[0]) tall *= 2;
			else if (took > STRIP_MS[1]) tall = Math.max(FEWEST_ROWS, tall >> 1);
		}
		if (makes && made) {
			gl.deleteTexture(results.get(makes) ?? null);
			results.set(makes, made);
		}
	}
	for (const texture of [...results.values(), globes]) gl.deleteTexture(texture);
	gl.bindFramebuffer(gl.FRAMEBUFFER, null);
	gl.deleteFramebuffer(target);
	return !over();
}
