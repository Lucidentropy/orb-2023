import type { ShipClass } from '$lib/types/orbitalVelocity';
import { seatsOn } from './crew';
import { SHUTTLE_SECONDS, sightAcross, SIZE_CLASSES, sizeClassOf } from './sizeClasses';

export interface SizeNotes {
	good: string[];
	bad: string[];
}

export interface SizePerks {
	/** Those with an amount: how many of a bar's 20 blocks are lit, and what it means in full. */
	bars: { label: string; value: string; lit: number; about: string }[];
	/** Those that a size either has or doesn't. */
	lines: string[];
}

const LANDS = 'Lands by itself.';
const BLOCKS_JUMPS = 'Other players can’t jump while they’re close to it.';
const BAR = 20;

/** What a ship's size is good for, without what it costs. */
export function sizePerks(ship: ShipClass): SizePerks {
	const size = sizeClassOf(ship);
	const at = SIZE_CLASSES.indexOf(size);
	const smallest = SIZE_CLASSES[0];
	const biggest = SIZE_CLASSES.at(-1)!;
	const { chargeSeconds, blocksOthers } = size.jump;
	const quickest = Math.min(...SIZE_CLASSES.map(({ jump }) => jump.chargeSeconds));
	const farthest = at < SIZE_CLASSES.length / 2 ? biggest : smallest;
	const hidden = 1 - sightAcross(size, farthest);
	const most = 1 - sightAcross(smallest, biggest);
	const closer = `${Math.round(hidden * 100)}%`;
	return {
		bars: [
			{
				label: 'Jump charge',
				value: `${chargeSeconds} s`,
				lit: Math.round((quickest / chargeSeconds) * BAR),
				about: `It takes ${chargeSeconds} s to charge a jump. The quickest sizes take ${quickest} s.`
			},
			{
				label: 'Harder to lock',
				value: closer,
				lit: Math.round((hidden / most) * BAR),
				about: `Size ${farthest.letter} ships have to come ${closer} closer to lock onto it, unless it has just fired. The nearer a ship is to its own size, the less that is.`
			}
		],
		lines: [...(size.lands === 'itself' ? [LANDS] : []), ...(blocksOthers ? [BLOCKS_JUMPS] : [])]
	};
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

	if (blocksOthers) good.push(BLOCKS_JUMPS);
	if (size.lands === 'itself') good.push(LANDS);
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
