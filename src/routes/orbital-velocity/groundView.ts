import { hashText, between, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type { LinearColor, Planet, StarSystem } from '$lib/types/orbitalVelocity';
import { compilesInBackground } from './compileProgram';
import { graphics } from './graphics';
import { paintGround, type GroundJob } from './groundPainter';
import { BUILDINGS, GLOBE_SIZE, GLOBES, type GroundKind } from './groundShaders';
import type { GroundReply, GroundRequest } from './groundWorker';
import { nextFrame } from './pause';
import type { Uniforms } from './planetTypes';

/** How much brighter the sun is on open ground without air, as nothing else lights it. */
const BARE_SUN = 1.7;
/** The most pixels across the picture at full planet detail, however large the window is. */
const WIDEST = 1920;
/** The least pixels for each CSS pixel, which smooths the edges on an ordinary screen. */
const FINER = 1.5;
/** Where the horizon is, down from the top of the picture. */
const HORIZON = 0.36;
/** The same over a coast, where the view is tilted down at the water. */
const COAST_HORIZON = 0.27;
/** Half the width of the view for each unit ahead, in a wide window. */
const LENS = 0.72;
/** How high the eye is over the field, in meters: at a port, and over open ground, where craters need looking down into. */
const EYE = { port: 11, open: 38, cratered: 150, coast: 190 };
/** The size of the pad and how far off its middle is, in meters. */
const PAD = { radius: 27, away: 72 };

/** How far the flat ground goes and where the land is as rough as anywhere, in meters: at a port, and elsewhere. */
const FIELD = { port: [170, 1100], open: [0, 500] };
/** How much the light of a nebula adds to the shadows where there's no air. */
const GAS_LIGHT = 0.05;

/** How thickly snow, sand or mist hangs low over each kind of land. */
const MIST: Record<GroundKind, number> = {
	terran: 0.00006,
	dunes: 0.00016,
	cratered: 0.00008,
	ice: 0.00022,
	lava: 0.00012,
	clouds: 0
};

/** How high rings stand in the sky, in radians. */
const RING_TOP = 0.3;

/** The size of the planets a planet circles or that circle it, and of all others, in radians from middle to edge. */
const NEAR_SIZE = [0.03, 0.14];
const AWAY_SIZE = [0.01, 0.036];
/** How long to wait for the pictures of other planets, in tries, and between those, in ms. */
const GLOBE_TRIES = 12;
const GLOBE_WAIT = 250;
/** How far around a planet its picture reaches, in its radii, at least. */
const GLOBE_EDGE = 1.12;
/** The other planets are lit a little from the front, so none is only a thin line. */
const GLOBE_FRONT = 0.5;

/** Draws a planet as it looks from space on a square canvas, lit from a side. False while it can't yet. */
export type DrawGlobe = (
	ctx: CanvasRenderingContext2D,
	id: string,
	half: number,
	from: LinearColor
) => boolean;

/** The least share of water for a planet of land and sea to show a sea. */
const LEAST_SEA = 0.25;

const TOWER = 0;
const HANGAR = 1;
const DOMES = 2;
const TANKS = 3;
const TERMINAL = 4;
const MAST = 5;

const mix = (a: readonly number[], b: readonly number[], t: number) =>
	a.map((part, i) => part + (b[i] - part) * t);
const scaled = (a: readonly number[], by: number) => a.map((part) => part * by);
const normalized = (a: number[]) => scaled(a, 1 / Math.hypot(...a));
const WHITE = [1, 1, 1];
const BLACK = [0, 0, 0];

/** The colors and settings of the land. What they mean for each kind is in `groundShaders.ts`. */
function landOf({ surface, features }: Planet, random: Random) {
	const at = (kind: GroundKind, colors: Record<string, readonly number[]>, land: number[]) => ({
		kind,
		colors: {
			uLow: BLACK,
			uHigh: BLACK,
			uRock: BLACK,
			uTop: BLACK,
			uDeep: BLACK,
			uGlow: BLACK,
			...colors
		},
		land
	});
	switch (surface.type) {
		case 'terran': {
			const { deep, shallow, sand, lush, dry, rock, ice } = surface.colors;
			const coast = surface.water > LEAST_SEA ? 0.6 + surface.water * 0.8 : 0;
			const snow = Math.max(surface.snow, surface.iceCaps * 0.6, features?.caps ?? 0);
			const green = 0.35 + random() * 0.5 - surface.tundra * 0.3;
			return at(
				'terran',
				{
					uLow: lush,
					uHigh: dry,
					uRock: rock,
					uTop: ice,
					uDeep: mix(deep, shallow, 0.2),
					uGlow: sand
				},
				[coast, Math.max(surface.ranges, 0.25 + random() * 0.3), snow, green]
			);
		}
		case 'dunes': {
			const { primary, secondary, crest, rock } = surface.colors;
			const mountains = surface.volcanoes ? 0.8 : surface.canyons;
			return at('dunes', { uLow: secondary, uHigh: primary, uRock: rock, uTop: crest }, [
				surface.rock,
				1 - surface.flats * 0.8,
				mountains,
				0
			]);
		}
		case 'cratered': {
			const { primary, secondary, dust } = surface.colors;
			return at('cratered', { uLow: secondary, uHigh: primary, uTop: dust, uRock: secondary }, [
				Math.min(1, surface.roughness / 2),
				1 - surface.smooth * 0.7,
				0,
				0
			]);
		}
		case 'ice': {
			const { primary, secondary, crack } = surface.colors;
			return at(
				'ice',
				{ uLow: secondary, uHigh: primary, uRock: crack, uTop: mix(primary, WHITE, 0.4) },
				[surface.chaos, surface.stripes, 0, 0]
			);
		}
		case 'lava': {
			const { primary, secondary, glow } = surface.colors;
			return at(
				'lava',
				{ uLow: primary, uHigh: secondary, uRock: primary, uGlow: scaled(glow, 2.2) },
				[surface.molten, 0, 0, 0]
			);
		}
		case 'gas': {
			const { primary, secondary, accent } = surface.colors;
			return at(
				'clouds',
				{ uLow: secondary, uHigh: primary, uRock: secondary, uTop: accent },
				[0, 0, 0, 0]
			);
		}
		default:
			return at(
				'clouds',
				{ uLow: surface.colors.primary, uHigh: surface.colors.hot },
				[0, 0, 0, 0]
			);
	}
}

/** The buildings of the port: bigger and more of them where there's a city. */
function buildingsOf(planet: Planet, random: Random): number[] {
	const town = !!planet.cities;
	const places: number[][] = [
		[between(random, [66, 92]), between(random, [150, 190]), town ? 22 : 15, TOWER],
		[-between(random, [92, 120]), between(random, [170, 215]), between(random, [26, 34]), HANGAR],
		[between(random, [140, 190]), between(random, [250, 310]), 30, town ? TERMINAL : DOMES],
		[-between(random, [40, 60]), between(random, [280, 350]), between(random, [15, 20]), TANKS],
		[-between(random, [170, 230]), between(random, [300, 380]), 34, town ? TERMINAL : DOMES],
		[-between(random, [44, 50]), between(random, [100, 112]), 25, MAST],
		[between(random, [46, 54]), between(random, [104, 120]), 25, MAST]
	];
	if (planet.shipyard) places[2] = [places[2][0], places[2][1], 40, HANGAR];
	return places.slice(0, BUILDINGS).flat();
}

/** The largest other planet close enough to stand in the sky, as a share of a right angle, or null. */
function neighborOf(planet: Planet, { objects }: StarSystem) {
	let best: { other: Planet; size: number } | null = null;
	for (const other of objects) {
		if (other.kind !== 'planet' || other === planet || other.surface.type === 'star') continue;
		const near = other.id === planet.orbit?.parent || planet.id === other.orbit?.parent;
		if (!near) continue;
		const size = Math.min(0.14, Math.max(0.03, (other.radius / planet.radius) * 0.06));
		if (!best || size > best.size) best = { other, size };
	}
	return best;
}

interface Globe {
	planet: Planet;
	/** Where it is in the sky, and half the size of its picture there. */
	at: number[];
	reach: number;
	half: number;
}

/** The other planets of the system, spread over the sky, the largest ones first. */
function globesOf(planet: Planet, system: StarSystem): Globe[] {
	const random = seededRandom(hashText(`sky:${planet.id}`));
	const others = system.objects
		.filter(
			(other): other is Planet =>
				other.kind === 'planet' && other.id !== planet.id && other.surface.type !== 'star'
		)
		.map((other) => {
			const near = other.id === planet.orbit?.parent || planet.id === other.orbit?.parent;
			const looks = near
				? (other.radius / planet.radius) * 0.06
				: (other.radius / Math.hypot(other.x - planet.x, other.y - planet.y)) * 0.1;
			const [least, most] = near ? NEAR_SIZE : AWAY_SIZE;
			return { other, size: Math.min(most, Math.max(least, looks)) };
		})
		.sort((a, b) => b.size - a.size)
		.slice(0, GLOBES);
	const taken: number[][] = [];
	return others.map(({ other, size }) => {
		let place = [0, 0];
		for (let i = 0; i < 40; i++) {
			place = [
				between(random, size > AWAY_SIZE[1] ? [0.08, 0.46] : [-0.12, 0.6]),
				between(random, size > AWAY_SIZE[1] ? [0.17, 0.24] : [0.09, 0.22])
			];
			if (
				taken.every(([x, y, r]) => Math.hypot(x - place[0], y - place[1]) > r + size * 1.3 + 0.03)
			)
				break;
		}
		taken.push([...place, size * 1.3]);
		const reach = Math.max(GLOBE_EDGE, (other.rings?.outer ?? 0) * 1.04);
		return { planet: other, at: normalized([...place, 1]), reach, half: size * reach };
	});
}

/** Pictures of the other planets, lit by the sun of this sky, or null if there are none or they never got ready. */
async function globePictures(
	globes: Globe[],
	sun: readonly number[],
	draw: DrawGlobe,
	signal: AbortSignal
): Promise<GroundJob['globes']> {
	const row = document.createElement('canvas');
	row.width = GLOBE_SIZE * GLOBES;
	row.height = GLOBE_SIZE;
	const all = row.getContext('2d', { willReadFrequently: true })!;
	const places: number[] = [];
	const one = document.createElement('canvas');
	one.width = one.height = GLOBE_SIZE;
	const ctx = one.getContext('2d', { willReadFrequently: true })!;
	let tries = GLOBE_TRIES;
	for (const [i, { planet, at, reach, half }] of globes.entries()) {
		const flat = Math.hypot(at[0], at[2]);
		const right = [at[2] / flat, 0, -at[0] / flat];
		const up = [at[1] * right[2], at[2] * right[0] - at[0] * right[2], -at[1] * right[0]];
		const [x, y, z] = [right, up, at].map((way) =>
			way.reduce((sum, part, j) => sum + part * sun[j], 0)
		);
		const from = normalized([x, y, GLOBE_FRONT - z]) as LinearColor;
		let done = draw(ctx, planet.id, reach, from);
		while (!done && tries-- > 0 && !signal.aborted) {
			await new Promise((resolve) => setTimeout(resolve, GLOBE_WAIT));
			done = draw(ctx, planet.id, reach, from);
		}
		if (done) all.drawImage(one, i * GLOBE_SIZE, 0);
		places.push(...at, done ? half : 0);
	}
	if (!places.some((part, i) => i % 4 === 3 && part)) return null;
	return { places, pictures: all.getImageData(0, 0, row.width, row.height).data };
}

function colorOf({ surface }: Planet): readonly number[] {
	if (surface.type === 'terran')
		return mix(surface.colors.deep, surface.colors.dry, 0.4).map((part) => part + 0.06);
	return mix(surface.colors.primary, surface.colors.secondary, 0.4);
}

/** How far from the equator a port is, in radians, for the outer edge of the rings to stand `RING_TOP` over the horizon. */
function latitudeFor(outer: number): number {
	let [low, high] = [0, Math.PI / 2];
	for (let i = 0; i < 20; i++) {
		const middle = (low + high) / 2;
		const rise = Math.atan2(outer * Math.cos(middle) - 1, outer * Math.sin(middle));
		if (rise > RING_TOP) low = middle;
		else high = middle;
	}
	return low;
}

/** The nebula in the sky, the same one that's behind the system in space. */
function nebulaOf({ sky }: StarSystem, air: number): Uniforms {
	const { nebula } = sky;
	const strength = nebula ? (nebula.brightness * graphics.nebula) / 100 : 0;
	const random = seededRandom(sky.seed + 1);
	return {
		uNebulaAt: [random() * 200, random() * 200],
		uNebula: [strength, nebula?.zoom ?? 1, nebula?.softness ?? 0],
		uNebulaCloud: nebula?.cloud ?? BLACK,
		uNebulaAccent: nebula?.accent ?? BLACK,
		uNebulaCore: nebula?.core ?? BLACK,
		uGasLight: scaled(nebula?.cloud ?? BLACK, strength * GAS_LIGHT * (1 - air))
	};
}

/**
 * Everything the shaders need to draw a planet from its landing field, or from open ground where
 * there's no port. The same planet always gives the same view.
 */
function sceneOf(planet: Planet, system: StarSystem, starColor: LinearColor, open: boolean) {
	const random = seededRandom(hashText(`ground:${planet.id}`) ^ planet.surface.seed);
	const { atmosphere, rings, cities, features } = planet;
	const { kind, colors, land } = landOf(planet, random);

	const air = atmosphere ? Math.min(1, 0.35 + atmosphere.haze * 0.75) : 0;
	const rise = between(random, air > 0.3 ? [0.13, 0.5] : [0.2, 0.6]);
	const side = -between(random, [0.42, 1.5]);
	const sun = normalized([Math.sin(side), Math.tan(rise), Math.cos(side)]);
	const low = Math.max(0, 1 - rise / 0.45) * air;
	const warm = [1, 0.62, 0.34];
	const light = scaled(
		starColor.map((part, i) => part * (1 + (warm[i] - 1) * low)),
		(3.1 - low * 0.6) * (open && air === 0 ? BARE_SUN : 1)
	);

	const tint = atmosphere?.color ?? BLACK;
	const dust = atmosphere?.dust ?? 0;
	const veil = Math.max(atmosphere?.veil ?? 0, dust * 0.6);
	const red = low * (0.35 + 0.65 * (atmosphere?.sunset ?? 0));
	const ground = mix(colors.uLow, colors.uHigh, 0.5);
	const zenith = scaled(mix(tint, ground, dust * 0.6), air * (0.62 - low * 0.3));
	const pale = mix(tint, WHITE, 0.42 - veil * 0.3);
	const horizon = scaled(mix(pale, [1, 0.45, 0.16], red * 0.75), air * (0.85 - low * 0.2));

	const leaning = rings ? latitudeFor(rings.outer) : 0;
	const turned = between(random, [-0.35, 0.35]);
	const flat = -Math.cos(leaning);
	const moons = features?.moons ?? 0;
	const neighbor = neighborOf(planet, system);
	const body = neighbor
		? {
				size: neighbor.size,
				color: colorOf(neighbor.other),
				banded: neighbor.other.surface.type === 'gas'
			}
		: moons
			? {
					size: 0.03 + (features?.moonSize ?? 0.05) * 0.5,
					color: features!.colors.moons,
					banded: false
				}
			: null;
	const [bodyX, bodyY] = [between(random, [0.12, 0.5]), between(random, [0.17, 0.24])];
	const clouds = atmosphere?.clouds;

	const values: Uniforms = {
		uOffset: [random() * 90, random() * 90],
		uSun: sun,
		uSunColor: light,
		uZenith: zenith.map((part) => part + 0.004),
		uHorizon: horizon.map((part) => part + 0.002),
		uFog: air * (0.00002 + 0.00007 * (atmosphere?.haze ?? 0) + 0.0007 * veil),
		uAir: Math.min(1, air * 1.15),
		uMist: air * MIST[kind] * (0.6 + (atmosphere?.haze ?? 0) * 0.6 + dust * 2),
		uCloud: [...(clouds?.color ?? BLACK), clouds ? 0.15 + clouds.cover * 0.75 : 0],
		uAurora: scaled(features?.colors.aurora ?? BLACK, (features?.aurora ?? 0) * (0.25 + low)),
		...colors,
		uLand: land,
		uSeas: kind === 'terran' ? 1 : 0,
		uAloft: kind === 'clouds' ? 1 : 0,
		uRingAxis: normalized([Math.sin(turned) * flat, Math.sin(leaning), Math.cos(turned) * flat]),
		uRing: rings ? [rings.inner, rings.outer, Math.min(1, rings.opacity * 1.1)] : [0, 0, 0],
		uRingColor: rings?.colors.primary ?? BLACK,
		uRingAccent: rings?.colors.accent ?? BLACK,
		uBody: body ? [...normalized([bodyX, bodyY, 1]), body.size] : [0, 0, 1, 0],
		uBodyColor: body?.color ?? BLACK,
		uBanded: body?.banded ? 1 : 0,
		uCity: cities
			? [
					Math.min(1, 0.35 + cities.cover * 0.75),
					(0.8 + cities.cover * 0.5) * (air > 0.2 ? 1 : 0.3),
					between(random, [-0.25, 0.3])
				]
			: [0, 0, 0],
		uLamp: cities ? mix(cities.color, [1, 0.8, 0.5], 0.4) : [1, 0.78, 0.48],
		uNight: Math.max(0.12, low * 1.1, air < 0.3 ? 0.5 : 0),
		uPad: [0, PAD.away, PAD.radius],
		uPort: open ? 0 : 1,
		uField: open ? FIELD.open : FIELD.port,
		uEye: gazeOf(planet, open).eye,
		...nebulaOf(system, air)
	};
	return { kind, values, sun, buildings: buildingsOf(planet, random) };
}

/** How wide the view is for a picture of this shape, for each unit ahead. */
const lensOf = (w: number, h: number) => {
	const across = LENS * Math.min(1, Math.max(0.42, w / h / 1.7));
	return { across, up: (across * h) / w };
};

/** Where a ground view is seen from: how wide it is for each unit ahead, how far down the horizon is, and how high the eye is. */
export interface GroundCamera {
	across: number;
	horizon: number;
	eye: number;
}

/** Where the eye is, and the horizon in its picture. */
function gazeOf({ surface }: Planet, open: boolean): { eye: number; horizon: number } {
	if (!open) return { eye: EYE.port, horizon: HORIZON };
	if (surface.type === 'terran' && surface.water > LEAST_SEA)
		return { eye: EYE.coast, horizon: COAST_HORIZON };
	return { eye: surface.type === 'cratered' ? EYE.cratered : EYE.open, horizon: HORIZON };
}

export const groundCamera = (
	planet: Planet,
	open: boolean,
	w: number,
	h: number
): GroundCamera => ({ across: lensOf(w, h).across, ...gazeOf(planet, open) });

/** Where the middle of the pad is in a picture, and how many of its pixels a meter there takes. */
export function padIn(w: number, h: number): { x: number; y: number; meter: number } {
	const { across } = lensOf(w, h);
	const meter = w / 2 / across / PAD.away;
	return { x: w / 2, y: h * HORIZON + EYE.port * meter, meter };
}

type Finished = { picture: ImageBitmap | null } | 'failed';

/** The longest to wait for the game to stop drawing, in ms, how often to look, and how many times in a row it has to be still. */
const PATIENCE_MS = 3000;
const LOOK_MS = 50;
const STILL_LOOKS = 5;
/** The types of land whose shaders are compiled. */
const compiled = new Set<GroundKind>();
let drawing = 0;
let resting = false;

/** The game tells every frame whether its view behind the port is done and stands still. */
export function viewRests(rests: boolean): void {
	resting = rests;
}

/**
 * Whether a worker is drawing one now. Firefox compiles its shaders on the thread that draws every
 * canvas, so drawing on one meanwhile holds up the page for up to half a second.
 */
export const drawsGround = (): boolean => drawing > 0;

/** Kept once it has been needed, as it has the shaders compiled. */
let worker: { draw: (job: GroundJob, signal: AbortSignal) => Promise<Finished> } | null = null;
let workerFailed = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined';

function groundWorker() {
	if (worker || workerFailed) return worker;
	let next = 0;
	const waiting = new Map<number, (finished: Finished) => void>();
	const thread = new Worker(new URL('./groundWorker.ts', import.meta.url), { type: 'module' });
	const post = (request: GroundRequest) => thread.postMessage(request);
	const giveUp = () => {
		workerFailed = true;
		worker = null;
		for (const resolve of waiting.values()) resolve('failed');
		waiting.clear();
		thread.terminate();
	};
	thread.onerror = giveUp;
	thread.onmessage = ({ data }: MessageEvent<GroundReply>) => {
		if ('failed' in data) {
			console.warn('[orbital-velocity] no ground view from the worker:', data.failed);
			return giveUp();
		}
		waiting.get(data.id)?.(data);
		waiting.delete(data.id);
	};
	worker = {
		draw: (job, signal) =>
			new Promise((resolve) => {
				const id = next++;
				waiting.set(id, resolve);
				signal.addEventListener('abort', () => waiting.has(id) && post({ stop: id }));
				post({ id, job });
			})
	};
	return worker;
}

/** Draws it on the page itself. Null if there's no WebGL 2, or compiling would freeze the browser. */
async function drawOnPage(job: GroundJob, signal: AbortSignal): Promise<HTMLCanvasElement | null> {
	const canvas = document.createElement('canvas');
	canvas.width = job.columns;
	canvas.height = job.rows;
	const gl = canvas.getContext('webgl2', {
		antialias: false,
		depth: false,
		preserveDrawingBuffer: true,
		powerPreference: 'high-performance'
	});
	if (!gl) return null;
	const freezes = !compilesInBackground(gl) && /Windows/.test(navigator.userAgent);
	const done = !freezes && (await paintGround(gl, job, nextFrame, () => signal.aborted));
	const picture = done ? document.createElement('canvas') : null;
	if (picture) {
		picture.width = job.columns;
		picture.height = job.rows;
		picture.getContext('2d')!.drawImage(canvas, 0, 0);
	}
	gl.getExtension('WEBGL_lose_context')?.loseContext();
	return picture;
}

/**
 * Draws the view from a planet's landing field, or from open ground if `open`, and returns it once
 * it's done. It's one still picture, so it costs nothing after that. A worker draws it where the
 * browser has WebGL in those. `globe` draws the other planets in the sky. Null if it was stopped or
 * can't be drawn.
 */
export async function drawGround(
	planet: Planet,
	system: StarSystem,
	starColor: LinearColor,
	open: boolean,
	w: number,
	h: number,
	signal: AbortSignal,
	globe?: DrawGlobe
): Promise<HTMLCanvasElement | ImageBitmap | null> {
	const fine = Math.min(Math.max(FINER, window.devicePixelRatio || 1), WIDEST / w);
	const scale = Math.max(Math.min(1, fine), fine * graphics.planetDetail);
	const { across, up } = lensOf(w, h);
	const { kind, values, sun, buildings } = sceneOf(planet, system, starColor, open);
	const globes = globe ? await globePictures(globesOf(planet, system), sun, globe, signal) : null;
	// The pictures take the place of the plain one.
	if (globes) values.uBody = [0, 0, 1, 0];
	if (signal.aborted) return null;
	const job: GroundJob = {
		kind,
		values: { ...values, uLens: [across, up, 1 - 2 * gazeOf(planet, open).horizon] },
		buildings,
		globes,
		columns: Math.round(w * scale),
		rows: Math.round(h * scale)
	};
	if (!compiled.has(kind) && /Firefox/.test(navigator.userAgent)) {
		for (
			let waited = 0, still = 0;
			still < STILL_LOOKS && waited < PATIENCE_MS;
			waited += LOOK_MS
		) {
			await new Promise((resolve) => setTimeout(resolve, LOOK_MS));
			still = resting ? still + 1 : 0;
		}
		if (signal.aborted) return null;
	}
	drawing++;
	const finished = (await groundWorker()?.draw(job, signal)) ?? 'failed';
	drawing--;
	if (finished !== 'failed') {
		if (finished.picture) compiled.add(kind);
		return finished.picture;
	}
	return signal.aborted ? null : drawOnPage(job, signal);
}
