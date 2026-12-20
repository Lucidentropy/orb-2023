import { afterPaint } from '$lib/client/afterPaint';
import type { Planet, PlanetRings, PlanetSurface, StarSystem } from '$lib/types/orbitalVelocity';
import { compileInBackground } from './compileProgram';
import { CLOUD_BAKE, NORMAL_BAKE } from './planetBakes';
import {
	ATMOSPHERE_FRAGMENT,
	QUAD_VERTEX,
	RING_FRAGMENT,
	STAR_FRAGMENT,
	SURFACE_FRAGMENT
} from './planetShaders';
import { planetRecipe, seedOffset, type PlanetRecipe, type Uniforms } from './planetTypes';
import { clipCrop, cropToView, drawCrop, startCrop, type Crop } from './crop';
import { isCalm } from './graphics';
import { PLAIN_SUNLIGHT, sunUniforms, type Sunlight } from './lighting';
import { nextFrame, type Pause } from './pause';
import { FLARE_FRAGMENT, FLARE_VERTEX, flareReach, plumesAt } from './solarFlares';
import { axisBasis } from './view';
import { finishGpu, watchGpu } from './gpuMeter';

/** Cube map sizes for planets up to this radius, for bigger ones, and for big stars. */
const SMALL_PLANET = 130;
const BIG_STAR = 400;
const [SMALL_MAP, LARGE_MAP, STAR_MAP] = [256, 512, 1024];
const POINTS_WIDTH = 64;
/** The most rows of a map made at once while something is moving on screen. */
const GENTLE_ROWS = 512;
/** How many shaders are compiled at once while something is moving on screen. */
const GENTLE_COMPILES = 3;
/** Seconds for a gas planet's bands, or a star's flames, to go through one cycle. */
const FLOW_SECONDS = { gas: 80, star: 14 };
const FADE_MS = 800;
const FULL_TURN = Math.PI * 2;

interface Program {
	program: WebGLProgram;
	locations: Map<string, WebGLUniformLocation | null>;
}

interface Baked {
	/** What it was made from. A planet given a new surface keeps its old one until the new one is ready. */
	surface: PlanetSurface;
	size: number;
	lighting: Uniforms;
	/** Everything the ground maps depend on, to tell when they must be made again. */
	groundKey: string;
	color: WebGLTexture;
	normal: WebGLTexture;
	cloudSeed: number | null;
	clouds: WebGLTexture | null;
	readyAt: number;
	remaking: boolean;
	/** The edit that couldn't be made, so it isn't tried again every frame. */
	failed?: string;
}

function mapSize({ radius, surface }: Planet): number {
	if (surface.type === 'star' && radius > BIG_STAR) return STAR_MAP;
	return radius > SMALL_PLANET ? LARGE_MAP : SMALL_MAP;
}

/** The direction square to a planet's rings, as seen by the viewer. */
function ringAxis(basis: number[], { tilt, angle }: PlanetRings): number[] {
	const [x, y, z] = [0, 1, 2].map(
		(i) => basis[3 + i] * Math.cos(tilt) + basis[6 + i] * Math.sin(tilt)
	);
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	return [x * c + y * s, y * c - x * s, z];
}

const cloudSeed = ({ atmosphere }: Planet) => atmosphere?.clouds?.seed ?? null;

/** How far a planet and everything around it reaches from its middle, in planet radii. */
function reachOf({ surface, atmosphere, rings }: Planet): number {
	if (surface.type === 'star') return Math.max(1.03 + surface.corona, flareReach(surface));
	const edge = Math.max(atmosphere?.thickness ?? 0, atmosphere?.shell?.height ?? 0);
	return Math.max(1.03 + edge, rings ? rings.outer + 0.03 : 0);
}

/** Draws planets in 3D. Each one's ground and clouds are generated once, then turned every frame. */
export class PlanetRenderer {
	private canvas = document.createElement('canvas');
	private gl: WebGL2RenderingContext | null = null;
	private programs = new Map<string, Promise<Program>>();
	/** The last shaders to be compiled, oldest first. Gentle loading waits for one before starting another. */
	private compiling: Promise<unknown>[] = Array(GENTLE_COMPILES).fill(Promise.resolve());
	private surface!: Program;
	private atmosphere!: Program;
	private rings!: Program;
	private star!: Program;
	private flare!: Program;
	/** In the same order as the planets, filling up as each one is generated. */
	private baked: Baked[] = [];
	private flat = false;
	private disposed = false;
	private pause: Pause = afterPaint;

	private planets: Planet[];

	constructor({ objects }: Pick<StarSystem, 'objects'>) {
		this.planets = objects.filter((object) => object.kind === 'planet');
	}

	get count(): number {
		return this.planets.length;
	}

	/** How many have been generated. */
	get made(): number {
		return this.baked.length;
	}

	/** Without WebGL 2 the planets are plain shaded discs. */
	async start(pause: Pause): Promise<void> {
		this.pause = pause;
		if (!this.planets.length) return;
		await this.pause();
		if (this.disposed) return;
		const gl = this.canvas.getContext('webgl2', { antialias: false, depth: false });
		if (!gl) {
			this.flat = true;
			return;
		}
		this.gl = gl;
		watchGpu(gl, 'planets');
		try {
			if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('No float render targets');
			const recipes = this.planets.map(({ surface }) => planetRecipe(surface));
			const bakes = recipes.flatMap(({ height, color }) => (height ? [height, color] : [color]));
			for (const fragment of bakes) void this.compile(fragment);
			[this.surface, this.atmosphere, this.rings, this.star, this.flare] = await Promise.all([
				...[SURFACE_FRAGMENT, ATMOSPHERE_FRAGMENT, RING_FRAGMENT, STAR_FRAGMENT].map((fragment) =>
					this.compile(fragment)
				),
				this.compile(FLARE_FRAGMENT, FLARE_VERTEX)
			]);
			for (const planet of this.planets) {
				const baked = await this.generate(planet);
				if (this.disposed) return;
				this.baked.push(baked);
			}
			this.pause = nextFrame;
		} catch (err) {
			this.flat = true;
			throw err;
		}
	}

	/** Makes a planet's maps, keeping those from `old` that would come out the same. */
	private async generate(planet: Planet, old?: Baked): Promise<Baked> {
		const { surface } = planet;
		const size = mapSize(planet);
		const seed = cloudSeed(planet);
		const recipe = planetRecipe(surface);
		const { lighting, ...ground } = recipe;
		const groundKey = JSON.stringify([size, ground]);
		const maps = old?.groundKey === groundKey ? old : await this.bakeGround(recipe, size);
		let clouds: WebGLTexture | null = null;
		if (seed !== null) {
			const same = old?.cloudSeed === seed && old.size === size;
			clouds = same ? old.clouds : await this.bake(CLOUD_BAKE, size, { uOffset: seedOffset(seed) });
		}
		return {
			surface,
			size,
			lighting,
			groundKey,
			color: maps.color,
			normal: maps.normal,
			cloudSeed: seed,
			clouds,
			readyAt: old?.readyAt ?? performance.now(),
			remaking: false
		};
	}

	private async bakeGround(recipe: PlanetRecipe, size: number) {
		const gl = this.gl!;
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

	/** Makes a planet's maps again if it was edited. Edits made meanwhile are picked up after. */
	private async follow(index: number): Promise<void> {
		const planet = this.planets[index];
		const old = this.baked[index];
		const same =
			old.surface === planet.surface &&
			old.size === mapSize(planet) &&
			old.cloudSeed === cloudSeed(planet);
		if (same || old.remaking) return;
		const edit = JSON.stringify([planet.surface, mapSize(planet), cloudSeed(planet)]);
		if (old.failed === edit) return;
		old.remaking = true;
		try {
			const next = await this.generate(planet, old);
			if (this.disposed) return;
			this.baked[index] = next;
			for (const texture of new Set([old.color, old.normal, old.clouds]))
				if (![next.color, next.normal, next.clouds].includes(texture!))
					this.gl!.deleteTexture(texture);
		} catch (err) {
			old.failed = edit;
			console.error('[orbital-velocity] remaking a planet failed:', err);
		} finally {
			old.remaking = false;
		}
	}

	/** Puts points in a texture, as there are too many for uniforms. */
	private pointTexture(points: number[]): WebGLTexture {
		const gl = this.gl!;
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

	private compile(fragment: string, vertex = QUAD_VERTEX): Promise<Program> {
		let program = this.programs.get(fragment);
		if (!program) {
			const turn = this.pause.gentle
				? this.compiling.shift()!.then(() => this.pause())
				: Promise.resolve();
			const compiled = turn.then(() => compileInBackground(this.gl!, vertex, fragment));
			if (this.pause.gentle) this.compiling.push(compiled.catch(() => {}));
			program = compiled.then((program) => ({
				program,
				locations: new Map()
			}));
			// The failure is reported where the program is waited for.
			program.catch(() => {});
			this.programs.set(fragment, program);
		}
		return program;
	}

	private use({ program, locations }: Program, values: Uniforms): void {
		const gl = this.gl!;
		gl.useProgram(program);
		for (const [name, value] of Object.entries(values)) {
			if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
			const at = locations.get(name)!;
			if (typeof value !== 'number') {
				if (value.length === 9) gl.uniformMatrix3fv(at, false, value);
				else if (value.length === 3) gl.uniform3fv(at, value);
				else gl.uniform2fv(at, value);
			} else if (INTEGERS.has(name)) gl.uniform1i(at, value);
			else gl.uniform1f(at, value);
		}
	}

	private async bake(
		fragment: string,
		size: number,
		values: Uniforms,
		sources: { height?: WebGLTexture | null; points?: WebGLTexture; format?: number } = {}
	): Promise<WebGLTexture> {
		const program = await this.compile(fragment);
		const format = sources.format ?? WebGL2RenderingContext.RGBA8;
		const gl = this.gl!;
		const texture = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_CUBE_MAP, texture);
		const levels = Math.log2(size) + 1;
		gl.texStorage2D(gl.TEXTURE_CUBE_MAP, levels, format, size, size);
		gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		const target = gl.createFramebuffer();
		const strips = this.pause.gentle ? Math.ceil(size / GENTLE_ROWS) : 1;
		const tall = size / strips;
		for (let step = 0; step < 6 * strips; step++) {
			const face = Math.floor(step / strips);
			if (this.pause.gentle || face % 2 === 0) await this.pause();
			if (this.disposed) return texture;
			gl.bindFramebuffer(gl.FRAMEBUFFER, target);
			gl.framebufferTexture2D(
				gl.FRAMEBUFFER,
				gl.COLOR_ATTACHMENT0,
				gl.TEXTURE_CUBE_MAP_POSITIVE_X + face,
				texture,
				0
			);
			// Frames are drawn between faces, so everything is set again each time.
			gl.disable(gl.BLEND);
			gl.enable(gl.SCISSOR_TEST);
			gl.scissor(0, (step % strips) * tall, size, tall);
			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_2D, sources.points ?? null);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_CUBE_MAP, sources.height ?? null);
			gl.viewport(0, 0, size, size);
			this.use(program, { ...values, uHeightMap: 0, uPoints: 1, uFace: face });
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		}
		gl.deleteFramebuffer(target);
		if (this.pause.gentle) await this.pause();
		if (this.disposed) return texture;
		gl.bindTexture(gl.TEXTURE_CUBE_MAP, texture);
		gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
		return texture;
	}

	/** Draws a planet, if it's in view, onto a 2D canvas `w` by `h` CSS pixels whose middle is at (`x`, `y`) in the system. */
	draw(
		ctx: CanvasRenderingContext2D,
		planet: Planet,
		x: number,
		y: number,
		w: number,
		h: number,
		sun: Sunlight = PLAIN_SUNLIGHT
	): void {
		const i = this.planets.indexOf(planet);
		const reach = reachOf(planet);
		const size = planet.radius * reach;
		const [cx, cy] = [w / 2 + planet.x - x, h / 2 + planet.y - y];
		const crop = cropToView(cx, cy, size, w, h, ctx.canvas.width / w);
		if (!crop) return;
		const baked = this.baked[i];
		if (this.flat || this.gl?.isContextLost()) {
			this.drawFlat(ctx, planet, cx, cy);
			return;
		}
		if (!baked) return;
		void this.follow(i);
		this.render(planet, baked, reach, crop, sun);
		finishGpu(this.gl!);
		ctx.globalAlpha = Math.min(1, (performance.now() - baked.readyAt) / FADE_MS);
		drawCrop(ctx, this.canvas, crop, cx, cy, size);
		ctx.globalAlpha = 1;
	}

	private render(planet: Planet, baked: Baked, reach: number, crop: Crop, sun: Sunlight): void {
		const { atmosphere: air, rings } = planet;
		const { surface } = baked;
		const gl = this.gl!;
		startCrop(gl, crop, gl.COLOR_BUFFER_BIT);
		[baked.color, baked.normal, baked.clouds ?? baked.color].forEach((texture, unit) => {
			gl.activeTexture(gl.TEXTURE0 + unit);
			gl.bindTexture(gl.TEXTURE_CUBE_MAP, texture);
		});
		gl.activeTexture(gl.TEXTURE0);

		// The wall clock, so everyone sees the same side.
		const seconds = Date.now() / 1000;
		const turned = (speed: number) => (speed * seconds) % FULL_TURN;
		const cycle = (length: number) => [(seconds / length) % 1, (seconds / length + 0.5) % 1];
		const view = {
			uBasis: axisBasis(planet.axis),
			uReach: reach,
			uPixel: (2 * reach) / crop.pixels
		};

		gl.disable(gl.BLEND);
		if (surface.type === 'star') {
			clipCrop(gl, crop, (1.03 + surface.corona) / reach);
			this.use(this.star, {
				...view,
				...baked.lighting,
				uColorMap: 0,
				uTurns: [turned(planet.spin), turned(-planet.spin * 1.7), turned(0.02)],
				uFlowPhase: cycle(FLOW_SECONDS.star)
			});
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

			const plumes = isCalm() ? [] : plumesAt(surface, seconds);
			if (!plumes.length) return;
			clipCrop(gl, crop);
			gl.enable(gl.BLEND);
			gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
			const { hot, primary, secondary } = surface.colors;
			const shared = { uColorMap: 0, uReach: reach };
			const colors = { uHot: hot, uPrimary: primary, uSecondary: secondary };
			for (const plume of plumes) {
				this.use(this.flare, { ...shared, ...colors, ...plume });
				gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			}
			return;
		}

		Object.assign(view, sunUniforms(sun));
		const clouds = baked.clouds && air?.clouds;
		const cloudSpeed = planet.spin + (clouds?.drift ?? 0);
		const sky = {
			uCloudMap: 2,
			uCloudTurn: [turned(cloudSpeed), turned(cloudSpeed + (clouds?.drift ?? 0) * 0.6)],
			uCover: clouds?.cover ?? 0
		};
		const ring = {
			uRing: rings ? [rings.inner, rings.outer] : [0, 0],
			uRingGap: rings?.gap ?? 0,
			uRingGapWidth: rings?.gapWidth ?? 0,
			uRinglets: rings?.ringlets ?? 0,
			uRingAxis: rings ? ringAxis(view.uBasis, rings) : [0, 1, 0],
			uRingSeed: rings?.seed ?? 0,
			uRingOpacity: rings?.opacity ?? 0
		};
		clipCrop(gl, crop, 1 / reach);
		this.use(this.surface, {
			...view,
			...sky,
			...ring,
			...baked.lighting,
			uTurn: turned(planet.spin),
			uColorMap: 0,
			uNormalMap: 1,
			uCloudShadow: clouds ? 0.6 : 0,
			uFlowPhase: cycle(FLOW_SECONDS.gas)
		});
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		if (air) {
			const { shell } = air;
			clipCrop(gl, crop, (1.02 + Math.max(air.thickness, shell?.height ?? 0)) / reach);
			this.use(this.atmosphere, {
				...view,
				...sky,
				uThickness: air.thickness,
				uHaze: air.haze,
				uAir: air.color,
				uHasClouds: clouds ? 1 : 0,
				uCloudColor: clouds?.color ?? [0, 0, 0],
				uShellHeight: shell?.height ?? 0,
				uShellColor: shell?.color ?? [0, 0, 0],
				uShellCover: [shell?.opacity ?? 0, shell?.edge ?? 0],
				uShellSoft: shell?.softness ?? 0,
				uShellGlow: shell?.glow ?? 0
			});
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		}
		if (rings) {
			clipCrop(gl, crop);
			this.use(this.rings, {
				...view,
				...ring,
				uRingPrimary: rings.colors.primary,
				uRingSecondary: rings.colors.secondary
			});
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		}
	}

	private drawFlat(ctx: CanvasRenderingContext2D, planet: Planet, cx: number, cy: number): void {
		const { radius } = planet;
		const shade = ctx.createRadialGradient(
			cx - radius * 0.4,
			cy - radius * 0.4,
			radius * 0.2,
			cx,
			cy,
			radius
		);
		shade.addColorStop(0, '#6d8fb8');
		shade.addColorStop(1, '#101826');
		ctx.fillStyle = shade;
		ctx.beginPath();
		ctx.arc(cx, cy, radius, 0, FULL_TURN);
		ctx.fill();
	}

	dispose(): void {
		this.disposed = true;
		void afterPaint().then(() => this.gl?.getExtension('WEBGL_lose_context')?.loseContext());
	}
}

const INTEGERS = new Set([
	'uFace',
	'uHeightMap',
	'uColorMap',
	'uNormalMap',
	'uCloudMap',
	'uPoints',
	'uCount',
	'uFresh'
]);
