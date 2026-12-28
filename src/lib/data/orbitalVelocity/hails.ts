import type { ShipClassId, SystemObject } from '$lib/types/orbitalVelocity';
import { isBlackHole, isCloud, isSun } from './phenomena';
import { SPECIAL_PILOTS } from './specialPilots';

const WARSHIPS: ShipClassId[] = [
	'fighter',
	'heavy-fighter',
	'gunboat',
	'corvette',
	'destroyer',
	'cruiser',
	'battlecruiser',
	'dreadnought',
	'anvil'
];

const PATROL = [
	'Patrol here. Nothing to report, and we’d like to keep it that way.',
	'You’re speaking to a ship on duty. Fly safe, keep your lane.',
	'All quiet on our side. How’s yours?',
	'We see you. Carry on.'
];

const ESCORT = [
	'Can’t talk, I’m supposed to be looking out for the big one.',
	'Talk to the ship in front. I just follow it around.',
	'Escort here. Please don’t bump into anything I’m being paid to guard.'
];

const TRADER = [
	'Hello there! Don’t mind us, just passing through.',
	'Oh good, a voice. It’s been a long haul.',
	'If this is about the parking at the station, it wasn’t us.',
	'Afternoon. Or morning. It’s hard to tell out here.',
	'Nice ship. Yes, we say that to everyone.',
	'We’re a bit behind schedule, but hello!',
	'Safe travels. Watch out for the rocks.',
	'You’re coming in loud and clear. Mostly loud.'
];

interface Hailed {
	name: string;
	shipClass: ShipClassId;
	/** The ID of someone with a name and ship of their own. */
	pilot?: string;
}

const NAMED_ESCORTS = SPECIAL_PILOTS.flatMap(({ escortNames }) => Object.values(escortNames ?? {}));

/** What a ship that nobody is playing answers when it's hailed. */
export function greetingFrom({ name, shipClass, pilot }: Hailed): string {
	const special = SPECIAL_PILOTS.find(({ id }) => id === pilot);
	if (special) return special.greeting;
	const others = WARSHIPS.includes(shipClass) ? PATROL : TRADER;
	const escort = name.endsWith(' escort') || NAMED_ESCORTS.includes(name);
	const lines = escort ? ESCORT : others;
	return lines[Math.floor(Math.random() * lines.length)];
}

const BOARDED = [
	'Hi.',
	'Oh. Hi.',
	'Hi! Mind the hole in the floor.',
	'Hi. Sorry about the mess.',
	'Hi there. Power’s out, as you can see.'
];

/** What the crew of a derelict says to whoever boards it. */
export const boardedLine = () => BOARDED[Math.floor(Math.random() * BOARDED.length)];

const STAR_HAILED = [
	'That’s a star. What were you hoping it would say?',
	'You hail the giant ball of burning gas. It goes on burning.',
	'The star has no radio. Or ears. Or a mouth.',
	'No answer. It’s probably busy with the fusion.',
	'You wait for the star to pick up. It has a few billion years, do you?',
	'Your crew would like to know why you’re talking to the sun.',
	'All you get is static. It’s very warm static.'
];

const HOLE_HAILED = [
	'Your hail went in. It won’t be coming back out.',
	'Not even light gets out of there. What chance does “hello” have?',
	'The black hole doesn’t answer, but it seems to like you closer.',
	'You shout into the void. This time it’s an actual void.'
];

const NOTHING_HAILED = [
	'Nobody there. Were you expecting someone?',
	'You say hello to it. Nothing says hello back.',
	'It doesn’t have a radio. Most things out here don’t.',
	'Are you lonely? There are ships you could talk to.'
];

/** What comes of hailing something that nobody could answer from. */
export function silenceFrom(place: SystemObject): string {
	const star = isSun(place) && !isCloud(place);
	const lines = isBlackHole(place) ? HOLE_HAILED : star ? STAR_HAILED : NOTHING_HAILED;
	return lines[Math.floor(Math.random() * lines.length)];
}
