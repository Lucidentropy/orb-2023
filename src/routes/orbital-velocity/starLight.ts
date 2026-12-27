import { lightSourceOf, shiningRadius } from '$lib/data/orbitalVelocity/phenomena';
import type { LinearColor, SystemObject } from '$lib/types/orbitalVelocity';

/** How far the light leans toward the viewer, so the side of a ship that shows is never all dark. */
const TOWARD_VIEWER = 0.3;

export interface StarLight {
	/** Points at the light: x right, y up the screen, z toward the viewer. */
	from: LinearColor;
	/** Its color times its strength. */
	color: LinearColor;
}

/** The light falling on a place from the stars in a system, or null where none reaches. */
export function starLightAt(objects: SystemObject[], x: number, y: number): StarLight | null {
	const color: LinearColor = [0, 0, 0];
	const from: LinearColor = [0, 0, 0];
	let total = 0;
	for (const object of objects) {
		const source = lightSourceOf(object);
		if (!source) continue;
		const { light, lightReach } = source;
		const [dx, dy] = [object.x - x, object.y - y];
		const distance = Math.hypot(dx, dy);
		const shining = shiningRadius(object);
		const past = Math.max(0, (distance - shining) / object.radius);
		const strength = light * Math.max(0, 1 - past / lightReach) ** 2;
		if (!strength) continue;
		// Right over the star, the light comes from no side in particular.
		const along = Math.max(distance, shining);
		from[0] += (dx / along) * strength;
		from[1] -= (dy / along) * strength;
		total += strength;
		source.color.forEach((part, i) => (color[i] += part * strength));
	}
	if (!total) return null;
	from[2] = total * TOWARD_VIEWER;
	const length = Math.hypot(...from);
	return { from: from.map((part) => part / length) as LinearColor, color };
}
