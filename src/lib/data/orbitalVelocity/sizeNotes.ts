import type { ShipClass } from '$lib/types/orbitalVelocity';
import { seatsOn } from './crew';
import { SHUTTLE_SECONDS, sightAcross, SIZE_CLASSES, sizeClassOf } from './sizeClasses';

export interface SizeNotes {
	good: string[];
	bad: string[];
}

/** What a ship's size does for its pilot, and what it costs them. */
export function sizeNotes(ship: ShipClass): SizeNotes {
	const size = sizeClassOf(ship);
	const at = SIZE_CLASSES.indexOf(size);
	const smallest = SIZE_CLASSES[0];
	const biggest = SIZE_CLASSES.at(-1)!;
	const next = SIZE_CLASSES[at + 1];
	const { chargeSeconds, blocksOthers } = size.jump;
	const quickest = Math.min(...SIZE_CLASSES.map(({ jump }) => jump.chargeSeconds));
	const seats = seatsOn(ship.id);
	const closer = (other: typeof size) => `${Math.round((1 - sightAcross(size, other)) * 100)}%`;
	const small = at < SIZE_CLASSES.length / 2;
	const good: string[] = [];
	const bad: string[] = [];

	if (blocksOthers) good.push('Other players can’t jump while they’re close to it.');
	if (size.lands === 'itself') good.push('Lands by itself.');
	if (chargeSeconds === quickest)
		good.push(`Charges a jump in ${chargeSeconds} s, as fast as any size.`);
	if (small)
		good.push(
			`Size ${biggest.letter} ships have to come ${closer(biggest)} closer to lock onto it, unless it has just fired.`
		);
	else
		good.push(
			`Takes missions for sizes ${smallest.letter} to ${size.letter}, and has seats for ${seats} crew.`
		);
	if (seats === 1) bad.push('Has a seat for only one crew member.');
	else if (small) good.push(`Has seats for ${seats} crew.`);

	if (size.lands === 'shuttle')
		bad.push(
			`Can’t land, so a shuttle goes down instead, which takes ${SHUTTLE_SECONDS} s each way.`
		);
	if (chargeSeconds > quickest)
		bad.push(
			`Takes ${chargeSeconds} s to charge a jump. Size ${smallest.letter} takes ${smallest.jump.chargeSeconds} s.`
		);
	if (small) bad.push(`Can’t take missions for size ${next.letter} or bigger.`);
	else
		bad.push(
			`Has to come ${closer(smallest)} closer to lock onto size ${smallest.letter} ships, unless they’ve just fired.`
		);
	return { good, bad };
}
