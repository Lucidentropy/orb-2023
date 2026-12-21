import { afterPaint } from '$lib/client/afterPaint';
import type { Planet, PlanetRings, PlanetSurface, StarSystem } from '$lib/types/orbitalVelocity';
import { compileInBackground } from './compileProgram';
import { setUniforms, type Program } from './planetBakery';
import { bakeMaps, warmPlanetShaders } from './planetMaps';
import {
	ATMOSPHERE_FRAGMENT,
	QUAD_VERTEX,
	RING_FRAGMENT,
	STAR_FRAGMENT,
	SURFACE_FRAGMENT
} from './planetShaders';
import { planetRecipe, seedOffset, type Uniforms } from './planetTypes';
import type { BakeJob } from './planetBakery';
import { clipCrop, cropToView, drawCrop, startCrop, type Crop } from './crop';
import { isCalm } from './graphics';
import { PLAIN_SUNLIGHT, sunUniforms, type Sunlight } from './lighting';
import { gentle, nextFrame, type Pause } from './pause';
import { FLARE_FRAGMENT, FLARE_VERTEX, flareReach, plumesAt } from './solarFlares';
import { axisBasis } from './view';
import { finishGpu, startGpu } from './gpuMeter';
import type { Stage } from './stage';

/** Cube map sizes for planets up to this radius, for bigger ones, and for big stars. */
const SMALL_PLANET = 130;
const BIG_STAR = 400;
const [SMALL_MAP, LARGE_MAP, STAR_MAP] = [256, 512, 1024];
/** The largest maps that a planet looked at up close gets. */
const SHARPEST_MAP = 2048;
/** Map pixels across a face for each pixel of the planet's radius on screen, for it to look sharp. */
const SHARPNESS = 1.5;
/** Seconds for a gas planet's bands, or a star's flames, to go through one cycle. */
const FLOW_SECONDS = { gas: 80, star: 14 };
const FADE_MS = 800;
const FULL_TURN = Math.PI * 2;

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
	/** Everything the city map depends on, or null without one. */
	cityKey: string | null;
	cities: WebGLTexture | null;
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

/**
 * What both shaders with rings in them need. Their clock starts over every hour, in which everything
 * goes around a whole number of times.
 */
function ringUniforms(
	rings: PlanetRings | null,
	basis: number[],
	spin: number,
	seconds: number
): Uniforms {
	if (!rings) return { uRing: [0, 0], uRingAxis: [0, 1, 0], uRingSide: [1, 0, 0] };
	const axis = ringAxis(basis, rings);
	const across = Math.hypot(axis[0], axis[1]);
	const hour = (seconds / 3600) % 1;
	return {
		uRing: [rings.inner, rings.outer],
		uRingGap: rings.gap,
		uRingGapWidth: rings.gapWidth,
		uRinglets: rings.ringlets,
		uRingAxis: axis,
		uRingSide: across > 0.001 ? [axis[1] / across, -axis[0] / across, 0] : [1, 0, 0],
		uRingSeed: rings.seed,
		uRingOpacity: rings.opacity,
		uRingSoftness: rings.softness,
		uRingContrast: rings.contrast,
		uRingGaps: rings.gaps,
		uRingClumps: rings.clumps,
		uRingWaves: rings.waves,
		uRingArms: rings.arms,
		uRingHour: spin < 0 ? -hour : hour
	};
}

const cloudSeed = ({ atmosphere }: Planet) => atmosphere?.clouds?.seed ?? null;

/** Everything about a planet's cities that's in their map, to tell when it must be made again. */
const citySettings = ({ cities }: Planet): string | null =>
	cities && JSON.stringify([cities.seed, cities.cover, cities.scale]);

/** How far a planet and everything around it reaches from its middle, in planet radii. */
function reachOf({ surface, atmosphere, rings }: Planet): number {
	if (surface.type === 'star') return Math.max(1.03 + surface.corona, flareReach(surface));
	const edge = Math.max(atmosphere?.thickness ?? 0, atmosphere?.shell?.height ?? 0);
	return Math.max(1.03 + edge, rings ? rings.outer + 0.03 : 0);
}

/** Draws planets in 3D. Each one's ground and clouds are generated once, then turned every frame. */
export class PlanetRenderer {
	private programs = new Map<string, Promise<Program>>();
	private surface!: Program;
	private atmosphere!: Program;
	private rings!: Program;
	private star!: Program;
	private flare!: Program;
	/** In the same order as the planets, filling up as each one is generated. */
	private baked: Baked[] = [];
	private disposed = false;
	private pause: Pause = afterPaint;
	/** The least size for maps, which goes up as planets are looked at up close. */
	private finest = 0;
	/** The one planet that gets finer maps than the rest, and their size. */
	private closeUp: { planet: Planet; size: number } | null = null;

	private planets: Planet[];

	constructor(
		private stage: Stage,
		{ objects }: Pick<StarSystem, 'objects'>
	) {
		this.planets = objects.filter((object) => object.kind === 'planet');
	}

	get count(): number {
		return this.planets.length;
	}

	/** How many have been generated. */
	get made(): number {
		return this.baked.length;
	}

	async start(pause: Pause): Promise<void> {
		this.pause = pause;
		if (!this.planets.length) return;
		await this.pause();
		if (this.disposed) return;
		if (!this.stage.gl.getExtension('EXT_color_buffer_float'))
			throw new Error('No float render targets');
		const recipes = this.planets.map(({ surface }) => planetRecipe(surface));
		warmPlanetShaders(recipes.flatMap(({ height, color }) => (height ? [height, color] : [color])));
		[this.surface, this.atmosphere, this.rings, this.star, this.flare] = await Promise.all([
			...[SURFACE_FRAGMENT, ATMOSPHERE_FRAGMENT, RING_FRAGMENT, STAR_FRAGMENT].map((fragment) =>
				this.compile(fragment)
			),
			this.compile(FLARE_FRAGMENT, FLARE_VERTEX)
		]);
		for (const planet of this.planets) {
			const baked = await this.generate(planet);
			if (this.disposed) {
				this.discard(baked);
				return;
			}
			this.baked.push(baked);
		}
		this.pause = nextFrame;
	}

	/** Makes finer maps, if needed, for planets whose radius is this many pixels on screen. The old ones are shown until then. */
	sharpen(radius: number): void {
		const wanted = 2 ** Math.ceil(Math.log2(radius * SHARPNESS));
		if (wanted <= this.finest) return;
		this.finest = Math.min(SHARPEST_MAP, wanted);
		this.pause = gentle;
	}

	/** Like `sharpen`, but for one planet at a time. The one before goes back to its usual maps. */
	sharpenOnly(planet: Planet, radius: number): void {
		const size = Math.min(SHARPEST_MAP, 2 ** Math.ceil(Math.log2(radius * SHARPNESS)));
		if (this.closeUp?.planet === planet && size <= this.closeUp.size) return;
		if (size <= mapSize(planet)) return;
		this.closeUp = { planet, size };
		this.pause = gentle;
	}

	private sizeOf(planet: Planet): number {
		const close = this.closeUp?.planet === planet ? this.closeUp.size : 0;
		return Math.max(mapSize(planet), this.finest, close);
	}

	/** Makes a planet's maps, keeping those from `old` that would come out the same. */
	private async generate(planet: Planet, old?: Baked): Promise<Baked> {
		const { surface } = planet;
		const size = this.sizeOf(planet);
		const seed = cloudSeed(planet);
		const recipe = planetRecipe(surface);
		const { lighting, ...ground } = recipe;
		const groundKey = JSON.stringify([size, ground]);
		const sameGround = old?.groundKey === groundKey;
		const sameClouds = old?.cloudSeed === seed && old.size === size;
		const cityKey = citySettings(planet);
		const sameCities = old?.cityKey === cityKey && sameGround;
		let cities: BakeJob['cities'] = null;
		if (cityKey && planet.cities && !sameCities) {
			const { seed, cover, scale } = planet.cities;
			cities = {
				size: Math.max(size, Math.min(size * 2, STAR_MAP)),
				values: {
					uOffset: seedOffset(seed + 500),
					uScale: scale,
					uCover: cover,
					uLand: surface.type === 'terran' ? 1 : 0
				}
			};
		}
		const job: BakeJob = {
			size,
			ground: sameGround ? null : ground,
			clouds: seed === null || sameClouds ? null : { uOffset: seedOffset(seed) },
			cities
		};
		const made = await bakeMaps(this.stage, job, this.pause, () => this.disposed, old?.color);
		return {
			surface,
			size,
			lighting,
			groundKey,
			color: sameGround ? old.color : made.color!,
			normal: sameGround ? old.normal : made.normal!,
			cloudSeed: seed,
			clouds: seed === null ? null : sameClouds ? old.clouds : made.clouds,
			cityKey,
			cities: !cityKey ? null : sameCities ? old.cities : made.cities,
			readyAt: old?.readyAt ?? performance.now(),
			remaking: false
		};
	}

	private discard(
		{ color, normal, clouds, cities }: Baked,
		kept: (WebGLTexture | null)[] = []
	): void {
		for (const texture of new Set([color, normal, clouds, cities]))
			if (!kept.includes(texture)) this.stage.gl.deleteTexture(texture);
	}

	/** Makes a planet's maps again if it was edited. Edits made meanwhile are picked up after. */
	private async follow(index: number): Promise<void> {
		const planet = this.planets[index];
		const old = this.baked[index];
		const same =
			old.surface === planet.surface &&
			old.size === this.sizeOf(planet) &&
			old.cloudSeed === cloudSeed(planet) &&
			old.cityKey === citySettings(planet);
		if (same || old.remaking) return;
		const edit = JSON.stringify([
			planet.surface,
			this.sizeOf(planet),
			cloudSeed(planet),
			citySettings(planet)
		]);
		if (old.failed === edit) return;
		old.remaking = true;
		try {
			const next = await this.generate(planet, old);
			if (this.disposed) return this.discard(next);
			this.baked[index] = next;
			this.discard(old, [next.color, next.normal, next.clouds, next.cities]);
		} catch (err) {
			old.failed = edit;
			console.error('[orbital-velocity] remaking a planet failed:', err);
		} finally {
			old.remaking = false;
		}
	}

	private compile(fragment: string, vertex = QUAD_VERTEX): Promise<Program> {
		let program = this.programs.get(fragment);
		if (!program) {
			const compiled = this.pause().then(() =>
				compileInBackground(this.stage.gl, vertex, fragment)
			);
			program = compiled.then((program) => ({ program, locations: new Map() }));
			this.programs.set(fragment, program);
		}
		return program;
	}

	private use(program: Program, values: Uniforms): void {
		setUniforms(this.stage.gl, program, values);
	}

	/** Draws a planet, if it's in view, in a view `w` by `h` CSS pixels whose middle is at (`x`, `y`) in the system. */
	draw(
		planet: Planet,
		x: number,
		y: number,
		w: number,
		h: number,
		sun: Sunlight = PLAIN_SUNLIGHT
	): void {
		const { stage } = this;
		const i = this.planets.indexOf(planet);
		const reach = reachOf(planet);
		const size = planet.radius * reach;
		const [cx, cy] = [w / 2 + planet.x - x, h / 2 + planet.y - y];
		const crop = cropToView(cx, cy, size, w, h, stage.width / w);
		if (!crop) return;
		const baked = this.baked[i];
		if (!baked) return;
		void this.follow(i);
		startGpu(stage.gl, 'planets');
		this.render(planet, baked, reach, crop, sun);
		stage.alpha = Math.min(1, (performance.now() - baked.readyAt) / FADE_MS);
		drawCrop(stage, crop, cx, cy, size);
		stage.alpha = 1;
		finishGpu(stage.gl);
	}

	private render(planet: Planet, baked: Baked, reach: number, crop: Crop, sun: Sunlight): void {
		const { atmosphere: air, rings } = planet;
		const cities = baked.cities && planet.cities;
		const { surface } = baked;
		const { gl } = this.stage;
		const tall = startCrop(this.stage, crop, false);
		const { color, normal } = baked;
		[color, normal, baked.clouds ?? color, baked.cities ?? color].forEach((texture, unit) => {
			gl.activeTexture(gl.TEXTURE0 + unit);
			gl.bindTexture(gl.TEXTURE_CUBE_MAP, texture);
		});
		gl.activeTexture(gl.TEXTURE0);

		// The wall clock, so everyone sees the same side.
		const seconds = Date.now() / 1000;
		const turned = (speed: number) => (speed * seconds) % FULL_TURN;
		const cycle = (length: number) => [(seconds / length) % 1, (seconds / length + 0.5) % 1];
		const view = {
			uBasis: axisBasis(planet.axis, planet.turn),
			uReach: reach,
			uPixel: (2 * reach) / crop.pixels
		};

		gl.disable(gl.BLEND);
		if (surface.type === 'star') {
			clipCrop(gl, tall, crop, (1.03 + surface.corona) / reach);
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
			clipCrop(gl, tall, crop);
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
		const ring = ringUniforms(rings, view.uBasis, planet.spin, seconds);
		clipCrop(gl, tall, crop, 1 / reach);
		this.use(this.surface, {
			...view,
			...sky,
			...ring,
			...baked.lighting,
			uTurn: turned(planet.spin),
			uColorMap: 0,
			uNormalMap: 1,
			uCityMap: 3,
			uBuildings: cities ? cities.buildings : 0,
			uCityLight: cities ? cities.color.map((part) => part * cities.lights) : [0, 0, 0],
			uCloudShadow: clouds ? 0.6 : 0,
			uFlowPhase: cycle(FLOW_SECONDS.gas)
		});
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		if (air) {
			const { shell } = air;
			clipCrop(gl, tall, crop, (1.02 + Math.max(air.thickness, shell?.height ?? 0)) / reach);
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
			clipCrop(gl, tall, crop);
			this.use(this.rings, {
				...view,
				...ring,
				uRingPrimary: rings.colors.primary,
				uRingSecondary: rings.colors.secondary,
				uRingAccent: rings.colors.accent,
				uRingAccents: rings.accents,
				uRingRocks: rings.rocks,
				uRingRockSize: rings.rockSize,
				uRingSparkle: isCalm() ? 0 : rings.sparkle,
				uRingGlow: rings.glow
			});
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		}
	}

	dispose(): void {
		this.disposed = true;
		for (const baked of this.baked) this.discard(baked);
		this.baked = [];
	}
}
