import type {
	FactionId,
	GoodId,
	PilotSave,
	Planet,
	PrisonColony,
	PrisonEscapeId,
	PrisonJob,
	PrisonJobId,
	Sentence,
	StarSystem,
	StoryEventId,
	SystemObject
} from '$lib/types/orbitalVelocity';
import type { Random } from '$lib/orbitalVelocity/random';
import { FACTIONS } from './factions';
import { formatCredits } from './goods';
import { isObject } from './lookTuning';
import { contrabandFor, isHostileTo, portFaction } from './law';
import { isUnscannable } from './shipCareers';
import { placePlanet, PLANET_LOOKS } from './planets';
import { PRISON_PLACES } from './prisonPlaces';
import { counted, shiftStanding } from './record';
import { findSystem } from './systems';

export const PRISON = {
	/** How long a sentence is. These days only pass at the colony, by working. */
	days: 8,
	/** A port searches the hold of a pilot that whoever runs it likes this little. */
	wanted: -10,
	/** What buying off a day costs. */
	fine: 1500,
	/** How many favors it takes to sneak out. */
	favors: 5,
	/** What serving the time or paying does for standing with whoever locked the pilot up, up to 0, and what escaping does. */
	forgiven: 10,
	escape: -8,
	/** The share of a shift that has to have passed for the server, as messages don't arrive evenly. */
	slack: 0.9
};

/** Work at the colonies. Each takes at least a day off, so everyone gets out in the end. */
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
	},
	march: {
		name: 'March',
		about: 'Left, right, and then the other ones',
		busy: 'You march to the fence and back. The fence hasn’t moved. Someone checks, every time.',
		seconds: 16,
		days: 2,
		favors: 0
	},
	boots: {
		name: 'Polish boots',
		about: 'Everybody’s, and they come in pairs',
		busy: 'You can see your face in this one. It looks tired.',
		seconds: 14,
		days: 1,
		favors: 1
	},
	minutes: {
		name: 'Take the minutes',
		about: 'Everyone wants to be quoted right',
		busy: 'Item four is whether to have an item five. You write down who sighed.',
		seconds: 14,
		days: 1,
		favors: 1
	},
	coins: {
		name: 'Count coins',
		about: 'Nobody has used coins for a hundred years',
		busy: 'Forty thousand and six. Forty thousand and seven. Somebody coughs. One. Two.',
		seconds: 16,
		days: 2,
		favors: 0
	},
	receipts: {
		name: 'File receipts',
		about: 'Someone may thank you for losing one',
		busy: 'This one is a receipt for a box of receipts. You put it in the box.',
		seconds: 14,
		days: 1,
		favors: 1
	},
	weeds: {
		name: 'Pull weeds',
		about: 'They’re patented too, so count them',
		busy: 'You pull one up. The one next to it leans away.',
		seconds: 16,
		days: 2,
		favors: 0
	},
	tasting: {
		name: 'Try the new batch',
		about: 'The others would rather you did it',
		busy: 'It tastes of pear, and then of the color green. Someone writes that down.',
		seconds: 14,
		days: 1,
		favors: 1
	},
	calls: {
		name: 'Answer calls',
		about: 'All of them are important to somebody',
		busy: 'You put someone through to someone who puts them through to you.',
		seconds: 16,
		days: 2,
		favors: 0
	},
	dishes: {
		name: 'Wash the dishes',
		about: 'Each one is ninety meters across',
		busy: 'You’ve done the rim. From up here you can hear three wars and a cooking show.',
		seconds: 14,
		days: 1,
		favors: 1
	},
	drill: {
		name: 'Drill',
		about: 'There’s more underneath',
		busy: 'You drill down to the tunnel that the first shift drilled. They wave.',
		seconds: 16,
		days: 2,
		favors: 0
	},
	store: {
		name: 'Mind the company store',
		about: 'You could forget to write some of it down',
		busy: 'Someone buys a sandwich and will have it paid off by winter.',
		seconds: 14,
		days: 1,
		favors: 1
	},
	pile: {
		name: 'Move the pile',
		about: 'It has to be over there by tonight',
		busy: 'You move the pile over there. Tomorrow’s crew will be along to move it back.',
		seconds: 16,
		days: 2,
		favors: 0
	},
	fence: {
		name: 'Paint the fence',
		about: 'Both sides, and mind the middle',
		busy: 'You reach the end of the fence. The start of the fence needs painting.',
		seconds: 16,
		days: 2,
		favors: 0
	},
	hole: {
		name: 'Dig a hole',
		about: 'Nobody has said how deep',
		busy: 'You ask if it’s deep enough. Someone looks in, and says they’ll ask.',
		seconds: 16,
		days: 2,
		favors: 0
	},
	potatoes: {
		name: 'Peel potatoes',
		about: 'There’s a small one near the bottom',
		busy: 'You peel a potato. It’s mostly peel.',
		seconds: 9,
		days: 1,
		favors: 0
	},
	mop: {
		name: 'Mop the hall',
		about: 'It’s a long hall, and everyone uses it',
		busy: 'You mop up to the door. Someone comes in through the door.',
		seconds: 9,
		days: 1,
		favors: 0
	},
	buttons: {
		name: 'Sort buttons',
		about: 'By size, then by color, then by mood',
		busy: 'This one has three holes. You start a new pile.',
		seconds: 9,
		days: 1,
		favors: 0
	},
	books: {
		name: 'Push the book cart',
		about: 'There are four books, and a waiting list',
		busy: 'Someone gives back a mystery with the last page torn out. The next in line can’t wait.',
		seconds: 14,
		days: 1,
		favors: 1
	},
	haircuts: {
		name: 'Cut hair',
		about: 'One style, but people like to chat',
		busy: 'You hear who’s getting out, who isn’t, and who’s been saying what about the soup.',
		seconds: 14,
		days: 1,
		favors: 1
	},
	socks: {
		name: 'Darn socks',
		about: 'Someone’s always down to their last one',
		busy: 'You mend a sock. It has been mended before, by somebody who cared more.',
		seconds: 14,
		days: 1,
		favors: 1
	}
};

/** The jobs that any colony can have. The others belong to the colonies that list them. */
export const COMMON_JOBS: PrisonJobId[] = [
	'quarry',
	'pile',
	'fence',
	'hole',
	'laundry',
	'potatoes',
	'mop',
	'buttons',
	'kitchen',
	'books',
	'haircuts',
	'socks'
];

/** One job of each kind: hard, quick and helpful. */
const USUAL_JOBS: PrisonJobId[] = ['quarry', 'laundry', 'kitchen'];

const kindOf = (job: PrisonJobId) => {
	const { days, favors } = PRISON_JOBS[job];
	return favors ? 'helpful' : days > 1 ? 'hard' : 'quick';
};

/** The ways to sneak out, and the event that says how each went. */
export const PRISON_ESCAPES: Record<PrisonEscapeId, { name: string; event: StoryEventId }> = {
	laundry: { name: 'Leave in the laundry cart', event: 'escaped' },
	shuttle: { name: 'Leave on the maintenance shuttle', event: 'escaped-shuttle' },
	courier: { name: 'Leave with the mail courier', event: 'escaped-courier' },
	barge: { name: 'Leave on the garbage barge', event: 'escaped-barge' }
};

/** The events that end with the pilot at the colony. */
const ARRESTS: StoryEventId[] = ['arrested-crate', 'arrested-contraband'];

/** This one isn't on any map, and nobody flies there by themselves. */
const LONG_SUNDAY: Planet = placePlanet('long-sunday', {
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

/** Where whoever isn't in `COLONIES` sends people. */
const USUAL_COLONY: PrisonColony = {
	name: LONG_SUNDAY.name,
	description: LONG_SUNDAY.description ?? '',
	place: LONG_SUNDAY
};

/** The factions with a colony of their own. */
export const COLONIES: Partial<Record<FactionId, PrisonColony>> = {
	blue: {
		name: 'Fall In',
		description:
			'A Bastion camp in the deserts of Salusa Secundus. Everyone marches in the morning, and in the afternoon they march back to where they started.',
		place: PRISON_PLACES.blue,
		jobs: ['march', 'boots'],
		incident: 'prison-parade'
	},
	red: {
		name: 'Show of Hands',
		description:
			'The Cooperative’s colony on Cursa III. The people locked up here vote on everything, including who gets the good blanket. The meetings are long, and so are the sentences.',
		place: PRISON_PLACES.red,
		jobs: ['minutes'],
		incident: 'prison-vote'
	},
	gold: {
		name: 'Petty Cash',
		description:
			'A counting house in the ice of Fomalhaut I, with bars on the inside of the windows. Tally has you down as a loss, and would like to see you add up.',
		place: PRISON_PLACES.gold,
		jobs: ['coins', 'receipts'],
		incident: 'prison-coin'
	},
	green: {
		name: 'Cold Frame',
		description:
			'Glass domes on Porrima II, warm and damp and full of plants nobody will name. Your contract says you agreed to all of this. It’s a very long contract.',
		place: PRISON_PLACES.green,
		jobs: ['weeds', 'tasting'],
		incident: 'prison-plant'
	},
	rose: {
		name: 'On Hold',
		description:
			'A relay station at the bottom of a crater on Vega II. The same eleven seconds of music play in every hall. Farcall says someone will be with you shortly.',
		place: PRISON_PLACES.rose,
		jobs: ['calls', 'dishes'],
		incident: 'prison-caller'
	},
	teal: {
		name: 'Second Shift',
		description:
			'A mine under Canopus I. The first shift digs the hole, and the second shift digs it deeper. Strata lends you the shovel, and there’s a form for giving it back.',
		place: PRISON_PLACES.teal,
		jobs: ['drill', 'store'],
		incident: 'prison-meter'
	}
};

export const colonyOf = ({ faction }: Pick<Sentence, 'faction'>): PrisonColony =>
	(faction && COLONIES[faction]) || USUAL_COLONY;

/** The planet a colony is on, and the system it's in if it's on the map. */
export function groundsOf({ place }: PrisonColony): {
	planet: Planet;
	system: StarSystem | null;
} {
	if ('kind' in place) return { planet: place, system: null };
	const system = findSystem(place.system);
	const planet = system?.objects.find(({ id }) => id === place.object);
	return planet?.kind === 'planet' ? { planet, system } : { planet: LONG_SUNDAY, system: null };
}

/** Whether a pilot is locked up, or about to be once they've read why. */
export const isHeld = ({ sentence, events }: Pick<PilotSave, 'sentence' | 'events'>): boolean =>
	!!sentence || events.some(({ id }) => ARRESTS.includes(id));

/**
 * What a port finds in the hold of a pilot who lands there, if it looks. One who's hostile can only
 * have paid to land, and that includes nobody looking.
 */
export function caughtWith(
	save: Pick<
		PilotSave,
		'cargo' | 'ship' | 'spares' | 'missions' | 'quest' | 'dominated' | 'standing'
	>,
	port: SystemObject
): GoodId[] {
	const faction = portFaction(port);
	if (!faction || faction === 'pirates' || save.quest || save.dominated.includes(port.id))
		return [];
	if (isUnscannable(save.ship.shipClass)) return [];
	const { standing } = save;
	if ((standing[faction] ?? 0) > PRISON.wanted || isHostileTo(standing, faction)) return [];
	return contrabandFor(save, faction).goods.map(([good]) => good);
}

const drawn = <T>(from: T[], random: Random): T => from[Math.floor(random() * from.length)];

/** The jobs on offer for one stay: one of each kind, from the common ones and the colony's own. */
function drawJobs(faction: Sentence['faction'], random: Random): PrisonJobId[] {
	const all = [...COMMON_JOBS, ...(colonyOf({ faction }).jobs ?? [])];
	return USUAL_JOBS.map((usual) =>
		drawn(
			all.filter((job) => kindOf(job) === kindOf(usual)),
			random
		)
	);
}

/** A pilot's save once they're at a colony. Their ship and everything in it stays where they landed. */
export function lockUp(save: PilotSave, random: Random = Math.random): PilotSave {
	const port = findSystem(save.system)?.objects.find(({ id }) => id === save.landed);
	if (!port || save.quest || save.sentence) return save;
	const { days } = PRISON;
	const faction = portFaction(port);
	const jobs = drawJobs(faction, random);
	const escape = drawn(Object.keys(PRISON_ESCAPES) as PrisonEscapeId[], random);
	return {
		...save,
		sentence: { faction, days, of: days, favors: 0, shifts: 0, jobs, escape }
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

/** A pilot's save once they've sneaked out, or why they can't. */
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

/** A stay's jobs as they were drawn, or the usual ones if they aren't one of each kind. */
const readJobs = (value: unknown): PrisonJobId[] =>
	Array.isArray(value) &&
	value.length === USUAL_JOBS.length &&
	value.every((job, at) => isPrisonJob(job) && kindOf(job) === kindOf(USUAL_JOBS[at]))
		? value
		: USUAL_JOBS;

const isEscape = (value: unknown): value is PrisonEscapeId =>
	typeof value === 'string' && Object.hasOwn(PRISON_ESCAPES, value);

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
		shifts: whole(value.shifts, 0, 9999),
		jobs: readJobs(value.jobs),
		escape: isEscape(value.escape) ? value.escape : 'laundry'
	};
}
