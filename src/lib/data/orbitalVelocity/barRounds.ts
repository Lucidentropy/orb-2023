import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { HeardTalk, SystemObject } from '$lib/types/orbitalVelocity';

/** What a drink for one of them costs, and how many people a bar can have in it. */
const ROUND = { each: 10, least: 14, most: 30 };

/** How many people there are to buy a drink for in a port's bar, and what that comes to. */
export function roundAt(port: SystemObject): { people: number; cost: number } {
	const random = seededRandom(hashText(`round:${port.id}`));
	const people = ROUND.least + Math.floor(random() * (ROUND.most - ROUND.least + 1));
	return { people, cost: people * ROUND.each };
}

/** The bars a pilot has bought a round in, with this one added. The turn is that of the talk there. */
export const withRound = (rounds: HeardTalk[], port: string, turn: number): HeardTalk[] => [
	...rounds.filter((round) => round.port !== port),
	{ port, turn }
];

/** What a regular calls out when someone who once bought a round comes in. */
export const HELLOS = [
	'{name}! Good to see you.',
	'Look who’s back. Hey, {name}.',
	'Make some room, it’s {name}.',
	'{name}! Your stool’s still here. It still wobbles.',
	'There they are. Evening, {name}. Or morning. Nobody knows in here.'
];

/** What the robot says to them when they sit down. */
export const KEEPER_HELLOS = [
	'{name}. They still talk about that round of yours.',
	'Back again, {name}? What’ll it be?',
	'Hello, {name}. I kept your glass. I washed it, too.'
];

export const greet = (line: string, name: string): string => line.replace('{name}', () => name);
