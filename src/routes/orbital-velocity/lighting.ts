import { DEFAULT_LIGHT } from '$lib/data/orbitalVelocity/lighting';
import { isSun, lightSourceOf, shiningRadius } from '$lib/data/orbitalVelocity/phenomena';
import type {
	LinearColor,
	Planet,
	StarSystem,
	SystemObject,
	SystemSky
} from '$lib/types/orbitalVelocity';
import type { Haze } from './haze';
import { starLightAt, type StarLight } from './starLight';

/** How far sunlight leans toward the viewer, next to 1 across the system. */
const SUN_LIFT = 0.404;
/** Shadows lean less than the light does, or they would end right behind what casts them. */
const SHADOW_LIFT = 0.14;
/** How far the dim light on a shaded side takes the color of the system's sky. */
const SKY_TINT = 0.6;
/** The share of its sunlight that a planet throws back at a ship right beside it. */
const SHINE = 0.3;
/** How many of its radii past its edge that light reaches. */
const SHINE_REACH = 1.5;
/** How far it leans toward the viewer, as the light of stars does. */
const SHINE_LIFT = 0.3;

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
	/** Tints the dim light on the side away from the sun with the sky's color. Each part is around 1. */
	sky: LinearColor;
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
		const looks = shiningRadius(object) / Math.max(1, Math.hypot(object.x - x, object.y - y));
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

/** The color of a sky as a tint, all 1 where the sky is black. */
function skyTint({ nebula }: SystemSky): LinearColor {
	if (!nebula) return [1, 1, 1];
	const { cloud, accent, core } = nebula;
	const mixed = cloud.map((part, i) => part + accent[i] + core[i] / 2);
	const mean = (mixed[0] + mixed[1] + mixed[2]) / 3;
	if (!mean) return [1, 1, 1];
	return mixed.map(
		(part) => 1 + (Math.min(1.8, Math.max(0.4, part / mean)) - 1) * SKY_TINT
	) as LinearColor;
}

/** The light a system gives to something at a place in it, and the planet that keeps it off, if any. */
export function sunlightAt({ light, objects, sky }: StarSystem, place: Place): Sunlight {
	let [x, y] = [Math.sin(light.angle), Math.cos(light.angle)];
	let { color } = light;
	let away = Infinity;
	if (!light.global) {
		const star = nearestStar(objects, place);
		const source = star && lightSourceOf(star);
		if (star && source) {
			away = Math.hypot(star.x - place.x, star.y - place.y);
			// Right over the star, the light comes from no side in particular.
			const reach = Math.max(away, shiningRadius(star));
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
		sky: skyTint(sky),
		shade,
		lit: smoothstep(0.86, 1.08, closest)
	};
}

/** The light where there's no system around, such as in hyperspace and on the title screen. */
export const PLAIN_SUNLIGHT: Sunlight = {
	from: lifted(Math.sin(DEFAULT_LIGHT.angle), Math.cos(DEFAULT_LIGHT.angle), SUN_LIFT),
	color: DEFAULT_LIGHT.color,
	sky: [1, 1, 1],
	shade: null,
	lit: 1
};

/** The light that's left after the shadow, for things too small for its edge to show on them. */
export const colorLeft = ({ color, lit }: Sunlight): LinearColor =>
	color.map((part) => part * lit) as LinearColor;

/** The color a planet shows from far off, at full brightness: its air, or else its ground. */
function shineColor({ atmosphere, surface }: Planet): LinearColor {
	const { colors } = surface;
	const color = atmosphere?.color ?? ('primary' in colors ? colors.primary : colors.shallow);
	const brightest = Math.max(...color) || 1;
	return color.map((part) => part / brightest) as LinearColor;
}

/** The sunlight that planets close by throw back at a place from their lit sides, or null where none reaches. */
function planetShineAt(system: StarSystem, x: number, y: number): StarLight | null {
	const color: LinearColor = [0, 0, 0];
	const from: LinearColor = [0, 0, 0];
	let total = 0;
	for (const object of system.objects) {
		if (object.kind !== 'planet' || isSun(object)) continue;
		const [dx, dy] = [object.x - x, object.y - y];
		const distance = Math.hypot(dx, dy);
		const near = Math.max(0, 1 - Math.max(0, distance / object.radius - 1) / SHINE_REACH) ** 2;
		if (!near) continue;
		const sun = sunlightAt(system, object);
		// Right over the planet, its light comes from no side in particular.
		const along = Math.max(distance, object.radius);
		const [tx, ty] = [dx / along, -dy / along];
		// Its lit side shows from between it and its sun, and its dark side from behind it.
		const facing = 0.5 - 0.5 * (tx * sun.from[0] + ty * sun.from[1]);
		const strength = SHINE * near * facing * Math.min(1, Math.max(...colorLeft(sun)));
		from[0] += tx * strength;
		from[1] += ty * strength;
		total += strength;
		shineColor(object).forEach((part, i) => (color[i] += part * strength));
	}
	if (!total) return null;
	from[2] = total * SHINE_LIFT;
	const length = Math.hypot(...from);
	return { from: from.map((part) => part / length) as LinearColor, color };
}

/** Two lights from different sides as one, each pulling by how bright it is. */
function together(a: StarLight | null, b: StarLight | null): StarLight | null {
	if (!a || !b) return a ?? b;
	const [first, second] = [Math.max(...a.color), Math.max(...b.color)];
	const from = a.from.map((part, i) => part * first + b.from[i] * second);
	const length = Math.hypot(...from) || 1;
	return {
		from: from.map((part) => part / length) as LinearColor,
		color: a.color.map((part, i) => part + b.color[i]) as LinearColor
	};
}

/** Ships are small enough to be all in or all out of a shadow. */
export function shipLightAt(system: StarSystem, x: number, y: number): ShipLight {
	return {
		sun: sunlightAt(system, { x, y, radius: 1 }),
		star: together(starLightAt(system.objects, x, y), planetShineAt(system, x, y))
	};
}

/** Values for `SUN_GLSL` and `SHADE_GLSL`, for things large enough to be partly in shadow. */
export const sunUniforms = ({ from, color, shade }: Sunlight) => ({
	uSun: from,
	uSunColor: color,
	uShadeAt: shade?.at ?? [0, 0, 0],
	uShadeSize: shade?.size ?? 0,
	uShadeFrom: shade?.from ?? [0, 0, 1]
});
