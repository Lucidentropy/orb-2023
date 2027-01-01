import { isBlackHole } from '$lib/data/orbitalVelocity/phenomena';
import { starColor } from '$lib/data/orbitalVelocity/stars';
import { toHex } from '$lib/orbitalVelocity/colors';
import type { LinearColor, PlanetLook, SystemObject } from '$lib/types/orbitalVelocity';

const STATION = '#c9d6e6';
const BLACK_HOLE = '#ffb96b';
const OTHER = '#bfe9ff';
/** How bright the strongest part of a planet's color is, and how much white is in it. */
const BRIGHT = 0.7;
const PALE = 0.12;

function groundColor({ surface, atmosphere }: PlanetLook): LinearColor {
	switch (surface.type) {
		case 'terran':
			if (surface.water < 0.35) return surface.colors.dry;
			return atmosphere?.color ?? surface.colors.shallow;
		case 'lava':
			return surface.colors.glow;
		default:
			return surface.colors.primary;
	}
}

/** One color for a place's icon, light enough to read on a dark panel. */
export function placeColor(object: SystemObject): string {
	const star = starColor(object);
	if (star) return toHex(star);
	if (isBlackHole(object)) return BLACK_HOLE;
	if (object.kind === 'station') return STATION;
	if (object.kind !== 'planet') return OTHER;
	const color = groundColor(object);
	const most = Math.max(...color, 0.001);
	return toHex(color.map((part) => PALE + (part / most) * (BRIGHT - PALE)) as LinearColor);
}
