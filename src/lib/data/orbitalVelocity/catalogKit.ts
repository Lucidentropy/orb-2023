import type { ShipClassId, ShipColors, ShipMakerId, ShipModel } from '$lib/types/orbitalVelocity';
import { frameKit } from './facetShips';
import { engineType, MIRROR, slab, type ShipDesign } from './shipParts';
import shipStats from './shipStats.json';

export type Kit = ReturnType<typeof frameKit>;
export type Paint = Parameters<Kit['box']>[0];

/** Each yard's paint, so its ships can be told apart at a glance. */
export const LIVERY: Partial<Record<ShipMakerId, Partial<ShipColors>>> = {
	sund: {
		hull: [0.67, 0.68, 0.65],
		trim: [0.85, 0.84, 0.77],
		plating: [0.104, 0.127, 0.155],
		crates: [0.52, 0.125, 0.042],
		windows: [0.41, 0.86, 1]
	},
	vey: {
		hull: [0.6, 0.57, 0.5],
		trim: [0.78, 0.76, 0.69],
		plating: [0.13, 0.14, 0.16],
		crates: [0.1, 0.3, 0.55],
		otherCrates: [0.5, 0.36, 0.1]
	},
	hallam: {
		hull: [0.49, 0.46, 0.38],
		trim: [0.6, 0.58, 0.52],
		plating: [0.15, 0.15, 0.15],
		crates: [0.5, 0.2, 0.05],
		otherCrates: [0.12, 0.22, 0.26]
	},
	corran: {
		hull: [0.33, 0.33, 0.315],
		trim: [0.5, 0.5, 0.47],
		plating: [0.1, 0.105, 0.12],
		crates: [0.45, 0.07, 0.04]
	},
	meridian: {
		hull: [0.72, 0.7, 0.64],
		trim: [0.86, 0.85, 0.8],
		plating: [0.16, 0.19, 0.24],
		crates: [0.6, 0.12, 0.3],
		windows: [1, 0.86, 0.6]
	},
	harrow: {
		hull: [0.17, 0.075, 0.05],
		trim: [0.55, 0.47, 0.36],
		plating: [0.09, 0.085, 0.085],
		crates: [0.75, 0.5, 0.12],
		windows: [1, 0.6, 0.25]
	}
};

export function design(
	id: ShipClassId,
	name: string,
	maker: ShipMakerId,
	tier: number,
	style: Parameters<typeof engineType>[0],
	description: string,
	build: (
		kit: Kit,
		engine: number,
		length: number,
		details: Record<string, number>
	) => ReturnType<Kit['finish']>,
	{ details, capacity }: Partial<Pick<ShipModel, 'details' | 'capacity'>> = {}
): ShipDesign {
	return {
		id,
		name,
		maker,
		tier,
		description,
		model: {
			colors: {
				nozzles: [0.03, 0.035, 0.045],
				glass: [0.012, 0.045, 0.07],
				...LIVERY[maker]
			},
			details: { engine: engineType(style), ...details },
			...(capacity && { capacity }),
			// The cockpit is sized to its crew, so it needs the ship's real length.
			build: (values) => {
				const { length } = (shipStats as Record<string, { length: number }>)[id];
				return build(frameKit(length), values.engine, length, values);
			}
		}
	};
}

/** A pair of fins leaning outward with a marked tip and a fairing, the mark of a Burch ship. */
export const twinFins = (
	x: number,
	front: number,
	z: number,
	height: number,
	color: Paint = 'hull'
) => [
	slab(
		color,
		[
			[front, z],
			[front - 0.37, z + height],
			[front - 0.51, z + height],
			[front - 0.45, z]
		],
		x,
		0.022,
		{ ...MIRROR, lean: 0.32 }
	),
	slab(
		'plating',
		[
			[front - 0.02, z],
			[front - 0.1, z + height * 0.2],
			[front - 0.45, z + height * 0.2],
			[front - 0.46, z]
		],
		x,
		0.034,
		{ ...MIRROR, lean: 0.32 }
	)
];
