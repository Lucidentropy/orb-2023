import { OPPONENTS } from '$lib/data/orbitalVelocity/arcadian';
import { ACES, CARDS, HURTS, isStanding } from '$lib/data/orbitalVelocity/arcadianCards';
import type {
	AceId,
	ArcadianCard,
	BasicOrder,
	BattleEvent,
	BattleOrder,
	BattleSide,
	BattleView,
	CardEffect,
	CardId,
	CardRival,
	ForecastRound,
	HurtKind,
	Lasting,
	LastingKind,
	ManeuverId,
	ManeuverView,
	Opponent,
	PostId,
	Shot,
	Training,
	TwistId
} from '$lib/types/ovArcadian';
import type { Random } from './random';

export const BATTLE = {
	rows: 4,
	rounds: 4,
	/** The most cards in the player's hand, and how many they draw each turn. */
	hand: 5,
	draw: 1,
	/** Cards in the other captain's hand, who has no standing orders and draws all of it back. */
	rival: 6,
	hull: 2400,
	/** Charge at the start, the most there is room for, and what comes in each turn and from each charging crew. */
	charge: { start: 10, most: 30, turn: 8, order: 4 },
	/** The share of a hit that a brace stops. */
	brace: 0.5,
	/** The largest share that armor, a brace and a mirror get to with a trained engineer. */
	most: { guard: 0.8, brace: 0.9, mirror: 1 },
	/** What a post adds to the damage, the repairs and cover, and takes off the cost. */
	posts: { power: 0.15, care: 0.25, thrift: 1 },
	/** For the captains' own rules. */
	twist: {
		certain: 0.8,
		even: 150,
		underdog: 1.5,
		toll: 4,
		scrap: 20,
		lives: 300,
		leech: 0.5,
		parcel: 500,
		now: { own: 1.5, theirs: 0.5 }
	},
	/** Shots of less than this count as small. */
	small: 100,
	/** How much more a shot does with a target lock. */
	opening: 1.5,
	/** The share of a hit that being in cover stops, between two players. */
	cover: 0.3,
	/** Turns until it's called, for whoever has more of their hull left. */
	turns: 20,
	/** Shots do up to this much more or less than their power. */
	spread: 0.1,
	/** The damage in a round, as a share of the hull, that shows as yellow and as red. */
	danger: { medium: 0.02, heavy: 0.1 },
	/** How many turns a maneuver lasts, and the locks, rounds in cover and misses that some add. */
	maneuver: { turns: 3, locks: 1, cover: 2, miss: 0.25 }
};

export const WINDOW = BATTLE.rounds * 2;

/** Who's in each row. Only the player's crew have posts. */
export const POSTS: PostId[] = ['captain', 'guns', 'engineer', 'comms'];

interface Fighter {
	hull: number;
	most: number;
	charge: number;
	shield: number;
	hand: CardId[];
	pile: CardId[];
	lasting: Lasting[];
	shots: Shot[];
	/** Crews that are still firing from an earlier turn, by row, and until which round. */
	busy: Record<number, number>;
	trained: Training[];
	/** The last card they played, for how many rounds. */
	last: { card: CardId; rounds: number } | null;
}

/** An order with its card taken out of the hand, and its rounds from the start of the battle. */
interface Planned {
	row: number;
	round: number;
	card: CardId | BasicOrder;
	lands: number;
	rounds: number;
}

/** The rounds in which each side's shots have a target lock, and those in which each ship is in cover. */
interface Placed {
	locks: Record<BattleSide, number[]>;
	cover: Record<BattleSide, number[]>;
}

/** What chance gave both ships in a turn, and what that came to with the maneuver that's on then. */
interface Layout extends Placed {
	turn: number;
	/** The turn's rounds in the order in which a maneuver changes them. */
	order: number[];
	placed: Placed;
}

/** A maneuver with the first and the last turn it's on. */
interface Steered {
	id: ManeuverId;
	side: BattleSide;
	from: number;
	until: number;
}

export interface Battle {
	id: number;
	opponent: Opponent;
	/** Who `me` is to the other side, in a game between two players. */
	host?: Opponent;
	turn: number;
	me: Fighter;
	foe: Fighter;
	/** What the other captain does this turn and the next, in order of rounds. */
	plans: Planned[];
	/** Rounds in which the player's shots always hit, and those in which the other captain's do. */
	openings: number[];
	exposed: number[];
	/** Rounds in which each ship is in cover. A target lock beats it. */
	cover: Record<BattleSide, number[]>;
	guns: number[];
	/** Two players who both have the starter deck. */
	starter?: boolean;
	/** This turn and the next. */
	layouts?: Layout[];
	maneuver?: Steered | null;
}

const other = (side: BattleSide): BattleSide => (side === 'me' ? 'foe' : 'me');

export function shuffled<T>(list: T[], random: Random): T[] {
	const next = [...list];
	for (let i = next.length - 1; i > 0; i--) {
		const at = Math.floor(random() * (i + 1));
		[next[i], next[at]] = [next[at], next[i]];
	}
	return next;
}

/** Fills a hand from the deck, and from `spares` once that's empty. */
function draw(
	fighter: Fighter,
	size: number,
	random: Random,
	spares: readonly CardId[] = []
): void {
	while (fighter.hand.length < size) {
		if (!fighter.pile.length) {
			if (!spares.length) return;
			fighter.hand.push(spares[Math.floor(random() * spares.length)]);
			continue;
		}
		fighter.hand.push(fighter.pile.pop()!);
	}
}

const untrained = (): Training[] =>
	Array.from({ length: BATTLE.rows }, () => ({ power: 0, aim: 0, care: 0, thrift: 0 }));

const fighterOf = (deck: CardId[], hull: number, random: Random): Fighter => ({
	hull,
	most: hull,
	charge: BATTLE.charge.start,
	shield: 0,
	hand: [],
	pile: shuffled(deck, random),
	lasting: [],
	shots: [],
	busy: {},
	trained: untrained(),
	last: null
});

/** These add up when there are several. Of the rest, only the strongest counts. */
const ADDING: LastingKind[] = ['mend', 'burn', 'leak'];

const holds = (list: Lasting[], kind: LastingKind, round: number) =>
	list
		.filter((one) => one.kind === kind && one.from <= round && one.until >= round)
		.reduce((sum, { by }) => (ADDING.includes(kind) ? sum + by : Math.max(sum, by)), 0);

const does = (id: CardId, ...kinds: CardEffect['kind'][]) =>
	!!CARDS[id].effects?.some((one) => kinds.includes(one.kind));

const twisted = (list: Lasting[], twist: TwistId, round: number) =>
	list.find((one) => one.twist === twist && one.from <= round && one.until >= round);

/** Whether an order is a maneuver, of which everyone gets one a turn. */
const isSteering = (card: CardId | BasicOrder) =>
	card !== 'charge' && card !== 'brace' && CARDS[card].kind === 'maneuver';

/** How much an ace does for someone, or 0 if it isn't theirs. */
const aceOf = ({ ace }: Opponent, id: AceId) => (ace === id ? ACES[id].by : 0);

const isHurt = ({ kind }: Pick<Lasting, 'kind'>) => HURTS.includes(kind);

const gain = (fighter: Fighter, charge: number) => {
	fighter.charge = Math.max(0, Math.min(BATTLE.charge.most, fighter.charge + charge));
};

export const costOf = (card: ArcadianCard, rounds = 1, off = 0): number =>
	Math.max(0, card.cost * (card.kind === 'repeater' ? rounds : 1) - off);

/** What a better engineer makes more of. */
const CARED: CardEffect['kind'][] = [
	'repair',
	'mend',
	'calm',
	'absorb',
	'guard',
	'mirror',
	'charge'
];

/** Whether a card costs less from a post. */
function isCheaper(row: number, id: CardId): boolean {
	const { kind, cost, power, electronic, effects = [] } = CARDS[id];
	if (!cost || effects.some((one) => one.kind === 'train')) return false;
	if (POSTS[row] === 'comms') return !!electronic;
	if (POSTS[row] !== 'captain') return false;
	return (
		kind === 'crew' || !(power || electronic || effects.some((one) => CARED.includes(one.kind)))
	);
}

const shootsWell = (row: number) => POSTS[row] === 'captain' || POSTS[row] === 'guns';

/** Whether an order gets something out of a gunner's post. */
export function suits(row: number, card: CardId | BasicOrder): boolean {
	const engineer = POSTS[row] === 'engineer';
	if (card === 'charge' || card === 'brace') return card === 'brace' && engineer;
	const { power, effects = [] } = CARDS[card];
	return (
		isCheaper(row, card) ||
		(!!power && shootsWell(row)) ||
		(engineer && effects.some((one) => CARED.includes(one.kind)))
	);
}

/** How much less an order costs for who gives it. */
const discountOf = (trained: Training[], row: number, card: CardId | BasicOrder): number =>
	trained[row].thrift +
	(card !== 'charge' && card !== 'brace' && isCheaper(row, card) ? BATTLE.posts.thrift : 0);

export const costFrom = (
	{ trained }: Pick<BattleView, 'trained'>,
	row: number,
	id: CardId,
	rounds = 1
): number => costOf(CARDS[id], rounds, discountOf(trained, row, id));

/** How much more every shot does that lands while a maneuver is on, on both sides. */
const RANGES: Partial<Record<ManeuverId, number>> = { 'close-in': 0.3, 'pull-away': -0.3 };

export const rangeOf = (id?: ManeuverId): number => (id && RANGES[id]) ?? 0;

/** The maneuver that's on in a turn, unless someone plays another one before then. */
const maneuverIn = ({ maneuver }: Battle, turn: number): Steered | undefined =>
	maneuver && maneuver.from <= turn && maneuver.until >= turn ? maneuver : undefined;

const turnOf = (round: number) => Math.floor(round / BATTLE.rounds);

function placedBy({ locks, cover, order }: Layout, on?: Steered): Placed {
	if (on?.id === 'get-behind') {
		const [own, theirs] = [locks[on.side], locks[other(on.side)]];
		const more = order.filter((round) => !own.includes(round)).slice(0, BATTLE.maneuver.locks);
		const [gains, loses] = [[...own, ...more], theirs.slice(BATTLE.maneuver.locks)];
		return {
			locks: on.side === 'me' ? { me: gains, foe: loses } : { me: loses, foe: gains },
			cover
		};
	}
	if (on?.id !== 'into-clouds') return { locks, cover };
	const hidden = (side: BattleSide) => {
		const taken = [...cover[side], ...locks[other(side)]];
		const more = order.filter((round) => !taken.includes(round));
		return [...cover[side], ...more.slice(0, BATTLE.maneuver.cover)];
	};
	return { locks, cover: { me: hidden('me'), foe: hidden('foe') } };
}

/** Takes each of some rounds out of a list once, so that a lock from a card stays. */
function without(list: number[], gone: number[]): number[] {
	const next = [...list];
	for (const round of gone) if (next.includes(round)) next.splice(next.indexOf(round), 1);
	return next;
}

/** Lays this turn and the next out again for the maneuver that's on in them. */
function steer(battle: Battle): void {
	for (const layout of battle.layouts ?? []) {
		const next = placedBy(layout, maneuverIn(battle, layout.turn));
		const { locks, cover } = layout.placed;
		battle.openings = [...without(battle.openings, locks.me), ...next.locks.me];
		battle.exposed = [...without(battle.exposed, locks.foe), ...next.locks.foe];
		battle.cover = {
			me: [...without(battle.cover.me, cover.me), ...next.cover.me],
			foe: [...without(battle.cover.foe, cover.foe), ...next.cover.foe]
		};
		layout.placed = next;
	}
}

const NOTHING: Placed = { locks: { me: [], foe: [] }, cover: { me: [], foe: [] } };

function layDown(battle: Battle, turn: number, { locks, cover }: Placed, random: Random): void {
	const first = turn * BATTLE.rounds;
	const order = shuffled([0, 1, 2, 3], random).map((round) => first + round);
	battle.layouts = [
		...(battle.layouts ?? []).filter((one) => one.turn >= battle.turn),
		{ turn, locks, cover, order, placed: NOTHING }
	];
	steer(battle);
}

/** Gives both players one or two rounds of a turn with a target lock on them, and one or two in cover. */
function layOutDuel(battle: Battle, turn: number, random: Random): void {
	const first = turn * BATTLE.rounds;
	const positions = () => {
		const rounds = shuffled([0, 1, 2, 3], random).map((round) => first + round);
		const locks = random() < 0.3 ? 2 : 1;
		return [rounds.slice(0, locks), rounds.slice(locks, locks + (random() < 0.5 ? 2 : 1))];
	};
	const [exposed, own] = positions();
	const [openings, theirs] = positions();
	const placed = { locks: { me: openings, foe: exposed }, cover: { me: own, foe: theirs } };
	layDown(battle, turn, placed, random);
	if (turn && random() < 0.6)
		battle.guns = [...new Set([...battle.guns, first + Math.floor(random() * BATTLE.rounds)])];
}

function layOut(battle: Battle, turn: number, random: Random): void {
	if (battle.host) return layOutDuel(battle, turn, random);
	const first = turn * BATTLE.rounds;
	const pick = () => first + Math.floor(random() * BATTLE.rounds);
	const opening = pick();
	const found = [opening];
	if (random() < 0.3) found.push(pick());
	layDown(battle, turn, { ...NOTHING, locks: { me: [...new Set(found)], foe: [] } }, random);
	if (turn && random() < 0.6)
		battle.guns = [...new Set([...battle.guns, random() < 0.5 ? opening : pick()])];
}

interface Spending {
	round: number;
	cost: number;
	gives?: number;
}

/** The charge left after each round of a turn's orders, or null if there isn't enough for one of them. */
export function chargeOver(charge: number, orders: Spending[]): number[] | null {
	const after: number[] = [];
	let left = charge;
	for (let round = 0; round < BATTLE.rounds; round++) {
		const order = orders.find((one) => one.round === round);
		if (order && order.cost > left) return null;
		left += order ? (order.gives ?? 0) - order.cost : BATTLE.charge.order;
		left = Math.min(BATTLE.charge.most, left);
		after.push(left);
	}
	return after;
}

const spendingOf = (
	round: number,
	card: CardId | BasicOrder,
	rounds = 1,
	off = 0,
	care = 1
): Spending =>
	card === 'charge' || card === 'brace'
		? { round, cost: 0, gives: card === 'charge' ? BATTLE.charge.order : 0 }
		: { round, cost: costOf(CARDS[card], rounds, off), gives: givenBy(CARDS[card], care) };

const givenBy = (card: ArcadianCard, care = 1): number =>
	card.effects?.reduce(
		(sum, one) => (one.kind === 'charge' ? sum + Math.round(one.by * care) : sum),
		0
	) ?? 0;

/** How much more a gunner's repairs and cover do. */
const careOf = (trained: Training[], row: number): number =>
	1 + trained[row].care + (POSTS[row] === 'engineer' ? BATTLE.posts.care : 0);

/** The other captain's orders for a turn, which they make up a turn ahead so that the forecast can go by them. */
function plan(battle: Battle, turn: number, random: Random): Planned[] {
	const { foe, opponent } = battle;
	const first = turn * BATTLE.rounds;
	const wits = opponent.level / 5;
	const waiting = battle.plans.filter(({ round }) => round >= first - BATTLE.rounds);
	let charge = foe.charge;
	if (turn > battle.turn) {
		for (let round = first - BATTLE.rounds; round < first; round++) {
			const order = waiting.find((one) => one.round === round);
			if (!order || order.card === 'charge') charge += BATTLE.charge.order;
			else if (order.card !== 'brace')
				charge += givenBy(CARDS[order.card]) - costOf(CARDS[order.card], order.rounds);
			charge = Math.max(0, Math.min(BATTLE.charge.most, charge));
		}
	}
	if (turn) charge = Math.min(BATTLE.charge.most, charge + opponent.reactor);

	const landing = foe.shots.concat(
		waiting.flatMap(({ card, row, lands, round }) =>
			card !== 'charge' && card !== 'brace' && CARDS[card].kind === 'torpedo'
				? [{ card, row, lands, fired: round }]
				: []
		)
	);
	const spike =
		landing.find(({ lands }) => lands >= first && lands < first + BATTLE.rounds)?.lands ??
		first + 1 + Math.floor(random() * (BATTLE.rounds - 1));
	const later = first + BATTLE.rounds + 1 + Math.floor(random() * (BATTLE.rounds - 1));
	const chosen: Planned[] = [];
	const free = () =>
		Array.from({ length: BATTLE.rounds }, (_, at) => first + at).filter(
			(round) => !chosen.some((one) => one.round === round)
		);
	const fits = (orders: Planned[]) =>
		!!chargeOver(
			charge,
			orders.map(({ round, card, rounds }) => spendingOf(round - first, card, rounds))
		);

	const flies = landing.some(({ lands }) => lands >= first);
	const ready = turn > 3 || (!!turn && random() < 0.4);

	const worth = (id: CardId) => {
		if (isSteering(id)) return 0;
		if (id === opponent.prize) return ready && (flies || !does(id, 'now')) ? Infinity : 0;
		const { kind, power = 0, hits = 1, aim = 1 } = CARDS[id];
		if (kind === 'repair' && does(id, 'repair')) return foe.hull < foe.most * 0.7 ? 160 : 0;
		if (does(id, 'cleanse', 'train') || (wits >= 0.6 && does(id, 'decoy', 'scramble', 'pin')))
			return 0;
		let value = power * hits * aim || 110;
		if (does(id, 'jam', 'burn', 'crack')) value += 60;
		return value * (1 - wits * 0.3 + random() * (1.3 - wits));
	};
	for (const { id } of foe.hand
		.map((id) => ({ id, worth: worth(id) }))
		.filter(({ worth }) => worth)
		.sort((a, b) => b.worth - a.worth)) {
		const rounds = free();
		if (rounds.length <= (random() < 0.5 ? 1 : 0)) break;
		const card = CARDS[id];
		if (!card.power && chosen.some((one) => one.card === id)) continue;
		const at = <T>(list: T[]) => list[Math.floor(random() * list.length)];
		let round = at(rounds);
		let lands = round;
		let times = 1;
		if ((card.kind === 'cannon' || card.kind === 'heavy') && rounds.includes(spike)) round = spike;
		if (card.kind === 'crew' || card.kind === 'guard' || card.kind === 'repair') round = rounds[0];
		if (card.kind === 'repeater') {
			round = rounds.find((one) => one <= spike) ?? round;
			times = Math.min(card.most!, 1 + Math.floor(random() * card.most!));
		}
		lands = round;
		if (card.reach) {
			const [least, most] = card.reach!;
			const reaches = (to: number) => to >= round + least && to <= round + most;
			lands = reaches(spike) ? spike : reaches(later) ? later : round + least;
		}
		const row = chosen.length;
		const next = [...chosen, { row, round, card: id, lands, rounds: times }];
		if (fits(next)) chosen.push(next.at(-1)!);
	}
	for (const { card } of chosen) {
		foe.hand.splice(foe.hand.indexOf(card as CardId), 1);
	}
	for (const round of free()) {
		if (!battle.openings.includes(round) || random() > wits * 0.8) continue;
		const row = chosen.length;
		const next: Planned[] = [...chosen, { row, round, card: 'brace', lands: round, rounds: 1 }];
		if (fits(next)) chosen.push(next.at(-1)!);
	}
	const kept = foe.hand.some((id) => id === opponent.prize) ? 1 : 0;
	draw(foe, BATTLE.rival + kept, random, opponent.deck);
	return chosen.sort((a, b) => a.round - b.round);
}

/** Has the other captain answer what's on both ships with a card they've kept for it, if they're good enough. */
function react(battle: Battle, random: Random): void {
	const { me, foe, turn, opponent, plans } = battle;
	if (random() * 5 >= opponent.level) return;
	const first = turn * BATTLE.rounds;
	const hurt = foe.lasting.some(isHurt);
	const helped = me.lasting.some((one) => !isHurt(one));
	const answers = (id: CardId) =>
		!CARDS[id].power &&
		((hurt && does(id, 'cleanse')) ||
			(holds(foe.lasting, 'burn', first) && does(id, 'repair')) ||
			(helped && does(id, 'scramble')) ||
			(holds(me.lasting, 'dodge', first) && does(id, 'pin')) ||
			(me.shots.some(({ card }) => CARDS[card].kind === 'torpedo') && does(id, 'decoy')));
	const card = foe.hand.find(answers);
	const now = plans.filter(({ round }) => round < first + BATTLE.rounds);
	const row = [0, 1, 2, 3].find((one) => !now.some((order) => order.row === one));
	if (!card || row === undefined) return;
	for (let round = first; round < first + BATTLE.rounds; round++) {
		if (now.some((one) => one.round === round) || holds(foe.lasting, 'jam', round)) continue;
		const order: Planned = { row, round, card, lands: round, rounds: 1 };
		const spending = [...now, order].map((one) =>
			spendingOf(one.round - first, one.card, one.rounds)
		);
		if (!chargeOver(foe.charge, spending)) continue;
		battle.plans = [...plans, order].sort((a, b) => a.round - b.round);
		foe.hand.splice(foe.hand.indexOf(card), 1);
		return;
	}
}

/** How far ahead or behind the other captain has to be, as a share of the hull, to close in or pull away. */
const LEAD = 0.15;

/** Has the other captain play a maneuver this turn when one suits them. Better ones are quicker to end the player's. */
function steerBack(battle: Battle, random: Random): void {
	const { me, foe, turn, opponent, plans } = battle;
	const first = turn * BATTLE.rounds;
	const on = maneuverIn(battle, turn + 1);
	if (on?.side === 'foe') return;
	const lead = foe.hull / foe.most - me.hull / me.most;
	const wants = lead > LEAD ? 'close-in' : lead < -LEAD ? 'pull-away' : null;
	const hurts = !!on && (on.id === 'get-behind' || (!!rangeOf(on.id) && !!wants && on.id !== wants));
	if (random() > (opponent.level / 5) * (hurts ? 0.9 : 0.4)) return;
	const keeps = (id: ManeuverId) => foe.hand.includes(id);
	const choices: (ManeuverId | null)[] = [
		keeps('get-behind') ? 'get-behind' : null,
		hurts && keeps('hold-steady') ? 'hold-steady' : null,
		lead < 0 && on?.id !== 'into-clouds' && keeps('into-clouds') ? 'into-clouds' : null,
		on?.id === wants ? null : wants
	];
	const now = plans.filter(({ round }) => round < first + BATTLE.rounds);
	const busy = now.filter(({ card }) => card !== 'brace');
	const row = [0, 1, 2, 3].find((one) => !busy.some((order) => order.row === one));
	if (row === undefined) return;
	for (const id of choices) {
		if (!id) continue;
		for (let round = first; round < first + BATTLE.rounds; round++) {
			if (busy.some((one) => one.round === round) || holds(foe.lasting, 'jam', round)) continue;
			const order: Planned = { row, round, card: id, lands: round, rounds: 1 };
			const next = [...now.filter((one) => one.row !== row && one.round !== round), order];
			const spending = next.map((one) => spendingOf(one.round - first, one.card, one.rounds));
			if (!chargeOver(foe.charge, spending)) continue;
			battle.plans = [...plans.filter((one) => !now.includes(one)), ...next].sort(
				(a, b) => a.round - b.round
			);
			if (keeps(id)) foe.hand.splice(foe.hand.indexOf(id), 1);
			return;
		}
	}
}

export function startBattle(
	id: number,
	opponent: Opponent,
	deck: CardId[],
	random: Random
): Battle {
	const battle: Battle = {
		id,
		opponent,
		turn: 0,
		me: fighterOf(deck, BATTLE.hull, random),
		foe: fighterOf(opponent.deck, opponent.hull, random),
		plans: [],
		openings: [],
		exposed: [],
		cover: { me: [], foe: [] },
		guns: [],
		maneuver: null
	};
	draw(battle.me, BATTLE.hand, random);
	draw(battle.foe, BATTLE.rival, random);
	battle.foe.shield = aceOf(opponent, 'shields');
	if (opponent.shark && opponent.prize) battle.foe.hand.push(opponent.prize);
	for (const turn of [0, 1]) {
		layOut(battle, turn, random);
		battle.plans = [...battle.plans, ...plan(battle, turn, random)];
	}
	return battle;
}

/** Another player as an opponent, who has the same ship and charge as anyone. */
export const playerAcross = (rival: CardRival, deck: CardId[] = []): Opponent => ({
	...rival,
	about: '',
	level: 0,
	hull: BATTLE.hull,
	reactor: BATTLE.charge.turn,
	deck,
	opener: '',
	wins: '',
	loses: ''
});

/** Who a game is or was against. */
export const opponentIn = ({ opponent, rival }: Pick<BattleView, 'opponent' | 'rival'>): Opponent =>
	rival ? playerAcross(rival) : OPPONENTS[opponent];

/** Starts a game between two players, where `host` is `me` and the other one is `foe`. */
export function startDuel(
	id: number,
	host: Opponent,
	opponent: Opponent,
	random: Random,
	starter = false
): Battle {
	const battle: Battle = {
		id,
		opponent,
		host,
		turn: 0,
		me: fighterOf(host.deck, host.hull, random),
		foe: fighterOf(opponent.deck, opponent.hull, random),
		plans: [],
		openings: [],
		exposed: [],
		cover: { me: [], foe: [] },
		guns: [],
		starter,
		maneuver: null
	};
	for (const fighter of [battle.me, battle.foe]) draw(fighter, BATTLE.hand, random);
	for (const turn of [0, 1]) layOut(battle, turn, random);
	return battle;
}

/** A game between two players from the other one's side, to read their orders with or show it to them. */
export const fromAcross = (battle: Battle): Battle => ({
	...battle,
	opponent: battle.host!,
	host: battle.opponent,
	me: battle.foe,
	foe: battle.me,
	openings: battle.exposed,
	exposed: battle.openings,
	cover: swapped(battle.cover),
	maneuver: battle.maneuver && { ...battle.maneuver, side: other(battle.maneuver.side) }
});

/** Checks a player's orders against their hand, and returns them ready to be carried out or null. */
export function readOrders(battle: Battle, value: unknown): Planned[] | null {
	if (!Array.isArray(value) || value.length > BATTLE.rows) return null;
	const { me, turn, guns } = battle;
	const first = turn * BATTLE.rounds;
	const [rows, rounds, cards] = [new Set(), new Set(), new Set()];
	const orders: Planned[] = [];
	const whole = (number: unknown, below: number): number is number =>
		Number.isInteger(number) && (number as number) >= 0 && (number as number) < below;
	let gunned = guns;
	for (const order of value as Partial<BattleOrder>[]) {
		if (!order || !whole(order.row, BATTLE.rows) || !whole(order.round, BATTLE.rounds)) return null;
		const { row, round, card } = order;
		if (rows.has(row) || rounds.has(round) || (me.busy[row] ?? -1) >= first + round) return null;
		rows.add(row);
		rounds.add(round);
		const base = { row, round: first + round, lands: first + round, rounds: 1 };
		if (card === 'charge' || card === 'brace') {
			orders.push({ ...base, card });
			continue;
		}
		const standing = isStanding(card);
		if (!standing && (!whole(card, me.hand.length) || cards.has(card))) return null;
		cards.add(card);
		const id = standing ? card : me.hand[card];
		if (!standing && orders.some((one) => one.card === id)) return null;
		if (isSteering(id) && orders.some((one) => isSteering(one.card))) return null;
		const { kind, reach, most = 1 } = CARDS[id];
		if (reach) {
			const { lands } = order;
			if (!whole(lands, WINDOW) || lands < round + reach[0] || lands > round + reach[1])
				return null;
			base.lands = first + lands;
		}
		if (kind === 'repeater') {
			const times = order.rounds ?? 1;
			if (!whole(times, most + 1) || !times || round + times > WINDOW) return null;
			base.rounds = times;
		}
		if (CARDS[id].alone && value.length > 1) return null;
		orders.push({ ...base, card: id });
	}
	orders.sort((a, b) => a.round - b.round);
	for (const { round, card } of orders) {
		if (card === 'charge' || card === 'brace') continue;
		for (const effect of CARDS[card].effects ?? [])
			if (effect.kind === 'gun')
				gunned = [...gunned, ...Array.from({ length: effect.rounds }, (_, at) => round + 1 + at)];
		if (CARDS[card].kind === 'heavy' && !gunned.includes(round)) return null;
	}
	const spending = orders.map(({ row, round, card, rounds }) =>
		spendingOf(
			round - first,
			card,
			rounds,
			discountOf(me.trained, row, card),
			careOf(me.trained, row)
		)
	);
	return chargeOver(me.charge, spending) ? orders : null;
}

/** The cards a player is throwing away this turn, apart from any they also play. */
export function readDiscards(battle: Battle, value: unknown, orders: Partial<BattleOrder>[]) {
	const places = new Set(Array.isArray(value) ? value.slice(0, BATTLE.hand + BATTLE.rows) : []);
	for (const order of orders) places.delete(order.card);
	return battle.me.hand.filter((_, at) => places.has(at));
}

export interface Played {
	events: BattleEvent[];
	/** Whether the player won, once it's over. */
	won: boolean | null;
	/** Neither of two players did better by the last turn. */
	even?: boolean;
	/** The other side's charge after each event. */
	charges: number[];
}

/** What one player did for a turn. */
export interface Move {
	orders: Planned[];
	discarded: CardId[];
}

const swapped = <T>({ me, foe }: Record<BattleSide, T>): Record<BattleSide, T> => ({
	me: foe,
	foe: me
});

/** What happened in a turn between two players as one of them may see it, without cards that stayed in the other's hand. */
export function eventsFor(
	side: BattleSide,
	{ events, charges }: Pick<Played, 'events' | 'charges'>
): BattleEvent[] {
	return events.map((event, at) => {
		const seen =
			side === 'me'
				? { ...event }
				: {
						...event,
						side: other(event.side),
						hull: swapped(event.hull),
						shield: swapped(event.shield),
						lasting: swapped(event.lasting),
						charge: charges[at]
					};
		if (seen.side === 'foe' && (seen.what === 'jammed' || seen.what === 'spent')) {
			delete seen.card;
			delete seen.row;
		}
		return seen;
	});
}

/** Plays a turn out, and sets the next one up unless it was the last. `theirs` is what the other player did, if there is one. */
export function playTurn(
	battle: Battle,
	orders: Planned[],
	random: Random,
	discarded: CardId[] = [],
	theirs?: Move
): Played {
	const { me, foe } = battle;
	const duel = !!battle.host;
	if (theirs) battle.plans = theirs.orders;
	const first = battle.turn * BATTLE.rounds;
	const events: BattleEvent[] = [];
	const charges: number[] = [];
	const sides = { me, foe };
	/** The share of a hit that a brace stops, or 0 without one. */
	const bracing: Record<BattleSide, number> = { me: 0, foe: 0 };
	/** Who has been hit in the round that's on. */
	const struck: Record<BattleSide, boolean> = { me: false, foe: false };
	const careBy = (side: BattleSide, row: number) =>
		side === 'me' || duel ? careOf(sides[side].trained, row) : 1 + foe.trained[row].care;
	/** The maneuver that starts with the next turn. */
	let steered: { id: ManeuverId; side: BattleSide; round: number } | null = null;

	const note = (
		round: number,
		side: BattleSide,
		what: BattleEvent['what'],
		more: Partial<BattleEvent> = {}
	) => {
		charges.push(foe.charge);
		events.push({
			round: round - first,
			side,
			what,
			...more,
			hull: { me: me.hull, foe: foe.hull },
			charge: me.charge,
			shield: { me: me.shield, foe: foe.shield },
			lasting: lastingIn(round)
		});
	};
	const lastingIn = (round: number) => ({
		me: since(me.lasting, first).filter(({ until }) => until >= round - first),
		foe: since(foe.lasting, first).filter(({ until }) => until >= round - first)
	});

	const mended = (round: number, side: BattleSide, by: number, card?: CardId) => {
		const fighter = sides[side];
		const amount = Math.min(by, fighter.most - fighter.hull);
		fighter.hull += amount;
		fighter.lasting = fighter.lasting.filter(({ kind }) => kind !== 'burn');
		if (amount) note(round, side, 'repair', { amount, card });
	};

	const rule = (twist: TwistId, round: number) =>
		!!twisted(me.lasting, twist, round) || !!twisted(foe.lasting, twist, round);

	/** Whether a ship without any hull left is out, or gets another go. */
	function isDown(side: BattleSide, round: number): boolean {
		const fighter = sides[side];
		if (fighter.hull) return false;
		const life = twisted(fighter.lasting, 'lives', round);
		if (life) {
			fighter.hull = BATTLE.twist.lives;
			fighter.lasting = fighter.lasting.filter((one) => one !== life);
		}
		note(round, side, life ? 'saved' : 'down', life && { card: life.card, amount: fighter.hull });
		return !life;
	}

	/** Something bad that starts in a round, unless nothing sticks to that ship. */
	function afflict(side: BattleSide, kind: HurtKind, by: number, from: number, rounds: number) {
		const { lasting } = sides[side];
		if (!holds(lasting, 'hard', from)) lasting.push({ kind, by, from, until: from + rounds - 1 });
	}

	function apply(side: BattleSide, id: CardId, round: number, lands: number, row: number) {
		const [own, rival] = [sides[side], sides[other(side)]];
		const care = careBy(side, row);
		for (const effect of CARDS[id].effects ?? []) {
			switch (effect.kind) {
				case 'repair':
					mended(round, side, Math.round(effect.by * care), id);
					break;
				case 'charge':
					gain(own, Math.round(effect.by * care));
					break;
				case 'drain':
					gain(rival, -effect.by);
					break;
				case 'steal':
					gain(own, Math.min(effect.by, rival.charge));
					gain(rival, -effect.by);
					break;
				case 'absorb':
					own.shield += Math.round(effect.by * care);
					break;
				case 'strain':
					own.hull = Math.max(1, own.hull - effect.by);
					break;
				case 'opening':
				case 'gun': {
					const rounds = Array.from({ length: effect.rounds }, (_, at) => round + 1 + at);
					if (effect.kind === 'gun') battle.guns = [...battle.guns, ...rounds];
					else if (side === 'me') battle.openings = [...battle.openings, ...rounds];
					else battle.exposed = [...battle.exposed, ...rounds];
					break;
				}
				case 'mark':
					for (let at = lands; at < lands + effect.rounds; at++)
						(side === 'me' ? battle.openings : battle.exposed).push(at);
					break;
				case 'calm':
					own.lasting.push({
						kind: 'calm',
						by: Math.round(effect.by * care),
						from: round,
						until: round + effect.rounds - 1,
						left: effect.limit
					});
					break;
				case 'intercept': {
					const coming = rival.shots.filter(({ card }) => CARDS[card].kind === 'torpedo');
					rival.shots = rival.shots.filter((shot) => !coming.includes(shot));
					for (const { card, row } of coming)
						note(round, other(side), 'intercepted', { card, row });
					break;
				}
				case 'reverse': {
					const coming = rival.shots.filter(({ card }) => CARDS[card].kind === 'torpedo');
					rival.shots = rival.shots.filter((shot) => !coming.includes(shot));
					own.shots.push(...coming);
					break;
				}
				case 'jam':
					afflict(other(side), 'jam', 1, round + 1, effect.rounds);
					break;
				case 'scramble':
					rival.lasting = rival.lasting.filter(isHurt);
					break;
				case 'cleanse':
					own.lasting = own.lasting.filter((one) => !isHurt(one));
					break;
				case 'twist': {
					const from = round + (effect.twist === 'twice' ? 1 : 0);
					const { kind, twist, rounds } = effect;
					const holder = twist === 'parcel' ? rival : own;
					holder.lasting.push({ kind, twist, card: id, by: 1, from, until: from + rounds - 1 });
					break;
				}
				case 'train':
					own.trained[row][effect.skill] += effect.by;
					break;
				case 'mend':
				case 'guard':
				case 'mirror':
					own.lasting.push({
						kind: effect.kind,
						by:
							effect.kind === 'mend'
								? Math.round(effect.by * care)
								: Math.min(BATTLE.most[effect.kind], effect.by * care),
						from: round,
						until: round + effect.rounds - 1
					});
					break;
				case 'maneuver':
					// The later round counts, and chance decides between two in the same one.
					if (steered?.round !== round || steered.side === side || random() < 0.5)
						steered = { id: effect.maneuver, side, round };
					break;
				case 'deal':
					draw(own, own.hand.length + effect.by, random);
					break;
				case 'swap':
					[own.lasting, rival.lasting] = [rival.lasting, own.lasting];
					break;
				case 'trade':
					[own.charge, rival.charge] = [rival.charge, own.charge];
					break;
				case 'snatch': {
					for (let left = effect.by; left > 0; left--) {
						const choices = rival.hand.filter((one) => !CARDS[one].captain);
						const taken = choices[Math.floor(random() * choices.length)];
						if (!taken) break;
						rival.hand.splice(rival.hand.indexOf(taken), 1);
						own.hand.push(taken);
					}
					break;
				}
				case 'now':
					for (const [shots, force] of [
						[own.shots, BATTLE.twist.now.own],
						[rival.shots, BATTLE.twist.now.theirs]
					] as const)
						for (const shot of shots) Object.assign(shot, { lands: round, force });
					own.busy = {};
					rival.busy = {};
					break;
				case 'ram':
					for (const one of [side, other(side)]) {
						const target = sides[other(one)];
						const amount = Math.round(target.hull * effect.by);
						target.hull -= amount;
						note(round, one, 'hit', { card: id, row, amount });
					}
					break;
				case 'echo': {
					if (!rival.last) break;
					const { card, rounds } = rival.last;
					const later = round + (CARDS[card].reach?.[0] ?? 0);
					if (CARDS[card].power) shoot(side, card, row, round, later, rounds);
					else apply(side, card, round, later, row);
					break;
				}
				case 'burn':
				case 'leak':
				case 'blind':
				case 'crack':
				case 'pin':
					afflict(other(side), effect.kind, effect.by, round, effect.rounds);
					break;
				default:
					own.lasting.push({
						kind: effect.kind,
						by: effect.by,
						from: round,
						until: round + effect.rounds - 1
					});
			}
		}
	}

	/** Sends off a shot, or one a round for as many rounds. */
	function shoot(
		side: BattleSide,
		id: CardId,
		row: number,
		round: number,
		lands: number,
		rounds: number,
		times = 1
	) {
		for (let at = 0; at < rounds * times; at++)
			sides[side].shots.push({ card: id, row, fired: round, lands: lands + (at % rounds) });
		if (rounds > 1) sides[side].busy[row] = round + rounds - 1;
		note(round, side, CARDS[id].kind === 'torpedo' ? 'launch' : 'fire', { card: id, row });
	}

	/** Puts a card back in a player's hand, for an order that came to nothing. */
	function takeBack(side: BattleSide, id: CardId) {
		if ((side === 'foe' && !duel) || isStanding(id)) return;
		sides[side].hand.push(id);
	}

	function carryOut(side: BattleSide, order: Planned | undefined, round: number, jammed: boolean) {
		const fighter = sides[side];
		if (jammed) {
			const card =
				order && order.card !== 'charge' && order.card !== 'brace' ? order.card : undefined;
			if (card) takeBack(side, card);
			return note(round, side, 'jammed', { card, row: order?.row });
		}
		if (!order || order.card === 'charge') {
			gain(fighter, BATTLE.charge.order);
			return note(round, side, 'charge', { row: order?.row });
		}
		if (order.card === 'brace') {
			bracing[side] = Math.min(BATTLE.most.brace, BATTLE.brace * careBy(side, order.row));
			return note(round, side, 'brace', { row: order.row });
		}
		const { card: id, row, rounds, lands } = order;
		const card = CARDS[id];
		const off =
			side === 'me' || duel ? discountOf(fighter.trained, row, id) : foe.trained[row].thrift;
		const cost = costOf(card, rounds, off);
		if (cost > fighter.charge) {
			takeBack(side, id);
			return note(round, side, 'spent', { card: id, row });
		}
		fighter.charge -= cost;
		if (!does(id, 'echo')) fighter.last = { card: id, rounds };
		const times = twisted(fighter.lasting, 'twice', round) ? 2 : 1;
		if (!card.power) {
			note(round, side, 'play', { card: id, row });
			const played = events.at(-1)!;
			const place = events.length - 1;
			for (let at = 0; at < times; at++) apply(side, id, round, lands, row);
			played.charge = me.charge;
			charges[place] = foe.charge;
			played.shield = { me: me.shield, foe: foe.shield };
			played.lasting = lastingIn(round);
			return;
		}
		shoot(side, id, row, round, lands, rounds, times);
	}

	/** Returns whether it brought the other ship down. */
	function land(side: BattleSide, shot: Shot, round: number, spoiled: boolean): boolean {
		const [own, rival] = [sides[side], sides[other(side)]];
		const card = CARDS[shot.card];
		const { row } = shot;
		const homing = card.kind === 'torpedo';
		const against = (id: AceId) => (side === 'me' ? aceOf(battle.opponent, id) : 0);
		if (homing && (holds(rival.lasting, 'decoy', round) || random() < against('chaff'))) {
			note(round, side, 'intercepted', { card: shot.card, row });
			return false;
		}
		const opening = (side === 'me' ? battle.openings : battle.exposed).includes(round);
		const on = maneuverIn(battle, turnOf(round))?.id;
		const dodges = !homing && !holds(rival.lasting, 'pin', round);
		const chance =
			card.aim! +
			own.trained[row].aim +
			holds(own.lasting, 'aim', round) -
			holds(own.lasting, 'blind', round) -
			(on === 'into-clouds' && !homing ? BATTLE.maneuver.miss : 0) -
			(dodges ? holds(rival.lasting, 'dodge', round) : 0);
		const sure = !!twisted(own.lasting, 'certain', round);
		const loaded = !!twisted(rival.lasting, 'opposite', round);
		let amount = 0;
		let hit = false;
		for (let left = card.hits ?? 1; left > 0; left--) {
			const hits = opening || card.kind === 'heavy' || sure || random() < chance;
			if (spoiled || hits === loaded) continue;
			hit = true;
			amount += card.power! * (1 + (random() * 2 - 1) * BATTLE.spread);
		}
		if (!hit || (struck[other(side)] && twisted(rival.lasting, 'once', round))) {
			if (twisted(own.lasting, 'again', round))
				own.shots.push({ ...shot, lands: round + 1, again: true });
			note(round, side, 'miss', { card: shot.card, row });
			return false;
		}
		struck[other(side)] = true;
		amount *= 1 + holds(own.lasting, 'boost', round);
		amount *=
			1 + own.trained[row].power + ((side === 'me' || duel) && shootsWell(row) ? BATTLE.posts.power : 0);
		if (opening) amount *= BATTLE.opening;
		const covered = !opening && battle.cover[other(side)].includes(round);
		if (covered) amount *= 1 - BATTLE.cover;
		if (homing && side === 'foe') amount *= 1 + aceOf(battle.opponent, 'warheads');
		if (card.power! < BATTLE.small && !card.pierces) amount *= 1 - against('plates');
		amount *= 1 + rangeOf(on);
		const braced = !!bracing[other(side)] && !card.pierces;
		if (braced) amount *= 1 - bracing[other(side)];
		amount *= 1 + holds(rival.lasting, 'crack', round);
		if (!card.pierces) amount *= 1 - holds(rival.lasting, 'guard', round);
		if (twisted(own.lasting, 'coin', round) && random() < 0.5) amount *= 2;
		amount *= shot.force ?? 1;
		if (twisted(rival.lasting, 'certain', round)) amount *= BATTLE.twist.certain;
		if (rule('underdog', round) && own.hull / own.most < rival.hull / rival.most)
			amount *= BATTLE.twist.underdog;
		if (twisted(own.lasting, 'even', round)) amount = Math.max(BATTLE.twist.even, amount);
		amount = Math.round(amount);
		if (twisted(rival.lasting, 'toll', round)) gain(own, -BATTLE.twist.toll);
		if (twisted(rival.lasting, 'kind', round)) {
			note(round, side, 'hit', { card: shot.card, row, amount: 0 });
			mended(round, other(side), amount);
			return false;
		}
		const taken = side === 'foe' ? Math.min(me.charge, aceOf(battle.opponent, 'thief')) : 0;
		gain(me, -taken);
		gain(foe, taken);
		if (card.electronic) rival.shield = 0;
		const soaked = Math.min(rival.shield, amount);
		rival.shield -= soaked;
		rival.hull = Math.max(0, rival.hull - (amount - soaked));
		if (twisted(rival.lasting, 'scrap', round))
			gain(rival, Math.floor((amount - soaked) / BATTLE.twist.scrap));
		const calm = rival.lasting.filter((one) => one.kind === 'calm');
		for (const one of calm) one.left! -= amount - soaked;
		rival.lasting = rival.lasting.filter(({ left = 0 }) => left >= 0);
		for (const effect of card.effects ?? []) {
			if (effect.kind === 'drain') gain(rival, -effect.by);
			if (effect.kind === 'jam') afflict(other(side), 'jam', 1, round + 1, effect.rounds);
			if (effect.kind === 'burn' || effect.kind === 'crack')
				afflict(other(side), effect.kind, effect.by, round + 1, effect.rounds);
		}
		const handed = own.lasting.filter(({ twist }) => twist === 'parcel');
		own.lasting = own.lasting.filter((one) => !handed.includes(one));
		rival.lasting.push(...handed);
		note(round, side, 'hit', {
			card: shot.card,
			row,
			amount,
			opening,
			braced,
			...(covered ? { covered } : {})
		});
		if (twisted(own.lasting, 'leech', round))
			mended(round, side, Math.round((amount - soaked) * BATTLE.twist.leech));
		if (rival.hull && calm.some(({ left }) => left! < 0)) note(round, other(side), 'undone');
		const back =
			card.kind === 'cannon' ? Math.round(amount * holds(rival.lasting, 'mirror', round)) : 0;
		if (rival.hull && back) {
			own.hull = Math.max(1, own.hull - back);
			note(round, side, 'mirrored', { amount: back });
		}
		return isDown(other(side), round);
	}

	for (const [{ hand }, given] of [
		[me, orders],
		[foe, theirs?.orders ?? []]
	] as const)
		for (const { card } of given) {
			if (card === 'charge' || card === 'brace' || isStanding(card)) continue;
			hand.splice(hand.indexOf(card), 1);
		}

	for (let round = first; round < first + BATTLE.rounds; round++) {
		bracing.me = bracing.foe = 0;
		struck.me = struck.foe = false;
		const jammed = {
			me: !!holds(me.lasting, 'jam', round),
			foe: !!holds(foe.lasting, 'jam', round)
		};
		// Between two players, chance decides who's a moment quicker in each round.
		const going: BattleSide[] = duel && random() < 0.5 ? ['foe', 'me'] : ['me', 'foe'];
		for (const side of going)
			carryOut(
				side,
				(side === 'me' ? orders : battle.plans).find((one) => one.round === round),
				round,
				jammed[side]
			);
		for (const side of ['me', 'foe'] as const) {
			const mend = holds(sides[side].lasting, 'mend', round);
			if (mend) mended(round, side, mend);
			const fixed = side === 'foe' && aceOf(battle.opponent, 'fixer');
			if (fixed && !holds(foe.lasting, 'burn', round)) mended(round, side, fixed);
			gain(sides[side], -holds(sides[side].lasting, 'leak', round));
		}
		for (const side of ['me', 'foe'] as const) {
			const late = twisted(sides[side].lasting, 'late', round);
			if (!late) continue;
			for (const shot of sides[other(side)].shots)
				if (shot.lands === round) shot.lands = late.until + 1;
		}
		const spoiled = rule('squawk', round) ? (random() < 0.5 ? 'me' : 'foe') : null;
		for (const side of going) {
			const fighter = sides[side];
			const landing = fighter.shots.filter(({ lands }) => lands === round);
			fighter.shots = fighter.shots.filter(({ lands }) => lands > round);
			for (const shot of landing)
				if (land(side, shot, round, spoiled === side))
					return { events, charges, won: side === 'me' };
		}
		for (const side of ['me', 'foe'] as const)
			for (const { kind, by, until } of sides[side].lasting)
				if (kind === 'calm' && until === round) mended(round, side, by);
		for (const side of going.toReversed()) {
			const fighter = sides[side];
			for (const { twist, until, card } of fighter.lasting) {
				if (twist !== 'parcel' || until !== round) continue;
				const amount = Math.min(fighter.hull, BATTLE.twist.parcel);
				fighter.hull -= amount;
				note(round, other(side), 'hit', { card, row: 0, amount });
				if (isDown(side, round)) return { events, charges, won: side === 'foe' };
			}
		}
		for (const side of going.toReversed()) {
			const fighter = sides[side];
			const amount = Math.min(fighter.hull, holds(fighter.lasting, 'burn', round));
			if (!amount) continue;
			fighter.hull -= amount;
			note(round, side, 'burn', { amount });
			if (!isDown(side, round)) continue;
			return { events, charges, won: side === 'foe' };
		}
	}

	battle.turn++;
	if (battle.turn >= BATTLE.turns) {
		const [own, rival] = [me.hull / me.most, foe.hull / foe.most];
		return { events, charges, won: own > rival, ...(duel && own === rival ? { even: true } : {}) };
	}
	const next = battle.turn * BATTLE.rounds;
	for (const fighter of [me, foe]) {
		fighter.lasting = fighter.lasting.filter(({ until }) => until >= next);
	}
	gain(me, BATTLE.charge.turn);
	gain(foe, battle.opponent.reactor);
	const drawAgain = (fighter: Fighter, thrown: CardId[]) => {
		const { hand } = fighter;
		for (const card of thrown) if (hand.includes(card)) hand.splice(hand.indexOf(card), 1);
		draw(fighter, Math.min(BATTLE.hand, hand.length + BATTLE.draw), random);
	};
	drawAgain(me, discarded);
	if (duel) drawAgain(foe, theirs?.discarded ?? []);
	battle.plans = battle.plans.filter(({ round }) => round >= next);
	const started = steered as { id: ManeuverId; side: BattleSide } | null;
	if (started) {
		const { id, side } = started;
		const until = battle.turn + BATTLE.maneuver.turns - 1;
		battle.maneuver = id === 'hold-steady' ? null : { id, side, from: battle.turn, until };
	}
	layOut(battle, battle.turn + 1, random);
	if (duel) return { events, charges, won: null };
	steerBack(battle, random);
	battle.plans = [...battle.plans, ...plan(battle, battle.turn + 1, random)];
	react(battle, random);
	return { events, charges, won: null };
}

export function forecastOf(battle: Battle): ForecastRound[] {
	const first = battle.turn * BATTLE.rounds;
	const { foe, me, plans, openings, exposed, cover, guns } = battle;
	// Nobody can say what another player will do, only how well each ship is placed for it.
	if (battle.host) {
		const position = (locks: number[], covered: number[], round: number) =>
			locks.includes(round) ? 'heavy' : covered.includes(round) ? 'quiet' : 'medium';
		return Array.from({ length: WINDOW }, (_, at) => first + at).map((round) => ({
			danger: position(exposed, cover.me, round),
			theirs: position(openings, cover.foe, round),
			opening: openings.includes(round),
			gun: guns.includes(round)
		}));
	}
	const damage = Array<number>(WINDOW).fill(0);
	const add = (id: CardId, lands: number) => {
		const { kind, power = 0, hits = 1, aim = 1 } = CARDS[id];
		if (lands < first || lands >= first + WINDOW) return;
		const on = maneuverIn(battle, turnOf(lands))?.id;
		const homing = kind === 'torpedo';
		const miss = on === 'into-clouds' && !homing && kind !== 'heavy' ? BATTLE.maneuver.miss : 0;
		damage[lands - first] +=
			power *
			hits *
			(homing ? 1 + aceOf(battle.opponent, 'warheads') : 1) *
			(exposed.includes(lands)
				? BATTLE.opening
				: (Math.min(1, aim) - miss) * (cover.me.includes(lands) ? 1 - BATTLE.cover : 1)) *
			(1 + rangeOf(on));
	};
	for (const { card, lands } of foe.shots) add(card, lands);
	for (const { card, lands, rounds } of plans)
		if (card !== 'charge' && card !== 'brace')
			for (let at = 0; at < rounds; at++) add(card, lands + at);
	return damage.map((amount, at) => ({
		danger:
			amount >= me.most * BATTLE.danger.heavy
				? 'heavy'
				: amount >= me.most * BATTLE.danger.medium
					? 'medium'
					: 'quiet',
		opening: openings.includes(first + at),
		gun: guns.includes(first + at),
		exposed: exposed.includes(first + at),
		cover: { me: cover.me.includes(first + at), foe: cover.foe.includes(first + at) }
	}));
}

/** What's lasting on a ship, with its rounds from another one on. */
const since = (lasting: Lasting[], first: number): Lasting[] =>
	lasting.map((one) => ({ ...one, from: one.from - first, until: one.until - first }));

export const rivalOf = ({ id, name, helmet, shipClass }: Opponent): CardRival => ({
	id,
	name,
	helmet,
	shipClass
});

export function viewOf(battle: Battle): BattleView {
	const { id, opponent, host, starter, turn, me, foe } = battle;
	const first = turn * BATTLE.rounds;
	return {
		id,
		opponent: opponent.id,
		...(host ? { rival: rivalOf(opponent), starter } : {}),
		turn,
		hull: { me: me.hull, foe: foe.hull },
		most: { me: me.most, foe: foe.most },
		shield: { me: me.shield, foe: foe.shield },
		charge: me.charge,
		hand: [...me.hand],
		trained: me.trained.map((one) => ({ ...one })),
		pile: me.pile.length,
		forecast: forecastOf(battle),
		flying: (['me', 'foe'] as const).flatMap((side) =>
			(side === 'me' ? me : foe).shots.map((shot) => ({
				...shot,
				lands: shot.lands - first,
				fired: shot.fired - first,
				side
			}))
		),
		lasting: {
			me: since(me.lasting, first),
			foe: since(foe.lasting, first)
		},
		maneuver: maneuverOn(battle)
	};
}

function maneuverOn(battle: Battle): ManeuverView | null {
	const on = maneuverIn(battle, battle.turn);
	return on ? { id: on.id, side: on.side, left: on.until - battle.turn + 1 } : null;
}

/** A game between two players for someone who's watching, without what only one of them knows. */
export const watchedView = (battle: Battle): BattleView => ({
	...viewOf(battle),
	host: rivalOf(battle.host!),
	charge: 0,
	hand: [],
	pile: 0,
	trained: untrained()
});

/** The same for what happened in a turn. */
export const watchedEvents = (
	side: BattleSide,
	played: Pick<Played, 'events' | 'charges'>
): BattleEvent[] =>
	eventsFor(side, played).map(({ card, row, ...event }) => {
		const kept = event.what === 'jammed' || event.what === 'spent';
		return { ...event, ...(kept ? {} : { card, row }), charge: 0 };
	});

/** The card an order carries out, or null for a basic one. */
export function cardIdOf({ hand }: BattleView, { card }: Pick<BattleOrder, 'card'>): CardId | null {
	if (typeof card === 'number') return hand[card];
	return card === 'charge' || card === 'brace' ? null : card;
}

const cardIn = (view: BattleView, order: BattleOrder) => {
	const id = cardIdOf(view, order);
	return id === null ? null : CARDS[id];
};

/** The charge left after each round of a turn's orders, as `chargeOver`. */
export const chargeWith = (view: BattleView, orders: BattleOrder[]) =>
	chargeOver(view.charge, [
		...Array.from({ length: BATTLE.rounds }, (_, round) => ({ round, cost: 0 })).filter(
			({ round }) => jammedIn(view, round)
		),
		...orders.map(({ row, round, card, rounds }) => {
			const id = typeof card === 'number' ? view.hand[card] : card;
			const { trained } = view;
			return spendingOf(round, id, rounds, discountOf(trained, row, id), careOf(trained, row));
		})
	]);

/** Whether the pilot's own ship is known to be jammed in a round of this turn. */
export const jammedIn = ({ lasting }: BattleView, round: number): boolean =>
	lasting.me.some(({ kind, from, until }) => kind === 'jam' && from <= round && until >= round);

/** The forecast, with the target locks and big gun rounds that a turn's orders add. */
export function forecastWith(view: BattleView, orders: BattleOrder[]): ForecastRound[] {
	const next = view.forecast.map((round) => ({ ...round }));
	const lockOn = (round: ForecastRound) => {
		round.opening = true;
		if (round.theirs) round.theirs = 'heavy';
	};
	for (const order of orders)
		for (const effect of cardIn(view, order)?.effects ?? [])
			if (effect.kind === 'mark')
				for (const round of next.slice(order.lands!, order.lands! + effect.rounds)) lockOn(round);
			else if (effect.kind === 'opening' || effect.kind === 'gun')
				for (const round of next.slice(order.round + 1, order.round + 1 + effect.rounds))
					if (effect.kind === 'gun') round.gun = true;
					else lockOn(round);
	return next;
}

/** The last round of a turn in which a crew is still busy with what it fired earlier, or -1. */
export const busyUntil = ({ flying }: BattleView, row: number): number =>
	flying.reduce(
		(last, shot) =>
			shot.side === 'me' && !shot.again && shot.row === row && CARDS[shot.card].kind === 'repeater'
				? Math.max(last, shot.lands)
				: last,
		-1
	);

/** What's wrong with an order. */
export interface OrderProblem {
	kind: 'alone' | 'twice' | 'gunner' | 'round' | 'jammed' | 'firing' | 'gun' | 'charge';
	text: string;
}

/** Why an order can't be carried out along with the others of its turn, or null if it can. */
export function problemWith(
	view: BattleView,
	orders: BattleOrder[],
	order: BattleOrder
): OrderProblem | null {
	const others = orders.filter(({ row, round }) => row !== order.row || round !== order.round);
	const { round } = order;
	const card = cardIn(view, order);
	if (card?.alone && others.length)
		return { kind: 'alone', text: 'That has to be the only order of the turn' };
	const only = others.find((one) => cardIn(view, one)?.alone);
	if (only)
		return { kind: 'alone', text: `Nobody else gets an order with ${cardIn(view, only)!.name}` };
	if (card && !isStanding(order.card) && others.some((one) => cardIn(view, one) === card))
		return { kind: 'twice', text: `One ${card.name} a turn is the most` };
	if (card?.kind === 'maneuver' && others.some((one) => cardIn(view, one)?.kind === 'maneuver'))
		return { kind: 'twice', text: 'One maneuver a turn is the most' };
	if (others.some(({ row }) => row === order.row))
		return {
			kind: 'gunner',
			text: 'They have an order already. Right-click it to take it back'
		};
	if (others.some((one) => one.round === round))
		return { kind: 'round', text: `Somebody else goes in round ${round + 1} already` };
	if (jammedIn(view, round))
		return {
			kind: 'jammed',
			text: 'Your ship is jammed then, and nothing would happen'
		};
	if (busyUntil(view, order.row) >= round)
		return { kind: 'firing', text: 'They’re still firing from last turn' };
	if (card?.kind === 'heavy' && !forecastWith(view, others)[round].gun)
		return { kind: 'gun', text: 'That only fires in a round with an orange corner' };
	if (chargeWith(view, [...others, order])) return null;
	const cost = card ? costFrom(view, order.row, cardIdOf(view, order)!, order.rounds) : 0;
	const before = chargeWith(view, others);
	const left = round ? (before?.[round - 1] ?? 0) : view.charge;
	return cost > left
		? {
				kind: 'charge',
				text: `That costs ${cost} charge, and you’ll only have ${left} in round ${round + 1}`
			}
		: {
				kind: 'charge',
				text: 'Then there’s not enough charge for the orders after it'
			};
}
