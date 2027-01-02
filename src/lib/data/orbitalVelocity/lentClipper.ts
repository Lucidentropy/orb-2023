import type {
	Mission,
	MissionPlace,
	PilotSave,
	SavedShip,
	StoryEventId
} from '$lib/types/orbitalVelocity';
import { PATHFINDER } from './farSide';
import { dealsWithGift } from './deals';
import { FISH_PRICES } from './fishBuyers';
import { formatCredits, GOOD_IDS, GOODS } from './goods';
import { cantCarry, shipNameOf, withStored } from './hangar';
import { portsWithin } from './missions';
import { flyTogether } from './hiredEscorts';
import { loadedWith, waited } from './questShip';
import { shiftStanding } from './record';
import { storeRemoved } from './spares';
import { findSystem } from './systems';
import { portNamed } from './tribute';

/** The story step that lends the Clipper, and the port it goes to. */
export const CLIPPER_RUN = 'clipper-run';
export const MUSTER_WHEEL = { system: 'muster', port: 'muster-station-1' };

/** What bringing the Clipper back pays, and what reporting its owner does. */
export const CLIPPER = { pay: 25_000, reward: 10_000, standing: 8 };

/** What a pilot did with the Clipper. They only get to pick once. */
export const CLIPPER_CHOICES = ['clipper-returned', 'clipper-kept', 'clipper-reported'] as const;
type ClipperChoice = (typeof CLIPPER_CHOICES)[number];

const DOV_TOLD = 'dov-told';

/** What can be in a pilot's `bits` besides the steps of the stories. */
export const STORY_MARKS: readonly string[] = [...CLIPPER_CHOICES, DOV_TOLD];

/** Who comes for a Clipper that wasn't brought back, and how many days later. A letter about it comes sooner. */
export const GRUDGE = { days: 10, letter: 3, squad: 'loner', name: 'Casimir Bolt' };

const HOME = { system: 'home', port: 'orb-station' };

/** The flight in the lent Clipper, while the pilot is on it. */
export const clipperRun = ({
	missions,
	quest
}: Pick<PilotSave, 'missions' | 'quest'>): Mission | null =>
	missions.find(({ id, story }) => story === CLIPPER_RUN && id === quest?.mission) ?? null;

export const hasChosen = ({ bits }: Pick<PilotSave, 'bits'>): boolean =>
	CLIPPER_CHOICES.some((choice) => bits.includes(choice));

/** Where a pilot's own ship goes if they keep the Clipper: where they left it, or the closest shipyard to there. */
function yardFor({ from }: Mission): MissionPlace {
	if (portNamed(from.port)?.shipyard) return from;
	const system = findSystem(from.system);
	const yard =
		system && portsWithin(system, null, 6).find(({ port }) => port.shipyard && !port.quiet);
	return yard ? { system: yard.system.id, port: yard.port.id } : HOME;
}

const nameOf = ({ port }: MissionPlace) => portNamed(port)?.name ?? port;

/** The words for the gaps in the question of what to do with the Clipper. */
export function choiceWords(save: PilotSave): Record<string, string> {
	const run = clipperRun(save);
	if (!run || !save.quest) return {};
	return {
		pay: formatCredits(run.pay),
		reward: formatCredits(CLIPPER.reward),
		port: nameOf(run.back ?? run.from),
		yard: nameOf(yardFor(run)),
		own: shipNameOf(save.quest.kept.ship)
	};
}

const withBits = ({ bits }: PilotSave, ...more: string[]): string[] => [
	...new Set([...bits, ...more])
];

/** A pilot's save once they've picked something to do with the Clipper, or the same one if it isn't theirs to pick. */
export function withClipperChoice(save: PilotSave, choice: ClipperChoice): PilotSave {
	const run = clipperRun(save);
	if (!run || hasChosen(save)) return save;
	if (choice === 'clipper-returned') return { ...save, bits: withBits(save, choice) };
	const bits = withBits(save, CLIPPER_RUN, choice);
	const missions = save.missions.filter((mission) => mission !== run);
	if (choice === 'clipper-kept') return keptClipper({ ...save, bits, missions }, yardFor(run));
	const { blue = 0 } = save.standing;
	return {
		...save,
		bits,
		missions,
		credits: save.credits + CLIPPER.reward,
		standing: shiftStanding({ ...save.standing, blue: Math.max(0, blue) }, 'blue', CLIPPER.standing)
	};
}

/**
 * A pilot's save once the ship they were lent is theirs. Their own goes to a yard, and everything and
 * everyone that waited with it comes along. Trade goods that don't fit are sold, and spares go into storage.
 */
function keptClipper(save: PilotSave, yard: MissionPlace): PilotSave {
	const { quest } = save;
	if (!quest) return save;
	const { ship: own, escorts, missions, day, ...haul } = quest.kept;
	const stored: SavedShip = { ...own };
	delete stored.fuel;
	const { save: next, left } = loadedWith(
		{
			...save,
			ship: { ...save.ship, notForSale: true },
			quest: null,
			hangar: withStored(save.hangar, stored, yard),
			escorts: flyTogether(escorts, save.escorts),
			missions: [...waited(missions, save.day - day), ...save.missions],
			deals: dealsWithGift(save.deals, save.ship),
			grudge: { since: save.day }
		},
		haul
	);
	const sold = GOOD_IDS.reduce(
		(sum, good) => sum + GOODS[good].base * (left.cargo[good] ?? 0),
		left.fish * FISH_PRICES.least
	);
	return storeRemoved(
		{ ...next, credits: next.credits + Math.round(sold) },
		left.spares,
		portNamed(yard.port)?.outfitter ? yard : HOME
	);
}

/** Tells a pilot that the Clipper is theirs, where their own ship went, and what became of anything that didn't fit. */
export function keptNote(before: PilotSave, after: PilotSave): string {
	const own = after.hangar.at(-1)!;
	const where = nameOf(own);
	const sold = after.credits - before.credits;
	return [
		`The ${shipNameOf(after.ship)} is yours now. Your ${shipNameOf(own.ship)} waits for you at ${where}.`,
		sold > 0 && `The cargo that didn’t fit was sold for ${formatCredits(sold)}.`,
		after.storage !== before.storage &&
			`The spare equipment that didn’t fit is in storage at ${portNamed(own.port)?.outfitter ? where : nameOf(HOME)}.`,
		cantCarry(after, after.ship) &&
			'Your missions take up more room than it has, so nothing else fits until you’ve finished one.'
	]
		.filter(Boolean)
		.join(' ');
}

const TALKS: Record<ClipperChoice, StoryEventId> = {
	'clipper-returned': 'dov-returned',
	'clipper-kept': 'dov-kept',
	'clipper-reported': 'dov-reported'
};

/** What the pilot who was lost has to say a day after it's all over, and the save once it's been said. Null until then. */
export function pathfinderTalk(save: PilotSave): { save: PilotSave; event: StoryEventId } | null {
	const { bits, crew, quest } = save;
	const choice = CLIPPER_CHOICES.find((one) => bits.includes(one));
	if (!choice || quest || bits.includes(DOV_TOLD)) return null;
	if (!bits.includes(CLIPPER_RUN) || !(PATHFINDER in crew.days)) return null;
	return { save: { ...save, bits: withBits(save, DOV_TOLD) }, event: TALKS[choice] };
}

/** Whether whoever was sent after the Clipper has caught up with the pilot. Nobody comes for one in a borrowed ship. */
export const isGrudgeDue = ({
	grudge,
	quest,
	day
}: Pick<PilotSave, 'grudge' | 'quest' | 'day'>): boolean =>
	!!grudge && !grudge.met && !quest && day >= grudge.since + GRUDGE.days;

export function readGrudge(value: unknown): PilotSave['grudge'] {
	if (typeof value !== 'object' || value === null) return null;
	const { since, met } = value as Record<string, unknown>;
	if (typeof since !== 'number' || !Number.isInteger(since) || since < 1) return null;
	return { since, ...(met === true ? { met } : {}) };
}
