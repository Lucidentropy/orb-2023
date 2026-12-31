import {
	movesOf,
	readMoves,
	savedMoves,
	tryMoves,
	writeMoves,
	type PartChange
} from '$lib/data/orbitalVelocity/partMoves';
import type { ShipClassId } from '$lib/types/orbitalVelocity';

const MOST_STEPS = 200;
const steps = new Map<ShipClassId, string[]>();
const undone = new Map<ShipClassId, string[]>();

function show(ship: ShipClassId, text: string): void {
	tryMoves(ship, text === savedMoves(ship) ? null : text);
}

export function startStep(ship: ShipClassId): void {
	const past = steps.get(ship) ?? [];
	if (past.at(-1) !== movesOf(ship)) past.push(movesOf(ship));
	steps.set(ship, past.slice(-MOST_STEPS));
	undone.delete(ship);
}

export function cancelStep(ship: ShipClassId): void {
	const text = steps.get(ship)?.pop();
	if (text !== undefined) show(ship, text);
}

const canGoTo = (ship: ShipClassId) => steps.get(ship)?.findLast((text) => text !== movesOf(ship));

export const canUndo = (ship: ShipClassId): boolean => canGoTo(ship) !== undefined;

export function undoStep(ship: ShipClassId): void {
	const past = steps.get(ship) ?? [];
	let text = past.pop();
	while (text === movesOf(ship)) text = past.pop();
	if (text === undefined) return;
	undone.set(ship, [...(undone.get(ship) ?? []), movesOf(ship)]);
	show(ship, text);
}

export const canRedo = (ship: ShipClassId): boolean => !!undone.get(ship)?.length;

export function redoStep(ship: ShipClassId): void {
	const text = undone.get(ship)?.pop();
	if (text === undefined) return;
	steps.set(ship, [...(steps.get(ship) ?? []), movesOf(ship)]);
	show(ship, text);
}

export const changeOf = (ship: ShipClassId, id: string): PartChange =>
	readMoves(movesOf(ship)).get(id) ?? { by: [0, 0, 0] };

export const isChanged = (ship: ShipClassId, id: string): boolean =>
	readMoves(movesOf(ship)).has(id);

export function changePart(ship: ShipClassId, id: string, change: Partial<PartChange>): void {
	const changes = readMoves(movesOf(ship));
	show(ship, writeMoves(changes.set(id, { ...changeOf(ship, id), ...change })));
}

export function changeParts(ship: ShipClassId, some: Map<string, PartChange>): void {
	show(ship, writeMoves(new Map([...readMoves(movesOf(ship)), ...some])));
}

export function putPartsBack(ship: ShipClassId, ids: string[]): void {
	const changes = readMoves(movesOf(ship));
	for (const id of ids) changes.delete(id);
	show(ship, writeMoves(changes));
}

export const removedParts = (ship: ShipClassId): number =>
	[...readMoves(movesOf(ship)).values()].filter(({ removed }) => removed).length;

export function bringPartsBack(ship: ShipClassId): void {
	const changes = readMoves(movesOf(ship));
	for (const [id, { removed, ...change }] of changes) if (removed) changes.set(id, change);
	show(ship, writeMoves(changes));
}

export function dropChanges(ship: ShipClassId): void {
	tryMoves(ship, null);
}
