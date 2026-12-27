import type { LinearColor, SystemObject } from '$lib/types/orbitalVelocity';
import { isSun, lightSourceOf, PHENOMENA, shiningRadius } from './phenomena';

/** How stars feed the scoops and collectors of ships that fly close to them. */
export const STARLIGHT = {
	/** How many times as fast a scoop fills right over an ordinary star. Away from any it's 1. */
	scoop: 9,
	/** The brightness of an ordinary star, and the least and most a star counts for against it. */
	ordinary: 1.2,
	richness: [0.5, 1.6] as [number, number]
};

/** What kind of star something is, by its color, or null if it isn't one. */
export function starKind(object: SystemObject): string | null {
	const source = isSun(object) && lightSourceOf(object);
	if (!source) return null;
	if (object.kind === 'phenomenon') return PHENOMENA[object.phenomenon].name;
	const [red, green, blue] = source.color;
	if (blue > red) return 'Blue star';
	if (blue > 0.85) return 'White star';
	if (green > 0.75) return 'Yellow star';
	return green > 0.48 ? 'Orange star' : 'Red star';
}

/** How much a star gives next to an ordinary one. */
export function richnessOf(object: SystemObject): number {
	const [least, most] = STARLIGHT.richness;
	const light = lightSourceOf(object)?.light ?? 0;
	return Math.max(least, Math.min(most, light / STARLIGHT.ordinary));
}

/** The same in words, for the target box. */
export function richnessText(object: SystemObject): string {
	const rich = richnessOf(object);
	return rich < 0.75
		? 'Poor for scooping'
		: rich > 1.15
			? 'Rich for scooping'
			: 'Good for scooping';
}

/** The color to show a star in, at full brightness, or null for anything else. */
export function starColor(object: SystemObject): LinearColor | null {
	const source = isSun(object) && lightSourceOf(object);
	if (!source) return null;
	const most = Math.max(...source.color, 0.01);
	return source.color.map((part) => part / most) as LinearColor;
}

/** How much of the stars' light reaches a place, where 1 is right over an ordinary star. */
export function sunshineAt(objects: SystemObject[], x: number, y: number): number {
	let total = 0;
	for (const object of objects) {
		const source = isSun(object) && lightSourceOf(object);
		if (!source) continue;
		const away = Math.hypot(object.x - x, object.y - y) - shiningRadius(object);
		const past = Math.max(0, away / object.radius);
		total += richnessOf(object) * Math.max(0, 1 - past / Math.max(source.lightReach, 0.01)) ** 2;
	}
	return Math.min(STARLIGHT.richness[1], total);
}

/** How many times as fast a fuel scoop fills with this much sunshine. */
export const scoopRate = (sunshine: number): number => 1 + (STARLIGHT.scoop - 1) * sunshine;
