import type {
	AchievementId,
	Deed,
	DeedId,
	HelmetId,
	MilestoneId,
	PilotSave,
	RecordId,
	RunId,
	ShipClassId
} from '$lib/types/orbitalVelocity';
import { CAPTAIN_CARD_IDS, cardsOf, SHARKS } from './arcadian';
import { CARD_GAME } from './arcadianCards';
import { isDissonant, LIVABLE } from './dissonant';
import { FAR_SIDE } from './farSide';
import { GOOD_IDS, GOODS } from './goods';
import { EARNED_HELMETS, HELMETS } from './helmets';
import { RATINGS } from './law';
import { isObject } from './lookTuning';
import { STANDING_LIMIT, STANDINGS } from './record';
import { isStartingShip, SHIPS } from './ships';
import { flyingOf, missionEscorts } from './hiredEscorts';
import { sizeClassOf } from './sizeClasses';
import { readStampDays, readStamps, withStamps } from './stamps';
import { surveyedPlanet } from './survey';
import { SYSTEMS } from './systems';

const ALLIED = STANDINGS.find(({ name }) => name === 'Allied')!.from;
const DEADLY = RATINGS.find(({ name }) => name === 'Deadly')!;
/** The helmet that comes with each. */
const PRIZES = new Map(EARNED_HELMETS.map((helmet) => [HELMETS[helmet].unlock, helmet]));
const given = (id: DeedId) => (PRIZES.has(id) ? { helmet: PRIZES.get(id) } : {});
/** How much of a language counts as speaking it, for the achievement. */
const FLUENT = 50;
/** What one load has to sell for, in credits. */
const BIG_SALE = 250_000;

export const MILESTONES = (
	[
		{
			id: 'destroy-ships',
			how: 'Destroy 25 ships',
			count: 25,
			by: { record: 'shipsDestroyed' }
		},
		{
			id: 'survey-planets',
			how: 'Survey 10 planets',
			count: 10,
			by: { record: 'planetsSurveyed' }
		},
		{
			id: 'plunder-ships',
			how: 'Plunder 5 boarded ships',
			count: 5,
			by: { record: 'shipsPlundered' }
		},
		{
			id: 'play-dice',
			how: 'Play 20 games in bars',
			count: 20,
			by: { record: 'gamesPlayed' }
		},
		{
			id: 'make-jumps',
			how: 'Make 100 jumps',
			count: 100,
			by: { record: 'jumps' }
		},
		{
			id: 'lose-ships',
			how: 'Have your ship destroyed 10 times',
			count: 10,
			by: { record: 'timesDestroyed' }
		},
		{
			id: 'break-rocks',
			how: 'Break 100 rocks',
			count: 100,
			by: { record: 'rocksBroken' }
		},
		{
			id: 'finish-missions',
			how: 'Finish 50 missions',
			count: 50,
			by: { record: 'missionsDone' }
		},
		{
			id: 'scoop-cargo',
			how: 'Pick up 100 tons in space',
			count: 100,
			by: { record: 'tonsScooped' }
		},
		{
			id: 'take-tribute',
			how: 'Make 3 stations pay you tribute',
			count: 3,
			by: { record: 'portsDominated' }
		},
		{
			id: 'fly-minutes',
			how: 'Fly for 1,200 minutes',
			count: 1200,
			by: { record: 'minutesPlayed' }
		},
		{
			id: 'get-fined',
			how: 'Get caught with contraband 5 times',
			count: 5,
			by: { record: 'timesFined' }
		},
		{
			id: 'disable-ships',
			how: 'Disable 50 ships',
			count: 50,
			by: { record: 'shipsDisabled' }
		},
		{
			id: 'sell-goods',
			how: 'Sell 1,000 tons of goods',
			count: 1000,
			by: { record: 'tonsSold' }
		},
		{ id: 'land', how: 'Land 200 times', count: 200, by: { record: 'landings' } },
		{
			id: 'capture-ships',
			how: 'Capture 5 ships',
			count: 5,
			by: { record: 'shipsCaptured' }
		},
		{
			id: 'hire-escorts',
			how: 'Hire 10 escorts',
			count: 10,
			by: { record: 'escortsHired' }
		},
		{
			id: 'standing-blue',
			how: 'Get your standing with Bastion Fleet Services as high as it goes',
			count: STANDING_LIMIT,
			by: { standing: 'blue' }
		},
		{
			id: 'standing-red',
			how: 'Get your standing with the Shoals Cooperative as high as it goes',
			count: STANDING_LIMIT,
			by: { standing: 'red' }
		},
		{
			id: 'standing-gold',
			how: 'Get your standing with Tally Mercantile as high as it goes',
			count: STANDING_LIMIT,
			by: { standing: 'gold' }
		},
		{
			id: 'standing-white',
			how: 'Get your standing with the Crown Registry as high as it goes',
			count: STANDING_LIMIT,
			by: { standing: 'white' }
		},
		{
			id: 'standing-pirates',
			how: 'Get your standing with the pirates as high as it goes',
			count: STANDING_LIMIT,
			by: { standing: 'pirates' }
		},
		{
			id: 'standing-green',
			how: 'Get your standing with Ostrander Life Sciences as high as it goes',
			count: STANDING_LIMIT,
			by: { standing: 'green' }
		},
		{
			id: 'standing-rose',
			how: 'Get your standing with Farcall Relay as high as it goes',
			count: STANDING_LIMIT,
			by: { standing: 'rose' }
		},
		{
			id: 'standing-teal',
			how: 'Get your standing with Strata Consolidated as high as it goes',
			count: STANDING_LIMIT,
			by: { standing: 'teal' }
		},
		{
			id: 'visit-systems',
			how: 'Visit 30 systems',
			count: 30,
			by: { state: ({ visited }) => visited.length }
		},
		{
			id: 'mission-pay',
			how: 'Earn 1,000,000 cr from missions',
			count: 1_000_000,
			by: { record: 'missionPay' }
		},
		{
			id: 'catch-fish',
			how: 'Catch 25 space fish',
			count: 25,
			by: { record: 'fishCaught' }
		},
		{
			id: 'rob-ships',
			how: 'Make 10 ships hand over their cargo',
			count: 10,
			by: { record: 'shipsRobbed' }
		},
		{
			id: 'combat-rating',
			how: `Get your combat rating to ${DEADLY.name}`,
			count: DEADLY.from,
			by: { record: 'killPoints' }
		},
		{
			id: 'win-cards',
			how: `Win 25 games of ${CARD_GAME}`,
			count: 25,
			by: { record: 'duelsWon' }
		}
	] satisfies (Omit<Deed, 'kind' | 'helmet'> & { id: MilestoneId })[]
).map((deed): Deed => ({ ...deed, ...given(deed.id), kind: 'milestone' }));

export const ACHIEVEMENTS = (
	[
		{
			id: 'days-alive',
			name: 'Still Here',
			how: 'Survive 20 days without losing your ship',
			count: 20,
			by: { run: 'days-alive' }
		},
		{
			id: 'pirates-in-a-row',
			name: 'Pirate Problem',
			how: 'Destroy 30 pirates without losing your ship',
			count: 30,
			by: { run: 'pirates-in-a-row' }
		},
		{
			id: 'never-dark',
			name: 'Lights On',
			how: 'Destroy 25 ships without your own losing power',
			count: 25,
			by: { run: 'never-dark' }
		},
		{
			id: 'giant-killer',
			name: 'Giant Killer',
			how: 'Destroy a capital ship while flying a small craft',
			count: 1,
			by: { run: 'giant-killer' }
		},
		{
			id: 'solo-tribute',
			name: 'You and Whose Army',
			how: 'Make a station pay you tribute with no escorts',
			count: 1,
			by: { run: 'solo-tribute' }
		},
		{
			id: 'on-time',
			name: 'No Excuses',
			how: 'Finish 25 missions in a row without failing one or giving one up',
			count: 25,
			by: { run: 'on-time' }
		},
		{
			id: 'no-harm',
			name: 'Nobody Got Hurt',
			how: 'Finish 30 missions without destroying or disabling a ship',
			count: 30,
			by: { run: 'no-harm' }
		},
		{
			id: 'no-stops',
			name: 'Not There Yet',
			how: 'Make 10 jumps in a row without landing',
			count: 10,
			by: { run: 'no-stops' }
		},
		{
			id: 'shuttle-pay',
			name: 'It Still Runs',
			how: 'Earn 100,000 cr from missions while flying one of the ships pilots start in',
			count: 100_000,
			by: { run: 'shuttle-pay' }
		},
		{
			id: 'escorts-home',
			name: 'Everyone Home',
			how: 'Fly with escorts for 20 days without losing one',
			count: 20,
			by: { run: 'escorts-home' }
		},
		{
			id: 'smuggler',
			name: 'Nothing to Declare',
			how: 'Sell 50 t of contraband without getting caught',
			count: 50,
			by: { run: 'smuggler' }
		},
		{
			id: 'big-sale',
			name: 'In Bulk',
			how: `Sell one load for ${BIG_SALE.toLocaleString('en-US')} cr`,
			count: 1,
			by: { run: 'big-sale' }
		},
		{
			id: 'hot-hand',
			name: 'Hot Hand',
			how: 'Win 5 dice games in a row',
			count: 5,
			by: { run: 'hot-hand' }
		},
		{
			id: 'polyglot',
			name: 'Small Talk',
			how: `Know ${FLUENT}% of 4 languages`,
			count: 4,
			by: {
				state: ({ languages }) => Object.values(languages).filter((skill) => skill >= FLUENT).length
			}
		},
		{
			id: 'both-sides',
			name: 'Friends Everywhere',
			how: 'Be Allied with Bastion Fleet Services and the pirates at the same time',
			count: ALLIED,
			by: { state: ({ standing }) => Math.min(standing.blue ?? 0, standing.pirates ?? 0) }
		},
		{
			id: 'card-streak',
			name: 'Undefeated',
			how: `Win 10 games of ${CARD_GAME} in a row`,
			count: 10,
			by: { run: 'card-streak' }
		},
		{
			id: 'card-sharks',
			name: 'Bigger Fish',
			how: 'Beat every card shark',
			count: SHARKS.length,
			by: { state: ({ cards }) => SHARKS.filter(({ id }) => cards.beaten[id]).length }
		},
		{
			id: 'captain-cards',
			name: 'All Hands on Deck',
			how: 'Find every captain’s card',
			count: CAPTAIN_CARD_IDS.length,
			by: {
				state: (pilot) => {
					const owned = cardsOf(pilot);
					return CAPTAIN_CARD_IDS.filter((id) => owned[id]).length;
				}
			}
		},
		{
			id: 'porch-light',
			name: 'Porch Light',
			how: 'Somebody left one on',
			count: 1,
			by: { run: 'porch-light' }
		}
	] satisfies (Omit<Deed, 'kind' | 'helmet'> & { id: AchievementId })[]
).map((deed): Deed => ({ ...deed, ...given(deed.id), kind: 'achievement' }));

export const DEEDS = Object.fromEntries(
	[...MILESTONES, ...ACHIEVEMENTS].map((deed) => [deed.id, deed])
) as Record<DeedId, Deed>;

const ALL_DEEDS = Object.values(DEEDS);

type Doer = Pick<
	PilotSave,
	'record' | 'standing' | 'languages' | 'visited' | 'helmets' | 'deeds' | 'runs' | 'cards' | 'crew'
>;

/** Whether a pilot has done something. A helmet they have says so too, however they came by it. */
export const isDone = ({ id, helmet }: Deed, { deeds, helmets }: Doer): boolean =>
	deeds.includes(id) || (!!helmet && helmets.includes(helmet));

function countOf({ by }: Deed, pilot: Doer): number {
	if ('state' in by) return by.state(pilot);
	if ('record' in by) return pilot.record[by.record] ?? 0;
	return ('run' in by ? pilot.runs[by.run] : pilot.standing[by.standing]) ?? 0;
}

/** How far along a pilot is, up to what it takes. */
export const progressOf = (deed: Deed, pilot: Doer): number =>
	isDone(deed, pilot)
		? deed.count
		: Math.max(0, Math.min(deed.count, Math.floor(countOf(deed, pilot))));

/** What a change to a pilot's save says about what they just did. */
interface Change {
	before: PilotSave;
	next: PilotSave;
	/** How much a count in their record went up. */
	grew: (id: RecordId) => number;
	days: number;
	/** The class of a ship they destroyed. */
	destroyed?: ShipClassId;
}

const ILLEGAL = GOOD_IDS.filter((id) => GOODS[id].illegal);
const illegalTons = ({ cargo }: PilotSave) =>
	ILLEGAL.reduce((sum, id) => sum + (cargo[id] ?? 0), 0);
const sizeOf = (shipClass: ShipClassId) => sizeClassOf(SHIPS[shipClass]).id;

/** How each of these goes up, and what starts it over. */
const RUNS: Record<
	RunId,
	{ adds: (change: Change) => number; ends?: (change: Change) => boolean }
> = {
	'days-alive': {
		adds: ({ days }) => days,
		ends: ({ grew }) => grew('timesDestroyed') > 0
	},
	'pirates-in-a-row': {
		adds: ({ grew }) => grew('piratesDestroyed'),
		ends: ({ grew }) => grew('timesDestroyed') > 0
	},
	'never-dark': {
		adds: ({ grew }) => grew('shipsDestroyed'),
		ends: ({ grew }) => grew('timesDisabled') + grew('timesDestroyed') > 0
	},
	'giant-killer': {
		adds: ({ next, destroyed }) =>
			destroyed &&
			['capital', 'supercapital'].includes(sizeOf(destroyed)) &&
			sizeOf(next.ship.shipClass) === 'small'
				? 1
				: 0
	},
	'solo-tribute': {
		adds: ({ next, grew }) =>
			flyingOf(next.escorts).length || missionEscorts(next.missions).length
				? 0
				: grew('portsDominated')
	},
	'on-time': {
		adds: ({ grew }) => grew('missionsDone'),
		ends: ({ before, next, grew }) =>
			before.missions.length - next.missions.length > grew('missionsDone')
	},
	'no-harm': {
		adds: ({ grew }) => grew('missionsDone'),
		ends: ({ grew }) => grew('shipsDestroyed') + grew('shipsDisabled') > 0
	},
	'no-stops': {
		adds: ({ grew }) => grew('jumps'),
		ends: ({ grew }) => grew('landings') > 0
	},
	'shuttle-pay': {
		adds: ({ next, grew }) => (isStartingShip(next.ship.shipClass) ? grew('missionPay') : 0)
	},
	'escorts-home': {
		adds: ({ before, days }) => (flyingOf(before.escorts).length ? days : 0),
		ends: ({ grew }) => grew('escortsLost') > 0
	},
	smuggler: {
		adds: ({ before, next, grew }) =>
			grew('tonsSold') ? Math.max(0, illegalTons(before) - illegalTons(next)) : 0,
		ends: ({ grew }) => grew('timesFined') > 0
	},
	'big-sale': { adds: ({ grew }) => (grew('tradeEarned') >= BIG_SALE ? 1 : 0) },
	'hot-hand': {
		adds: ({ grew }) => (grew('gambleWon') ? 1 : 0),
		ends: ({ grew }) => grew('gambleLost') > 0
	},
	'card-streak': {
		adds: ({ grew }) => grew('duelsWon'),
		ends: ({ grew }) => grew('duelsLost') > 0
	},
	'porch-light': { adds: ({ next }) => (next.system === LIVABLE ? 1 : 0) }
};

const RUN_IDS = Object.keys(RUNS) as RunId[];

function runsAfter(change: Change): PilotSave['runs'] {
	const { runs, deeds } = change.next;
	let after = runs;
	for (const id of RUN_IDS) {
		if (deeds.includes(id)) continue;
		const { adds, ends } = RUNS[id];
		const had = runs[id] ?? 0;
		const has = ends?.(change) ? 0 : had + adds(change);
		if (has !== had) after = { ...after, [id]: has };
	}
	return after;
}

const isSystem = (id: unknown) =>
	id === FAR_SIDE.system || SYSTEMS.some((system) => system.id === id);

/** Gives a pilot what they've done enough for, with the helmets that come with it. */
function withDone(save: PilotSave): PilotSave {
	const done = ALL_DEEDS.filter(
		(deed) => !save.deeds.includes(deed.id) && progressOf(deed, save) >= deed.count
	);
	if (!done.length) return save;
	const helmets = done.flatMap(({ helmet }): HelmetId[] => (helmet ? [helmet] : []));
	return {
		...save,
		deeds: [...save.deeds, ...done.map(({ id }) => id)],
		helmets: [...new Set([...save.helmets, ...helmets])]
	};
}

/** A pilot's save after a change to it, with what that adds to their milestones, achievements and stamps. */
export function withDeeds(before: PilotSave, next: PilotSave, destroyed?: ShipClassId): PilotSave {
	const grew = (id: RecordId) => Math.max(0, (next.record[id] ?? 0) - (before.record[id] ?? 0));
	const days = Math.max(0, next.day - before.day);
	const runs = runsAfter({ before, next, grew, days, destroyed });
	const { system } = next;
	const visited =
		next.visited.includes(system) || !isSystem(system) ? next.visited : [...next.visited, system];
	const same = runs === next.runs && visited === next.visited;
	return withDone(withStamps(same ? next : { ...next, runs, visited }));
}

/**
 * Reads what a saved pilot has done. Counts from before these existed go toward them, and so do the
 * systems they're known to have been to.
 */
export function readDeeds(value: Record<string, unknown>, save: PilotSave): PilotSave {
	const { deeds, runs, visited } = value;
	const been = [
		...(Array.isArray(visited) ? visited.filter(isSystem) : []),
		...(isDissonant(save.system) ? [] : [save.system]),
		save.lastPort.system,
		...SYSTEMS.filter(({ objects }) =>
			objects.some(({ id }) => save.surveys.includes(id) && surveyedPlanet(id))
		).map(({ id }) => id)
	];
	const read: PilotSave = {
		...save,
		deeds: Array.isArray(deeds)
			? ALL_DEEDS.flatMap(({ id }) => (deeds.includes(id) ? [id] : []))
			: [],
		runs: Object.fromEntries(
			RUN_IDS.flatMap((id) => {
				const count = isObject(runs) ? runs[id] : null;
				return typeof count === 'number' && Number.isFinite(count) && count > 0
					? [[id, Math.floor(count)]]
					: [];
			})
		),
		visited: [...new Set(been)]
	};
	read.stamps = readStamps(value.stamps, read);
	read.goldStamps = readStampDays(value.goldStamps);
	const helmets = ALL_DEEDS.flatMap(({ id, helmet }): HelmetId[] =>
		helmet && read.deeds.includes(id) ? [helmet] : []
	);
	return withDone({ ...read, helmets: [...new Set([...read.helmets, ...helmets])] });
}
