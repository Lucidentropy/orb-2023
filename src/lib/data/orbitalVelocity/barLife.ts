import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { PriceLevel, StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
import { EVENT_EFFECTS } from './conditions';
import { GOODS, marketOf } from './goods';
import { systemsNear } from './missions';
import { roamersAt } from './roamers';
import { eventsAt } from './systemEvents';

/** How far word travels to a bar, in jumps, and how many things people are talking about. */
const NEWS_REACH = 6;
const MOST_NEWS = 4;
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
	for (let tries = 0; tries < 2 && places.length; tries++) {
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
	return news.slice(0, MOST_NEWS);
}

/**
 * The dice game in the bar, after the gambling in EV Nova's spaceport bars: put up a stake, and
 * the house pays a little under even over time.
 */
export const GAMBLING = {
	stakes: [100, 500, 2500, 10_000],
	/** Chances and what each pays, as times the stake, from the top prize down. */
	odds: [
		{ chance: 0.04, pays: 5, text: 'Three sixes. The table goes quiet, then very loud.' },
		{ chance: 0.38, pays: 2, text: 'High roll. They pay up, not gladly.' },
		{ chance: 0.1, pays: 1, text: 'A tie. You get your stake back and a look.' }
	],
	lost: [
		'Low roll. Your stake goes across the table.',
		'The dice don’t like you tonight.',
		'Someone laughs. It isn’t you.'
	],
	/** Seconds the server makes a pilot wait between two throws. */
	gapMs: 700
};

export const isStake = (value: unknown): value is number =>
	typeof value === 'number' && GAMBLING.stakes.includes(value);

/** One throw: what comes back to the pilot, and what happened. */
export function throwDice(stake: number, roll = Math.random()): { won: number; text: string } {
	let left = roll;
	for (const { chance, pays, text } of GAMBLING.odds) {
		if ((left -= chance) < 0) return { won: stake * pays, text };
	}
	return { won: 0, text: GAMBLING.lost[Math.floor(Math.random() * GAMBLING.lost.length)] };
}
