import { FIRST_JOB } from '$lib/data/orbitalVelocity/intro';
import { landingRefused } from '$lib/data/orbitalVelocity/law';
import { barOffersAt, sceneAt, storyOffer } from '$lib/data/orbitalVelocity/missionEncounters';
import { cantTake, MISSIONS, pick, portAt, portsOf } from '$lib/data/orbitalVelocity/missions';
import { STORY_STEPS, type StoryStep } from '$lib/data/orbitalVelocity/missionStories';
import { projectOffersAt } from '$lib/data/orbitalVelocity/projectMissions';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
import { specialOffersAt } from '$lib/data/orbitalVelocity/specialMissions';
import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
import { MADE_MISSIONS, type MadeMission } from '$lib/data/orbitalVelocity/testerMissions';
import type {
	MissionOffer,
	MissionPlace,
	PilotSave,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { setImmediate } from 'node:timers/promises';
import { offersFrom } from './sandboxMissions';

/**
 * How many times the port a tester is at is looked through, and then ports elsewhere, and how many
 * missions their ship can't take are enough to stop at.
 */
const TRIES = { here: 30, away: 60, unfit: 40 };

interface Place {
	system: StarSystem;
	port: SystemObject;
}

const PORTS: Place[] = SYSTEMS.flatMap((system) =>
	portsOf(system).map((port) => ({ system, port }))
);

const MADE = MADE_MISSIONS.flatMap(({ missions }) => missions.map(({ id }) => id));
const isMade = (id: unknown): id is MadeMission => MADE.includes(id as MadeMission);

const STEPS_DONE = STORY_STEPS.map(({ id }) => id);

function made(
	what: MadeMission,
	{ system, port }: Place,
	time: number,
	{ ship }: PilotSave
): MissionOffer[] {
	const inBar = () => barOffersAt(system, port, time, { missions: [], bits: STEPS_DONE, ship });
	if (what === 'hunted') return inBar().filter(({ hunter }) => hunter);
	if (what === 'charter')
		return inBar().filter(({ kind, hunter }) => kind === 'passengers' && !hunter);
	if (what === 'strike') return inBar().filter(({ kind }) => kind === 'strike');
	if (what === 'expedition')
		return specialOffersAt(system, port, time).filter(({ kind }) => kind === 'escort');
	if (what === 'project') return projectOffersAt(system, port);
	return offersFrom(what, system, port, time).map(({ offer }) => offer);
}

/** Whether a pilot can land wherever a mission sends them. */
const isOpenTo = (save: PilotSave, { to, back }: MissionOffer) =>
	[to, back].every((place: MissionPlace | null) => {
		const at = portAt(place);
		return !at || !landingRefused(at.port, save);
	});

/**
 * A mission of a kind that suits a pilot's ship, from where they are if it can be, or why there's
 * none. Everyone else's game gets its turn between tries.
 */
async function makeUp(
	what: MadeMission,
	here: Place,
	save: PilotSave
): Promise<MissionOffer | string> {
	const own = sizeClassOf(SHIPS[save.ship.shipClass]).id;
	let why: string | null = null;
	let unfit = 0;
	for (let i = 0; i < TRIES.here + TRIES.away && unfit < TRIES.unfit; i++) {
		const at = i < TRIES.here ? here : pick(Math.random, PORTS);
		const offers = made(what, at, Math.random() * 1e13, save).filter((offer) =>
			isOpenTo(save, offer)
		);
		const fits = offers.filter((offer) => !cantTake(save, offer));
		const best = fits.filter(({ sizeClass }) => sizeClass === own);
		if (fits.length) return pick(Math.random, best.length ? best : fits);
		if (offers.length) why ??= cantTake(save, offers[0]);
		unfit += offers.length;
		await setImmediate();
	}
	return why ?? 'There’s no mission like that right now';
}

/** A step of a story, from where a pilot is or else the closest port that has it. */
async function tell(
	step: StoryStep,
	here: Place,
	save: PilotSave
): Promise<MissionOffer | null> {
	const { x, y } = here.system.map;
	const away = ({ system: { map } }: Place) => Math.hypot(map.x - x, map.y - y);
	let closed: MissionOffer | null = null;
	for (const { system, port } of [here, ...PORTS.toSorted((a, b) => away(a) - away(b))]) {
		const scene = sceneAt(
			Math.random,
			system,
			step.source === 'bar' ? port : null,
			MISSIONS.reach
		);
		const offer = storyOffer(step, scene);
		if (offer && isOpenTo(save, offer)) return offer;
		closed ??= offer;
		await setImmediate();
	}
	return closed;
}

/** Any mission in the game for a tester who asks for it in port, or why they can't have it. */
export async function testerMission(
	id: unknown,
	here: Place,
	save: PilotSave
): Promise<MissionOffer | string> {
	if (isMade(id)) return makeUp(id, here, save);
	const step = STORY_STEPS.find((step) => step.id === id);
	const offer = id === FIRST_JOB.id ? FIRST_JOB : step && (await tell(step, here, save));
	if (!offer) return 'There’s no mission like that right now';
	return cantTake(save, offer) ?? offer;
}
