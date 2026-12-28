import type {
	BehaviorClassId,
	FactionId,
	PilotSave,
	ShipClassId
} from '$lib/types/orbitalVelocity';
import { BEHAVIOR_CLASSES } from './behaviorClasses';
import { LAW } from './law';
import { SPECIAL_PILOTS } from './specialPilots';

/** Ships close by that help a pilot their faction likes, once for each thing the pilot needs. */
export const AID = {
	reach: 2400,
	/** The chance of help from a faction that has nothing against the pilot, and what each point of standing adds. */
	chance: 0.6,
	liking: 0.01,
	/** The most warships that join a fight. */
	defenders: 2,
	/** The shares of shield and hull a pilot needs help under, out of a fight. */
	shield: 0.25,
	hull: 0.4,
	/** How much shield is enough that they turn back. */
	sorted: 0.9,
	/** How close a ship has to come to help, in pixels, and how long it tries and stays, in seconds. */
	beside: 420,
	tries: 75,
	stays: 5,
	/** Seconds until anyone brings supplies again. */
	again: 180
};

/** A patrol boat that looks for pilots who have been far from everything for a while, where most of them start. */
export const LOST = {
	far: 3000,
	after: 60,
	again: 900,
	arrives: 1500,
	/** Seconds it waits for an answer. */
	waits: 45,
	ship: 'picket' as ShipClassId,
	name: 'Patrol boat'
};

/** Captains who only turn up to protect a pilot who's being attacked. */
export const GUARDIAN = {
	chance: 0.05,
	wait: [4, 8] as [number, number],
	arrives: 900,
	/** Seconds without anyone after the pilot until a fight is over, and until one of them may come again. */
	over: 20,
	again: 600
};
export const GUARDIANS = SPECIAL_PILOTS.filter(({ farewell }) => farewell);

export const HELP_SAYS = {
	fuel: [
		'You’re about dry, {player}. Hold still, we’ve got a jump’s worth to spare.',
		'Is that your fuel light, {player}? We can see it from here. Coming over.'
	],
	shield: [
		'You look like you’ve had a day, {player}. Hold on, we’ll come and patch you up.',
		'Your shield’s gone, {player}. Stay put, we’re coming over.'
	],
	given: [
		'There you go. Somebody did it for us once.',
		'That should get you to a port. Fly safe.',
		'No charge. Just tell people we were nice.'
	],
	sorted: ['Oh, you’ve got it sorted. Good. Fly safe.', 'You look fine now. As you were, then.'],
	away: ['We can’t keep up with you, {player}. Good luck!', 'You’re in a hurry. Good luck, then!'],
	lost: [
		'{player}, you’re a long way from anything. Everything all right?',
		'Patrol here. There’s nothing out this way, {player}. Are you lost?'
	],
	hailed: 'We saw you out here on your own and thought we’d ask. Do you need anything?',
	shown: 'The closest port is {port}. We’ve marked it for you. Mind how you go.',
	fueled: 'That’s a jump’s worth. Try to keep some for the way back.',
	fine: 'Glad to hear it. Enjoy the quiet.',
	ignored: ['No answer. We’ll take that as a yes. Fly safe.']
} satisfies Record<string, string | string[]>;

const helps = (behavior: BehaviorClassId, how: 'defend' | 'supply') =>
	!!BEHAVIOR_CLASSES[behavior].helps?.includes(how);

/** How likely a ship is to help a pilot in some way, from 0. */
export function willingness(
	{ behaviorClass, faction }: { behaviorClass: BehaviorClassId; faction?: FactionId | null },
	how: 'defend' | 'supply',
	standing: PilotSave['standing']
): number {
	const level = (faction && standing[faction]) || 0;
	if (!helps(behaviorClass, how) || level < 0) return 0;
	if (faction === 'pirates' && level < LAW.pirateFriend) return 0;
	return Math.min(1, AID.chance + level * AID.liking);
}
