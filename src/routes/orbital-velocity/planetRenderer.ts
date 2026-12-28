import { afterPaint } from '$lib/client/afterPaint';
import type { ViewRotation } from './chaseCamera';
import { NO_FEATURES } from '$lib/data/orbitalVelocity/planets';
import { seededRandom } from '$lib/orbitalVelocity/random';
import { dipNow, NOVA_REACH, novaNow } from '$lib/orbitalVelocity/starChanges';
import type {
	Planet,
	PlanetAtmosphere,
	PlanetFeatures,
	PlanetRings,
	PlanetSurface,
	StarSurface,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { woundOf } from './brokenPlanet';
import { compileInBackground } from './compileProgram';
import { setUniforms, type Program } from './planetBakery';
import { bakeMaps, warmPlanetShaders } from './planetMaps';
import { detailTexture, type DetailKind } from './planetDetail';
import {
	ATMOSPHERE_FRAGMENT,
	PLANET_VERTEX,
	PLUME_FRAGMENT,
	RING_FRAGMENT,
	STAR_FRAGMENT,
	SURFACE_FRAGMENT
} from './planetShaders';
import { planetRecipe, seedOffset, type Uniforms } from './planetTypes';
import type { BakeJob } from './planetBakery';
import { clipCrop, cropToView, drawCrop, type Crop } from './crop';
import { graphics, isCalm } from './graphics';
import { PLAIN_SUNLIGHT, sunUniforms, type Sunlight } from './lighting';
import { gentle, nextFrame, type Pause } from './pause';
import { FLARE_FRAGMENT, FLARE_VERTEX, flareReach, plumesAt } from './solarFlares';
import { axisBasis, cameraBasis, circlingAxis, inCameraLight, leanedAxis } from './view';
import { hasRocks, MoonletRenderer } from './moonlets';
import { finishGpu, startGpu } from './gpuMeter';
import type { Stage } from './stage';

/** Cube map sizes for planets up to each radius in pixels. Each size up takes four times the graphics memory. */
const MAP_SIZES = [
	{ radius: 130, size: 256 },
	{ radius: 700, size: 512 },
	{ radius: 2400, size: 1024 }
];
/** Stars over this radius get maps of at least `STAR_MAP`. */
const BIG_STAR = 400;
const STAR_MAP = 1024;
/** The largest maps, for the largest planets and for one looked at up close. */
const SHARPEST_MAP = 2048;
/** Clouds are soft, so their map stops growing here unless the planet is looked at up close. */
const CLOUD_MAP = 1024;
/** Up close, cloud edges are the sharpest thing in view, so their map is this many times the ground's. */
const CLOSE_CLOUDS = 2;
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
	cloudSize: number;
	lighting: Uniforms;
	detail: DetailKind;
	/** Everything the ground maps depend on, to tell when they must be made again. */
	groundKey: string;
	color: WebGLTexture;
	normal: WebGLTexture;
	/** Everything the cloud map depends on but its size, or null without one. */
	cloudKey: string | null;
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
	const shown = radius * graphics.planetDetail;
	const size = MAP_SIZES.find((step) => shown <= step.radius)?.size ?? SHARPEST_MAP;
	return surface.type === 'star' && radius > BIG_STAR ? Math.max(size, STAR_MAP) : size;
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
	const axis = leanedAxis(basis, rings.tilt, rings.angle);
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
		uRingSpokes: rings.spokes,
		uRingShepherd: rings.shepherd,
		uRingHour: spin < 0 ? -hour : hour
	};
}

function cloudSettings({ atmosphere }: Planet): string | null {
	const clouds = atmosphere?.clouds;
	return clouds ? JSON.stringify([clouds.seed, clouds.cyclones, clouds.bands]) : null;
}

/** Everything about a planet's cities that's in their map, to tell when it must be made again. */
const citySettings = ({ cities }: Planet): string | null =>
	cities && JSON.stringify([cities.seed, cities.cover, cities.scale]);

/** How far a star's discs, its companion and a nova's shell are drawn from its middle, in its radii, or 0 without any. */
function surroundingsOf(surface: StarSurface): number {
	const { disc, discSize, dust, dustSize, companion, companionFar, nova } = surface;
	const span = Math.max(disc ? discSize : 0, dust ? dustSize : 0) + 0.05;
	const pair = companion ? companionFar + companion * (surface.companionHeat ? 2 : 3) : 0;
	const shell = nova && novaNow(surface, Date.now() / 1000) ? companionFar + NOVA_REACH : 0;
	return Math.max(span > 0.05 ? span : 0, pair, shell);
}

/** How far a planet and everything around it reaches from its middle, in planet radii. */
function reachOf(planet: Planet): number {
	const { surface, atmosphere, rings } = planet;
	if (surface.type === 'star') {
		return Math.max(1.03 + surface.corona, flareReach(surface), surroundingsOf(surface));
	}
	const edge = Math.max(atmosphere?.thickness ?? 0, atmosphere?.shell?.height ?? 0);
	return Math.max(1.03 + edge, rings ? rings.outer + 0.03 : 0, thrownOf(planet));
}

/** Where a star's companion is as it circles the star's middle, and its radius, both in the star's radii. */
function companionOf(surface: StarSurface, basis: number[], seconds: number): number[] {
	if (!surface.companion) return [0, 0, 0, 0];
	const [x, y, z] = leanedAxis(basis, 0, 0);
	const across = Math.hypot(x, y);
	const side = across > 0.001 ? [y / across, -x / across, 0] : [1, 0, 0];
	const other = [y * side[2] - z * side[1], z * side[0] - x * side[2], x * side[1] - y * side[0]];
	const turn = surface.seed + seconds * 0.03;
	const at = side.map(
		(part, i) => (part * Math.cos(turn) + other[i] * Math.sin(turn)) * surface.companionFar
	);
	return [...at, surface.companion];
}

/** Where a star's companion is on the screen from the star's middle, in pixels. */
export function companionPlace(
	{ surface, axis, turn, radius }: Planet,
	seconds: number,
	face?: ViewRotation
) {
	if (surface.type !== 'star') return [0, 0];
	const [x, y] = companionOf(surface, cameraBasis(face, axisBasis(axis, turn)), seconds);
	return [x * radius, -y * radius];
}

/** The nova and the passing dust of a star, as they are now. */
function changesOf(surface: StarSurface, seconds: number): Uniforms {
	const nova = novaNow(surface, seconds);
	const dip = dipNow(surface, seconds);
	return {
		uNova: nova ? [nova.flare, nova.age * NOVA_REACH, 1 - nova.age] : [0, 0, 0],
		uDip: dip ? [dip.at, dip.depth, dip.shape] : [0, 0, 0]
	};
}

/** How far out the nearest small moon circles, and each one after it, in planet radii. */
const MOON_ORBIT = 1.5;
const MOON_STEP = 0.45;
/** How far a small moon strays above and below the plane it circles in, as a share of its distance. */
const MOON_STRAY = 0.04;

/** The nearest small moon's distance, which is outside any rings. */
const firstMoon = ({ rings }: Planet) => Math.max(MOON_ORBIT, rings ? rings.outer + 0.2 : 0);

/** Where a planet's small moons are and how big, four numbers each. They circle in the plane of its rings. */
function moonsOf(planet: Planet, basis: number[], seconds: number): number[] {
	const moons = new Array<number>(12).fill(0);
	const { features } = planet;
	if (!features?.moons) return moons;
	const [x, y, z] = circlingAxis(planet, basis);
	const across = Math.hypot(x, y);
	const side = across > 0.001 ? [y / across, -x / across, 0] : [1, 0, 0];
	const other = [y * side[2] - z * side[1], z * side[0] - x * side[2], x * side[1] - y * side[0]];
	const up = [x, y, z];
	for (let i = 0; i < Math.min(features.moons, 3); i++) {
		const far = firstMoon(planet) + MOON_STEP * i;
		const turn = features.seed * (i + 1) * 2.4 + (seconds * 0.06) / far ** 1.5;
		const stray = MOON_STRAY * Math.sin(turn + features.seed * (i + 2) * 1.3);
		for (let part = 0; part < 3; part++)
			moons[i * 4 + part] =
				(side[part] * Math.cos(turn) + other[part] * Math.sin(turn) + up[part] * stray) * far;
		moons[i * 4 + 3] = features.moonSize * (1 - 0.25 * i);
	}
	return moons;
}

/** How far the fastest winds carry cloud before it's drawn afresh, in radians around the planet. */
const WIND_REACH = 0.4;

/** How long a travelling storm lasts, in seconds, from forming to breaking up. */
const STORM_LIFE = 900;

/**
 * Where a planet's travelling storms are among its clouds and how wide, four numbers each. One forms
 * near the equator, grows, heads west and toward the pole, and breaks up, and another takes its place.
 */
function stormsOf(clouds: NonNullable<PlanetAtmosphere['clouds']>, seconds: number): number[] {
	const storms = new Array<number>(12).fill(0);
	const eased = (from: number, to: number, value: number) => {
		const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
		return t * t * (3 - 2 * t);
	};
	for (let i = 0; i < Math.min(clouds.storms, 3); i++) {
		const age = seconds / (STORM_LIFE * (1 + 0.23 * i)) + i * 0.37 + clouds.seed * 0.11;
		const random = seededRandom(clouds.seed * 1000 + i * 37 + (Math.floor(age) % 100000));
		const lived = age % 1;
		const south = random() < 0.5 ? -1 : 1;
		const around = random() * FULL_TURN - lived * 0.7;
		const up = (0.14 + 0.16 * random() + 0.3 * lived * lived) * south;
		const across = Math.sqrt(1 - up * up);
		const size = (0.13 + 0.12 * random()) * eased(0, 0.2, lived) * (1 - eased(0.75, 1, lived));
		storms.splice(i * 4, 4, across * Math.cos(around), up, across * Math.sin(around), size);
	}
	return storms;
}

/** Where a planet's old impact craters are on it and how wide each is, four numbers apiece, the same every time. */
function impactsOf({ features, surface }: Planet): number[] {
	const impacts = new Array<number>(12).fill(0);
	if (!features?.impacts) return impacts;
	const random = seededRandom(features.seed * 31 + surface.seed);
	for (let i = 0; i < Math.min(features.impacts, 3); i++) {
		const z = random() * 1.6 - 0.8;
		const angle = random() * FULL_TURN;
		const across = Math.sqrt(1 - z * z);
		const size = features.impactSize * (1 - 0.3 * i) * (0.8 + 0.2 * random());
		impacts.splice(i * 4, 4, across * Math.cos(angle), z, across * Math.sin(angle), size);
	}
	return impacts;
}

/** How far plumes, a tail of gas and small moons reach from the middle, in planet radii, or 0 with none. */
function thrownOf(planet: Planet): number {
	if (!planet.features) return 0;
	const { plumes, plumeHeight, escape, moons, moonSize } = planet.features;
	const circling = moons ? firstMoon(planet) + MOON_STEP * (moons - 1) + moonSize - 1 : 0;
	const far = Math.max(plumes ? plumeHeight : 0, escape, circling);
	return far > 0 ? 1.05 + far : 0;
}

const VENTS = 12;

/** Where a planet's vents are and how high each one's plume goes, four numbers apiece, the same every time. */
function ventsOf({ seed, plumes, plumeHeight }: PlanetFeatures): number[] {
	const random = seededRandom(seed * 4703 + 11);
	const vents = new Array<number>(VENTS * 4).fill(0);
	for (let i = 0; i < Math.min(plumes, VENTS); i++) {
		const y = random() * 2 - 1;
		const angle = random() * FULL_TURN;
		const across = Math.sqrt(1 - y * y);
		const height = plumeHeight * (0.5 + 0.5 * random());
		vents.splice(i * 4, 4, Math.cos(angle) * across, y, Math.sin(angle) * across, height);
	}
	return vents;
}

/** A planet's special features for its surface, all off without any. Nothing flashes for those who asked for less motion. */
function featureUniforms(features: PlanetFeatures | null, seconds: number): Uniforms {
	const { caps, sunSide, sunSideGlow, ragged, aurora, heat, lightning, colors, ...more } =
		features ?? NO_FEATURES;
	return {
		uPatches: [caps, sunSide, ragged, sunSideGlow],
		uCapColor: colors.caps,
		uPatchColor: colors.sunSide,
		uStain: [...colors.stain, more.stain],
		uDarkFace: [...colors.darkFace, more.twoFaced],
		uNightGlow: [...colors.nightGlow, more.nightGlow],
		uAirglow: [...colors.airglow, more.airglow],
		uAurora: colors.aurora.map((part) => part * aurora),
		uHeat: colors.heat.map((part) => part * heat),
		uLightning: isCalm() ? 0 : lightning,
		uInside: colors.inside,
		uEmbers: colors.embers.map((part) => part * more.embers),
		uTime: seconds % 3600
	};
}

const isStar = ({ surface }: Planet) => surface.type === 'star';

/** The shaders planets are drawn with: which planets need each, and the vertex shader if it has its own. */
const PASSES: [
	name: 'surface' | 'atmosphere' | 'rings' | 'star' | 'plume' | 'flare',
	fragment: string,
	needs: (planet: Planet) => boolean,
	vertex?: string
][] = [
	['surface', SURFACE_FRAGMENT, (planet) => !isStar(planet)],
	['atmosphere', ATMOSPHERE_FRAGMENT, (planet) => !isStar(planet) && !!planet.atmosphere],
	['rings', RING_FRAGMENT, (planet) => !isStar(planet) && !!planet.rings],
	['star', STAR_FRAGMENT, isStar],
	['plume', PLUME_FRAGMENT, (planet) => !isStar(planet) && thrownOf(planet) > 0],
	['flare', FLARE_FRAGMENT, isStar, FLARE_VERTEX]
];

/** Draws planets in 3D. Each one's ground and clouds are generated once, then turned every frame. */
export class PlanetRenderer {
	private programs = new Map<string, Promise<Program>>();
	private surface!: Program;
	private atmosphere!: Program;
	private rings!: Program;
	private star!: Program;
	private flare!: Program;
	private plume!: Program;
	private details = new Map<DetailKind, WebGLTexture>();
	private moonlets: MoonletRenderer;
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
		this.moonlets = new MoonletRenderer(stage);
	}

	get count(): number {
		return this.planets.length;
	}

	/** How many have been generated. */
	get made(): number {
		return this.baked.length;
	}

	/**
	 * `sparing` compiles only the shaders these planets need as they are now, one after another, for
	 * browsers where that holds up the page.
	 */
	async start(pause: Pause, sparing = false): Promise<void> {
		this.pause = pause;
		if (!this.planets.length) return;
		try {
			await this.prepare(this.planets, sparing);
		} catch (err) {
			if (this.disposed) return;
			throw err;
		}
		for (const planet of this.planets) {
			if (this.disposed) return;
			const baked = await this.generate(planet);
			if (this.disposed) {
				this.discard(baked);
				return;
			}
			this.baked.push(baked);
		}
		this.pause = nextFrame;
	}

	/**
	 * Follows a list of objects that has changed since the start, and that may go on changing meanwhile.
	 * Planets that were already there keep their maps, and each new one shows up as soon as it has its own.
	 */
	async update(objects: SystemObject[], pause: Pause): Promise<void> {
		this.pause = pause;
		const drop = () => {
			for (let i = this.planets.length - 1; i >= 0; i--) {
				if (objects.includes(this.planets[i])) continue;
				this.planets.splice(i, 1);
				for (const baked of this.baked.splice(i, 1)) this.discard(baked);
			}
		};
		const failed = new Set<Planet>();
		const next = () =>
			objects.find(
				(object): object is Planet =>
					object.kind === 'planet' && !this.planets.includes(object) && !failed.has(object)
			);
		drop();
		for (let planet = next(); planet && !this.disposed; planet = next()) {
			try {
				await this.prepare([planet]);
				if (this.disposed) return;
				const baked = await this.generate(planet);
				if (this.disposed || !objects.includes(planet)) this.discard(baked);
				else {
					this.planets.push(planet);
					this.baked.push(baked);
				}
			} catch (err) {
				failed.add(planet);
				if (!this.disposed) console.error('[orbital-velocity] making a planet failed:', err);
			}
			drop();
		}
		this.pause = nextFrame;
	}

	/** Compiles and loads everything these planets are drawn with. */
	private async prepare(planets: Planet[], sparing = false): Promise<void> {
		await this.pause();
		if (this.disposed) return;
		if (!this.stage.gl.getExtension('EXT_color_buffer_float'))
			throw new Error('No float render targets');
		const recipes = planets.map(({ surface }) => planetRecipe(surface));
		warmPlanetShaders(recipes.flatMap(({ height, color }) => (height ? [height, color] : [color])));
		const load = async ([name, fragment, , vertex]: (typeof PASSES)[number]) => {
			this[name] = await this.compile(fragment, vertex);
		};
		if (sparing) {
			for (const pass of PASSES) if (planets.some(pass[2])) await load(pass);
		} else await Promise.all(PASSES.map(load));
		if (this.disposed) return;
		await this.loadDetail('grain');
		if (this.disposed) return;
		if (planets.some(hasRocks)) await this.moonlets.start(this.pause);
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

	/** The size of a planet's maps, and of its cloud map. */
	private sizesOf(planet: Planet): [number, number] {
		const close = this.closeUp?.planet === planet ? this.closeUp.size : 0;
		const usual = mapSize(planet);
		const closest = Math.min(SHARPEST_MAP, Math.max(this.finest, close) * CLOSE_CLOUDS);
		return [Math.max(usual, this.finest, close), Math.max(Math.min(usual, CLOUD_MAP), closest)];
	}

	private sizeOf(planet: Planet): number {
		return this.sizesOf(planet)[0];
	}

	/** The textures are kept by the canvas, so they aren't this renderer's to delete. */
	private async loadDetail(kind: DetailKind): Promise<void> {
		if (this.details.has(kind)) return;
		this.details.set(kind, await detailTexture(this.stage.gl, kind, this.pause));
	}

	/** Makes a planet's maps, keeping those from `old` that would come out the same. */
	private async generate(planet: Planet, old?: Baked): Promise<Baked> {
		const { surface } = planet;
		const [size, cloudSize] = this.sizesOf(planet);
		const clouds = planet.atmosphere?.clouds ?? null;
		const cloudKey = cloudSettings(planet);
		const recipe = planetRecipe(surface);
		const { lighting, detail, ...ground } = recipe;
		await this.loadDetail(detail);
		const groundKey = JSON.stringify([size, ground]);
		const sameGround = old?.groundKey === groundKey;
		const sameClouds = old?.cloudKey === cloudKey && old.cloudSize === cloudSize;
		const cityKey = citySettings(planet);
		const sameCities = old?.cityKey === cityKey && sameGround;
		let cities: BakeJob['cities'] = null;
		if (cityKey && planet.cities && !sameCities) {
			const { seed, cover, scale } = planet.cities;
			cities = {
				size: Math.max(cloudSize, Math.min(size * 2, STAR_MAP)),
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
			clouds:
				!clouds || sameClouds
					? null
					: {
							values: {
								uOffset: seedOffset(clouds.seed),
								uCyclones: clouds.cyclones,
								uBelts: clouds.bands
							},
							size: cloudSize
						},
			cities
		};
		const made = await bakeMaps(this.stage, job, this.pause, () => this.disposed, old?.color);
		return {
			surface,
			size,
			cloudSize,
			lighting,
			detail,
			groundKey,
			color: sameGround ? old.color : made.color!,
			normal: sameGround ? old.normal : made.normal!,
			cloudKey,
			clouds: !clouds ? null : sameClouds ? old.clouds : made.clouds,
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
			old.cloudKey === cloudSettings(planet) &&
			old.cityKey === citySettings(planet);
		if (same || old.remaking) return;
		const edit = JSON.stringify([
			planet.surface,
			this.sizeOf(planet),
			cloudSettings(planet),
			citySettings(planet)
		]);
		if (old.failed === edit) return;
		old.remaking = true;
		try {
			const next = await this.generate(planet, old);
			const now = this.planets.indexOf(planet);
			// If it was taken away meanwhile, whatever it kept from before is gone already.
			if (this.disposed || now < 0) return this.discard(next);
			this.baked[now] = next;
			this.discard(old, [next.color, next.normal, next.clouds, next.cities]);
		} catch (err) {
			old.failed = edit;
			console.error('[orbital-velocity] remaking a planet failed:', err);
		} finally {
			old.remaking = false;
		}
	}

	private compile(fragment: string, vertex = PLANET_VERTEX): Promise<Program> {
		let program = this.programs.get(fragment);
		if (!program) {
			const compiled = this.pause().then(() => {
				if (this.disposed) throw new Error('The planet isn’t needed any more');
				return compileInBackground(this.stage.gl, vertex, fragment);
			});
			program = compiled.then((program) => ({ program, locations: new Map() }));
			this.programs.set(fragment, program);
		}
		return program;
	}

	private use(program: Program, values: Uniforms): void {
		setUniforms(this.stage.gl, program, values);
	}

	/** Whether a planet has been made and has finished fading in. */
	shows(planet: Planet): boolean {
		const baked = this.baked[this.planets.indexOf(planet)];
		return !!baked && performance.now() - baked.readyAt >= FADE_MS;
	}

	/** Draws a planet, if it's in view, in a view `w` by `h` CSS pixels whose middle is at (`x`, `y`) in the system. */
	draw(
		planet: Planet,
		x: number,
		y: number,
		w: number,
		h: number,
		sun: Sunlight = PLAIN_SUNLIGHT,
		face?: ViewRotation
	): void {
		const { stage } = this;
		const i = this.planets.indexOf(planet);
		const reach = reachOf(planet);
		const size = planet.radius * reach;
		const [cx, cy] = [w / 2 + planet.x - x, h / 2 + planet.y - y];
		const crop = cropToView(cx, cy, size, w, h, (stage.width / w) * graphics.planetDetail);
		// Stars have nothing circling them.
		const circled = planet.surface.type !== 'star' && hasRocks(planet);
		const baked = this.baked[i];
		if (!baked || (!crop && !circled)) return;
		startGpu(stage.gl, 'planets');
		const basis = cameraBasis(face, axisBasis(planet.axis, planet.turn));
		sun = inCameraLight(sun, face);
		const alpha = Math.min(1, (performance.now() - baked.readyAt) / FADE_MS);
		const circling = (front: boolean) => {
			if (!circled) return;
			stage.alpha = alpha;
			this.moonlets.draw(planet, x, y, w, h, sun, front, gentle, basis);
		};
		circling(false);
		if (crop) {
			void this.follow(i);
			this.render(planet, baked, reach, crop, sun, basis);
			stage.alpha = alpha;
			drawCrop(stage, crop, cx, cy, size);
		}
		circling(true);
		stage.alpha = 1;
		finishGpu(stage.gl);
	}

	private render(
		planet: Planet,
		baked: Baked,
		reach: number,
		crop: Crop,
		sun: Sunlight,
		basis: number[]
	): void {
		const { atmosphere: air, rings, features } = planet;
		const cities = baked.cities && planet.cities;
		const { surface } = baked;
		const { gl } = this.stage;
		// Only the part in view is drawn, as a planet can be larger than any picture is allowed to be.
		const { pixels, left, top, columns, rows } = crop;
		const tall = this.stage.startPicture(columns, rows, false);
		const { color, normal } = baked;
		[color, normal, baked.clouds ?? color, baked.cities ?? color].forEach((texture, unit) => {
			gl.activeTexture(gl.TEXTURE0 + unit);
			gl.bindTexture(gl.TEXTURE_CUBE_MAP, texture);
		});
		const grain = this.details.get('grain') ?? null;
		[this.details.get(baked.detail) ?? grain, grain].forEach((texture, i) => {
			gl.activeTexture(gl.TEXTURE4 + i);
			gl.bindTexture(gl.TEXTURE_3D, texture);
		});
		gl.activeTexture(gl.TEXTURE0);

		// The wall clock, so everyone sees the same side.
		const seconds = Date.now() / 1000;
		const turned = (speed: number) => (speed * seconds) % FULL_TURN;
		const cycle = (length: number) => [(seconds / length) % 1, (seconds / length + 0.5) % 1];
		const view = {
			uBasis: basis,
			uReach: reach,
			uPixel: (2 * reach) / pixels,
			uPart: [
				(left / pixels) * 2 - 1,
				1 - ((top + rows) / pixels) * 2,
				((left + columns) / pixels) * 2 - 1,
				1 - (top / pixels) * 2
			],
			uDetailMap: 4,
			uGrainMap: 5
		};

		gl.disable(gl.BLEND);
		if (surface.type === 'star') {
			const wide = Math.max(1.03 + surface.corona, surroundingsOf(surface));
			clipCrop(gl, tall, crop, wide / reach);
			this.use(this.star, {
				...view,
				...baked.lighting,
				...changesOf(surface, seconds),
				uCompanion: companionOf(surface, view.uBasis, seconds),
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
			const shared = { uColorMap: 0, uReach: reach, uPart: view.uPart };
			const colors = { uHot: hot, uPrimary: primary, uSecondary: secondary };
			for (const plume of plumes) {
				this.use(this.flare, { ...shared, ...colors, ...plume });
				gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
			}
			return;
		}

		Object.assign(view, sunUniforms(sun));
		const clouds = baked.clouds && air?.clouds;
		const drift = clouds?.drift ?? 0;
		const churn = clouds?.churn ?? 0;
		// With churning, the drift is the speed of the winds that carry the clouds, not of one turning layer.
		const fluid = Math.min(1, churn * 2);
		const cloudSpeed = planet.spin + drift * (1 - fluid);
		const windCycle = WIND_REACH / Math.max(Math.abs(drift), 0.003);
		const sky = {
			uCloudMap: 2,
			uCloudTurn: [turned(cloudSpeed), turned(cloudSpeed + drift * 0.6)],
			uCover: clouds?.cover ?? 0,
			uHigh: [clouds?.high ?? 0, turned(cloudSpeed * 1.7 + 0.004)],
			uChurn: [churn * 0.09, (seconds / 700) % 1],
			uWind: [WIND_REACH * fluid * (drift < 0 ? -1 : 1), 0.22 * churn, (seconds / windCycle) % 1],
			uStorms: clouds ? stormsOf(clouds, seconds) : new Array<number>(12).fill(0),
			uStormSpin: turned(0.012)
		};
		const ring = ringUniforms(rings, view.uBasis, planet.spin, seconds);
		const moons = moonsOf(planet, view.uBasis, seconds);
		clipCrop(gl, tall, crop, 1 / reach);
		this.use(this.surface, {
			...view,
			...sky,
			...ring,
			...baked.lighting,
			...featureUniforms(features, seconds),
			// With air, aurora is drawn with it, above the clouds.
			...(air ? { uAurora: [0, 0, 0] } : {}),
			uVeil: air ? [...air.color, air.veil] : [0, 0, 0, 0],
			uVeilLayers: air?.layers ?? 0,
			uDust: air?.dust ?? 0,
			uSunset: air?.sunset ?? 0,
			uMoons: moons,
			uImpacts: impactsOf(planet),
			uWound: woundOf(planet),
			uTurn: turned(planet.spin),
			uColorMap: 0,
			uNormalMap: 1,
			uCityMap: 3,
			uBuildings: cities ? cities.buildings : 0,
			uCityLight: cities ? cities.color.map((part) => part * cities.lights) : [0, 0, 0],
			uCloudShadow: clouds ? 0.72 : 0,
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
				uWound: woundOf(planet),
				uTurn: turned(planet.spin),
				uThickness: air.thickness,
				uHaze: air.haze,
				uSunset: air.sunset,
				uAurora: featureUniforms(features, seconds).uAurora,
				uTime: seconds % 3600,
				uAir: air.color,
				uHasClouds: clouds ? 1 : 0,
				uCloudColor: clouds?.color ?? [0, 0, 0],
				uCloudTones: clouds?.tones ?? 0,
				uShellHeight: shell?.height ?? 0,
				uShellColor: shell?.color ?? [0, 0, 0],
				uShellCover: [shell?.opacity ?? 0, shell?.edge ?? 0],
				uShellSoft: shell?.softness ?? 0,
				uShellGlow: shell?.glow ?? 0
			});
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		}
		if (features && thrownOf(planet) > 0) {
			clipCrop(gl, tall, crop, thrownOf(planet) / reach);
			this.use(this.plume, {
				...view,
				uVents: ventsOf(features),
				uVentCount: Math.min(features.plumes, VENTS),
				uPlumeColor: features.colors.plumes,
				uTail: [...features.colors.escape, features.escape],
				uMoons: moons,
				uMoonColor: features.colors.moons,
				uMoonSeed: features.seed % 97,
				uTurn: turned(planet.spin),
				uTime: seconds % 3600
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
		this.moonlets.dispose();
	}
}
