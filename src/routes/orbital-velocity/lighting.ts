import { DEFAULT_LIGHT } from '$lib/data/orbitalVelocity/lighting';
import { isSun, lightSourceOf } from '$lib/data/orbitalVelocity/phenomena';
import type { LinearColor, StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
import type { Haze } from './haze';
import { starLightAt, type StarLight } from './starLight';

/** How far sunlight leans toward the viewer, next to 1 across the system. */
const SUN_LIFT = 0.404;
/** Shadows lean less than the light does, or they would end right behind what casts them. */
const SHADOW_LIFT = 0.14;

/** A planet between something and its light. Everything is measured in the radii of what it shades. */
export interface Shade {
	/** Where the planet is from here: x right, y up the screen. */
	at: LinearColor;
	size: number;
	/** Points at the light. */
	from: LinearColor;
}

export interface Sunlight {
	/** Points at the light: x right, y up the screen, z toward the viewer. */
	from: LinearColor;
	/** Its color times its strength. */
	color: LinearColor;
	shade: Shade | null;
	/** How much of the light gets past that planet to the middle, 0 in full shadow to 1. */
	lit: number;
}

export interface ShipLight {
	sun: Sunlight;
	star: StarLight | null;
	/** What's in the way of seeing it clearly. */
	haze?: Haze | null;
}

interface Place {
	x: number;
	y: number;
	radius: number;
}

function lifted(x: number, y: number, lift: number): LinearColor {
	const length = Math.hypot(x, y, lift);
	return [x / length, y / length, lift / length];
}

/** The star that looks the largest from a place. */
function nearestStar(objects: SystemObject[], { x, y }: Place): SystemObject | null {
	let best: SystemObject | null = null;
	let size = 0;
	for (const object of objects) {
		if (!isSun(object)) continue;
		const looks = object.radius / Math.max(1, Math.hypot(object.x - x, object.y - y));
		if (looks > size) [best, size] = [object, looks];
	}
	return best;
}

function smoothstep(from: number, to: number, value: number): number {
	const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
	return t * t * (3 - 2 * t);
}

/** How far a place is from the middle of a planet's shadow, in the planet's radii, or infinite when it isn't behind it. */
function offShadow({ at, size, from }: Shade): number {
	const along = -(at[0] * from[0] + at[1] * from[1]);
	if (along >= 0) return Infinity;
	return Math.hypot(...at.map((part, i) => -part - from[i] * along)) / size;
}

/** The light a system gives to something at a place in it, and the planet that keeps it off, if any. */
export function sunlightAt({ light, objects }: StarSystem, place: Place): Sunlight {
	let [x, y] = [Math.sin(light.angle), Math.cos(light.angle)];
	let { color } = light;
	let away = Infinity;
	if (!light.global) {
		const star = nearestStar(objects, place);
		const source = star && lightSourceOf(star);
		if (star && source) {
			away = Math.hypot(star.x - place.x, star.y - place.y);
			// Right over the star, the light comes from no side in particular.
			const reach = Math.max(away, star.radius);
			[x, y] = [(star.x - place.x) / reach, (place.y - star.y) / reach];
			color = source.color;
		} else color = [0, 0, 0];
	}

	let shade: Shade | null = null;
	let closest = Infinity;
	const { radius } = place;
	for (const object of objects) {
		if (object.kind !== 'planet' || isSun(object) || (object as Place) === place) continue;
		const [dx, dy] = [object.x - place.x, place.y - object.y];
		if (Math.hypot(dx, dy) > away) continue;
		const cast: Shade = {
			at: [dx / radius, dy / radius, 0],
			size: object.radius / radius,
			from: lifted(x, y, SHADOW_LIFT)
		};
		const off = offShadow(cast);
		if (off - radius / object.radius < 1.1 && off < closest) [shade, closest] = [cast, off];
	}
	return {
		from: lifted(x, y, SUN_LIFT),
		color: color.map((part) => part * light.strength) as LinearColor,
		shade,
		lit: smoothstep(0.86, 1.08, closest)
	};
}

/** The light where there's no system around, such as in hyperspace and on the title screen. */
export const PLAIN_SUNLIGHT: Sunlight = {
	from: lifted(Math.sin(DEFAULT_LIGHT.angle), Math.cos(DEFAULT_LIGHT.angle), SUN_LIFT),
	color: DEFAULT_LIGHT.color,
	shade: null,
	lit: 1
};

/** Ships are small enough to be all in or all out of a shadow. */
export function shipLightAt(system: StarSystem, x: number, y: number): ShipLight {
	return {
		sun: sunlightAt(system, { x, y, radius: 1 }),
		star: starLightAt(system.objects, x, y)
	};
}

/** The light that's left after the shadow, for things too small for its edge to show on them. */
export const colorLeft = ({ color, lit }: Sunlight): LinearColor =>
	color.map((part) => part * lit) as LinearColor;

/** Values for `SUN_GLSL` and `SHADE_GLSL`, for things large enough to be partly in shadow. */
export const sunUniforms = ({ from, color, shade }: Sunlight) => ({
	uSun: from,
	uSunColor: color,
	uShadeAt: shade?.at ?? [0, 0, 0],
	uShadeSize: shade?.size ?? 0,
	uShadeFrom: shade?.from ?? [0, 0, 1]
});
