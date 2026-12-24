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

/** The least memory, in gigabytes, that a device can say it has and still start on high graphics. */
const ENOUGH_MEMORY = 4;

/** Phones, tablets and computers with little memory. Only some browsers tell how much there is. */
export function deviceWantsLight(): boolean {
	if (!browser) return false;
	const { deviceMemory = Infinity } = navigator as Navigator & { deviceMemory?: number };
	return deviceMemory < ENOUGH_MEMORY || matchMedia('(pointer: coarse)').matches;
}

/** Whether to hold back on motion. Follows the device until the player decides. */
export function isCalm(): boolean {
	return graphics.reducedMotion ?? deviceWantsCalm();
}
