import { NEBULA_HUES } from '$lib/data/orbitalVelocity/gasClouds';
import { seededRandom } from '$lib/orbitalVelocity/random';
import type { GasClouds } from '$lib/types/orbitalVelocity';
import { glowOf } from './fog';

/** Pixels to a side of the map of colors. */
export const HUE_SIZE = 96;
/** The most that the map can turn a color, in degrees. */
const MOST = 60;

/** Soft patches from -1 to 1, with this many of them across. */
function patches(random: () => number, across: number): (x: number, y: number) => number {
	const side = Math.ceil(across) + 2;
	const spots = Float32Array.from({ length: side * side }, () => random() * 2 - 1);
	const soft = (t: number) => t * t * (3 - 2 * t);
	return (x, y) => {
		const [u, v] = [x * across, y * across];
		const at = (v | 0) * side + (u | 0);
		const [right, low] = [soft(u % 1), soft(v % 1)];
		const above = spots[at] * (1 - right) + spots[at + 1] * right;
		const below = spots[at + side] * (1 - right) + spots[at + side + 1] * right;
		return above * (1 - low) + below * low;
	};
}

/**
 * How the colors of a nebula change over all of it, `span` pixels across. Each pixel has how far the hue
 * turns, how rich and how bright it is, and how much it glows from within.
 */
export function hueMap(seed: number, span: number): Uint8Array {
	const random = seededRandom(seed * 7919 + 13);
	const { large, small } = NEBULA_HUES;
	const near = Math.min(24, Math.max(large * 1.7, span / small));
	const parts = Array.from({ length: 4 }, () => [patches(random, large), patches(random, near)]);
	const map = new Uint8Array(HUE_SIZE * HUE_SIZE * 4);
	for (let row = 0, at = 0; row < HUE_SIZE; row++)
		for (let column = 0; column < HUE_SIZE; column++)
			for (const [wide, close] of parts) {
				const [x, y] = [column / HUE_SIZE, row / HUE_SIZE];
				const value = wide(x, y) + close(x, y) * 0.9;
				map[at++] = Math.max(0, Math.min(255, 127.5 + value * 127.5));
			}
	return map;
}

/** Looks up the map in a shader and puts it on a color. `uHue` is how much of each part there is. */
export const HUE_GLSL = `
uniform sampler2D uHues;
uniform vec4 uHue;
uniform vec2 uHueDrift;
/** A color that shows where the map is above the edge, from where it starts to where it's all there. */
uniform vec4 uOdd;
uniform vec2 uOddEdge;
float oddly = 0.0;

vec4 hueAt(vec2 place) {
	vec4 found = texture(uHues, place + uHueDrift) * 2.0 - 1.0;
	oddly = uOdd.a * smoothstep(uOddEdge.x, uOddEdge.y, found.x);
	return found * uHue;
}

vec3 hued(vec3 gas, vec4 hue) {
	float turn = hue.x * ${((MOST * Math.PI) / 180).toFixed(4)};
	vec3 axis = vec3(0.57735);
	vec3 turned = gas * cos(turn) + cross(axis, gas) * sin(turn) + axis * dot(axis, gas) * (1.0 - cos(turn));
	turned = mix(turned, uOdd.rgb * (0.3 + 0.7 * max(gas.r, max(gas.g, gas.b))), oddly);
	float grey = dot(turned, vec3(0.3, 0.5, 0.2));
	return max(mix(vec3(grey), turned, 1.0 + hue.y) * (1.0 + hue.z), 0.0);
}
`;

export const HUE_UNIFORMS = ['uHues', 'uHue', 'uHueDrift', 'uOdd', 'uOddEdge'] as const;

/** How high a map goes, -1 to 1, in all but this share of it. */
export function hueEdge(map: Uint8Array, share: number): number {
	const counts = new Uint32Array(256);
	for (let i = 0; i < map.length; i += 4) counts[map[i]]++;
	let [left, level] = [(map.length / 4) * share, 255];
	while (level > 0 && (left -= counts[level]) > 0) level--;
	return level / 127.5 - 1;
}

/** Sets everything but the map. Colors change less in dark gas, and the map circles slowly without getting far. */
export function setHues(
	gl: WebGL2RenderingContext,
	uniforms: Record<string, WebGLUniformLocation | null>,
	{ amount, mix }: GasClouds,
	dark: boolean,
	seconds: number,
	edge: number
): void {
	const { hue, rich, bright, glow, muted } = NEBULA_HUES;
	const share = Math.min(1, amount / 0.85) * (dark ? muted : 1);
	const [stray, richer] = mix ? [Math.min(MOST, mix.stray), mix.rich] : [hue, rich];
	gl.uniform4f(uniforms.uHue, (stray / MOST) * share, richer * share, bright * share, glow * share);
	gl.uniform2f(uniforms.uHueDrift, Math.sin(seconds / 47) * 0.018, Math.cos(seconds / 61) * 0.018);
	const [r, g, b] = mix ? glowOf(mix.odd) : [0, 0, 0];
	gl.uniform4f(uniforms.uOdd, r, g, b, mix ? 1 : 0);
	const wide = 0.3 - 0.26 * (mix?.sharp ?? 0);
	const top = Math.min(0.99, edge + wide);
	gl.uniform2f(uniforms.uOddEdge, top - wide * 2, top);
}
