import { rollDice, type DieFrame } from '$lib/orbitalVelocity/diceRoll';
import { hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';

export type DiceThrow = [number, number, number];

/** What's on the dice: six symbols on each of the three, so no two sides are the same. */
export const SYMBOLS = [
	'Void',
	'Lesser Moon',
	'Seated Comet',
	'World, Probably',
	'Sun (Tuesday)',
	'Orb',
	'Grobe',
	'Not Moon',
	'The Cousin',
	'Ladder',
	'Wet Star',
	'Eleven',
	'Other Grobe',
	'Hinge',
	'Soup',
	'Vrill',
	'Left',
	'Regret'
];

const SIDES = 6;

/** The symbols of a throw. Each die has its own six. */
export const symbolsOf = (faces: DiceThrow): number[] =>
	faces.map((face, die) => die * SIDES + face - 1);

/** The symbols the dice lie on. Opposite faces add up to 7. */
const undersideOf = (faces: DiceThrow): number[] =>
	faces.map((face, die) => die * SIDES + SIDES - face);

/**
 * The dice game in the bar, after the gambling in EV Nova's spaceport bars. The house calls a
 * number and the throws that come closest to it win, so the rules can be as odd as they like:
 * however the dice land, this many of the 216 throws win, and 98.6% of all stakes comes back over
 * time.
 */
export const GAMBLING = {
	stakes: [100, 500, 2500, 10_000],
	/** How many throws pay what, as times the stake, from the closest down. */
	prizes: [
		{
			throws: 6,
			pays: 5,
			text: 'That’s it exactly, near enough. The table goes quiet, then very loud.'
		},
		{ throws: 78, pays: 2, text: 'Close, apparently. They pay up, not gladly.' },
		{ throws: 27, pays: 1, text: 'As near as it is far. You get your stake back and a look.' }
	],
	lost: [
		'Not close, they tell you. Your stake goes across the table.',
		'Everyone nods as if that was obvious. You’ve lost.',
		'Someone laughs. It isn’t you.',
		'A clause is pointed at. You’ve lost, and you’re told it was the clause.',
		'They ask if you’ve played before. Your stake is already gone.'
	],
	/** How long the server makes a pilot wait between two throws, in ms. */
	gapMs: 700
};

export const isStake = (value: unknown): value is number =>
	typeof value === 'number' && GAMBLING.stakes.includes(value);

/** A table is only a number, which all of its rules follow from. */
export const isTable = (value: unknown): value is number =>
	Number.isSafeInteger(value) && (value as number) >= 0;

export const newTable = (): number => Math.floor(Math.random() * 2 ** 31);

/** How far apart the dice are when they count as huddled or scattered, in dice. */
const HUDDLED = 2;
const SCATTERED = 3;

/** How the dice lie, which the rules go by. Dice are 0 to 2 throughout. */
export interface Landing {
	/** The dice from left to right. The last one leads. */
	order: number[];
	/** Whether each die is turned well away from the edges of the page. */
	crooked: boolean[];
	/** The two that are closest together. */
	closest: [number, number];
	/** The distance between the two furthest apart. */
	spread: number;
}

const PAIRS: [number, number][] = [
	[0, 1],
	[0, 2],
	[1, 2]
];

export function landingOf(dice: DieFrame[]): Landing {
	const pairs = PAIRS.map((pair) => {
		const [a, b] = pair.map((die) => dice[die].at);
		return { pair, apart: Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) };
	}).sort((a, b) => a.apart - b.apart);
	return {
		order: [0, 1, 2].sort((a, b) => dice[a].at[0] - dice[b].at[0]),
		crooked: dice.map(({ turn }) => {
			const flat = turn.reduce((best, way) => (Math.abs(way[2]) < Math.abs(best[2]) ? way : best));
			return Math.min(Math.abs(flat[0]), Math.abs(flat[1])) > Math.sin(Math.PI / 8);
		}),
		closest: pairs[0].pair,
		spread: pairs[2].apart
	};
}

interface Sheet extends Landing {
	symbols: number[];
	under: number[];
	/** What each symbol is said to be at this table, such as wet or married. */
	kinds: string[];
	underKinds: string[];
	worth: number[];
	/** What the symbols underneath are worth, before any rules. */
	underWorth: number[];
	total: number;
}

interface Rule {
	text: string;
	/** Depends on how the dice lie or on earlier rules, so there are no odds to give for it. */
	lies?: boolean;
	/** Changes the sheet, and says so for the reckoning. Says nothing when it doesn't come up. */
	apply: (sheet: Sheet) => string | null;
}

/** What a table draws the words and numbers in its rules from. */
interface Draw {
	/** The three kinds of symbol it has, in any order. */
	kinds: string[];
	kind: () => string;
	/** One of the symbols on these dice, all three if left out. */
	symbol: (dice?: number[]) => number;
	number: (from: number, to: number) => number;
	pick: <T>(list: T[]) => T;
}

const KINDS = ['wet', 'dry', 'loud', 'married', 'northern', 'recent', 'shy', 'formal', 'edible'];
/** What the dice are called, by their place from left to right. */
const PLACES = ['straggler', 'middle die', 'leader'];

const capital = (text: string) => text.replace(/^./, (first) => first.toUpperCase());
const found = (list: string[], wanted: string) =>
	list.flatMap((kind, die) => (kind === wanted ? [die] : []));
const nameOf = ({ symbols }: Sheet, die: number) => SYMBOLS[symbols[die]];

/** Rules about how the dice came to lie. */
const LANDING_RULES: ((draw: Draw) => Rule)[] = [
	({ pick }) => {
		const place = pick([0, 2]);
		return {
			lies: true,
			text: `The ${PLACES[place]} counts double, for ${place ? 'going first' : 'its patience'}.`,
			apply(sheet) {
				const die = sheet.order[place];
				sheet.worth[die] *= 2;
				return `${nameOf(sheet, die)} is the ${PLACES[place]}. Double.`;
			}
		};
	},
	({ number }) => {
		const less = number(1, 4);
		return {
			lies: true,
			text: `A crooked die is worth ${less} less. Crooked is more than 22½ degrees off the edge of this page.`,
			apply({ crooked, worth }) {
				const many = crooked.filter(Boolean).length;
				if (!many) return null;
				crooked.forEach((is, die) => (worth[die] -= is ? less : 0));
				return `${many} crooked, ${less} off${many > 1 ? ' each' : ''}.`;
			}
		};
	},
	({ number }) => {
		const more = number(2, 6);
		return {
			lies: true,
			text: `If all three land within two dice of each other, that is a huddle, and its highest symbol gets ${more} for warmth.`,
			apply(sheet) {
				if (sheet.spread > HUDDLED) return null;
				const high = sheet.worth.indexOf(Math.max(...sheet.worth));
				sheet.worth[high] += more;
				return `A huddle. ${more} to ${nameOf(sheet, high)}, for warmth.`;
			}
		};
	},
	({ number }) => {
		const less = number(2, 6);
		return {
			lies: true,
			text: `If any two dice are over three dice apart, the throw is scattered, and the straggler pays ${less} for the distance.`,
			apply(sheet) {
				if (sheet.spread <= SCATTERED) return null;
				sheet.worth[sheet.order[0]] -= less;
				return `Scattered. ${nameOf(sheet, sheet.order[0])} pays ${less}.`;
			}
		};
	},
	() => ({
		lies: true,
		text: 'The two dice closest together settle on the lower of their two symbols.',
		apply(sheet) {
			const [a, b] = sheet.closest;
			sheet.worth[a] = sheet.worth[b] = Math.min(sheet.worth[a], sheet.worth[b]);
			return `${nameOf(sheet, a)} and ${nameOf(sheet, b)} are closest, and settle on ${count(sheet.worth[a])}.`;
		}
	}),
	({ pick }) => {
		const place = pick([0, 1, 2]);
		return {
			lies: true,
			text: `The ${PLACES[place]} counts as the symbol underneath it, since that is the one doing the work.`,
			apply(sheet) {
				const die = sheet.order[place];
				sheet.worth[die] = sheet.underWorth[die];
				return `Under the ${PLACES[place]} is ${SYMBOLS[sheet.under[die]]}, so ${count(sheet.worth[die])}.`;
			}
		};
	},
	({ kind }) => {
		const leading = kind();
		return {
			lies: true,
			text: `If the leader is ${leading}, the straggler doesn’t count. It should have kept up.`,
			apply(sheet) {
				if (sheet.kinds[sheet.order[2]] !== leading) return null;
				sheet.worth[sheet.order[0]] = 0;
				return `The leader is ${leading}. Nothing for ${nameOf(sheet, sheet.order[0])}.`;
			}
		};
	},
	({ number }) => {
		const more = number(3, 7);
		return {
			lies: true,
			text: `If the middle die is the only straight one, or the only crooked one, it gets ${more} for character.`,
			apply(sheet) {
				const middle = sheet.order[1];
				const same = sheet.crooked.filter((is) => is === sheet.crooked[middle]).length;
				if (same > 1) return null;
				sheet.worth[middle] += more;
				return `${nameOf(sheet, middle)} shows character. ${more} for that.`;
			}
		};
	}
];

/** Rules about which symbols came up. */
const SYMBOL_RULES: ((draw: Draw) => Rule)[] = [
	({ kinds: [kind] }) => ({
		text: `One ${kind} symbol counts double. Two or more cancel out and count once.`,
		apply(sheet) {
			const which = found(sheet.kinds, kind);
			if (which.length !== 1) return null;
			sheet.worth[which[0]] *= 2;
			return `Only ${nameOf(sheet, which[0])} is ${kind}. Double.`;
		}
	}),
	({ kinds: [, kind] }) => ({
		text: `${capital(kind)} symbols are worth half.`,
		apply({ kinds, worth }) {
			const which = found(kinds, kind);
			for (const die of which) worth[die] /= 2;
			return which.length ? `${which.length} ${kind}, at half.` : null;
		}
	}),
	({ kinds: [, , kind] }) => ({
		text: `${capital(kind)} symbols count against you.`,
		apply({ kinds, worth }) {
			const which = found(kinds, kind);
			for (const die of which) worth[die] *= -1;
			return which.length ? `${which.length} ${kind}, against you.` : null;
		}
	}),
	({ symbol }) => {
		const eater = symbol();
		return {
			lies: true,
			text: `${SYMBOLS[eater]} eats the symbol to its left. With nothing to its left, it goes hungry and is worth nothing itself.`,
			apply(sheet) {
				const die = sheet.symbols.indexOf(eater);
				if (die < 0) return null;
				const place = sheet.order.indexOf(die);
				const eaten = place ? sheet.order[place - 1] : die;
				sheet.worth[eaten] = 0;
				return place
					? `${SYMBOLS[eater]} has eaten ${nameOf(sheet, eaten)}.`
					: `${SYMBOLS[eater]} has gone hungry.`;
			}
		};
	},
	({ symbol }) => {
		const [one, other] = [symbol([0]), symbol([1, 2])];
		return {
			text: `${SYMBOLS[one]} and ${SYMBOLS[other]} are not on speaking terms. If both come up, neither counts.`,
			apply({ symbols, worth }) {
				const both = [symbols.indexOf(one), symbols.indexOf(other)];
				if (both.includes(-1)) return null;
				for (const die of both) worth[die] = 0;
				return `${SYMBOLS[one]} and ${SYMBOLS[other]}. Neither counts.`;
			}
		};
	},
	({ symbol, number }) => {
		const [hidden, more] = [symbol(), number(3, 9)];
		return {
			text: `${SYMBOLS[hidden]} is worth ${more} when it lands face down, on top of whatever is on top of it.`,
			apply({ under, worth }) {
				const die = under.indexOf(hidden);
				if (die < 0) return null;
				worth[die] += more;
				return `${SYMBOLS[hidden]} is face down. ${more} for that.`;
			}
		};
	},
	({ pick }) => {
		const lowest = pick([true, false]);
		return {
			lies: true,
			text: lowest
				? 'The lowest symbol counts the same as the highest.'
				: 'The highest symbol counts the same as the lowest.',
			apply(sheet) {
				const [low, high] = [Math.min(...sheet.worth), Math.max(...sheet.worth)];
				if (low === high) return null;
				const die = sheet.worth.indexOf(lowest ? low : high);
				sheet.worth[die] = lowest ? high : low;
				return `${nameOf(sheet, die)} is ${lowest ? 'lowest' : 'highest'}, so ${count(sheet.worth[die])}.`;
			}
		};
	},
	({ kind, number }) => {
		const [chosen, more] = [kind(), number(2, 5)];
		return {
			text: `A ${chosen} symbol lying on another ${chosen} symbol gets ${more}, for consistency.`,
			apply(sheet) {
				const { kinds, underKinds, worth } = sheet;
				const which = found(kinds, chosen).filter((die) => underKinds[die] === chosen);
				for (const die of which) worth[die] += more;
				return which.length
					? `${nameOf(sheet, which[0])} is ${chosen} on both sides. ${more} for that.`
					: null;
			}
		};
	}
];

/** Rules about the total. */
const TOTAL_RULES: ((draw: Draw) => Rule)[] = [
	({ kinds: [a, b, c], number }) => {
		const from = number(12, 24);
		return {
			text: `If one symbol is ${a}, one ${b} and one ${c}, the total is taken from ${from} instead.`,
			apply(sheet) {
				if (new Set(sheet.kinds).size < 3) return null;
				sheet.total = from - sheet.total;
				return `One of each, so from ${from}: ${count(sheet.total)}.`;
			}
		};
	},
	({ pick }) => {
		const step = pick([3, 5, 7, 9]);
		return {
			text: `An odd total is rounded up to a multiple of ${step}.`,
			apply(sheet) {
				if (Math.abs(sheet.total % 2) !== 1) return null;
				sheet.total = Math.ceil(sheet.total / step) * step;
				return `Odd, so up to ${count(sheet.total)}.`;
			}
		};
	},
	({ number }) => {
		const more = number(2, 9);
		return {
			text: `If all three symbols are the same kind, add ${more}, because nothing interesting happened.`,
			apply(sheet) {
				if (new Set(sheet.kinds).size !== 1) return null;
				sheet.total += more;
				return `All ${sheet.kinds[0]}. Add ${more}.`;
			}
		};
	},
	({ number }) => {
		const from = number(9, 17);
		return {
			text: `A total below nothing gets ${from} added, once.`,
			apply(sheet) {
				if (sheet.total >= 0) return null;
				sheet.total += from;
				return `Below nothing, so ${from} more: ${count(sheet.total)}.`;
			}
		};
	},
	({ number }) => {
		const [most, off] = [number(11, 17), number(4, 8)];
		return {
			text: `A total over ${most} is showing off and loses ${off}.`,
			apply(sheet) {
				if (sheet.total <= most) return null;
				sheet.total -= off;
				return `Showing off. ${off} less.`;
			}
		};
	},
	({ number }) => {
		const more = number(2, 5);
		return {
			text: `If more dice are crooked than straight, the total gets ${more} back, as an apology for the crooked.`,
			apply(sheet) {
				if (sheet.crooked.filter(Boolean).length < 2) return null;
				sheet.total += more;
				return `Mostly crooked. ${more} back.`;
			}
		};
	},
	() => ({
		text: 'A whole number loses one and a half, since whole numbers are more common than they should be.',
		apply(sheet) {
			if (!Number.isInteger(sheet.total)) return null;
			sheet.total -= 1.5;
			return `A whole number, so ${count(sheet.total)}.`;
		}
	})
];

const DEFINITIONS = [
	'What faces up has come up. What faces down has also come up, but only where these rules say so.',
	'The die furthest right is the leader. The one furthest left is the straggler. The other one is the middle die, wherever it is.',
	'The clauses are applied from the top of this page to the bottom. Each works on what the last one left.'
];

const NAMES = {
	first: ['Crosswise', 'Seven-Hand', 'Reverse', 'Upper', 'Deep-Dock', 'Polite', 'Blind', 'Old'],
	second: ['Grobe', 'Vrill', 'Soup', 'Hinge', 'Cousins', 'Ladders', 'Regret', 'Moons'],
	third: [
		'as amended',
		'tournament rules',
		'house variation',
		'the long version',
		'as played here',
		'provisional',
		'winter rules'
	]
};

/** A number the way the table says it, with halves and quarters. */
export function count(value: number): string {
	const whole = Math.trunc(value);
	const part = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[Math.abs(value - whole)] ?? '';
	const sign = value < 0 ? '−' : '';
	return `${sign}${whole || !part ? Math.abs(whole) : ''}${part}`;
}

export interface Article {
	title: string;
	/** Each clause with its number, which skips a few. */
	clauses: { number: number; text: string }[];
}

export interface House {
	table: number;
	/** What they call the game at this table, and which edition of the rules it has. */
	name: string;
	edition: string;
	articles: Article[];
	/** What each symbol is worth and which kind it is, before the rules get to it. */
	worth: number[];
	kinds: string[];
	/** The rules about the dice, in order, and then those about their total. */
	sides: Rule[];
	totals: Rule[];
	/** The number the house called. */
	called: number;
}

const EVERY_THROW: DiceThrow[] = Array.from({ length: SIDES ** 3 }, (_, index) => [
	1 + Math.floor(index / SIDES ** 2),
	1 + (Math.floor(index / SIDES) % SIDES),
	1 + (index % SIDES)
]);

/** Dice in a row, for what doesn't depend on how they lie. */
const IN_A_ROW: Landing = {
	order: [0, 1, 2],
	crooked: [false, false, false],
	closest: [0, 1],
	spread: 4
};

type Rules = Pick<House, 'worth' | 'kinds' | 'sides' | 'totals'>;

function sheetFor(
	{ worth, kinds }: Pick<House, 'worth' | 'kinds'>,
	faces: DiceThrow,
	landing: Landing
): Sheet {
	const [symbols, under] = [symbolsOf(faces), undersideOf(faces)];
	return {
		...landing,
		symbols,
		under,
		kinds: symbols.map((symbol) => kinds[symbol]),
		underKinds: under.map((symbol) => kinds[symbol]),
		worth: symbols.map((symbol) => worth[symbol]),
		underWorth: under.map((symbol) => worth[symbol]),
		total: 0
	};
}

/** Works a throw out by the rules, saying each step. */
function reckon(rules: Rules, faces: DiceThrow, landing: Landing) {
	const sheet = sheetFor(rules, faces, landing);
	const steps = [
		`${sheet.symbols.map((symbol, die) => `${SYMBOLS[symbol]} ${count(sheet.worth[die])}`).join(', ')}.`
	];
	const say = (rule: Rule) => {
		const said = rule.apply(sheet);
		if (said) steps.push(said);
	};
	rules.sides.forEach(say);
	sheet.total = sheet.worth.reduce((sum, value) => sum + value, 0);
	steps.push(`Together ${count(sheet.total)}.`);
	rules.totals.forEach(say);
	return { tally: sheet.total, steps };
}

function some<T>(list: T[], many: number, random: Random): T[] {
	const left = [...list];
	return Array.from({ length: many }, () => left.splice(Math.floor(random() * left.length), 1)[0]);
}

function ordinal(number: number): string {
	const teen = number % 100 > 10 && number % 100 < 14;
	return `${number}${(!teen && ['', 'st', 'nd', 'rd'][number % 10]) || 'th'}`;
}

/** Everything about a table: its name, its rules, and the number the house calls. */
export function houseAt(table: number): House {
	const random = seededRandom(hashText(`dice:${table}`));
	const kindsHere = some(KINDS, 3, random);
	const pick = <T>(list: T[]): T => list[Math.floor(random() * list.length)];
	const number = (from: number, to: number) => from + Math.floor(random() * (to - from + 1));
	const draw: Draw = {
		kinds: kindsHere,
		kind: () => pick(kindsHere),
		symbol: (dice = [0, 1, 2]) => pick(dice) * SIDES + number(0, SIDES - 1),
		number,
		pick
	};
	const drawn = (list: ((draw: Draw) => Rule)[], many: number) =>
		some(list, many, random).map((make) => make(draw));

	const name = `${pick(NAMES.first)} ${pick(NAMES.second)}, ${pick(NAMES.third)}`;
	const edition = `${ordinal(number(12, 140))} edition`;
	const worth = SYMBOLS.map(() => number(-4, 16) / 2);
	const kinds = SYMBOLS.map((_, symbol) => kindsHere[(symbol + Math.floor(random() * 2)) % 3]);
	const landing = drawn(LANDING_RULES, 5);
	const symbols = drawn(SYMBOL_RULES, 5);
	const totals = drawn(TOTAL_RULES, 4);
	const rules: Rules = { worth, kinds, sides: [...landing, ...symbols], totals };

	/** The rule with how often it comes up, which is worked out and not made up. */
	const withOdds = (rule: Rule) => {
		if (rule.lies) return rule.text;
		const times = EVERY_THROW.filter((faces) =>
			rule.apply(sheetFor(rules, faces, IN_A_ROW))
		).length;
		if (!times) return `${rule.text} It can’t come up at this table, but it stands.`;
		const remark =
			times < 40
				? 'which is why it matters'
				: times < 120
					? 'which the house finds suspicious'
					: 'so allow for it';
		return `${rule.text} This comes up on ${times} throws in ${EVERY_THROW.length}, ${remark}.`;
	};
	const average = worth.reduce((sum, value) => sum + value, 0) / SIDES;
	const most = kindsHere
		.map((kind) => ({ kind, many: found(kinds, kind).length }))
		.sort((a, b) => b.many - a.many)[0];
	const called = reckon(rules, pick(EVERY_THROW), IN_A_ROW).tally;
	const figures = [
		`The house has called ${count(called)}. Whoever comes close to it is paid.`,
		`Three symbols come to ${average.toFixed(1)} on average before these rules. That is not a hint.`,
		`${most.many} of the ${SYMBOLS.length} symbols are ${most.kind}, so ${most.kind} is considered normal.`,
		'How close is close depends on how the dice landed, as some landings are closer than others.',
		`Of the ${EVERY_THROW.length} throws there are, ${GAMBLING.prizes.reduce((sum, { throws }) => sum + throws, 0)} give you something back. They’re different ones each time.`
	];

	let clause = 0;
	const articles = (
		[
			['Terms', DEFINITIONS],
			['How they landed', landing.map(({ text }) => text)],
			['What came up', symbols.map(withOdds)],
			['The total', totals.map(({ text }) => text)],
			['Figures', figures]
		] as [string, string[]][]
	).map(([title, texts]) => ({
		title,
		clauses: texts.map((text) => ({ number: (clause += number(1, 4)), text }))
	}));
	return { table, name, edition, articles, ...rules, called };
}

export interface Settled {
	/** What comes back, as times the stake. */
	pays: number;
	/** What the throw came to. */
	tally: number;
	/** How it was worked out. */
	steps: string[];
	text: string;
}

/**
 * What a throw pays at a table, and how they got there. It's ranked against every other throw that
 * could have come up with the dice lying the same way, so how they land never changes the odds.
 */
export function settleDice(house: House, faces: DiceThrow, landing: Landing): Settled {
	const { tally, steps } = reckon(house, faces, landing);
	const random = seededRandom(hashText(`ties:${house.table}`));
	const thrown = faces.join();
	const place = EVERY_THROW.map((other) => ({
		mine: other.join() === thrown,
		off: Math.abs(reckon(house, other, landing).tally - house.called),
		tie: random()
	}))
		.sort((a, b) => a.off - b.off || a.tie - b.tie)
		.findIndex(({ mine }) => mine);
	let upTo = 0;
	const prize = GAMBLING.prizes.find(({ throws }) => place < (upTo += throws));
	return {
		pays: prize?.pays ?? 0,
		tally,
		steps: [...steps, `That makes ${count(tally)}. The house called ${count(house.called)}.`],
		text: prize?.text ?? GAMBLING.lost[place % GAMBLING.lost.length]
	};
}

/** One throw at a table: the faces that came up, the seed of how the dice rolled, and how it went. */
export function throwDice(table: number): Settled & { faces: DiceThrow; seed: number } {
	const roll = () => 1 + Math.floor(Math.random() * SIDES);
	const faces: DiceThrow = [roll(), roll(), roll()];
	const seed = newTable();
	const landing = landingOf(rollDice(faces, seed).at(-1)!);
	return { faces, seed, ...settleDice(houseAt(table), faces, landing) };
}
