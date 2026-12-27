import type { LinearColor, StarSurface } from '$lib/types/orbitalVelocity';

/** The longest a nova lasts, in seconds, and the most of the time between two that one takes up. */
const NOVA = { longest: 600, share: 0.4 };
/** How many times as bright a star is at the height of a nova. */
const NOVA_LIGHT = 3;
/** How far a nova's shell of gas gets, in the star's radii. */
export const NOVA_REACH = 5;

/** Seconds from one chance of a dip to the next. Not every one has a dip. */
const DIP_EVERY = 45;
const DIP_ODDS = 0.7;
/** How far from the star's middle a cloud of dust starts and ends, in the star's radii. */
export const DIP_REACH = 2.2;

export interface Nova {
	/** How bright it is, 0 to 1. */
	flare: number;
	/** How far through it is, 0 to 1. */
	age: number;
}

export interface Dip {
	/** Where the dust is as it crosses, in the star's radii from its middle. */
	at: number;
	/** How much of the light it keeps off, 0 to 1. */
	depth: number;
	/** Sets its shape apart from that of the one before. */
	shape: number;
}

function chance(slot: number, purpose: number, seed: number): number {
	const value = Math.sin((slot % 100000) * 12.9898 + purpose * 78.233 + seed * 37.719) * 43758.5453;
	return value - Math.floor(value);
}

/** The nova that's under way, or null between two. It goes by the clock, so everyone sees the same one. */
export function novaNow({ nova, seed }: StarSurface, seconds: number): Nova | null {
	if (!nova) return null;
	const period = nova * 60;
	const age =
		((seconds + chance(0, 1, seed) * period) % period) /
		Math.min(NOVA.longest, period * NOVA.share);
	if (age >= 1) return null;
	const rise = Math.min(1, age / 0.04);
	return { flare: rise * rise * (3 - 2 * rise) * Math.exp(-age * 4) * (1 - age), age };
}

/** The dust that's in front of a star now, or null while nothing is. It goes by the clock too. */
export function dipNow({ dips, seed }: StarSurface, seconds: number): Dip | null {
	if (!dips) return null;
	const slot = Math.floor(seconds / DIP_EVERY);
	const random = (purpose: number) => chance(slot, purpose, seed);
	if (random(1) > DIP_ODDS) return null;
	const lasts = 0.5 + 0.5 * random(2);
	const age = (seconds / DIP_EVERY - slot - random(3) * (1 - lasts)) / lasts;
	if (age <= 0 || age >= 1) return null;
	return {
		at: (age * 2 - 1) * DIP_REACH,
		depth: dips * (0.35 + 0.65 * random(4)),
		shape: slot % 97
	};
}

/** How brightly a star shines right now, next to its usual. */
export function brightnessOf(surface: StarSurface, seconds = Date.now() / 1000): number {
	const nova = novaNow(surface, seconds);
	const dip = dipNow(surface, seconds);
	const covered = dip ? dip.depth * 0.8 * Math.max(0, 1 - (dip.at / DIP_REACH) ** 2) ** 2 : 0;
	return (1 + (nova?.flare ?? 0) * (NOVA_LIGHT - 1)) * (1 - covered);
}

const HEATS: LinearColor[] = [
	[1, 0.12, 0.03],
	[1, 0.36, 0.08],
	[1, 0.72, 0.32],
	[0.95, 0.95, 1],
	[0.35, 0.55, 1]
];

/** The color of a star that's this hot, from red at 0 to blue at 1. */
export function heatColor(heat: number): LinearColor {
	const at = Math.min(0.9999, Math.max(0, heat)) * (HEATS.length - 1);
	const [cooler, hotter] = [HEATS[Math.floor(at)], HEATS[Math.floor(at) + 1]];
	return cooler.map((part, i) => part + (hotter[i] - part) * (at % 1)) as LinearColor;
}

/** How far a star's discs and companion reach from its middle, in its radii, or 0 without any. */
export const spanOf = ({
	disc,
	discSize,
	dust,
	dustSize,
	companion,
	companionFar
}: StarSurface): number =>
	Math.max(
		disc ? discSize : 0,
		dust ? dustSize : 0,
		companion ? companionFar + companion * 1.3 : 0
	);
