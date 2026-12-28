import type { ShipClassId } from '$lib/types/orbitalVelocity';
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
