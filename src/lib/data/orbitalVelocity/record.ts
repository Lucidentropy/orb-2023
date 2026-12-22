import type {
	CombatRecord,
	FactionId,
	PilotRecord,
	PilotSave,
	RecordId
} from '$lib/types/orbitalVelocity';
import { FACTIONS } from './factions';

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
			['escortsLost', 'Escorts lost'],
			['rocksBroken', 'Rocks broken'],
			['timesDisabled', 'Times your ship lost power'],
			['timesDestroyed', 'Times your ship was destroyed']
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
			['roundsBought', 'Rounds bought'],
			['ammoSpent', 'Spent on ammunition'],
			['escortsHired', 'Escorts hired'],
			['escortPay', 'Spent on escorts']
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
	'escortPay'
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
 * destroying one lowers it, and destroying a pirate raises it with everyone else. A ship of no faction changes
 * nothing.
 */
export const STANDING_CHANGES: Partial<Record<CombatRecord, number>> = {
	disabled: -5,
	destroyed: -10,
	boarded: -3,
	captured: -8
};
const PIRATE_BOUNTY = 2;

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
	const change = STANDING_CHANGES[event];
	if (!faction || !change) return standing;
	let next = shiftStanding(standing, faction, change);
	if (faction === 'pirates' && event === 'destroyed')
		for (const id of Object.keys(FACTIONS) as FactionId[])
			if (id !== 'pirates') next = shiftStanding(next, id, PIRATE_BOUNTY);
	return next;
}

/** What each fight report adds to the pilot's counts. */
export function recordOf(event: CombatRecord, faction: FactionId | null): PilotRecord {
	switch (event) {
		case 'destroyed':
			return { shipsDestroyed: 1, piratesDestroyed: faction === 'pirates' ? 1 : 0 };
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
