import type { DamageSource } from './combat';
import type { Bot } from './types';

/**
 * The base mod's kill messages ($deathMsg in game.cs) for what bots and turrets can kill with:
 * %1 is the killer, %2 the victim and %3 a pronoun. Turret kills name no killer.
 */
const DEATH_MESSAGES: Record<DamageSource | 'self' | 'teamkill', string[]> = {
	chaingun: [
		'%1 ventilates %2 with %3 chaingun.',
		'%1 gives %2 an overdose of lead.',
		'%1 fills %2 full of holes.',
		'%1 guns down %2.'
	],
	disc: [
		'%2 catches a Frisbee of Death thrown by %1.',
		'%1 blasts %2 with a well-placed disc.',
		"%1's spinfusor caught %2 by surprise.",
		"%2 falls victim to %1's Stormhammer."
	],
	blaster: [
		'%2 gets a blast out of %1.',
		"%2 succumbs to %1's rain of blaster fire.",
		"%1's puny blaster shows %2 a new world of pain.",
		"%2 meets %1's master blaster."
	],
	turret: [
		'%2 dies of turret trauma.',
		'%2 is chewed to pieces by a turret.',
		'%2 walks into a stream of turret fire.',
		'%2 ends up on the wrong side of a turret.'
	],
	self: [
		'%2 ends it all.',
		'%2 takes %3 own life.',
		'%2 kills %3 own dumb self.',
		'%2 decides to see what the afterlife is like.',
		'%2 dies.'
	],
	teamkill: ['%1 mows down %3 teammate, %2']
};

/** The line the game prints when `victim` dies to `source`. */
export function deathMessage(victim: Bot, source: DamageSource, killer: Bot | null) {
	const kind =
		killer === victim ? 'self' : killer && killer.team === victim.team ? 'teamkill' : source;
	const list = DEATH_MESSAGES[kind];
	return list[Math.floor(Math.random() * list.length)]
		.replace('%1', killer?.name ?? '')
		.replace('%2', victim.name)
		.replace('%3', 'his');
}
