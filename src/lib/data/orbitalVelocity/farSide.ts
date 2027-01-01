import type {
	CrewId,
	Gateway,
	PilotSave,
	Signal,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { aboard, CREW } from './crew';
import { isDissonant } from './dissonant';

/** The black hole that can be flown into, and the system a very long way off where it comes out. */
export const HOLLOW_CROWN = { system: 'crown', object: 'crown-hole' };
export const FAR_SIDE = { system: 'longfall', object: 'longfall-hole' };

/** The pilot who was lost there, and can find the way through with a seat on the ship. */
export const PATHFINDER: CrewId = 'dov';

/** Where the lost ship is, and what drifted away from it, in pixels from the black hole. */
const WRECK = { x: -2900, y: 2100 };
const EQUIPMENT = { x: -4700, y: 300 };

/** The story step of whoever finds the equipment. */
export const EQUIPMENT_STEP = 'farcall-part';

type Traveller = Pick<PilotSave, 'missions' | 'crew' | 'ship'>;

export const isFarSide = (id: string | null | undefined): boolean => id === FAR_SIDE.system;

/** Whether a system is on no list and no map, apart from those of pilots who have been there. */
export const isUncharted = (id: string | null | undefined): boolean =>
	isDissonant(id) || isFarSide(id);

/** Where a black hole comes out for a pilot, and why they can't go in yet if they can't. Null for any they can't fly into at all. */
export function wayThrough(
	{ id }: Pick<SystemObject, 'id'>,
	{ missions, crew, ship }: Traveller
): { exit: Gateway; blocked: string | null } | null {
	const seated = aboard(crew, ship.shipClass).includes(PATHFINDER);
	const searching = missions.some(({ rescue, rescued }) => rescue && !rescued);
	if (id === HOLLOW_CROWN.object)
		return seated || searching ? { exit: FAR_SIDE, blocked: null } : null;
	if (id !== FAR_SIDE.object) return null;
	const { name } = CREW[PATHFINDER];
	const blocked = seated
		? null
		: PATHFINDER in crew.days
			? `${name} needs a crew seat to get you through. See Crew in the Status window`
			: searching
				? 'Every reading from it is different, so there’s no telling where you’d come out. Somebody who’s been here longer might know'
				: null;
	return { exit: HOLLOW_CROWN, blocked };
}

const holeIn = ({ objects }: Pick<StarSystem, 'objects'>) =>
	objects.find(({ id }) => id === FAR_SIDE.object);

/** Whether a system has the far side's black hole, as the Sandbox can too. Crew can change seats there without landing. */
export const hasFarHole = (system: Pick<StarSystem, 'objects'> | null | undefined): boolean =>
	!!system && !!holeIn(system);

/** What's adrift on the far side for a pilot: the lost ship, and once they've been to it, the equipment. */
export function adriftFor(
	{ missions, crew, bits, events }: Pick<PilotSave, 'missions' | 'crew' | 'bits' | 'events'>,
	system: Pick<StarSystem, 'objects'>
): Signal[] {
	const hole = holeIn(system);
	if (!hole) return [];
	const near = ({ x, y }: typeof WRECK) => ({ x: hole.x + x, y: hole.y + y });
	if (!(PATHFINDER in crew.days)) {
		const lost = missions.some(({ rescue, rescued }) => rescue && !rescued);
		const found = events.some(({ id }) => id === 'wreck-found');
		return lost && !found ? [{ id: 'far-wreck', kind: 'wreck', ...near(WRECK) }] : [];
	}
	const has =
		bits.includes(EQUIPMENT_STEP) || missions.some(({ story }) => story === EQUIPMENT_STEP);
	return has ? [] : [{ id: 'far-equipment', kind: 'equipment', ...near(EQUIPMENT) }];
}

/** A pilot's save once the lost pilot has come aboard, without a seat until they're given one. */
export const withRescued = (save: PilotSave): PilotSave => ({
	...save,
	crew:
		PATHFINDER in save.crew.days
			? save.crew
			: { ...save.crew, days: { ...save.crew.days, [PATHFINDER]: 0 } },
	missions: save.missions.map((mission) =>
		mission.rescue ? { ...mission, rescued: true, canAbort: false } : mission
	)
});
