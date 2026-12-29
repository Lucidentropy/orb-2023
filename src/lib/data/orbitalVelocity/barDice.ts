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
 * however the dice land, 98.6% of all stakes comes back over time.
 */
export const GAMBLING = {
	stakes: [100, 500, 2500, 10_000],
	/**
	 * How many of the 216 throws pay what, as times the stake, from the closest down, and how the room
	 * takes it. Each table differs a little, by its `shift`.
	 */
	prizes: [
		{
			throws: 6,
			pays: 5,
			reactions: [
				'Uproar. Someone is carried out.',
				'A bell rings. There’s no bell.',
				'They all stand and face the wall.',
				'Everyone salutes the soup.'
			]
		},
		{
			throws: 78,
			pays: 2,
			reactions: [
				'The dealer weeps, briefly.',
				'Two people swap hats.',
				'Someone whispers “again.”',
				'A stranger shakes your elbow.',
				'Nobody will look at the dice.',
				'The bartender turns a photo around.',
				'A man leaves. He seems relieved.',
				'They hum one note, together.'
			]
		},
		{
			throws: 27,
			pays: 1,
			reactions: [
				'A long, level stare.',
				'Someone says “Thursday.”',
				'They all check their watches.',
				'A chair is moved slightly.'
			]
		}
	],
	/** The most throws a table moves out of the second prize for two each in the third, or back. */
	shift: 12,
	/** How the room takes a throw that pays nothing. */
	lost: [
		'Someone laughs. It isn’t you.',
		'Everyone nods, slowly.',
		'A rule is pointed at.',
		'They clap once, in unison.',
		'Someone writes down your name.',
		'A woman hands you a spoon.',
		'“That’s what my brother threw.”',
		'The table is turned a little.',
		'Somebody apologizes to the dice.',
		'They ask how tall you are.',
		'One of them starts to sing.',
		'The dealer mouths “sorry.”'
	],
	/**
	 * How many more dice come in after the first three, for no reason anyone gives: up to `some`,
	 * each number as likely, or by this `chance` as `many` as the table holds. They only matter to a
	 * win, which they raise as often as they lower it, so the odds stay the same. Each time any do,
	 * there's a chance of up to `some` more `again`, as long as the table has `room`.
	 */
	late: { some: 3, many: 10, chance: 1 / 20, again: 1 / 8, room: 6 },
	/** How often one of the first three dice explodes, is beamed up, or falls through a portal. */
	explodes: 1 / 15,
	beamed: 1 / 15,
	portal: 1 / 15,
	dealerDies: 1 / 500,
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
	/** Changes the sheet, or returns false when it doesn't come up. */
	apply: (sheet: Sheet) => boolean;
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

/** Rules about how the dice came to lie. */
const LANDING_RULES: ((draw: Draw) => Rule)[] = [
	({ pick }) => {
		const place = pick([0, 1, 2]);
		return {
			lies: true,
			text: `Undertow. The ${PLACES[place]} takes the value of the symbol on its underside.`,
			apply(sheet) {
				const die = sheet.order[place];
				sheet.worth[die] = sheet.underWorth[die];
				return true;
			}
		};
	},
	() => ({
		lies: true,
		text: 'Neighbors. The two dice closest together both take the lower of their two values.',
		apply(sheet) {
			const [a, b] = sheet.closest;
			sheet.worth[a] = sheet.worth[b] = Math.min(sheet.worth[a], sheet.worth[b]);
			return true;
		}
	}),
	({ number }) => {
		const less = number(1, 4);
		return {
			lies: true,
			text: `Crooked dice. A die lying more than 22½ degrees off the edge of this page loses ${less}.`,
			apply({ crooked, worth }) {
				const many = crooked.filter(Boolean).length;
				if (!many) return false;
				crooked.forEach((is, die) => (worth[die] -= is ? less : 0));
				return true;
			}
		};
	},
	({ number }) => {
		const more = number(2, 6);
		return {
			lies: true,
			text: `Huddle. If all three dice lie within two dice of each other, the highest symbol gains ${more}.`,
			apply(sheet) {
				if (sheet.spread > HUDDLED) return false;
				const high = sheet.worth.indexOf(Math.max(...sheet.worth));
				sheet.worth[high] += more;
				return true;
			}
		};
	},
	({ number }) => {
		const less = number(2, 6);
		return {
			lies: true,
			text: `Scatter. If any two dice lie more than three dice apart, the straggler loses ${less}.`,
			apply(sheet) {
				if (sheet.spread <= SCATTERED) return false;
				sheet.worth[sheet.order[0]] -= less;
				return true;
			}
		};
	},
	({ number }) => {
		const more = number(3, 7);
		return {
			lies: true,
			text: `Odd one in. If the middle die is the only crooked one, or the only straight one, it gains ${more}.`,
			apply(sheet) {
				const middle = sheet.order[1];
				const same = sheet.crooked.filter((is) => is === sheet.crooked[middle]).length;
				if (same > 1) return false;
				sheet.worth[middle] += more;
				return true;
			}
		};
	},
	({ pick }) => {
		const place = pick([0, 2]);
		return {
			lies: true,
			text: `${place ? 'Vanguard' : 'Rearguard'}. The ${PLACES[place]} counts double.`,
			apply(sheet) {
				const die = sheet.order[place];
				sheet.worth[die] *= 2;
				return true;
			}
		};
	},
	({ kind }) => {
		const leading = kind();
		return {
			lies: true,
			text: `Breakaway. If the leader is ${leading}, the straggler is void.`,
			apply(sheet) {
				if (sheet.kinds[sheet.order[2]] !== leading) return false;
				sheet.worth[sheet.order[0]] = 0;
				return true;
			}
		};
	}
];

/** Rules about which symbols came up. */
const SYMBOL_RULES: ((draw: Draw) => Rule)[] = [
	({ symbol, number }) => {
		const [hidden, more] = [symbol(), number(3, 9)];
		return {
			text: `Buried. If ${SYMBOLS[hidden]} is face down, the symbol on top of it gains ${more}.`,
			apply(sheet) {
				const die = sheet.under.indexOf(hidden);
				if (die < 0) return false;
				sheet.worth[die] += more;
				return true;
			}
		};
	},
	({ kind, number }) => {
		const [chosen, more] = [kind(), number(2, 5)];
		return {
			text: `Lined. If a die is ${chosen} on its top and its underside, it gains ${more}.`,
			apply(sheet) {
				const { kinds, underKinds, worth } = sheet;
				const which = found(kinds, chosen).filter((die) => underKinds[die] === chosen);
				for (const die of which) worth[die] += more;
				return which.length > 0;
			}
		};
	},
	({ kinds: [kind] }) => ({
		text: `Solo. A ${kind} symbol counts double if it is the only one. Two or more count as normal.`,
		apply(sheet) {
			const which = found(sheet.kinds, kind);
			if (which.length !== 1) return false;
			sheet.worth[which[0]] *= 2;
			return true;
		}
	}),
	({ kinds: [, kind] }) => ({
		text: `Handicap. ${capital(kind)} symbols count half.`,
		apply({ kinds, worth }) {
			const which = found(kinds, kind);
			for (const die of which) worth[die] /= 2;
			return which.length > 0;
		}
	}),
	({ kinds: [, , kind] }) => ({
		text: `Reversal. ${capital(kind)} symbols are subtracted instead of added.`,
		apply({ kinds, worth }) {
			const which = found(kinds, kind);
			for (const die of which) worth[die] *= -1;
			return which.length > 0;
		}
	}),
	({ pick }) => {
		const lowest = pick([true, false]);
		return {
			lies: true,
			text: lowest
				? 'Promotion. The lowest symbol is raised to the value of the highest.'
				: 'Demotion. The highest symbol is lowered to the value of the lowest.',
			apply(sheet) {
				const [low, high] = [Math.min(...sheet.worth), Math.max(...sheet.worth)];
				if (low === high) return false;
				const die = sheet.worth.indexOf(lowest ? low : high);
				sheet.worth[die] = lowest ? high : low;
				return true;
			}
		};
	},
	({ symbol }) => {
		const [one, other] = [symbol([0]), symbol([1, 2])];
		return {
			text: `Opposition. If ${SYMBOLS[one]} and ${SYMBOLS[other]} both come up, both are void.`,
			apply({ symbols, worth }) {
				const both = [symbols.indexOf(one), symbols.indexOf(other)];
				if (both.includes(-1)) return false;
				for (const die of both) worth[die] = 0;
				return true;
			}
		};
	},
	({ symbol }) => {
		const eater = symbol();
		return {
			lies: true,
			text: `Capture. ${SYMBOLS[eater]} voids the die to its left. If it is the straggler, it is void itself.`,
			apply(sheet) {
				const die = sheet.symbols.indexOf(eater);
				if (die < 0) return false;
				const place = sheet.order.indexOf(die);
				const eaten = place ? sheet.order[place - 1] : die;
				sheet.worth[eaten] = 0;
				return true;
			}
		};
	}
];

/** Rules about the total. */
const TOTAL_RULES: ((draw: Draw) => Rule)[] = [
	({ number }) => {
		const more = number(2, 9);
		return {
			text: `Flush. If all three symbols are the same kind, add ${more}.`,
			apply(sheet) {
				if (new Set(sheet.kinds).size !== 1) return false;
				sheet.total += more;
				return true;
			}
		};
	},
	({ kinds: [a, b, c], number }) => {
		const from = number(12, 24);
		return {
			text: `Full set. If one symbol is ${a}, one ${b} and one ${c}, subtract the total from ${from}.`,
			apply(sheet) {
				if (new Set(sheet.kinds).size < 3) return false;
				sheet.total = from - sheet.total;
				return true;
			}
		};
	},
	({ number }) => {
		const more = number(2, 5);
		return {
			text: `Rough table. If two or more dice are crooked, add ${more}.`,
			apply(sheet) {
				if (sheet.crooked.filter(Boolean).length < 2) return false;
				sheet.total += more;
				return true;
			}
		};
	},
	({ number }) => {
		const [most, off] = [number(11, 17), number(4, 8)];
		return {
			text: `Overreach. A total over ${most} loses ${off}.`,
			apply(sheet) {
				if (sheet.total <= most) return false;
				sheet.total -= off;
				return true;
			}
		};
	},
	({ pick }) => {
		const step = pick([3, 5, 7, 9]);
		return {
			text: `Rounding. An odd total goes up to the next multiple of ${step}.`,
			apply(sheet) {
				if (Math.abs(sheet.total % 2) !== 1) return false;
				sheet.total = Math.ceil(sheet.total / step) * step;
				return true;
			}
		};
	},
	({ number }) => {
		const from = number(9, 17);
		return {
			text: `Rescue. A total below zero gains ${from}, once per throw.`,
			apply(sheet) {
				if (sheet.total >= 0) return false;
				sheet.total += from;
				return true;
			}
		};
	},
	() => ({
		text: 'House edge. A total that is a whole number loses 1½.',
		apply(sheet) {
			if (!Number.isInteger(sheet.total)) return false;
			sheet.total -= 1.5;
			return true;
		}
	})
];

const DEFINITIONS = [
	'The die furthest right is the leader, and the one furthest left is the straggler. The third is the middle die, wherever it is.',
	'A die takes the value and kind of its top symbol, listed under Symbols. A void die is worth nothing.',
	'Rules apply in order, each to what the last one left. A later rule can bring a void die back. This is not an oversight.'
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

/** In every set of rules, somewhere different each time. */
const NEVER = 'The rules are never to change or be updated.';

export interface Phase {
	title: string;
	/** Each rule with its number, such as 2.4, which skips a few. */
	rules: { number: string; text: string }[];
}

export interface House {
	table: number;
	/** What they call the game at this table, and which edition of the rules it has. */
	name: string;
	edition: string;
	phases: Phase[];
	/** What each symbol is worth and which kind it is, before the rules get to it. */
	worth: number[];
	kinds: string[];
	/** The rules about the dice, in order, and then those about their total. */
	sides: Rule[];
	totals: Rule[];
	/** The number the house called. */
	called: number;
	/** How many throws win each of the prizes. */
	paid: number[];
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

/** Works a throw out by the rules, with the names of the plays that came up. */
function reckon(rules: Rules, faces: DiceThrow, landing: Landing, lost: Lost | null = null) {
	const sheet = sheetFor(rules, faces, landing);
	const cameUp = (list: Rule[]) =>
		list.filter((rule) => rule.apply(sheet)).map(({ text }) => text.slice(0, text.indexOf('.')));
	const sides = cameUp(rules.sides);
	if (lost) sheet.worth[lost.die] *= LEFT_OVER[lost.how];
	sheet.total = sheet.worth.reduce((sum, value) => sum + value, 0);
	return { plays: [...sides, ...cameUp(rules.totals)], tally: sheet.total };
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
	/** Rules stay in the order they're listed in, which is the order that makes sense to apply them in. */
	const drawn = (list: ((draw: Draw) => Rule)[], many: number) => {
		const chosen = some(list, many, random);
		return list.filter((make) => chosen.includes(make)).map((make) => make(draw));
	};

	const name = `${pick(NAMES.first)} ${pick(NAMES.second)}, ${pick(NAMES.third)}`;
	const edition = `${ordinal(number(12, 140))} edition`;
	const worth = SYMBOLS.map(() => number(-4, 16) / 2);
	const kinds = SYMBOLS.map((_, symbol) => kindsHere[(symbol + Math.floor(random() * 2)) % 3]);
	const landing = drawn(LANDING_RULES, 4);
	const symbols = drawn(SYMBOL_RULES, 4);
	const totals = drawn(TOTAL_RULES, 3);
	const rules: Rules = { worth, kinds, sides: [...landing, ...symbols], totals };

	/** The rule with how often it comes up, which is worked out and not made up. */
	const withOdds = (rule: Rule) => {
		if (rule.lies) return rule.text;
		const times = EVERY_THROW.filter((faces) =>
			rule.apply(sheetFor(rules, faces, IN_A_ROW))
		).length;
		return times
			? `${rule.text} (${times} throws in ${EVERY_THROW.length}.)`
			: `${rule.text} It can’t come up at this table, but it stands.`;
	};
	const average = worth.reduce((sum, value) => sum + value, 0) / SIDES;
	const most = kindsHere
		.map((kind) => ({ kind, many: found(kinds, kind).length }))
		.sort((a, b) => b.many - a.many)[0];
	const called = reckon(rules, pick(EVERY_THROW), IN_A_ROW).tally;
	const shift = number(-GAMBLING.shift, GAMBLING.shift);
	const [best, second, third] = GAMBLING.prizes.map(({ throws }) => throws);
	const paid = [best, second - shift, third + 2 * shift];
	const figures = [
		`The house has called ${count(called)}. The throws that finish nearest to it are paid.`,
		`Three symbols come to ${average.toFixed(1)} on average before these rules. That is not a hint.`,
		`${most.many} of the ${SYMBOLS.length} symbols are ${most.kind}, so ${most.kind} is considered normal.`,
		`Of the ${EVERY_THROW.length} throws there are, ${paid.reduce((sum, throws) => sum + throws, 0)} give you something back. Which ones depends on how the dice landed.`
	];

	const sections: [string, string[]][] = [
		['Setup', [...DEFINITIONS]],
		['Landing', landing.map(({ text }) => text)],
		['Symbols', symbols.map(withOdds)],
		['Scoring', totals.map(({ text }) => text)],
		['Endgame', figures]
	];
	const [, somewhere] = pick(sections);
	somewhere.splice(number(0, somewhere.length), 0, NEVER);
	const phases = sections.map(([title, texts], index) => {
		let last = 0;
		return {
			title,
			rules: texts.map((text) => ({ number: `${index + 1}.${(last += number(1, 4))}`, text }))
		};
	});
	return { table, name, edition, phases, ...rules, called, paid };
}

export interface Settled {
	/** What comes back, as times the stake. */
	pays: number;
	/** What the throw came to. */
	tally: number;
	/** How it was worked out. */
	reckoning: string;
	text: string;
}

/** One of the first three dice, from 0 to 2, that didn't stay. */
export interface Lost {
	die: number;
	how: 'exploded' | 'beamed' | 'portal';
}

/** What a lost die still counts for. A beamed one is here and there, and a portal turns it around. */
const LEFT_OVER: Record<Lost['how'], number> = { exploded: 0, beamed: 2, portal: -1 };
const FATES: Record<Lost['how'], string> = {
	exploded: 'exploded',
	beamed: 'was beamed up',
	portal: 'fell in a portal'
};

function loseOne(): Lost | null {
	const luck = Math.random();
	const { explodes, beamed, portal } = GAMBLING;
	if (luck >= explodes + beamed + portal) return null;
	const how = luck < explodes ? 'exploded' : luck < explodes + beamed ? 'beamed' : 'portal';
	return { die: Math.floor(Math.random() * 3), how };
}

/** How many plays the table names, the last ones. More would start to explain it. */
const PLAYS_TOLD = 3;

/**
 * What a throw pays at a table, and how they got there. It's ranked against every other throw that
 * could have come up with the dice lying the same way and the same one `lost`, so neither
 * changes the odds.
 */
export function settleDice(
	house: House,
	faces: DiceThrow,
	landing: Landing,
	lost: Lost | null = null
): Settled {
	const { tally, plays } = reckon(house, faces, landing, lost);
	const told = plays.slice(-PLAYS_TOLD).join(', ');
	const parts = told ? [`${told}.`] : [];
	if (lost) {
		const less = reckon(house, faces, landing).tally - tally;
		const effect = less
			? `${count(Math.abs(less))} ${less > 0 ? 'less' : 'more'}`
			: 'no difference';
		parts.push(`${SYMBOLS[symbolsOf(faces)[lost.die]]} ${FATES[lost.how]}: ${effect}.`);
	}
	parts.push(`${count(tally)}. The house called ${count(house.called)}.`);
	const random = seededRandom(hashText(`ties:${house.table}`));
	const thrown = faces.join();
	const place = EVERY_THROW.map((other) => ({
		mine: other.join() === thrown,
		off: Math.abs(reckon(house, other, landing, lost).tally - house.called),
		tie: random()
	}))
		.sort((a, b) => a.off - b.off || a.tie - b.tie)
		.findIndex(({ mine }) => mine);
	let upTo = 0;
	const prize = GAMBLING.prizes.find((_, index) => place < (upTo += house.paid[index]));
	const reactions = prize?.reactions ?? GAMBLING.lost;
	return {
		pays: prize?.pays ?? 0,
		tally,
		reckoning: parts.join(' '),
		text: reactions[place % reactions.length]
	};
}

/** Which die a symbol is on, and which of its faces, from 1 to 6. */
export const sideOf = (symbol: number) => ({
	die: Math.floor(symbol / SIDES),
	face: (symbol % SIDES) + 1
});

const HOW_MANY = ['no', 'one', 'two', 'three'];
const SHARES = ['', 'a quarter', 'half', 'three quarters'];

/** The symbols on the dice that come in after a throw, one list for each time someone throws some in. */
function lateDice(): number[][] {
	const { some, many, chance, again, room } = GAMBLING.late;
	const roll = (count: number) =>
		Array.from({ length: count }, () => Math.floor(Math.random() * SYMBOLS.length));
	const first = Math.random() < chance ? many : Math.floor(Math.random() * (some + 1));
	if (!first) return [];
	const rounds = [roll(first)];
	let left = room - first;
	while (left > 0 && Math.random() < again) {
		const next = Math.min(left, 1 + Math.floor(Math.random() * some));
		rounds.push(roll(next));
		left -= next;
	}
	return rounds;
}

/**
 * What a handful of late dice does to the winnings, as times what they were, and how the table puts
 * it. Each of a few puts a quarter on or takes one off, and a table full of them doubles the
 * winnings or takes them all.
 */
export function lateEffect(dice: number[]): { times: number; effect: string } {
	if (dice.length > GAMBLING.late.some)
		return dice.reduce((sum, symbol) => sum + symbol, 0) % 2
			? { times: 0, effect: 'winnings void' }
			: { times: 2, effect: 'winnings doubled' };
	const quarters = dice.reduce((sum, symbol) => sum + (symbol % 2 ? -1 : 1), 0);
	if (!quarters) return { times: 1, effect: 'they cancel out' };
	return {
		times: 1 + quarters / 4,
		effect: `${SHARES[Math.abs(quarters)]} ${quarters > 0 ? 'more' : 'less'}`
	};
}

/** What more dice do to a throw that's been settled. */
export function settleLate(settled: Settled, late: number[][]): Settled {
	let { pays } = settled;
	const said = late.map((dice, round) => {
		const many = HOW_MANY[dice.length] ?? 'ten';
		const what = round
			? `Another ${many}`
			: `${capital(many)} more ${dice.length === 1 ? 'die' : 'dice'}`;
		if (pays <= 1) return `${what}: nothing.`;
		const { times, effect } = lateEffect(dice);
		pays = 1 + (pays - 1) * times;
		return `${what}: ${effect}.`;
	});
	return { ...settled, pays, reckoning: [settled.reckoning, ...said].join(' ') };
}

const VERDICTS = {
	won: ['won it', 'helped', 'was against it', 'a witness', 'won last time', 'takes the credit'],
	even: ['abstained', 'undecided', 'a witness', 'under review', 'asked to stay', 'agrees'],
	lost: ['at fault', 'did its best', 'looked away', 'won, separately', 'excused', 'a witness']
};

/** What the table says each of the three dice had to do with the result, which means nothing. */
export function verdictsOf(seed: number, net: number): string[] {
	const list = net > 0 ? VERDICTS.won : net < 0 ? VERDICTS.lost : VERDICTS.even;
	return some(list, 3, seededRandom(hashText(`verdicts:${seed}`)));
}

export interface Thrown extends Settled {
	faces: DiceThrow;
	seed: number;
	/** The symbols on any more dice that came in, one list for each time some did. */
	late: number[][];
	lost: Lost | null;
}

/** One throw at a table: the faces that came up, the seed of how the dice rolled, and how it went. */
export function throwDice(table: number): Thrown {
	const roll = () => 1 + Math.floor(Math.random() * SIDES);
	const faces: DiceThrow = [roll(), roll(), roll()];
	const seed = newTable();
	const landing = landingOf(rollDice(faces, seed).at(-1)!);
	const lost = loseOne();
	const settled = settleDice(houseAt(table), faces, landing, lost);
	const late = lateDice();
	return { faces, seed, late, lost, ...settleLate(settled, late) };
}
