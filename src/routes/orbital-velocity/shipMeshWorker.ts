/// <reference lib="webworker" />
/*
 * Builds ships' shapes and meshes away from the page, as that's most of the time ships take to
 * load. The page only hands the finished vertices to the graphics card.
 */
import { fitted } from '$lib/data/orbitalVelocity/fittings';
import { tryMoves } from '$lib/data/orbitalVelocity/partMoves';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import type {
	OutfitId,
	ShipClassId,
	ShipColors,
	ShipShape,
	ShipStats
} from '$lib/types/orbitalVelocity';
import {
	atRest,
	buildShipMesh,
	hasMovingParts,
	reachOf,
	sortShip,
	type SortedMesh
} from './modelMesh';

export interface MeshRequest {
	id: number;
	ship: ShipClassId;
	details: Record<string, number>;
	colors: ShipColors;
	outfits: OutfitId[];
	stats: ShipStats;
	/** Where its parts have been moved to, as the worker isn't told about edits. */
	moves: string;
}

export type MeshReply =
	| { id: number; shape: ShipShape; mesh: SortedMesh; reach: number }
	| { id: number; failed: string };

onmessage = ({ data }: MessageEvent<MeshRequest>) => {
	const { id, ship, details, colors, outfits, stats, moves } = data;
	try {
		tryMoves(ship, moves);
		const shape = fitted(SHIPS[ship].model.build(details), outfits, stats);
		const vertices = buildShipMesh(shape, colors);
		const whole = hasMovingParts(shape) ? buildShipMesh(atRest(shape), colors) : vertices;
		const mesh = sortShip(vertices);
		const reply: MeshReply = { id, shape, mesh, reach: reachOf(whole, shape) };
		postMessage(reply, { transfer: [mesh.data.buffer] });
	} catch (err) {
		postMessage({ id, failed: String(err) } satisfies MeshReply);
	}
};
