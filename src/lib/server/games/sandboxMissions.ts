import type { AddedMark } from '$lib/data/orbitalVelocity/addedObjects';
import { bulkOffersAt } from '$lib/data/orbitalVelocity/bulkMissions';
import { FIRST_JOB } from '$lib/data/orbitalVelocity/intro';
import { landingRefused } from '$lib/data/orbitalVelocity/law';
import { planetLook } from '$lib/data/orbitalVelocity/lookTuning';
import {
	barOffersAt,
	boardingOfferFor,
	sceneAt,
	shipOfferFor,
	storyOffer
} from '$lib/data/orbitalVelocity/missionEncounters';
import { boardAt, MISSIONS, portsOf } from '$lib/data/orbitalVelocity/missions';
import { STORY_STEPS } from '$lib/data/orbitalVelocity/missionStories';
import { searchOffersAt } from '$lib/data/orbitalVelocity/searches';
import { smugglingOffersAt } from '$lib/data/orbitalVelocity/smuggling';
import { specialOffersAt } from '$lib/data/orbitalVelocity/specialMissions';
import { objectProps } from '$lib/data/orbitalVelocity/objectTuning';
import { phenomenonLook } from '$lib/data/orbitalVelocity/phenomena';
import { NEW_PILOT, newShip } from '$lib/data/orbitalVelocity/pilotSave';
import { ownRadius } from '$lib/data/orbitalVelocity/planets';
import { regionOf } from '$lib/data/orbitalVelocity/regions';
import type { RandomMission } from '$lib/data/orbitalVelocity/sandboxMissions';
import { stationLook } from '$lib/data/orbitalVelocity/stationTuning';
import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
import { FAR_SIDE_SYSTEM } from '$lib/data/orbitalVelocity/systems/farSide';
import type {
	CargoTrait,
	MissionOffer,
	ShipClassId,
	SizeClassId,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';

/** How many boards, bars and ships are looked through for a mission that fits. */
const TRIES = 400;
/** Unless a class is asked for, missions are ones that small ships can take. */
const USUAL_CLASSES: (SizeClassId | null)[] = [null, 'small', 'light'];
/** The ships that offer work: over the radio, adrift, and beaten in a fight. */
const HAILED: ShipClassId[] = ['light-freighter', 'shuttle', 'pathfinder'];
const LOST: ShipClassId[] = ['light-freighter', 'shuttle', 'scout', 'tanker'];
const BEATEN: ShipClassId[] = ['fighter', 'heavy-fighter', 'kestrel'];

/** What a mission has to have. Ports are by ID. */
export interface MissionWish {
	from?: string;
	to?: string;
	sizeClass?: SizeClassId;
}

export interface FoundMission {
	offer: MissionOffer;
	/** The class of ship that offers it, if one does. */
	ship?: ShipClassId;
	derelict?: boolean;
}

const oneOf = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

/** Anything in the real game, by its ID. */
export const realObject = (id: string): SystemObject | undefined =>
	[...SYSTEMS, FAR_SIDE_SYSTEM]
		.flatMap(({ objects }) => objects)
		.find((object) => object.id === id);

/** Whether a new pilot can land at a port, if there is one. */
function isOpen(id: string | undefined): boolean {
	const port = id && realObject(id);
	return !port || !landingRefused(port, NEW_PILOT);
}

/** Where missions can start: one port, or any that lets new pilots land. */
const startsAt = (from?: string) =>
	SYSTEMS.filter(({ id }) => from || !regionOf(id)?.hostile).flatMap((system) =>
		portsOf(system).flatMap((port) =>
			(from ? port.id === from : isOpen(port.id)) ? [{ system, port }] : []
		)
	);

/** A pilot with nothing to do, who has been through every story. */
const IDLE = { missions: [], bits: STORY_STEPS.map(({ id }) => id) };

/** Looks through boards, bars and ships all over the game, at random times, for a kind of mission. */
export function findMission(what: RandomMission, wish: MissionWish): FoundMission | null {
	const starts = startsAt(wish.from);
	const fits = ({ offer }: FoundMission) =>
		(wish.to ? offer.to?.port === wish.to : isOpen(offer.to?.port) && isOpen(offer.back?.port)) &&
		(wish.sizeClass ? offer.sizeClass === wish.sizeClass : USUAL_CLASSES.includes(offer.sizeClass));
	for (let i = 0; starts.length && i < TRIES; i++) {
		const { system, port } = oneOf(starts);
		const found = offersFrom(what, system, port, Math.random() * 1e13).filter(fits);
		if (found.length) return oneOf(found);
	}
	return null;
}

const carries = (trait: CargoTrait) => (offer: MissionOffer) =>
	offer.cargo?.kind === 'goods' && offer.cargo.trait === trait;

const SPECIAL_KINDS: Partial<Record<RandomMission, (offer: MissionOffer) => boolean>> = {
	scientists: ({ calm }) => !!calm,
	tour: ({ tour }) => !!tour,
	tow: ({ tow }) => !!tow,
	breeds: carries('breeds'),
	melts: carries('melts'),
	volatile: carries('volatile'),
	timed: ({ seconds }) => !!seconds
};

export function offersFrom(
	what: RandomMission,
	system: StarSystem,
	port: SystemObject,
	time: number
): FoundMission[] {
	if (what === 'hunted')
		return barOffersAt(system, port, time, { ...IDLE, ship: newShip('light-freighter') })
			.filter(({ hunter }) => hunter)
			.map((offer) => ({ offer }));
	if (what === 'hail') {
		const offer = shipOfferFor(`sandbox-${time}`, 'A trader', system, IDLE);
		return offer ? [{ offer, ship: oneOf(HAILED) }] : [];
	}
	if (what === 'derelict' || what === 'prisoners') {
		const hostile = what === 'prisoners';
		const ship = oneOf(hostile ? BEATEN : LOST);
		const offer = boardingOfferFor(`sandbox-${time}`, ship, hostile, system, 1);
		return offer ? [{ offer, ship, derelict: true }] : [];
	}
	if (Object.hasOwn(SPECIAL_KINDS, what))
		return specialOffersAt(system, port, time)
			.filter(SPECIAL_KINDS[what]!)
			.map((offer) => ({ offer }));
	if (what === 'bulk') return bulkOffersAt(system, port, time).map((offer) => ({ offer }));
	if (what === 'smuggling')
		return smugglingOffersAt(system, port, time).map((offer) => ({ offer }));
	if (what === 'search') return searchOffersAt(system, port, time).map((offer) => ({ offer }));
	return boardAt(system, port, time)
		.filter(({ kind }) => kind === what)
		.map((offer) => ({ offer }));
}

/** The first job, or a step of a story from a port that has somewhere to send the pilot. */
export function setMission(id: string, from?: string): FoundMission | null {
	if (id === 'first-job') return { offer: FIRST_JOB };
	const step = STORY_STEPS.find((step) => step.id === id);
	const starts = startsAt(from);
	for (let i = 0; step && starts.length && i < TRIES; i++) {
		const { system, port } = oneOf(starts);
		const inBar = step.source === 'bar';
		const offer = storyOffer(
			step,
			sceneAt(Math.random, system, inBar ? port : null, MISSIONS.reach)
		);
		if (offer && isOpen(offer.to?.port) && isOpen(offer.back?.port))
			return inBar ? { offer } : { offer, ship: oneOf(HAILED) };
	}
	return null;
}

/**
 * The scene entry for a copy of a real object. It goes by the same ID, so that its market, faction,
 * tech and bar are the real one's too.
 */
export function copyOf(object: SystemObject, x: number, y: number): object {
	const added: AddedMark =
		object.kind === 'station'
			? { kind: 'station', stationClass: object.stationClass }
			: { kind: object.kind };
	const look =
		object.kind === 'planet'
			? planetLook(object)
			: object.kind === 'station'
				? stationLook(object)
				: phenomenonLook(object);
	return structuredClone({
		...objectProps(object),
		radius: ownRadius(object),
		x,
		y,
		look,
		...(object.kind === 'station' && object.defenses?.length && { defenses: object.defenses }),
		...(object.standing !== undefined && { standing: object.standing }),
		added
	});
}
