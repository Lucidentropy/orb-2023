import type { StarSurface } from '$lib/types/orbitalVelocity';
import type { Uniforms } from './planetTypes';

/** The most flares drawn at once, however the rate and length are set. */
const MOST_AT_ONCE = 16;
/** Plumes lean over by up to this share of their height. */
const MOST_LEAN = 0.45;
/** Radians around the star that one flare's plumes spread over, for each plume past the first. */
const SPREAD = 0.07;

export const FLARE_VERTEX = `#version 300 es
/** The direction out from the star, then the plume's height and half the width drawn, in star radii. */
uniform vec2 uOut;
uniform vec2 uSize;
uniform float uReach;
/** The part of the star's square that's drawn: left, bottom, right and top, from -1 to 1. */
uniform vec4 uPart;
out vec2 vAt;
void main() {
	vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
	vAt = vec2((corner.x * 2.0 - 1.0) * uSize.y, corner.y * uSize.x);
	vec2 p = uOut * (0.97 + vAt.y) + vec2(uOut.y, -uOut.x) * vAt.x;
	gl_Position = vec4((p / uReach - uPart.xy) / (uPart.zw - uPart.xy) * 2.0 - 1.0, 0.0, 1.0);
}`;

export const FLARE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
uniform samplerCube uColorMap;
uniform vec2 uSize;
uniform float uWidth;
uniform float uLean;
/** 0 as it breaks out, 1 once it's gone. */
uniform float uAge;
uniform float uSeed;
uniform vec3 uHot;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
out vec4 color;

/** Plasma streaming up the plume. A larger "fine" makes thinner strands. */
vec3 strands(float across, float fine) {
	float a = uSeed + vAt.y * 0.8 * fine - uAge * 0.5 * fine;
	return texture(uColorMap, normalize(vec3(cos(a), across * fine, sin(a)))).rgb;
}

void main() {
	float up = vAt.y / uSize.x;
	vec3 slow = strands(vAt.x * 1.5, 1.0) - 0.5;

	// It shoots up fast, then comes away from the surface as it fades.
	float top = 1.0 - pow(1.0 - min(uAge * 1.7, 1.0), 2.5);
	float bottom = smoothstep(0.35, 1.0, uAge) * 0.9;
	float ragged = up + slow.r * 0.4;
	float body = 1.0 - smoothstep(top * 0.4, top, ragged);
	body *= smoothstep(bottom - 0.3, bottom + 0.05, ragged);
	body *= 1.0 - smoothstep(0.8, 1.0, up);
	body *= smoothstep(0.0, 0.05, vAt.y);

	float middle = uLean * up * up * uSize.x + slow.b * uWidth * 1.6 * up;
	float wide = uWidth * (0.35 + 0.65 * up + 0.8 * exp(-up * 12.0));
	float across = (vAt.x - middle) / wide;
	float shape = exp(-across * across * 3.5);
	vec3 fine = strands((vAt.x - middle) * 1.6 + slow.g * 0.06, 2.6);
	float threads = 0.1 + fine.g * 1.5 + smoothstep(0.45, 1.0, fine.r) * 0.45;
	float core = exp(-across * across * 14.0) * (1.0 - up) * 0.35;
	float heat = body * shape * (threads + core) * (1.0 - smoothstep(0.6, 1.0, uAge));

	vec3 lit = mix(uSecondary * 1.6, uPrimary * 1.2, smoothstep(0.05, 0.4, heat));
	lit = mix(lit, uHot * 1.2, smoothstep(0.5, 1.2, heat)) * min(heat * 1.4, 1.2);
	vec3 shown = pow(clamp(lit, 0.0, 1.0), vec3(1.0 / 2.2));
	color = vec4(shown, max(shown.r, max(shown.g, shown.b)) * 0.7);
}`;

/** The same number from 0 to 1 every time for the same flare and purpose. */
function chance(flare: number, purpose: number, seed: number): number {
	const value =
		Math.sin((flare % 100000) * 12.9898 + purpose * 78.233 + seed * 37.719) * 43758.5453;
	return value - Math.floor(value);
}

/** How far a star's plumes can reach from its middle, in its radii. */
export function flareReach({ flares, flareHeight }: StarSurface): number {
	return flares ? 1.05 + flareHeight * 1.15 : 1;
}

/** The plumes to draw now. They follow from the clock, so every player sees the same flares. */
export function plumesAt(star: StarSurface, seconds: number): Uniforms[] {
	const { flares, flarePlumes, flareHeight, flareWidth, flareTime, seed } = star;
	if (!flares) return [];
	const gap = 60 / flares;
	const newest = Math.floor(seconds / gap);
	const count = Math.min(MOST_AT_ONCE, Math.ceil((flareTime * 1.3) / gap) + 1);
	const plumes: Uniforms[] = [];
	for (let flare = newest; flare > newest - count; flare--) {
		const random = (purpose: number) => chance(flare, purpose, seed);
		const began = (flare + random(0)) * gap;
		const lasts = flareTime * (0.7 + 0.6 * random(1));
		const around = random(2) * Math.PI * 2;
		const height = flareHeight * (0.45 + 0.55 * random(3));
		for (let i = 0; i < flarePlumes; i++) {
			const own = (purpose: number) => random(10 + i * 10 + purpose);
			// Each plume breaks out a little after the one before.
			const age = (seconds - began) / lasts - (i / flarePlumes) * 0.15;
			if (age <= 0 || age >= 1) continue;
			const angle = around + (own(0) - 0.5) * SPREAD * 2 * (flarePlumes - 1);
			const tall = height * (i ? 0.45 + 0.55 * own(1) : 1);
			const width = flareWidth * (0.6 + 0.4 * own(2));
			const lean = (own(3) * 2 - 1) * MOST_LEAN;
			plumes.push({
				uOut: [Math.cos(angle), Math.sin(angle)],
				uSize: [tall, width * 2.2 + Math.abs(lean) * tall],
				uWidth: width,
				uLean: lean,
				uAge: age,
				uSeed: own(4) * Math.PI * 2
			});
		}
	}
	return plumes;
}
