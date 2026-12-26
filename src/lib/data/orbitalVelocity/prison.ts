import type {
	FactionId,
	GoodId,
	PilotSave,
	Planet,
	PrisonJob,
	PrisonJobId,
	Sentence,
	StoryEventId,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { FACTIONS } from './factions';
import { formatCredits } from './goods';
import { isObject } from './lookTuning';
import { contrabandFor, isHostileTo, portFaction } from './law';
import { placePlanet, PLANET_LOOKS } from './planets';
import { counted, shiftStanding } from './record';
import { findSystem } from './systems';

export const PRISON = {
	/** How long a sentence is. These days only pass at the colony, by working. */
	days: 8,
	/** A port searches the hold of a pilot that whoever runs it likes this little. */
	wanted: -10,
	/** What buying off a day costs. */
	fine: 1500,
	/** How many favors it takes to leave in the laundry cart. */
	favors: 5,
	/** What serving the time or paying does for standing with whoever locked the pilot up, up to 0, and what escaping does. */
	forgiven: 10,
	escape: -8,
	/** The share of a shift that has to have passed for the server, as messages don't arrive evenly. */
	slack: 0.9
};

/** Work at the colony. Each takes at least a day off, so everyone gets out in the end. */
export const PRISON_JOBS: Record<PrisonJobId, PrisonJob> = {
	quarry: {
		name: 'Break rocks',
		about: 'The rocks have done nothing wrong either',
		busy: 'You turn big rocks into small rocks. Someone further down the line is gluing them back together.',
		seconds: 16,
		days: 2,
		favors: 0
	},
	laundry: {
		name: 'Fold laundry',
		about: 'Four hundred orange jumpsuits, one size',
		busy: 'You fold a jumpsuit. There’s another one under it.',
		seconds: 9,
		days: 1,
		favors: 0
	},
	kitchen: {
		name: 'Serve lunch',
		about: 'Whoever gets seconds remembers it',
		busy: 'It’s gray, and it’s Tuesday, so it must be the fish.',
		seconds: 14,
		days: 1,
		favors: 1
	}
};

/** The events that end with the pilot at the colony. */
const ARRESTS: StoryEventId[] = ['arrested-crate', 'arrested-contraband'];

/** The colony isn't on any map, and nobody flies there by themselves. */
export const COLONY: Planet = placePlanet('long-sunday', {
	name: 'Long Sunday',
	description:
		'A rock with a fence around it. The fence is mostly for show, since there’s nothing outside it to breathe. Your ship is still where you were arrested, and nobody will say how far away that is.',
	shipyard: false,
	landable: true,
	x: 5200,
	y: 1800,
	radius: 90,
	spin: 0.01,
	axis: [0.2, 0.9, 0.38],
	look: {
		...PLANET_LOOKS.crateredRock,
		cities: { seed: 12, cover: 0.15, scale: 1, buildings: 0.4, lights: 1, color: [1, 0.72, 0.4] }
	}
});

/** Whether a pilot is locked up, or about to be once they've read why. */
export const isHeld = ({ sentence, events }: Pick<PilotSave, 'sentence' | 'events'>): boolean =>
	!!sentence || events.some(({ id }) => ARRESTS.includes(id));

/**
 * What a port finds in the hold of a pilot who lands there, if it looks. One who's hostile can only
 * have paid to land, and that includes nobody looking.
 */
export function caughtWith(save: PilotSave, port: SystemObject): GoodId[] {
	const faction = portFaction(port);
	if (!faction || faction === 'pirates' || save.quest || save.dominated.includes(port.id))
		return [];
	const { standing } = save;
	if ((standing[faction] ?? 0) > PRISON.wanted || isHostileTo(standing, faction)) return [];
	return contrabandFor(save, faction).goods.map(([good]) => good);
}

/** A pilot's save once they're at the colony. Their ship and everything in it stays where they landed. */
export function lockUp(save: PilotSave): PilotSave {
	const port = findSystem(save.system)?.objects.find(({ id }) => id === save.landed);
	if (!port || save.quest || save.sentence) return save;
	const { days } = PRISON;
	return {
		...save,
		sentence: { faction: portFaction(port), days, of: days, favors: 0, shifts: 0 }
	};
}

const thoughtOf = (save: PilotSave, faction: Sentence['faction'], change: number) => {
	if (!faction) return save.standing;
	const level = save.standing[faction] ?? 0;
	const by = change > 0 ? Math.max(0, Math.min(change, -level)) : change;
	return shiftStanding(save.standing, faction, by);
};

/** A pilot's save with days off their sentence. They're free when none are left. */
export function daysOff(save: PilotSave, days: number): PilotSave {
	const { sentence } = save;
	if (!sentence) return save;
	const left = sentence.days - days;
	return left > 0
		? { ...save, sentence: { ...sentence, days: left } }
		: { ...save, sentence: null, standing: thoughtOf(save, sentence.faction, PRISON.forgiven) };
}

export const withFavors = (save: PilotSave, favors: number): PilotSave =>
	save.sentence
		? { ...save, sentence: { ...save.sentence, favors: save.sentence.favors + favors } }
		: save;

export function shiftWorked(save: PilotSave, job: PrisonJobId): PilotSave {
	const { sentence } = save;
	if (!sentence) return save;
	const { days, favors } = PRISON_JOBS[job];
	const worked = { ...save, sentence: { ...sentence, shifts: sentence.shifts + 1 } };
	return daysOff(withFavors(worked, favors), days);
}

export const fineLeft = ({ days }: Sentence): number => days * PRISON.fine;

/** A pilot's save once they've paid for the days they have left, or why they can't. */
export function finePaid(save: PilotSave): PilotSave | string {
	const { sentence, credits } = save;
	if (!sentence) return save;
	const fine = fineLeft(sentence);
	if (fine > credits) return `Costs ${formatCredits(fine)}, and you have ${formatCredits(credits)}`;
	const record = counted(save.record, { finesPaid: fine });
	return daysOff({ ...save, credits: credits - fine, record }, sentence.days);
}

/** A pilot's save once they've left with the laundry, or why they can't. */
export function escaped(save: PilotSave): PilotSave | string {
	const { sentence } = save;
	if (!sentence) return save;
	const short = PRISON.favors - sentence.favors;
	if (short > 0) return `You need ${short} more ${short === 1 ? 'favor' : 'favors'} for that`;
	const standing = thoughtOf(save, sentence.faction, PRISON.escape);
	return { ...save, sentence: null, standing };
}

export const isPrisonJob = (value: unknown): value is PrisonJobId =>
	typeof value === 'string' && Object.hasOwn(PRISON_JOBS, value);

export function readSentence(value: unknown): Sentence | null {
	if (!isObject(value)) return null;
	const whole = (count: unknown, least: number, most: number) =>
		typeof count === 'number' && Number.isInteger(count)
			? Math.max(least, Math.min(most, count))
			: least;
	const of = whole(value.of, 1, PRISON.days);
	return {
		faction:
			typeof value.faction === 'string' && Object.hasOwn(FACTIONS, value.faction)
				? (value.faction as FactionId)
				: null,
		of,
		days: whole(value.days, 1, of),
		favors: whole(value.favors, 0, 99),
		shifts: whole(value.shifts, 0, 9999)
	};
}
