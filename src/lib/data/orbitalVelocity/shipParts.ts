import type {
	Hardpoint,
	ModelPart,
	ShipClass,
	ShipDetail,
	ShipTuning
} from '$lib/types/orbitalVelocity';

/** What's written by hand for each ship. The rest is tuned in the game and kept in the JSON files. */
export type ShipDesign = Omit<ShipClass, keyof ShipTuning>;

export const FINS: ShipDetail = { label: 'Fin height', min: 0, max: 2, step: 0.05, start: 1 };

export const WINGS: ShipDetail = { label: 'Wingspan', min: 0.7, max: 1.4, step: 0.05, start: 1 };

/** A fin some share of its full height, still standing in the same place. */
export function fin(part: ModelPart, share: number): ModelPart[] {
	if (!share) return [];
	const [x, y, z] = part.at;
	const [width, length, height] = part.size;
	return [
		{
			...part,
			at: [x, y, z + (height * (share - 1)) / 2],
			size: [width, length, height * share],
			drop: (part.drop ?? 0) * share
		}
	];
}

/** The same place on both sides of a ship. */
export const pair = (x: number, y: number, z: number): Hardpoint['at'][] => [
	[-x, y, z],
	[x, y, z]
];

/** Navigation lights on both sides. `size` is for larger ships, whose parts are small next to them. */
export function sideLights(x: number, y: number, z: number, size = 1): ModelPart[] {
	const light = (side: number, color: ModelPart['color']): ModelPart => ({
		at: [side * x, y, z],
		size: [0.05 * size, 0.09 * size, 0.06 * size],
		color,
		light: 'steady'
	});
	return [light(-1, 'leftLight'), light(1, 'rightLight')];
}
