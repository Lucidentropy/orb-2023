/// <reference lib="webworker" />
/*
 * Builds ships' shapes and meshes away from the page, as that's most of the time ships take to
 * load. The page only hands the finished vertices to the graphics card.
 */
import { fitted } from '$lib/data/orbitalVelocity/fittings';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import type {
	OutfitId,
	ShipClassId,
	ShipColors,
	ShipShape,
	ShipStats
} from '$lib/types/orbitalVelocity';
import { atRest, buildShipMesh, hasMovingParts } from './modelMesh';

export interface MeshRequest {
	id: number;
	ship: ShipClassId;
	details: Record<string, number>;
	colors: ShipColors;
	outfits: OutfitId[];
	stats: ShipStats;
}

/** `whole` has the parts that spin or turn where they start out, for ships that have any. */
export type MeshReply =
	| { id: number; shape: ShipShape; vertices: Float32Array; whole: Float32Array | null }
	| { id: number; failed: string };

onmessage = ({ data }: MessageEvent<MeshRequest>) => {
	const { id, ship, details, colors, outfits, stats } = data;
	try {
		const shape = fitted(SHIPS[ship].model.build(details), outfits, stats);
		const vertices = buildShipMesh(shape, colors);
		const whole = hasMovingParts(shape) ? buildShipMesh(atRest(shape), colors) : null;
		const reply: MeshReply = { id, shape, vertices, whole };
		postMessage(reply, { transfer: [vertices.buffer, ...(whole ? [whole.buffer] : [])] });
	} catch (err) {
		postMessage({ id, failed: String(err) } satisfies MeshReply);
	}
};
