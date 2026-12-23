import { compileInBackground } from './compileProgram';
import type { Pause } from './pause';
import { CITY_BAKE, CLOUD_BAKE, NORMAL_BAKE } from './planetBakes';
import { QUAD_VERTEX } from './planetShaders';
import type { PlanetRecipe, Uniforms } from './planetTypes';

const POINTS_WIDTH = 64;
/** The most pixels of a map made at once while something is moving on screen. */
const GENTLE_PIXELS = 1024 * 512;
/** How many shaders are compiled at once while something is moving on screen. */
const GENTLE_COMPILES = 3;

const INTEGERS = new Set([
	'uFace',
	'uHeightMap',
	'uColorMap',
	'uNormalMap',
	'uCloudMap',
	'uCityMap',
	'uDetailMap',
	'uGrainMap',
	'uPoints',
	'uCount',
	'uFresh',
	'uVentCount',
	'uCyclones'
]);

export interface Program {
	program: WebGLProgram;
	locations: Map<string, WebGLUniformLocation | null>;
}

/** Sets a program's uniforms, looking each up only once. */
export function setUniforms(
	gl: WebGL2RenderingContext,
	{ program, locations }: Program,
	values: Uniforms
): void {
	gl.useProgram(program);
	for (const [name, value] of Object.entries(values)) {
		if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
		const at = locations.get(name)!;
		if (typeof value !== 'number') {
			if (value.length > 9) gl.uniform4fv(at, value);
			else if (value.length === 9) gl.uniformMatrix3fv(at, false, value);
			else if (value.length === 4) gl.uniform4fv(at, value);
			else if (value.length === 3) gl.uniform3fv(at, value);
			else gl.uniform2fv(at, value);
		} else if (INTEGERS.has(name)) gl.uniform1i(at, value);
		else gl.uniform1f(at, value);
	}
}

/** What a planet's maps are made from. Maps that are left out aren't made. */
export interface BakeJob {
	size: number;
	ground: Omit<PlanetRecipe, 'lighting' | 'detail'> | null;
	/** The cloud seed's offset, and the size of its map. */
	clouds: { values: Uniforms; size: number } | null;
	/** Its uniforms, and the size of its map, which is finer than the others. */
	cities: { values: Uniforms; size: number } | null;
}

export interface BakedMaps<Map> {
	/** The normal map is the color map on planets that have no height. */
	color: Map | null;
	normal: Map | null;
	clouds: Map | null;
	cities: Map | null;
}

/** Makes planets' maps with the shaders in `planetBakes.ts`, on any WebGL 2 context. */
export class Bakery {
	private programs = new Map<string, Promise<Program>>();
	/** The last shaders to be compiled, oldest first. Gentle loading waits for one before starting another. */
	private compiling: Promise<unknown>[] = Array(GENTLE_COMPILES).fill(Promise.resolve());

	/** `stopped` is checked between steps, to give up on work nobody needs any more. */
	constructor(
		private gl: WebGL2RenderingContext,
		private pause: Pause,
		private stopped: () => boolean = () => false
	) {}

	/**
	 * Makes the maps of a job. Cities need the color map, so a job with cities but no ground has to
	 * pass the color map it has.
	 */
	async make(job: BakeJob, color: WebGLTexture | null = null): Promise<BakedMaps<WebGLTexture>> {
		const { size } = job;
		const ground = job.ground ? await this.ground(job.ground, size) : null;
		const clouds = job.clouds && (await this.bake(CLOUD_BAKE, job.clouds.size, job.clouds.values));
		const base = ground?.color ?? color;
		const cities =
			job.cities && base
				? await this.bake(CITY_BAKE, job.cities.size, job.cities.values, { height: base })
				: null;
		return { color: ground?.color ?? null, normal: ground?.normal ?? null, clouds, cities };
	}

	private async ground(recipe: BakeJob['ground'] & object, size: number) {
		const { gl } = this;
		const points = this.pointTexture(recipe.points);
		const settings = { ...recipe.settings, uCount: recipe.points.length / 4 };
		const height = recipe.height
			? await this.bake(recipe.height, size, settings, { points, format: gl.RGBA16F })
			: null;
		const color = await this.bake(recipe.color, size, settings, { points, height });
		const slopes = { uFloor: recipe.floor, uBump: recipe.bump, uStep: 3.072 / size };
		const normal = height ? await this.bake(NORMAL_BAKE, size, slopes, { height }) : color;
		gl.deleteTexture(height);
		gl.deleteTexture(points);
		return { color, normal };
	}

	/** Puts points in a texture, as there are too many for uniforms. */
	private pointTexture(points: number[]): WebGLTexture {
		const { gl } = this;
		const rows = Math.max(1, Math.ceil(points.length / 4 / POINTS_WIDTH));
		const data = new Float32Array(rows * POINTS_WIDTH * 4);
		data.set(points);
		const texture = gl.createTexture();
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, POINTS_WIDTH, rows, 0, gl.RGBA, gl.FLOAT, data);
		gl.activeTexture(gl.TEXTURE0);
		return texture;
	}

	private compile(fragment: string): Promise<Program> {
		let program = this.programs.get(fragment);
		if (!program) {
			const turn = this.pause.gentle
				? this.compiling.shift()!.then(() => this.pause())
				: Promise.resolve();
			const compiled = turn.then(() => compileInBackground(this.gl, QUAD_VERTEX, fragment));
			if (this.pause.gentle) this.compiling.push(compiled.catch(() => {}));
			program = compiled.then((program) => ({ program, locations: new Map() }));
			// The failure is reported where the program is waited for.
			program.catch(() => {});
			this.programs.set(fragment, program);
		}
		return program;
	}

	/** Compiles shaders ahead of time, so that the first planet of each kind doesn't have to wait. */
	warm(fragments: string[]): Promise<unknown> {
		return Promise.all(
			[CLOUD_BAKE, CITY_BAKE, NORMAL_BAKE, ...fragments].map((one) => this.compile(one))
		);
	}

	private async bake(
		fragment: string,
		size: number,
		values: Uniforms,
		sources: { height?: WebGLTexture | null; points?: WebGLTexture; format?: number } = {}
	): Promise<WebGLTexture> {
		const program = await this.compile(fragment);
		const { gl } = this;
		const format = sources.format ?? gl.RGBA8;
		const texture = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_CUBE_MAP, texture);
		const levels = Math.log2(size) + 1;
		gl.texStorage2D(gl.TEXTURE_CUBE_MAP, levels, format, size, size);
		gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		const target = gl.createFramebuffer();
		const strips = this.pause.gentle ? Math.ceil(size ** 2 / GENTLE_PIXELS) : 1;
		const tall = size / strips;
		for (let step = 0; step < 6 * strips; step++) {
			const face = Math.floor(step / strips);
			if (this.pause.gentle || face % 2 === 0) await this.pause();
			if (this.stopped()) return texture;
			gl.bindFramebuffer(gl.FRAMEBUFFER, target);
			gl.framebufferTexture2D(
				gl.FRAMEBUFFER,
				gl.COLOR_ATTACHMENT0,
				gl.TEXTURE_CUBE_MAP_POSITIVE_X + face,
				texture,
				0
			);
			// Frames are drawn between faces, so everything is set again each time.
			gl.bindVertexArray(null);
			gl.disable(gl.BLEND);
			gl.disable(gl.DEPTH_TEST);
			gl.disable(gl.CULL_FACE);
			gl.enable(gl.SCISSOR_TEST);
			gl.scissor(0, (step % strips) * tall, size, tall);
			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_2D, sources.points ?? null);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_CUBE_MAP, sources.height ?? null);
			gl.viewport(0, 0, size, size);
			setUniforms(gl, program, { ...values, uHeightMap: 0, uPoints: 1, uFace: face });
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		}
		gl.deleteFramebuffer(target);
		gl.disable(gl.SCISSOR_TEST);
		if (this.pause.gentle) await this.pause();
		if (this.stopped()) return texture;
		gl.bindTexture(gl.TEXTURE_CUBE_MAP, texture);
		gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
		return texture;
	}
}
