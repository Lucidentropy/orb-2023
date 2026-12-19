import { browser } from '$app/environment';
import { DEFAULT_OPTIONS } from '$lib/data/orbitalVelocity/options';
import type { GameOptions } from '$lib/types/orbitalVelocity';

/** The options everything is drawn with, read afresh every frame. Only the browser changes them. */
export const graphics: GameOptions = { ...DEFAULT_OPTIONS };

let device: MediaQueryList | null = null;

export function deviceWantsCalm(): boolean {
	if (!browser) return false;
	device ??= matchMedia('(prefers-reduced-motion: reduce)');
	return device.matches;
}

/** Whether to hold back on motion. Follows the device until the player decides. */
export function isCalm(): boolean {
	return graphics.reducedMotion ?? deviceWantsCalm();
}
