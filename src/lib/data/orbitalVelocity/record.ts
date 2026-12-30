import type {
	CombatRecord,
	FactionId,
	PilotRecord,
	PilotSave,
	RecordId,
	ShipClassId
} from '$lib/types/orbitalVelocity';
import { FACTIONS } from './factions';
import { ALLY_SHARE, ENEMY_SHARE, killPointsFor, RELATIONS } from './law';

/** Standing never goes past this either way. */
export const STANDING_LIMIT = 100;

/** What each standing is called, from the lowest it starts at. */
export const STANDINGS: { from: number; name: string }[] = [
	{ from: -STANDING_LIMIT, name: 'Hostile' },
	{ from: -50, name: 'Unfriendly' },
	{ from: -10, name: 'Neutral' },
	{ from: 10, name: 'Friendly' },
	{ from: 50, name: 'Allied' }
];

export const standingName = (level: number) =>
	STANDINGS.findLast(({ from }) => level >= from)?.name ?? STANDINGS[0].name;

/** The lifetime counts in the order the status window shows them, with what each is called. */
export const RECORD_GROUPS: { heading: string; counts: [RecordId, string][] }[] = [
	{
		heading: 'Combat',
		counts: [
			['shipsDestroyed', 'Ships destroyed'],
			['piratesDestroyed', 'Pirates among them'],
			['shipsDisabled', 'Ships disabled'],
			['shipsBoarded', 'Ships boarded'],
			['shipsCaptured', 'Ships captured'],
			['shipsPlundered', 'Ships plundered'],
			['shipsRobbed', 'Ships made to hand over cargo'],
			['portsDominated', 'Stations made to pay tribute'],
			['escortsLost', 'Escorts lost'],
			['rocksBroken', 'Rocks broken'],
			['timesDisabled', 'Times your ship lost power'],
			['timesDestroyed', 'Times your ship was destroyed'],
			['arenaScore', 'Best arena score'],
			['arenaWave', 'Most arena waves cleared']
		]
	},
	{
		heading: 'Travel',
		counts: [
			['jumps', 'Jumps'],
			['landings', 'Landings'],
			['minutesPlayed', 'Minutes flown']
		]
	},
	{
		heading: 'Exploration',
		counts: [
			['planetsSurveyed', 'Planets surveyed'],
			['surveyPay', 'Earned from survey data']
		]
	},
	{
		heading: 'Work',
		counts: [
			['missionsDone', 'Missions done'],
			['missionsFailed', 'Missions run out of time'],
			['missionPay', 'Earned from missions'],
			['tonsBought', 'Tons bought'],
			['tonsSold', 'Tons sold'],
			['tradeSpent', 'Spent on goods'],
			['tradeEarned', 'Earned from goods'],
			['tonsScooped', 'Tons picked up in space'],
			['fishCaught', 'Space fish caught'],
			['tonsJettisoned', 'Tons put out of the hold'],
			['plunderTaken', 'Taken from boarded ships'],
			['tributePaid', 'Tribute collected'],
			['salaryPaid', 'Pay from ranks'],
			['shipsBought', 'Ships bought'],
			['shipSpend', 'Spent on ships'],
			['outfitSpend', 'Spent on outfits'],
			['roundsBought', 'Rounds bought'],
			['ammoSpent', 'Spent on ammunition'],
			['fuelSpent', 'Spent on fuel'],
			['escortsHired', 'Escorts hired'],
			['escortPay', 'Spent on escorts']
		]
	},
	{
		heading: 'Trouble',
		counts: [
			['timesFined', 'Times caught with contraband'],
			['finesPaid', 'Paid in fines'],
			['bribesPaid', 'Paid in bribes'],
			['gamesPlayed', 'Games played in bars'],
			['gambleWon', 'Won at dice'],
			['gambleLost', 'Lost at dice'],
			['duelsWon', 'Card battles won'],
			['duelsLost', 'Card battles lost']
		]
	}
];

export const RECORD_IDS = RECORD_GROUPS.flatMap(({ counts }) => counts.map(([id]) => id));

/** Counts given in credits, which the status window shows as money. */
export const CREDIT_COUNTS = new Set<RecordId>([
	'missionPay',
	'surveyPay',
	'tradeSpent',
	'tradeEarned',
	'ammoSpent',
	'fuelSpent',
	'escortPay',
	'plunderTaken',
	'tributePaid',
	'salaryPaid',
	'shipSpend',
	'outfitSpend',
	'finesPaid',
	'bribesPaid',
	'gambleWon',
	'gambleLost'
]);

/** The counts of credits that went out rather than in. */
export const SPENT_COUNTS = new Set<RecordId>([
	'tradeSpent',
	'shipSpend',
	'outfitSpend',
	'ammoSpent',
	'fuelSpent',
	'escortPay',
	'finesPaid',
	'bribesPaid',
	'gambleLost'
]);

export const isCombatRecord = (value: unknown): value is CombatRecord =>
	typeof value === 'string' &&
	['destroyed', 'disabled', 'boarded', 'captured', 'rock', 'downed', 'lost'].includes(value);

/** Adds to a pilot's counts. */
export function counted(record: PilotRecord, add: PilotRecord): PilotRecord {
	const next = { ...record };
	for (const [id, amount] of Object.entries(add) as [RecordId, number][])
		if (amount) next[id] = Math.round((next[id] ?? 0) + amount);
	return next;
}

/**
 * How standing changes when a pilot does something to a faction's ship: disabling, capturing or
 * destroying one lowers it, by what that faction's law says. As in EV, its allies hold it against
 * the pilot too and its enemies like them the better for it, so destroying a pirate goes down
 * well with everyone else. A ship of no faction changes nothing.
 */
/** A pilot's standing after it moves by so much with one faction. */
export function shiftStanding(
	standing: PilotSave['standing'],
	faction: FactionId,
	by: number
): PilotSave['standing'] {
	const next = { ...standing };
	const level = Math.max(-STANDING_LIMIT, Math.min(STANDING_LIMIT, (next[faction] ?? 0) + by));
	if (level) next[faction] = level;
	else delete next[faction];
	return next;
}

export function standingAfter(
	standing: PilotSave['standing'],
	event: CombatRecord,
	faction: FactionId | null
): PilotSave['standing'] {
	if (!faction) return standing;
	const { penalties } = FACTIONS[faction].law;
	if (!Object.hasOwn(penalties, event)) return standing;
	return feltBy(standing, faction, penalties[event as keyof typeof penalties]);
}

/** A pilot's standing after one faction's view of them moves, with what its allies and enemies make of that. */
export function feltBy(
	standing: PilotSave['standing'],
	faction: FactionId,
	change: number
): PilotSave['standing'] {
	let next = shiftStanding(standing, faction, change);
	for (const ally of RELATIONS[faction].allies)
		next = shiftStanding(next, ally, change * ALLY_SHARE);
	for (const enemy of RELATIONS[faction].enemies)
		next = shiftStanding(next, enemy, -change * ENEMY_SHARE);
	return next;
}

/** What each fight report adds to the pilot's counts. A destroyed ship's class adds to their combat rating. */
export function recordOf(
	event: CombatRecord,
	faction: FactionId | null,
	shipClass?: ShipClassId
): PilotRecord {
	switch (event) {
		case 'destroyed':
			return {
				shipsDestroyed: 1,
				piratesDestroyed: faction === 'pirates' ? 1 : 0,
				killPoints: shipClass ? killPointsFor(shipClass) : 1
			};
		case 'disabled':
			return { shipsDisabled: 1 };
		case 'boarded':
			return { shipsBoarded: 1 };
		case 'captured':
			return { shipsCaptured: 1 };
		case 'rock':
			return { rocksBroken: 1 };
		case 'downed':
			return { timesDisabled: 1 };
		case 'lost':
			return { timesDestroyed: 1 };
	}
}
