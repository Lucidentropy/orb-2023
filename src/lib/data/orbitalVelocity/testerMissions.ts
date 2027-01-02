import type { MissionKind, PilotSave } from '$lib/types/orbitalVelocity';
import { PATHFINDER } from './farSide';
import { CLIPPER_RUN, STORY_MARKS } from './lentClipper';
import type { RandomMission } from './sandboxMissions';

/** The kinds of mission that are made up for whoever asks, such as from a board or a bar. */
export type MadeMission = RandomMission | 'charter' | 'strike' | 'expedition' | 'project';

export interface TesterMission<Id extends string = string> {
	id: Id;
	name: string;
	about: string;
	/** What kind of work it is, for its icon. */
	kind: MissionKind;
}

interface TesterGroup<Id extends string = string> {
	name: string;
	missions: TesterMission<Id>[];
}

/** Missions that are made up anew each time. */
export const MADE_MISSIONS: TesterGroup<MadeMission>[] = [
	{
		name: 'Cargo',
		missions: [
			{ id: 'delivery', name: 'Delivery', about: 'Goods to another port', kind: 'delivery' },
			{ id: 'timed', name: 'Timed delivery', about: 'Against the clock', kind: 'delivery' },
			{ id: 'breeds', name: 'Live cargo', about: 'Grows every day', kind: 'delivery' },
			{ id: 'melts', name: 'Ice', about: 'Melts every day', kind: 'delivery' },
			{
				id: 'volatile',
				name: 'Volatile cargo',
				about: 'Blows up if the hull is hit',
				kind: 'delivery'
			},
			{
				id: 'bulk',
				name: 'Freight baron contract',
				about: 'Only for Freight baron ships',
				kind: 'bulk'
			},
			{ id: 'smuggling', name: 'Smuggling', about: 'Contraband past the patrols', kind: 'smuggling' },
			{
				id: 'project',
				name: 'Community goal',
				about: 'A real one, so a delivery counts',
				kind: 'project'
			}
		]
	},
	{
		name: 'Passengers',
		missions: [
			{ id: 'passengers', name: 'Passengers', about: 'To another port', kind: 'passengers' },
			{ id: 'charter', name: 'Quiet passage', about: 'From a bar', kind: 'passengers' },
			{ id: 'tour', name: 'Sightseeing tour', about: 'Past a few sights and back', kind: 'tour' },
			{ id: 'scientists', name: 'Scientists', about: 'To a survey and back', kind: 'survey' },
			{ id: 'repair', name: 'Repair crew', about: 'With their parts', kind: 'repair' }
		]
	},
	{
		name: 'Fighting',
		missions: [
			{ id: 'bounty', name: 'Bounty', about: 'From a mission board', kind: 'bounty' },
			{ id: 'strike', name: 'Settle a score', about: 'From a bar', kind: 'strike' },
			{ id: 'hunted', name: 'Risky job', about: 'Somebody comes after you', kind: 'delivery' },
			{
				id: 'prisoners',
				name: 'Beaten pirate',
				about: 'As if you had just boarded one',
				kind: 'capture'
			}
		]
	},
	{
		name: 'Other work',
		missions: [
			{ id: 'service', name: 'Faction work', about: 'Pays in standing too', kind: 'service' },
			{ id: 'patrol', name: 'Patrol', about: 'Scan ships in a lent one', kind: 'patrol' },
			{ id: 'survey', name: 'Survey', about: 'Needs survey probes', kind: 'survey' },
			{ id: 'search', name: 'Search', about: 'Follow clues from port to port', kind: 'search' },
			{
				id: 'expedition',
				name: 'Science ship escort',
				about: 'It flies along with you',
				kind: 'escort'
			},
			{ id: 'tow', name: 'Tow', about: 'A ship without engines', kind: 'tow' },
			{ id: 'hail', name: 'Job from a ship', about: 'As if you had hailed it', kind: 'delivery' },
			{
				id: 'derelict',
				name: 'Derelict',
				about: 'As if you had just boarded one',
				kind: 'salvage'
			}
		]
	}
];

/** Missions that are written out, in the order they come in each story. */
export const WRITTEN_MISSIONS: TesterGroup[] = [
	{
		name: 'Story: The stranger',
		missions: [
			{ id: 'first-job', name: 'Coffee for Orb Prime', about: 'The first job', kind: 'delivery' },
			{ id: 'errand', name: 'A box for Hester', about: 'One jump, to Low Ember', kind: 'story' },
			{
				id: 'into-the-dark',
				name: 'Into the dark',
				about: 'Dov leaves your crew and is lost again',
				kind: 'story'
			},
			{
				id: CLIPPER_RUN,
				name: 'Peaches for Muster',
				about: 'In a lent Clipper, with the choice at the end',
				kind: 'story'
			},
			{ id: 'vey-1', name: 'More peaches', about: 'After bringing it back', kind: 'smuggling' },
			{ id: 'vey-2', name: 'Something heavier', about: 'For the Gutter pass', kind: 'smuggling' },
			{
				id: 'first-patrol',
				name: 'Your first patrol',
				about: 'After telling the authorities',
				kind: 'patrol'
			}
		]
	},
	{
		name: 'Story: Farcall’s science',
		missions: [
			{
				id: 'farcall-part',
				name: 'Somebody’s equipment',
				about: 'With the part already aboard',
				kind: 'story'
			},
			{
				id: 'farcall-science-1',
				name: 'A closer look',
				about: 'To Hollow Crown with a science ship',
				kind: 'story'
			}
		]
	},
	{
		name: 'Story: The quiet relay',
		missions: [
			{ id: 'relay-1', name: 'The quiet relay', about: 'Part 1', kind: 'story' },
			{ id: 'relay-2', name: 'Brass Mallory’s scrap', about: 'Part 2', kind: 'story' },
			{ id: 'relay-3', name: 'Lights back on', about: 'Part 3, can’t be given up', kind: 'story' }
		]
	},
	{
		name: 'Other stories',
		missions: [
			{ id: 'stowaway-1', name: 'The stowaway', about: 'Part 1', kind: 'story' },
			{ id: 'stowaway-2', name: 'Pip’s aunt', about: 'Part 2', kind: 'story' },
			{ id: 'mail-1', name: 'The late post', about: 'Part 1', kind: 'story' },
			{ id: 'mail-2', name: 'Registered delivery', about: 'Part 2', kind: 'story' },
			{ id: 'gutter-1', name: 'The Gutter’s good books', about: 'On its own', kind: 'story' },
			{ id: 'flagships', name: 'Two flagships home', about: 'On its own', kind: 'story' },
			{ id: 'sealed-crate', name: 'A sealed crate', about: 'On its own', kind: 'story' }
		]
	}
];

export const TESTER_MISSIONS: TesterGroup[] = [...MADE_MISSIONS, ...WRITTEN_MISSIONS];

/** Whether someone with these rights can start any mission from a port. */
export const mayStartMissions = (rights: readonly string[]): boolean =>
	rights.includes('test') || rights.includes('admin');

/** The story step that the lost pilot is found in. */
const RESCUE = 'into-the-dark';

/** A pilot's save as if they hadn't done a story step yet, so that it can be done again. */
export function beforeStep(save: PilotSave, step: string): PilotSave {
	const undone = step === CLIPPER_RUN ? [step, ...STORY_MARKS] : [step];
	const bits = save.bits.filter((bit) => !undone.includes(bit));
	if (step !== RESCUE) return { ...save, bits };
	const days = { ...save.crew.days };
	delete days[PATHFINDER];
	const seats = save.crew.seats.filter((id) => id !== PATHFINDER);
	return { ...save, bits, crew: { ...save.crew, days, seats } };
}
