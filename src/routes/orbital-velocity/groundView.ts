import { hashText, between, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type { LinearColor, Planet, StarSystem } from '$lib/types/orbitalVelocity';
import { compileInBackground, compilesInBackground } from './compileProgram';
import { graphics } from './graphics';
import { BUILDINGS, groundShader, type GroundKind } from './groundShaders';
import { nextFrame } from './pause';
import type { Uniforms } from './planetTypes';

const VERTEX = `#version 300 es
void main() {
	gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0, 0.0, 1.0);
}`;

/** The most pixels across the picture at full planet detail, however large the window is. */
const WIDEST = 1920;
/** The least pixels for each CSS pixel, which smooths the edges on an ordinary screen. */
const FINER = 1.5;
/** About how many pixels are drawn between two frames, so a slow graphics card doesn't hold up the page for long. */
const STRIP_PIXELS = 30_000;
/** Where the horizon is, down from the top of the picture. */
const HORIZON = 0.36;
/** Half the width of the view for each unit ahead, in a wide window. */
const LENS = 0.72;
/** How high the eye is over the field, in meters, as in the shader. */
const EYE = 11;
/** The size of the pad and how far off its middle is, in meters. */
const PAD = { radius: 27, away: 72 };

/** How high rings stand in the sky, in radians. */
const RING_TOP = 0.3;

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
			const coast = surface.water > 0.25 ? 0.6 + surface.water * 0.8 : 0;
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

/** Everything the shader needs to draw a planet from its landing field. The same planet always gives the same view. */
function sceneOf(planet: Planet, system: StarSystem, starColor: LinearColor) {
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
		3.1 - low * 0.6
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
		uCloud: [...(clouds?.color ?? BLACK), clouds ? 0.15 + clouds.cover * 0.75 : 0],
		uAurora: scaled(features?.colors.aurora ?? BLACK, (features?.aurora ?? 0) * (0.25 + low)),
		...colors,
		uLand: land,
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
		uPad: [0, PAD.away, PAD.radius]
	};
	return { kind, values, buildings: buildingsOf(planet, random) };
}

function setUniforms(gl: WebGL2RenderingContext, program: WebGLProgram, values: Uniforms): void {
	for (const [name, value] of Object.entries(values)) {
		const at = gl.getUniformLocation(program, name);
		if (typeof value === 'number') gl.uniform1f(at, value);
		else if (value.length === 2) gl.uniform2fv(at, value);
		else if (value.length === 3) gl.uniform3fv(at, value);
		else gl.uniform4fv(at, value);
	}
}

/** How wide the view is for a picture of this shape, for each unit ahead. */
const lensOf = (w: number, h: number) => {
	const across = LENS * Math.min(1, Math.max(0.42, w / h / 1.7));
	return { across, up: (across * h) / w };
};

/** Where the middle of the pad is in a picture, and how many of its pixels a meter there takes. */
export function padIn(w: number, h: number): { x: number; y: number; meter: number } {
	const { across } = lensOf(w, h);
	const meter = w / 2 / across / PAD.away;
	return { x: w / 2, y: h * HORIZON + EYE * meter, meter };
}

/**
 * Draws the view from a planet's landing field on a canvas, a strip at a time, and returns it once
 * it's done. It's one still picture, so it costs nothing after that. Null if it was stopped, there's no WebGL 2,
 * or compiling would freeze the browser.
 */
export async function drawGround(
	planet: Planet,
	system: StarSystem,
	starColor: LinearColor,
	w: number,
	h: number,
	signal: AbortSignal
): Promise<HTMLCanvasElement | null> {
	const scale =
		Math.min(Math.max(FINER, window.devicePixelRatio || 1), WIDEST / w) * graphics.planetDetail;
	const canvas = document.createElement('canvas');
	const [columns, rows] = [Math.round(w * scale), Math.round(h * scale)];
	canvas.width = columns;
	canvas.height = rows;
	const gl = canvas.getContext('webgl2', {
		antialias: false,
		depth: false,
		preserveDrawingBuffer: true,
		powerPreference: 'high-performance'
	});
	if (!gl) return null;
	if (!compilesInBackground(gl) && /Windows/.test(navigator.userAgent)) {
		gl.getExtension('WEBGL_lose_context')?.loseContext();
		return null;
	}
	const { kind, values, buildings } = sceneOf(planet, system, starColor);
	const program = await compileInBackground(gl, VERTEX, groundShader(kind));
	const { across, up } = lensOf(w, h);
	gl.useProgram(program);
	setUniforms(gl, program, {
		...values,
		uSize: [columns, rows],
		uLens: [across, up, 1 - 2 * HORIZON]
	});
	gl.uniform4fv(gl.getUniformLocation(program, 'uBuildings'), buildings);
	gl.enable(gl.SCISSOR_TEST);
	gl.viewport(0, 0, columns, rows);
	const tall = Math.max(8, Math.round(STRIP_PIXELS / columns));
	for (let bottom = 0; bottom < rows && !signal.aborted; bottom += tall) {
		gl.scissor(0, bottom, columns, tall);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		await nextFrame();
	}
	const done = !signal.aborted && !gl.isContextLost();
	const picture = done ? document.createElement('canvas') : null;
	if (picture) {
		picture.width = columns;
		picture.height = rows;
		picture.getContext('2d')!.drawImage(canvas, 0, 0);
	}
	gl.getExtension('WEBGL_lose_context')?.loseContext();
	return picture;
}
