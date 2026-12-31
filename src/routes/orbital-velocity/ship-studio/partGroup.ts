import {
	anchorOf,
	movesOf,
	NOT_SCALED,
	readMoves,
	type PartChange,
	type PartMove
} from '$lib/data/orbitalVelocity/partMoves';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import type { ShipClassId } from '$lib/types/orbitalVelocity';
import type { PickedPart } from './pickPart';

/** How far one nudge moves a part, in the model's units. */
export const STEPS = { Fine: 0.0005, Medium: 0.002, Large: 0.01 };
export type Step = keyof typeof STEPS;

export type PartEdit = { by: PartMove } | { scale: PartMove; about: PartMove };

export const changesOf = (ship: ShipClassId, group: PickedPart[]): Map<string, PartChange> => {
	const changes = readMoves(movesOf(ship));
	return new Map(group.map(({ id }) => [id, changes.get(id) ?? { by: [0, 0, 0] }]));
};

export function placer(group: PickedPart[], edit: PartEdit) {
	const paired = group.every(({ both }) => both);
	return ({ left, both }: PickedPart, [x, y, z]: PartMove): PartMove => {
		if ('by' in edit) {
			const across = left ? -1 : both && !paired ? 0 : 1;
			return [x + edit.by[0] * across, y + edit.by[1], z + edit.by[2]];
		}
		const { scale, about } = edit;
		const middle = left ? -about[0] : about[0];
		return [
			middle + (x - middle) * scale[0],
			about[1] + (y - about[1]) * scale[1],
			about[2] + (z - about[2]) * scale[2]
		];
	};
}

export function edited(
	group: PickedPart[],
	changes: Map<string, PartChange>,
	edit: PartEdit
): Map<string, PartChange> {
	const place = placer(group, edit);
	return new Map(
		group.map((one) => {
			const change = changes.get(one.id)!;
			const from = anchorOf(one.part);
			const to = place(one, from);
			const by = change.by.map((far, axis) => far + to[axis] - from[axis]) as PartMove;
			if ('by' in edit) return [one.id, { ...change, by }];
			const before = change.scale ?? NOT_SCALED;
			const scale = before.map((share, axis) => share * edit.scale[axis]) as PartMove;
			return [one.id, { ...change, by, scale }];
		})
	);
}

export const namesOf = (ship: ShipClassId, group: PickedPart[]): string =>
	`${SHIPS[ship].name} (${ship}), ${group.length > 1 ? 'parts' : 'part'} ${group.map(({ id }) => id).join(', ')}`;
