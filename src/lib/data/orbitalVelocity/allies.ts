import type { Random } from '$lib/orbitalVelocity/random';
import type {
	AllyEventId,
	MissionEscort,
	PendingEvent,
	PilotSave,
	StarSystem
} from '$lib/types/orbitalVelocity';
import { FACTIONS } from './factions';
import { formatCredits } from './goods';
import { pilotName } from './hiredEscorts';
import {
	cantTake,
	fill,
	MISSIONS,
	offerOf,
	pick,
	portsWithin,
	taken,
	type Reach
} from './missions';
import { factionOf } from './regions';

/** People met on the way who fly with the pilot until they get where they're going. */
export const ALLIES = {
	/** The chance of meeting some after a jump. */
	chance: 0.05,
	/** How many jumps away they can be headed. */
	reach: [1, 4] as [number, number]
};

interface Ally {
	ships: (words: Record<string, string>) => MissionEscort[];
	title: string;
	description: string;
	done: string;
	failed: string;
	/** Whether they pay for the company. */
	pays?: true;
}

const ALLY_EVENTS: Record<AllyEventId, Ally> = {
	'allies-pair': {
		ships: ({ who, other }) => [
			{ shipClass: 'fighter', name: who },
			{ shipClass: 'fighter', name: other }
		],
		title: 'Fly with {who} and {other}',
		description:
			'{Who} and {other} are headed for {to} in a Fighter each. They fly with you, and fight beside you, until you land there.',
		done: '{Who} buys the first round and {other} forgets to buy the second. It was good company.',
		failed: 'One of them didn’t make it. The other flies home without a word.'
	},
	'allies-hauler': {
		ships: ({ who }) => [{ shipClass: 'light-freighter', name: who }],
		title: 'Look after {who}',
		description:
			'{Who} has a hold full of pumps for {to} and no escort. Get them there in one piece.',
		done: '{Who} pays you on the dock, in small notes, and counts them out loud.',
		failed: '{Who} didn’t make it, and neither did the pumps.',
		pays: true
	},
	'allies-patrol': {
		ships: ({ who, faction }) => [
			{
				shipClass: 'corvette',
				name: who,
				...(Object.hasOwn(FACTIONS, faction)
					? { faction: faction as MissionEscort['faction'] }
					: {})
			}
		],
		title: 'A patrol going your way',
		description: '{Who} has been posted to {to} and keeps you company until you land there.',
		done: '{Who} signs off, already late for a briefing.',
		failed: '{Who} never reported in at {to}.'
	}
};

export const isAllyEvent = (id: string): id is AllyEventId => Object.hasOwn(ALLY_EVENTS, id);

const payFor = (jumps: number) => MISSIONS.fee * 2 + Math.max(1, jumps) * MISSIONS.perJump;

/** Who they are and where they're going, for the gaps in the event's text and for what comes of it. */
export function allyWords(random: Random, from: StarSystem, to: Reach): Record<string, string> {
	const faction = factionOf(from);
	return {
		who: pilotName(random),
		other: pilotName(random),
		to: `${to.port.name}, ${to.system.name} system`,
		from: from.id,
		system: to.system.id,
		port: to.port.id,
		jumps: `${to.jumps}`,
		pay: formatCredits(payFor(to.jumps)),
		faction: faction ?? '',
		navy: faction ? FACTIONS[faction].name : 'Local'
	};
}

/** Someone who asks to fly with the pilot in the system they've just reached, or null if there's nobody. */
export function allyEvent(
	random: Random,
	system: StarSystem,
	save: PilotSave
): PendingEvent | null {
	const busy = save.quest || save.sentence || save.events.length;
	if (busy || save.missions.some(({ escorts }) => escorts)) return null;
	const [least, most] = ALLIES.reach;
	const places = portsWithin(system, null, most).filter(({ jumps }) => jumps >= least);
	if (!system.traffic || !places.length) return null;
	const faction = factionOf(system);
	const lawful = faction && faction !== 'pirates' && (save.standing[faction] ?? 0) >= 0;
	const open: AllyEventId[] = ['allies-pair', 'allies-hauler'];
	if (lawful) open.push('allies-patrol');
	return { id: pick(random, open), words: allyWords(random, system, pick(random, places)) };
}

/** A pilot's save once they've agreed to fly with someone, or why they can't. */
export function joined(
	save: PilotSave,
	id: AllyEventId,
	words: Record<string, string>
): PilotSave | string {
	const { ships, title, description, done, failed, pays } = ALLY_EVENTS[id];
	if (!words.port) return 'They’ve already gone on without you';
	const jumps = Number(words.jumps) || 0;
	const offer = offerOf({
		id: `${id}:${words.port}:${save.day}`,
		kind: 'escort',
		source: 'ship',
		title: fill(title, words),
		description: fill(description, words),
		done: fill(done, words),
		failed: fill(failed, words),
		from: { system: words.from, port: '' },
		to: { system: words.system, port: words.port },
		escorts: ships(words),
		pay: pays ? payFor(jumps) : 0,
		jumps
	});
	return cantTake(save, offer) ?? { ...save, missions: [...save.missions, taken(offer, save.day)] };
}
