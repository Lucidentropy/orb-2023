import type {
	Mission,
	MissionScan,
	PhenomenonId,
	SizeClassId,
	SystemObject,
	TourComplaint
} from '$lib/types/orbitalVelocity';
import { planetClassOf } from './survey';
import { findSystem } from './systems';

/** Sightseeing tours: passengers who want to be flown past a few sights and back, and tip if they like it. */
export const TOURS = {
	/** How often a board has one for each class of ship. */
	share: 0.4,
	/** How many jumps away a sight can be, and how many the whole trip can take. */
	reach: 2,
	most: 6,
	sights: [2, 3] as [number, number],
	/** Pixels from a sight's edge that count as seeing it, and the seconds it takes. */
	near: 500,
	seconds: 6,
	/** Days on top of the trip's jumps before the passengers want to be home. */
	slack: 3,
	/** The fare, as a share of what the same group pays for a plain trip of that many jumps. */
	fare: 0.8,
	/** What a perfect trip adds, as a share of the fare. */
	tip: 0.5,
	/** How many people travel together. Classes left out don't get tours. */
	groups: {
		small: [
			[2, 6],
			[10, 30]
		],
		light: [[6, 18]],
		medium: [
			[50, 150],
			[150, 250]
		],
		heavy: [
			[120, 400],
			[1200, 4800]
		]
	} as Partial<Record<SizeClassId, [number, number][]>>
};

/** What tourists complain about. Each costs an equal part of the tip, once. */
export const COMPLAINTS: Record<TourComplaint, { name: string; said: string }> = {
	fight: { name: 'the fight', said: '“Nobody said there would be shooting.”' },
	hull: { name: 'the bumps', said: '“My drink went everywhere. Is that wall supposed to bend?”' },
	late: { name: 'the wait', said: '“We were meant to be home by now.”' }
};
const MOST_COMPLAINTS = Object.keys(COMPLAINTS).length;

type SightKind = PhenomenonId | 'rings' | 'gas' | 'lava' | 'world';

/** How likely each kind of sight is to be picked, next to the others. */
const APPEAL: Record<SightKind, number> = {
	'black-hole': 5,
	microquasar: 5,
	'neutron-star': 5,
	remnant: 5,
	'planetary-nebula': 5,
	'lobed-nebula': 5,
	pinwheel: 5,
	wormhole: 4,
	comet: 4,
	rings: 4,
	gas: 3,
	lava: 2,
	world: 1
};

const REMARKS: Record<SightKind, string[]> = {
	'black-hole': ['“So where does it all go?”', '“I think it’s looking at us.”'],
	microquasar: ['“Is it meant to be leaking?”', '“Which end is the front?”'],
	'neutron-star': ['“It’s smaller than on the poster.”', '“Should it be flashing like that?”'],
	remnant: ['“And that used to be a star?”', '“It looks like my aunt’s curtains.”'],
	'planetary-nebula': [
		'“So where’s the planet?”',
		'“It’s looking right at me. Is it looking at you?”'
	],
	'lobed-nebula': ['“It’s a peanut. We came all this way.”', '“And it hasn’t gone off yet?”'],
	pinwheel: ['“I had one of those on a stick.”', '“Don’t look at the middle, you’ll feel sick.”'],
	wormhole: ['“Has anyone dropped something in it?”', '“I can see my hotel from here. I think.”'],
	comet: [
		'“Quick, get one with me in front of it.”',
		'“It’s mostly ice, you know. Somebody told me.”'
	],
	rings: ['“They really do go all the way around.”', '“Worth it for the rings.”'],
	gas: ['“Where do people park?”', '“That’s a lot of weather.”'],
	lava: ['“Is there a beach?”', '“You can feel the heat. No? I can feel the heat.”'],
	world: ['“That’s nice. We have one of those at home.”', '“Look, clouds!”']
};

/** Sights people travel for by name. */
const FAMOUS: Record<string, number> = { 'edge6-1': 12 };

/** What kind of sight something is, or null if nobody would pay to see it. */
export function sightKind(object: SystemObject | null | undefined): SightKind | null {
	if (!object || object.untargetable) return null;
	if (object.kind === 'phenomenon') return object.phenomenon;
	if (object.kind !== 'planet' || object.surface.type === 'star') return null;
	if (object.rings) return 'rings';
	const type = planetClassOf(object);
	if (type === 'gas' || type === 'lava') return type;
	return type === 'earthlike' || type === 'water' ? 'world' : null;
}

export const appealOf = (object: SystemObject): number => {
	const kind = sightKind(object);
	return kind ? (FAMOUS[object.id] ?? APPEAL[kind]) : 0;
};

/** What passengers might say about a sight. */
export const remarksOn = (object: SystemObject): string[] => REMARKS[sightKind(object) ?? 'world'];

/** What a science ship that flies along might say about one. */
export const READINGS = [
	'“That’s all of it. Nobody touch anything.”',
	'“Good readings. Annoyingly good.”',
	'“Got it. The computer wants a minute, but we can go.”',
	'“Well, that disagrees with the textbook. Next one, please.”'
];

/** The object a stop of a tour is at, or null if it's no longer in the game. */
export const sightAt = ({ system, object }: MissionScan): SystemObject | null =>
	findSystem(system)?.objects.find(({ id }) => id === object) ?? null;

/** The sights that a tour's passengers, or the ships flying along, haven't been shown yet. */
export const sightsLeft = ({ tour, seen, loaded, escorts }: Mission): MissionScan[] =>
	loaded || escorts ? (tour?.stops ?? []).filter(({ object }) => !seen?.includes(object)) : [];

/** Whether a tour's passengers would complain about something, which they do once. */
export const minds = ({ tour, loaded, complaints }: Mission, what: TourComplaint): boolean =>
	!!tour && loaded && !complaints?.includes(what);

export const complain = (mission: Mission, what: TourComplaint): Mission => ({
	...mission,
	complaints: [...(mission.complaints ?? []), what]
});

/** What a tour's passengers would tip as things are. */
export const tipOf = ({ tour, complaints }: Pick<Mission, 'tour' | 'complaints'>): number =>
	tour ? Math.round(tour.tip * (1 - (complaints?.length ?? 0) / MOST_COMPLAINTS)) : 0;
