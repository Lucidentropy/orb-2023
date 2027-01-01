import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import type { GasClouds, LinearColor, ShipState } from '$lib/types/orbitalVelocity';
import { compileInBackground } from './compileProgram';
import { glowOf, makeNoise, NOISE_SIZE } from './fog';
import { chance } from './garble';
import type { GasField } from './gasField';
import { finishGpu, startGpu } from './gpuMeter';
import { graphics, isCalm } from './graphics';
import { DEEP_FLASHES, NebulaDepths, type DepthsView } from './nebulaDepths';
import { BOLT_SECONDS, NebulaWeatherNow, type Flash } from './nebulaWeather';
import { boltAt, type Strike } from './boltPath';
import { HUE_GLSL, HUE_SIZE, HUE_UNIFORMS, hueEdge, hueMap, setHues } from './nebulaHues';
import {
	BOLT_GLSL,
	boltFlash,
	boltLights,
	boltUniform,
	LIT,
	PlasmaBolts,
	type BoltLook
} from './plasmaBolt';
import { gasLightOf, type GasLight } from './gasLight';
import { nebulaNoise, SHAPE_SIZE } from './nebulaShape';
import type { Stage } from './stage';
import { hasWeather, NEBULA_WEATHER } from '$lib/data/orbitalVelocity/gasClouds';

const FLASHES = DEEP_FLASHES;
/** Pixels until the wisps repeat. */
const WISPS = 5000;
/** How much closer than the ship the gas above it is. */
const ABOVE = 0.84;
const BOLT: LinearColor = [0.45, 0.62, 1];
const GUSTS = 34;
/** How far to the side the shadow of a ship falls on the gas below it, in lengths of the ship. */
const SHADOW = 0.5;
/** How far along its path lightning burns the gas away, and how far to the side. */
const BURNS = { along: 1500, aside: 52 };
/** How far a bolt goes to each side in the chase view, which shows much more of the system. */
const CHASED = 5000;
/** How many bolts light the gas at the same time, and how much of the light far below gets to the gas around the ships. */
const BOLTS = 2;
const FROM_BELOW = 0.3;

const lengthOf = ({ shipClass }: ShipState): number => SHIPS[shipClass].stats.length;

const VERTEX = `#version 300 es
void main() {
	gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uGas;
uniform sampler2D uNoise;
uniform vec3 uPlace;
uniform vec2 uMiddle;
uniform float uAbove;
uniform float uField;
uniform vec2 uDrift;
uniform float uTurn;
uniform vec4 uShip;
/** The side the light comes from, and how much of it there is. */
uniform vec3 uSun;
uniform vec3 uKey;
uniform vec3 uDim;
/** The own ship's shadow and engines: where they are, one over their reach, and their strength. */
uniform vec4 uShadow;
uniform vec4 uEngine;
uniform vec3 uBurn;
/** How much gas there is right around the own ship. */
uniform float uNear;
/** The way the own ship points, and one over its length. */
uniform vec3 uHull;
/** Whether it's dark gas, which hides what's in it. */
uniform bool uDark;
/** Whether to look up the finest wisps. */
uniform bool uGrain;
uniform vec3 uCloud;
uniform vec3 uAccent;
uniform vec2 uThick;
uniform float uRim;
uniform float uVeil;
uniform vec4 uFlash[${FLASHES}];
out vec4 color;
${HUE_GLSL}${BOLT_GLSL}
float gasAt(vec2 place) {
	return texture(uGas, place * uField + 0.5).r;
}

void main() {
	vec2 p = uPlace.xy + vec2(gl_FragCoord.x, -gl_FragCoord.y) * uPlace.z;
	p = uMiddle + (p - uMiddle) * uAbove;
	vec2 off = p - uShip.xy;
	float pull = uShip.w * exp(-dot(off, off) * uShip.z);
	vec2 at = p + vec2(-off.y, off.x) * pull;
	vec2 uv = (at - uDrift) / ${WISPS}.0;
	float blur = log2(uPlace.z * ${(NOISE_SIZE / WISPS).toFixed(4)});
	vec2 region = textureLod(uNoise, uv * 0.1 + 0.31, blur - 3.3).rg;
	uv += (region - 0.5) * 1.3;
	vec2 broad = textureLod(uNoise, uv * 0.7 + uTurn, blur - 0.5).rg;
	vec2 bend = vec2(broad.r - 0.5, broad.g - 0.4);
	vec2 middle = at + bend * 420.0;
	float gas = (gasAt(middle + vec2(62.0, 24.0)) + gasAt(middle + vec2(-24.0, 62.0)) + gasAt(middle - vec2(62.0, 24.0)) + gasAt(middle - vec2(-24.0, 62.0))) * 0.25;
	vec2 hull = vec2(dot(off, uHull.xy), dot(off, vec2(-uHull.y, uHull.x))) * uHull.z;
	float near = uNear * exp(-dot(off, off) * uShip.z * 0.7);
	if (max(gas, near) < 0.012) {
		color = vec4(0.0);
		return;
	}
	vec2 fineAt = mat2(1.5, 1.1, -1.1, 1.5) * uv + bend * 0.32 - uTurn * 1.7;
	vec2 fine = textureLod(uNoise, fineAt, blur + 0.9).rg;
	vec2 tiny = textureLod(uNoise, mat2(3.3, -3.9, 3.9, 3.3) * uv + fine * 0.14 + bend * 0.5, blur + 2.35).rg;
	gas += (tiny.r * 0.6 + fine.g * 0.4 - 0.45) * gas * (1.0 - gas) * 2.4;
	gas = clamp(max(gas, near * (0.35 + mix(broad.r, tiny.r + fine.r * 0.5, uDark ? 1.0 : 0.0))), 0.0, 1.0);
	vec2 across = vec2(uSun.x, -uSun.y);
	mat2 turned = mat2(0.81, 0.59, -0.59, 0.81);
	float shade = textureLod(uNoise, fineAt + turned * across * 0.06, blur + 0.9).r;
	float wisp = fine.g * 0.36 + tiny.g * 0.34 + tiny.r * 0.14 + broad.r * 0.16;
	vec2 grain = vec2(0.5);
	if (uGrain) {
		grain = textureLod(uNoise, mat2(9.0, -11.0, 11.0, 9.0) * uv + tiny * 0.16 + fine * 0.3, blur + 3.8).rg;
		wisp += (grain.g - 0.4) * 0.5;
	}
	float body = smoothstep(0.0, 1.0, gas * 1.5 - (1.0 - wisp) * 1.05);
	body *= 0.45 + 0.55 * smoothstep(0.2, 0.62, wisp);
	float lit = smoothstep(-0.25, 1.25, 0.45 + (fine.r - shade) * (2.6 + 1.6 * uSun.z) + (tiny.r - 0.5) * 0.5 + (grain.r - 0.5) * 0.9);
	float between = gas;
	if (uAbove == 1.0) {
		vec2 loose = (vec2(fine.r, tiny.r) - 0.5) * 420.0;
		float ahead = gasAt(middle + across * 260.0 + loose) + gasAt(middle + across * 460.0 - loose.yx) + gasAt(middle + across * 700.0 + loose.yx);
		between = mix(gas, ahead / 3.0, 0.5);
	}
	float open = mix(1.0, 1.25 - 0.9 * smoothstep(0.15, 0.95, between), uSun.z);
	float vein = smoothstep(0.5, 0.95, fine.g * 0.55 + tiny.g * 0.45);
	vec3 gasColor = mix(uAccent * 0.55, uCloud, smoothstep(0.28, 0.75, broad.r * 0.35 + fine.r * 0.3 + region.r * 0.35));
	vec4 hue = hueAt(p * uField + 0.5);
	gasColor = hued(gasColor, hue);
	vec3 key = mix(vec3(1.0), uKey * 1.5, uSun.z) * open;
	vec3 dim = mix(vec3(1.0), uDim * 0.8, uSun.z);
	vec3 shown = gasColor * (dim * (0.1 + 0.35 * wisp) + key * 0.62 * lit * lit);
	shown += (gasColor * 0.7 + 0.18) * vein * (0.25 * dim + key * lit) * 0.7;
	vec2 under = (p - uShadow.xy) * uShadow.z;
	shown *= 1.0 - uShadow.w * exp(-dot(under, under) * 2.0);
	shown *= 0.72 + 0.56 * region.g;
	shown += gasColor * max(hue.w, 0.0) * smoothstep(0.25, 0.9, gas) * (0.12 + 0.8 * wisp * wisp);
	vec2 torn = fine - vec2(0.5, 0.4) + (tiny - vec2(0.5, 0.4)) * 0.6;
	float flash = uBolts > 0 ? boltGlow(p + torn * 260.0) * 0.8 : 0.0;
	for (int i = 0; i < ${FLASHES}; i++) {
		vec2 away = (p - uFlash[i].xy) * uFlash[i].z + torn;
		float fall = 1.0 / (1.0 + dot(away, away));
		flash += uFlash[i].w * fall * fall;
	}
	vec2 behind = (p - uEngine.xy) * uEngine.z;
	shown += (gasColor * 0.5 + uBurn) * uEngine.w * exp(-dot(behind, behind) * 2.5) * (0.15 + 0.7 * wisp);
	shown += (gasColor + 0.14) * flash * (0.12 + 0.95 * wisp * lit + 0.5 * vein);
	float rim = smoothstep(0.02, 0.3, gas) * (1.0 - smoothstep(0.3, 0.75, gas));
	shown += (gasColor * 0.8 + 0.1) * rim * (0.15 + 0.6 * wisp) * uRim;
	if (uAbove < 1.0) body *= smoothstep(0.35, 0.7, fine.r * 0.6 + tiny.r * 0.4) * 1.25;
	if (uAbove < 1.0 && uDark) {
		vec2 clear = (hull - vec2(0.24, 0.0)) / vec2(0.62, 0.5) + (tiny - vec2(0.5, 0.4)) * 1.3 + (fine - vec2(0.5, 0.4)) * 0.5;
		body *= 1.0 - uVeil * exp(-dot(clear, clear) * 0.8);
	} else if (uAbove < 1.0) body *= 1.0 - uVeil * exp(-dot(off, off) * uShip.z * 0.8);
	float alpha = min(body * uThick.x, 0.97);
	if (uDark) alpha = 0.97 * (1.0 - exp(-body * uThick.x * 1.7));
	color = vec4(min(shown * (uDark ? alpha : body) * uThick.y, 1.0), alpha);
}`;

const UNIFORMS = [
	'uGas',
	'uNoise',
	'uPlace',
	'uMiddle',
	'uAbove',
	'uField',
	'uDrift',
	'uTurn',
	'uShip',
	'uSun',
	'uKey',
	'uDim',
	'uShadow',
	'uEngine',
	'uBurn',
	'uNear',
	'uHull',
	'uDark',
	'uGrain',
	'uCloud',
	'uAccent',
	'uThick',
	'uRim',
	'uVeil',
	'uFlash',
	'uBolt',
	'uBolts',
	...HUE_UNIFORMS
] as const;

/** Seconds between the flickers of light far below, which keeps them from being too fast. */
const FLICKER = 0.4;

/** How bright a flash is now: it comes up at once, dies down, and lights up once more on the way. */
function brightness({ age, lasts, strength, seed, deep }: Flash): number {
	const through = age / lasts;
	if (isCalm()) return strength * Math.sin(through * Math.PI) * 0.3;
	if (deep) {
		const at = age / FLICKER;
		const one = Math.sin((at % 1) * Math.PI) ** 2;
		const own = 0.15 + 0.85 * chance(Math.floor(at), Math.floor(seed * 1000));
		return strength * (own * one + 0.15) * Math.min(1, age * 8) * (1 - through);
	}
	const again = through > 0.3 ? 0.55 * (1 - through) ** 2 : 0;
	return strength * (Math.exp(-through * 9) + again);
}

/** Lightning takes on some of the color of the gas it goes through. */
function boltLook({ color, mix }: GasClouds, half: number): BoltLook {
	const gas = glowOf(color).map((part) => 0.15 + part * 0.85) as LinearColor;
	const thick = half === CHASED ? 1 : Math.max(1, half / 1300);
	const [tint, share] = mix ? [glowOf(mix.odd), 0.65] : [gas, 0.3];
	const halo = BOLT.map((part, i) => part * (1 - share) + tint[i] * share) as LinearColor;
	return { halo, gas, calm: isCalm(), plain: !graphics.fog, thick };
}

/** Where a place in the system is for the one drawing, and how far `reach` is from there. */
type Place = (
	at: { x: number; y: number },
	reach: number
) => { x: number; y: number; reach: number };

/** How much of the gas is left to see while it makes way for a danger: of its light, and of the veil. */
const HUSHED = { light: 0.5, veil: 0.12 };

const brightOf = ({ mix }: GasClouds, { hush }: NebulaWeatherNow): number =>
	(mix?.light ?? 1) * (1 - hush * (1 - HUSHED.light));

interface View {
	/** What's in the middle of the view, its size in pixels of the system, and its scale on screen. */
	x: number;
	y: number;
	w: number;
	h: number;
}

/** Draws gas clouds, with what's going on in them. It's one pass over the view with up to fifteen looks at small pictures. */
export class GasCloudRenderer {
	private program: WebGLProgram | null = null;
	private uniforms: Record<string, WebGLUniformLocation | null> = {};
	private noise: WebGLTexture | null = null;
	private gas: WebGLTexture | null = null;
	/** A small picture of the outline of the nebula. */
	private shape: WebGLTexture | null = null;
	/** A small picture of how its colors change from place to place. */
	private hues: WebGLTexture | null = null;
	private field: GasField | null = null;
	private clouds: GasClouds | null = null;
	/** The light that the gas and everything in it share. */
	light: GasLight | null = null;
	private seconds = 0;
	/** How high the map of hues goes where the odd color starts. */
	private edge = 0;
	private drift = { x: 0, y: 0 };
	private pull = 0;
	private gusts: { x: number; y: number; age: number; lasts: number; tint: number }[] = [];
	private bolts = new PlasmaBolts();
	private burned = new WeakSet<Strike>();
	/** Seconds since a lightning rod on the own ship caught something. */
	private caught = Infinity;
	private lit: { key: string; bolts: ReturnType<typeof boltLights>[] } = { key: '', bolts: [] };
	/** How far a bolt goes to each side, so that both its ends are out of view. */
	private half = 1500;
	private depths: NebulaDepths;

	constructor(private stage: Stage) {
		this.depths = new NebulaDepths(stage);
	}

	async start(): Promise<void> {
		const { gl } = this.stage;
		const program = await compileInBackground(gl, VERTEX, FRAGMENT);
		this.uniforms = Object.fromEntries(
			UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])
		);
		const soft = makeNoise(77, 4, 64);
		const veins = makeNoise(78, 4, 64, true);
		const both = new Uint8Array(soft.length * 2);
		for (let i = 0; i < soft.length; i++) {
			both[i * 2] = soft[i];
			both[i * 2 + 1] = veins[i];
		}
		this.noise = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, this.noise);
		gl.texStorage2D(gl.TEXTURE_2D, 9, gl.RG8, NOISE_SIZE, NOISE_SIZE);
		gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NOISE_SIZE, NOISE_SIZE, gl.RG, gl.UNSIGNED_BYTE, both);
		gl.generateMipmap(gl.TEXTURE_2D);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		nebulaNoise();
		await this.depths.start();
		this.program = program;
	}

	/** Gets ready to draw the gas of another system, or none. */
	enter(clouds: GasClouds | null, field: GasField | null): void {
		const { gl } = this.stage;
		gl.deleteTexture(this.gas);
		gl.deleteTexture(this.shape);
		gl.deleteTexture(this.hues);
		this.gas = this.shape = this.hues = null;
		this.clouds = clouds;
		this.light = clouds && gasLightOf(clouds);
		this.field = field;
		this.gusts.length = this.pull = 0;
		this.caught = Infinity;
		this.drift = { x: 0, y: 0 };
	}

	/** Moves everything on. `taking` is how hard the scoop is pulling gas in, 0 to 1. */
	step(dt: number, me: ShipState, taking: number, weather: NebulaWeatherNow): void {
		if (!this.field) return;
		const churn = this.clouds?.mix?.churn ?? 1;
		const pace = (isCalm() ? 0.25 : 1) * Math.min(1, churn);
		this.seconds += dt * (isCalm() ? 0.25 : 1) * churn;
		this.caught += dt;
		for (const strike of weather.strikes)
			if (!this.burned.has(strike) && NebulaWeatherNow.near(strike) === 1) this.burn(strike);
		const wind = weather.breezeAt(me);
		this.drift.x += (wind.x * 420 + 5) * dt * pace;
		this.drift.y += (wind.y * 420 + 3) * dt * pace;
		this.pull += (taking - this.pull) * Math.min(1, dt * 4);
		for (const gust of this.gusts) gust.age += dt;
		this.gusts = this.gusts.filter(({ age, lasts }) => age < lasts);
		if (!wind.x && !wind.y) return;
		for (const gust of this.gusts) {
			const way = weather.breezeAt(gust);
			gust.x += way.x * 1500 * dt;
			gust.y += way.y * 1500 * dt;
		}
		if (this.gusts.length < (isCalm() || !graphics.fog ? 8 : GUSTS))
			this.gusts.push({
				x: me.x + (Math.random() - 0.5) * 2400,
				y: me.y + (Math.random() - 0.5) * 1600,
				age: 0,
				lasts: 0.8 + Math.random() * 1.2,
				tint: Math.random() < 0.5 ? 0 : 1
			});
	}

	/** Shows that the own ship's lightning rod caught something. */
	catchLightning(): void {
		this.caught = 0;
	}

	/** Has lightning burn a ragged line in the gas. */
	private burn(strike: Strike): void {
		this.burned.add(strike);
		for (let along = -BURNS.along; along < BURNS.along; along += 34) {
			const radius = BURNS.aside * (0.35 + Math.random());
			this.field?.clear({ ...boltAt(strike, along), radius }, 0.1 + Math.random() * 0.25);
		}
	}

	/** What lights up a place in the system: where each light is, one over its reach, and how bright it is. */
	flashesAt(weather: NebulaWeatherNow, x: number, y: number): number[] {
		const flashes = this.flashes(weather, (at, reach) => ({ ...at, reach }));
		return [...flashes, ...this.boltsLit(weather).flatMap((lit) => boltFlash(lit, x, y))];
	}

	/** What the brightest bolts light the gas with, brightest first. It's the same all through a frame. */
	private boltsLit({ strikes }: NebulaWeatherNow): ReturnType<typeof boltLights>[] {
		const key = [this.half, ...strikes.flatMap(({ seed, age }) => [seed, age])].join();
		if (this.lit.key === key) return this.lit.bolts;
		const all = strikes.map((strike) => {
			const past = NebulaWeatherNow.past(strike);
			const lit = boltLights(strike, past, this.half, BOLT_SECONDS, isCalm());
			return { lit, most: Math.max(...lit.map(({ light }) => light)) };
		});
		if (all.length > 1) all.sort((one, other) => other.most - one.most);
		const bolts = all.slice(0, graphics.fog ? BOLTS : 1).map(({ lit }) => lit);
		this.lit = { key, bolts };
		return bolts;
	}

	/** What lights the gas up: where it is, one over its reach, and how bright it is. */
	private flashes(
		weather: NebulaWeatherNow,
		place: Place,
		below = false
	): Float32Array<ArrayBuffer> {
		const lights = weather.flashes.slice(-FLASHES).map((flash) => ({
			...place(flash, flash.reach),
			light: brightness(flash) * (flash.deep && !below ? FROM_BELOW : 1)
		}));
		const all = new Float32Array(FLASHES * 4);
		lights.forEach(({ x, y, reach, light }, i) => all.set([x, y, 1 / reach, light], i * 4));
		return all;
	}

	/** Draws the gas far below the ships. `place` says how far something is from the middle of the view. */
	drawDepths(view: DepthsView, me: ShipState, weather: NebulaWeatherNow, place: Place): void {
		const { clouds, field, light, noise } = this;
		if (!this.program || !clouds || !field || !light || !noise) return;
		const span = field.cells * field.cell;
		const hues = this.huesOf(clouds, span);
		this.shape ??= this.outline(field.shape);
		const shape = { picture: this.shape, hues, span };
		const aside = Math.max(
			0,
			...weather.strikes.map((strike) => Math.hypot(strike.x - view.x, strike.y - view.y))
		);
		const seen = Math.hypot(view.w, view.h) / 2 / view.zoom;
		this.half = view.heading === undefined ? seen + aside + 400 : CHASED;
		const bolt = this.boltsLit(weather).flatMap((lit) => boltUniform(lit, place));
		const shadow = place(this.shadowOf(me, light, 1.6), lengthOf(me) * 0.9);
		const flashes = this.flashes(weather, place, true);
		const bright = brightOf(clouds, weather);
		const { seconds } = this;
		this.depths.draw(
			view,
			clouds,
			light,
			noise,
			shape,
			shadow,
			seconds,
			flashes,
			bolt,
			bright,
			this.edge
		);
	}

	/** Where the shadow of a ship falls, away from the light. */
	private shadowOf(ship: ShipState, { from }: GasLight, deep = 1): { x: number; y: number } {
		const off = lengthOf(ship) * SHADOW * deep;
		return { x: ship.x - from[0] * off, y: ship.y + from[1] * off };
	}

	/** Draws the gas that ships are in, or with `above` the thin part that passes over them. */
	draw(
		{ x, y, w, h }: View,
		me: ShipState,
		reach: number,
		weather: NebulaWeatherNow,
		above = false
	): void {
		const { program, uniforms, noise, field, clouds, light, stage } = this;
		if (!program || !noise || !field || !clouds || !light) return;
		const { gl } = stage;
		startGpu(gl, 'gas');
		stage.startFull();
		this.upload(field);
		gl.useProgram(program);
		gl.bindVertexArray(null);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_2D, noise);
		gl.activeTexture(gl.TEXTURE2);
		gl.bindTexture(gl.TEXTURE_2D, this.huesOf(clouds, field.cells * field.cell));
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, this.gas);
		gl.uniform1i(uniforms.uHues, 2);
		gl.uniform1i(uniforms.uGas, 0);
		gl.uniform1i(uniforms.uNoise, 1);
		const pixel = w / stage.width;
		const { amount } = clouds;
		const murk = hasWeather(clouds, 'murk');
		const bright = brightOf(clouds, weather);
		const veil = 1 - weather.hush * (1 - HUSHED.veil);
		const around = Math.max(0, Math.min(1, (amount - 0.3) / 0.45));
		gl.uniform3f(uniforms.uPlace, x - w / 2, y - h / 2 + stage.height * pixel, pixel);
		gl.uniform2f(uniforms.uMiddle, me.x, me.y);
		gl.uniform1f(uniforms.uAbove, above ? ABOVE : 1);
		gl.uniform1f(uniforms.uField, 1 / (field.cells * field.cell));
		gl.uniform2f(uniforms.uDrift, this.drift.x % (WISPS * 10), this.drift.y % (WISPS * 10));
		gl.uniform1f(uniforms.uTurn, ((this.seconds / 900) % 10) + (above ? 0.37 : 0));
		gl.uniform4f(uniforms.uShip, me.x, me.y, 2.2 / (reach * reach), this.pull * 0.9);
		gl.uniform3f(uniforms.uSun, ...light.from, light.strength);
		gl.uniform3fv(uniforms.uKey, light.key);
		gl.uniform3fv(uniforms.uDim, light.dim);
		const long = lengthOf(me);
		const shadow = this.shadowOf(me, light);
		gl.uniform4f(
			uniforms.uShadow,
			shadow.x,
			shadow.y,
			1.6 / long,
			above ? 0 : 0.75 * light.strength
		);
		const engines = me.boost ? 1.3 : me.thrust ? 0.8 : 0;
		const [back, side] = [Math.cos(me.angle) * long * 0.6, -Math.sin(me.angle) * long * 0.6];
		gl.uniform4f(
			uniforms.uEngine,
			me.x + side,
			me.y + back,
			1 / (long * 0.9),
			above ? engines / 3 : engines
		);
		gl.uniform3fv(uniforms.uBurn, SHIPS[me.shipClass].exhaust.color);
		gl.uniform1f(uniforms.uNear, above && !murk ? 0 : 0.62 * amount * field.inside(me.x, me.y));
		gl.uniform3f(uniforms.uHull, Math.sin(me.angle), -Math.cos(me.angle), 1 / long);
		gl.uniform1i(uniforms.uDark, murk ? 1 : 0);
		gl.uniform1i(uniforms.uGrain, graphics.fog && !above ? 1 : 0);
		gl.uniform3fv(uniforms.uCloud, glowOf(clouds.color));
		gl.uniform3fv(uniforms.uAccent, glowOf(clouds.accent));
		if (above)
			gl.uniform2f(
				uniforms.uThick,
				(murk ? 1.7 * amount : 0.06 + 0.34 * amount) * veil,
				(murk ? 0.7 : 0.06 + 0.34 * amount) * bright * (murk ? 1 : veil)
			);
		else
			gl.uniform2f(
				uniforms.uThick,
				murk ? 1.7 * amount : 0.45 + 0.42 * amount,
				(murk ? 0.7 : 0.7 + 0.3 * amount) * bright
			);
		gl.uniform1f(uniforms.uVeil, murk ? 0.92 : 0.75 - 0.5 * around);
		gl.uniform1f(uniforms.uRim, above || murk ? 0 : 1);
		setHues(gl, uniforms, clouds, murk, this.seconds, this.edge);
		const inSystem: Place = (at, far) => ({ x: at.x, y: at.y, reach: far });
		gl.uniform4fv(uniforms.uFlash, this.flashes(weather, inSystem));
		const bolts = this.boltsLit(weather).flatMap((lit) => boltUniform(lit, inSystem));
		gl.uniform1i(uniforms.uBolts, bolts.length / (LIT * 4));
		if (bolts.length) gl.uniform4fv(uniforms.uBolt, bolts);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		finishGpu(gl);
	}

	private huesOf({ seed, mix }: GasClouds, span: number): WebGLTexture {
		if (this.hues) return this.hues;
		const { gl } = this.stage;
		const size = HUE_SIZE;
		const map = hueMap(seed, span);
		this.edge = mix ? hueEdge(map, mix.odds) : 0;
		this.hues = gl.createTexture();
		gl.activeTexture(gl.TEXTURE2);
		gl.bindTexture(gl.TEXTURE_2D, this.hues);
		gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, size, size);
		gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, map);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.activeTexture(gl.TEXTURE0);
		return this.hues;
	}

	private outline(shape: Float32Array): WebGLTexture {
		const { gl } = this.stage;
		const picture = gl.createTexture();
		const bytes = Uint8Array.from(shape, (part) => part * 255);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, picture);
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, SHAPE_SIZE, SHAPE_SIZE);
		gl.texSubImage2D(
			gl.TEXTURE_2D,
			0,
			0,
			0,
			SHAPE_SIZE,
			SHAPE_SIZE,
			gl.RED,
			gl.UNSIGNED_BYTE,
			bytes
		);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		return picture;
	}

	private upload(field: GasField): void {
		const { gl } = this.stage;
		const { cells, gas } = field;
		gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
		if (!this.gas) {
			field.takeChanged();
			this.gas = gl.createTexture();
			gl.bindTexture(gl.TEXTURE_2D, this.gas);
			gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, cells, cells);
			gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cells, cells, gl.RED, gl.UNSIGNED_BYTE, gas);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			return;
		}
		const box = field.takeChanged();
		if (!box) return;
		const { left, top, right, bottom } = box;
		gl.bindTexture(gl.TEXTURE_2D, this.gas);
		gl.pixelStorei(gl.UNPACK_ROW_LENGTH, cells);
		gl.texSubImage2D(
			gl.TEXTURE_2D,
			0,
			left,
			top,
			right - left + 1,
			bottom - top + 1,
			gl.RED,
			gl.UNSIGNED_BYTE,
			gas,
			top * cells + left
		);
		gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
	}

	/** Adds the lightning and the gusts, with (`cx`, `cy`) where the middle of the system is in the view. */
	drawWeather(cx: number, cy: number, weather: NebulaWeatherNow): void {
		const { clouds, stage } = this;
		if (!clouds?.weather) return;
		const { lights } = stage;
		const tints = [clouds.color, clouds.accent].map(
			(color) => glowOf(color).map((part) => 0.08 + part * 0.92) as LinearColor
		);
		for (const { x, y, age, lasts, tint } of this.gusts) {
			const way = weather.breezeAt({ x, y });
			const long = Math.hypot(way.x, way.y);
			const shown = Math.sin((age / lasts) * Math.PI) * 0.45 * Math.min(1, long * 2);
			lights.add(
				'soft',
				cx + x,
				cy + y,
				cx + x - way.x * 420,
				cy + y - way.y * 420,
				2.2,
				tints[tint],
				shown
			);
		}
		const look = boltLook(clouds, this.half);
		const middle: [number, number] = [cx, cy];
		for (const strike of weather.strikes) {
			const past = NebulaWeatherNow.past(strike);
			if (past < -NEBULA_WEATHER.storm.cross / 2)
				this.bolts.addCharge(lights, strike, middle, this.half, look);
			else this.bolts.add(lights, strike, middle, this.half, past, BOLT_SECONDS, look);
		}
		lights.draw();
	}

	/** Draws thin lightning far off, which belongs under the gas around the ships. */
	drawFar(cx: number, cy: number, { far }: NebulaWeatherNow): void {
		const { clouds, stage } = this;
		if (!clouds || !far.length) return;
		const look = boltLook(clouds, this.half);
		for (const bolt of far) this.bolts.addFar(stage.lights, bolt, [cx, cy], look);
		stage.lights.draw();
	}

	/** Adds the charge on the own ship's hull when it's about to be hit. */
	drawHull(cx: number, cy: number, me: ShipState, weather: NebulaWeatherNow): void {
		const { clouds, stage } = this;
		if (!clouds) return;
		const length = lengthOf(me);
		const look = boltLook(clouds, this.half);
		const at = { x: cx + me.x, y: cy + me.y, angle: me.angle };
		this.bolts.addRod(stage.lights, this.caught, at, length, look);
		const strike = weather.aimedAt(me, length);
		if (!strike) return stage.lights.draw();
		const ship = { angle: me.angle, length };
		this.bolts.addHullArcs(stage.lights, strike, [cx + me.x, cy + me.y], ship, look);
		stage.lights.draw();
	}
}
