import type { StationMove, StationPart } from '$lib/types/orbitalVelocity';
import { meshReach } from './stationMesh';

type Vec3 = [number, number, number];

/** The share of its time that a part rests at each end. */
const REST = 0.15;

/** Parts that are drawn together, as they all move the same way. */
export interface StationGroup {
	parts: StationPart[];
	spins: boolean;
	moves?: StationMove;
}

export function stationGroups(parts: StationPart[]): StationGroup[] {
	const groups: StationGroup[] = [];
	for (const part of parts) {
		const spins = !!part.spins;
		const group = groups.find((one) => one.spins === spins && one.moves === part.moves);
		if (group) group.parts.push(part);
		else groups.push({ parts: [part], spins, moves: part.moves });
	}
	return groups;
}

/** 0 to 1 and back over `seconds`, slowing down into a rest at both ends. */
function backAndForth(time: number, seconds: number, phase = 0): number {
	const share = (((time / seconds + phase) % 1) + 1) % 1;
	const there = share < 0.5 ? share * 2 : 2 - share * 2;
	const t = Math.min(1, Math.max(0, (there - REST) / (1 - REST * 2)));
	return t * t * (3 - 2 * t);
}

const STILL = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** Where a part has moved to at a time, as a matrix by columns. */
export function moveAt(moves: StationMove | undefined, time: number): number[] {
	if (!moves) return STILL;
	if (moves.kind === 'slide') {
		const share = backAndForth(time, moves.seconds, moves.phase);
		return [...STILL.slice(0, 12), ...moves.by.map((part) => part * share), 1];
	}
	const angle =
		moves.kind === 'turn'
			? (time * moves.speed) % (Math.PI * 2)
			: moves.angle * backAndForth(time, moves.seconds, moves.phase);
	const length = Math.hypot(...moves.axis);
	const [x, y, z] = moves.axis.map((part) => part / length);
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	const k = 1 - c;
	const columns: Vec3[] = [
		[c + x * x * k, y * x * k + z * s, z * x * k - y * s],
		[x * y * k - z * s, c + y * y * k, z * y * k + x * s],
		[x * z * k + y * s, y * z * k - x * s, c + z * z * k]
	];
	const from = moves.at.map((part, row) =>
		moves.at.reduce((left, at, column) => left - columns[column][row] * at, part)
	);
	return [...columns.flatMap((column) => [...column, 0]), ...from, 1];
}

/** How far from the station's middle a mesh that moves can get. */
export function movedReach(mesh: Float32Array, moves?: StationMove): number {
	if (!moves) return meshReach(mesh);
	if (moves.kind === 'slide') return meshReach(mesh) + Math.hypot(...moves.by);
	return Math.hypot(...moves.at) + meshReach(mesh, moves.at);
}
