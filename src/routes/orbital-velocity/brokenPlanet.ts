import { seededRandom } from '$lib/orbitalVelocity/random';
import type { LinearColor, Planet } from '$lib/types/orbitalVelocity';

type Vec3 = [number, number, number];

/** A rock from a broken planet, at a place that turns with the planet. Distances are in planet radii. */
export interface Fragment {
	place: Vec3;
	radius: number;
	color: LinearColor;
	/** How far it sways back and forth around the planet, in radians. */
	sway: number;
}

const MOST_FRAGMENTS = 240;
/** How far around the planet the last of them have fallen behind, in radians. */
const TRAIL = 2.3;

/** The middle of a planet's missing piece and how far it reaches from there, or all 0 for a whole planet. */
export function woundOf({ features }: Pick<Planet, 'features'>): [...Vec3, number] {
	if (!features?.broken) return [0, 0, 0, 0];
	const random = seededRandom(features.seed * 911 + 5);
	const y = random() * 0.7 - 0.35;
	const angle = random() * Math.PI * 2;
	const reach = 0.38 + 0.72 * features.broken;
	const far = 1 + 0.15 * features.broken;
	const across = Math.sqrt(1 - y * y) * far;
	return [across * Math.cos(angle), y * far, across * Math.sin(angle), reach];
}

/** Turns a point the way a planet's own spin does. */
export function spun([x, y, z]: Vec3, angle: number): Vec3 {
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	return [c * x + s * z, y, c * z - s * x];
}

/** Which way the gap looks when it's shown, in radians from the viewer, a little toward the light. */
const SHOWN_FROM = -0.65;

/** How far to turn a planet for its gap to show, 0 for a whole one. */
export function gapTurn(planet: Pick<Planet, 'features' | 'spin'>, seconds: number): number {
	const [x, , z, reach] = woundOf(planet);
	if (!reach) return 0;
	return (SHOWN_FROM - Math.atan2(x, z) - planet.spin * seconds) % (Math.PI * 2);
}

/** The rocks left floating around a planet's missing piece, most of them close to it and the rest trailing behind. */
export function fragmentsOf(planet: Pick<Planet, 'features' | 'spin'>): Fragment[] {
	const { features } = planet;
	if (!features?.broken || !features.debris) return [];
	const [x, y, z, reach] = woundOf(planet);
	const random = seededRandom(features.seed * 5171 + 29);
	const spread = () => (random() + random() + random()) / 1.5 - 1;
	const behind = planet.spin < 0 ? 1 : -1;
	const fragments: Fragment[] = [];
	const count = Math.round(MOST_FRAGMENTS * features.debris);
	while (fragments.length < count) {
		const trailing = random() ** 2.2;
		const out = 0.85 + 0.45 * random() + 0.3 * trailing;
		const wide = reach * (0.95 - 0.35 * trailing);
		const [px, py, pz] = spun([x * out, y * out, z * out], behind * trailing * TRAIL);
		const place: Vec3 = [px + spread() * wide, py + spread() * wide * 0.8, pz + spread() * wide];
		const radius = (0.007 + 0.1 * random() ** 6) * (1 - 0.5 * trailing) * (0.6 + 0.4 * reach);
		const inGap = Math.hypot(place[0] - x, place[1] - y, place[2] - z) < reach * 0.7;
		if (Math.hypot(...place) < 1.04 + radius && !inGap) continue;
		const shade = 0.6 + random() * 0.8;
		fragments.push({
			place,
			radius,
			color: features.colors.inside.map((part) => part * shade) as LinearColor,
			sway: 0.01 + random() * 0.05
		});
	}
	return fragments;
}
