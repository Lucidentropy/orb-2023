import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { PriceLevel, StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
import { EVENT_EFFECTS } from './conditions';
import { GOODS, marketOf } from './goods';
import { systemsNear } from './missions';
import { roamersAt } from './roamers';
import { eventsAt } from './systemEvents';

/** How far word travels to a bar, in jumps, and how many things people are talking about. */
const NEWS_REACH = 6;
const MOST_NEWS = 8;
/** The talk in a bar changes this often. */
const NEWS_MS = 10 * 60_000;

const TIPS: Record<Exclude<PriceLevel, 'medium'>, string[]> = {
	low: [
		'{good} is going cheap at {port}, over in {system}.',
		'If you’ve room in the hold, {port} in {system} is practically giving {good} away.'
	],
	high: [
		'{port} in {system} is paying well for {good} just now.',
		'Someone made a tidy sum hauling {good} to {port}, in {system}.'
	]
};

const fill = (text: string, words: Record<string, string>) =>
	text.replace(/\{(\w+)\}/g, (_, key: string) => words[key] ?? '');

/**
 * What people in a bar are talking about: events within a few jumps, where a well-known pilot was
 * last seen, and a price or two worth the trip. The same for everyone until the talk moves on.
 */
export function newsAt(system: StarSystem, port: SystemObject, now: number): string[] {
	const random = seededRandom(hashText(`news:${port.id}:${Math.floor(now / NEWS_MS)}`));
	const pick = <T>(list: T[]): T => list[Math.floor(random() * list.length)];
	const near = systemsNear(system, NEWS_REACH);
	const known = new Map(near.map(({ system }) => [system.id, system]));
	known.set(system.id, system);
	const news: string[] = [];
	for (const event of eventsAt(now)) {
		const where = known.get(event.system);
		if (where) news.push(fill(pick(EVENT_EFFECTS[event.kind].news), { system: where.name }));
	}
	for (const { roamer, system: at } of roamersAt(now))
		if (known.has(at.id) && random() < 0.5)
			news.push(`${roamer.pilot.name} was seen in ${at.name} not long ago.`);
	const places = near.filter(({ jumps }) => jumps <= 3);
	for (let tries = 0; tries < 4 && places.length; tries++) {
		const { system: other } = pick(places);
		const ports = other.objects.filter((object) => Object.keys(marketOf(object)).length);
		if (!ports.length) continue;
		const there = pick(ports);
		const deals = Object.entries(marketOf(there)).filter(([, level]) => level !== 'medium');
		if (!deals.length) continue;
		const [good, level] = pick(deals) as [keyof typeof GOODS, 'low' | 'high'];
		news.push(
			fill(pick(TIPS[level]), {
				good: GOODS[good].name.toLowerCase(),
				port: there.name,
				system: other.name
			}).replace(/^./, (first) => first.toUpperCase())
		);
	}
	return [...new Set(news)].slice(0, MOST_NEWS);
}

/** What's on the faces of the dice, from the one worth 1 to the one worth 6. */
export const DICE_FACES = ['Void', 'Moon', 'Comet', 'World', 'Sun', 'Orb'] as const;

/**
 * The dice game in the bar, after the gambling in EV Nova's spaceport bars: put up a stake and
 * throw three dice. With these numbers about 98.6% of all stakes comes back over time.
 */
export const GAMBLING = {
	stakes: [100, 500, 2500, 10_000],
	/** The score that wins, and the one that hands the stake back. */
	wins: 12,
	ties: 11,
	/** What comes back, as times the stake. */
	pays: { triple: 5, win: 2, tie: 1 },
	lost: [
		'Low roll. Your stake goes across the table.',
		'The dice don’t like you tonight.',
		'Someone laughs. It isn’t you.'
	],
	/** How long the server makes a pilot wait between two throws, in ms. */
	gapMs: 700
};

export const isStake = (value: unknown): value is number =>
	typeof value === 'number' && GAMBLING.stakes.includes(value);

type DiceThrow = [number, number, number];

export const scoreOf = (faces: DiceThrow): number => faces[0] + faces[1] + faces[2];

/** What three dice pay, as times the stake, and what the table makes of it. */
export function settleDice(faces: DiceThrow): { pays: number; text: string } {
	const { pays, wins, ties, lost } = GAMBLING;
	const score = scoreOf(faces);
	if (faces.every((face) => face === faces[0]))
		return { pays: pays.triple, text: 'Three of a kind. The table goes quiet, then very loud.' };
	if (score >= wins) return { pays: pays.win, text: 'High roll. They pay up, not gladly.' };
	if (score === ties) return { pays: pays.tie, text: 'A tie. You get your stake back and a look.' };
	return { pays: 0, text: lost[score % lost.length] };
}

/** One throw: the faces that came up, what comes back to the pilot, and what happened. */
export function throwDice(stake: number): { faces: DiceThrow; won: number; text: string } {
	const roll = () => 1 + Math.floor(Math.random() * DICE_FACES.length);
	const faces: DiceThrow = [roll(), roll(), roll()];
	const { pays, text } = settleDice(faces);
	return { faces, won: stake * pays, text };
}
