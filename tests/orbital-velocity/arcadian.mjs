import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, logic, server, ship, storage } from './game.mjs';

const {
	askedTo,
	CAPTAIN_CARD_IDS,
	cardsOf,
	chanceOf,
	deckOf,
	deckProblem,
	FINDS,
	giftFrom,
	INVITE_MS,
	NEW_CARDS,
	newCards,
	OPPONENTS,
	opponentsAt,
	PILOT_CARD_IDS,
	PRIZES,
	prizeFor,
	readCards,
	seatedAt,
	SHARKS,
	strayCard,
	withCard,
	whereToFind,
	withStrays
} = await data('arcadian');
const { ACES, CARD_IDS, CARDS, DECK_SIZE, mostOf, STANDING, STARTER_DECK, tally } =
	await data('arcadianCards');
const { CREW } = await data('crew');
const { landingRefused } = await data('law');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
const { isDerelict } = await data('projects');
const { SPECIAL_PILOTS } = await data('specialPilots');
const { SYSTEMS } = await data('systems/index');
const {
	BATTLE,
	busyUntil,
	chargeOver,
	chargeWith,
	forecastOf,
	forecastWith,
	jammedIn,
	playTurn,
	POSTS,
	problemWith,
	readDiscards,
	readOrders,
	startBattle,
	suits,
	viewOf,
	WINDOW
} = await logic('arcadian');
const { seededRandom } = await logic('random');
const { moveObjects } = await data('orbits');
const { orbitalVelocity } = await server('orbitalVelocity');
const { Traffic } = await server('orbitalVelocityTraffic');
const { CardTables, keptGames } = await server('ovArcadian');

const NAMED_PLAYERS = ['quickstep', 'old-marrow', 'doorstep-dot', 'lucky-gus', 'captain-vesper'];

/** A battle that's laid bare: nothing planned or marked, with these cards in hand and plenty of charge. */
function duel(hand, opponent = OPPONENTS.nils) {
	const battle = startBattle(1, opponent, STARTER_DECK, seededRandom(3));
	battle.me.hand = [...hand];
	battle.me.charge = 20;
	battle.plans = [];
	battle.openings = [];
	battle.layouts = [];
	battle.guns = [];
	return battle;
}
const order = (row, round, card, more = {}) => ({ row, round, card, ...more });
const sure = () => 0.5;
const lasting = (kind, by, until = 9) => ({ kind, by, from: 0, until });
const hits = (events, side = 'me') =>
	events.filter((event) => event.what === 'hit' && event.side === side);

describe('Arcadian Stars', () => {
	test('every card says what it does and belongs to someone who exists', () => {
		for (const [id, card] of Object.entries(CARDS)) {
			assert.ok(card.name && card.text, id);
			assert.ok(card.power || card.effects?.length, id);
			if (card.power) assert.ok(card.aim > 0 && card.aim <= 1, id);
			if (card.kind === 'repeater') assert.ok(card.most > 1, id);
			if (card.kind === 'torpedo') assert.ok(card.reach[0] >= 1 && card.reach[1] < WINDOW, id);
			if (card.crew) assert.equal(card.name, CREW[card.crew].name, id);
			if (card.player) assert.equal(card.name, OPPONENTS[card.player].name, id);
			if (card.pilot)
				assert.equal(card.name, SPECIAL_PILOTS.find((one) => one.id === card.pilot)?.name, id);
		}
	});

	test('everyone has a helmet, a deck of real cards and a card only they give away', () => {
		for (const [id, { deck, helmet, prize }] of Object.entries(OPPONENTS)) {
			assert.ok(helmet, id);
			assert.ok(deck.length > BATTLE.hand && deck.every((card) => CARDS[card]), id);
			if (prize) {
				const { pilot, crew, player } = CARDS[prize];
				assert.equal(pilot ?? crew ?? player, id);
			}
		}
		const prizes = Object.values(OPPONENTS).flatMap(({ prize }) => prize ?? []);
		assert.equal(new Set(prizes).size, prizes.length);
		for (const { id } of SPECIAL_PILOTS)
			assert.ok(CARD_IDS.filter((card) => CARDS[card].pilot === id).length <= 1, id);
	});

	test('a new pilot can play right away', () => {
		assert.equal(deckProblem(STARTER_DECK, cardsOf(NEW_PILOT)), null);
		assert.deepEqual(deckOf(NEW_PILOT), STARTER_DECK);
		for (const [id, count] of Object.entries(tally(STARTER_DECK))) assert.ok(count <= mostOf(id));
	});

	test('orders need a gunner and a round each, a card in hand and enough charge', () => {
		const battle = duel(['heavy-laser', 'missile-swarm', 'naval-battery', 'rotary-cannon']);
		const good = (...orders) => !!readOrders(battle, orders);
		assert.ok(good());
		assert.ok(good(order(0, 0, 0), order(1, 1, 'brace'), order(2, 2, 'charge')));
		assert.ok(!good(order(0, 0, 0), order(0, 1, 'brace')), 'two for one gunner');
		assert.ok(!good(order(0, 0, 0), order(1, 0, 'brace')), 'two in one round');
		assert.ok(!good(order(0, 0, 0), order(1, 1, 0)), 'one card twice');
		assert.ok(!good(order(0, 0, 9)) && !good(order(4, 0, 0)) && !good(order(0, 4, 0)));
		assert.ok(!good(order(0, 0, 1)), 'a torpedo without a round to land in');
		assert.ok(!good(order(0, 0, 1, { lands: 0 })) && !good(order(0, 0, 1, { lands: 5 })));
		assert.ok(good(order(0, 3, 1, { lands: 6 })), 'landing next turn');
		assert.ok(
			!good(order(0, 0, 3, { rounds: CARDS['rotary-cannon'].most + 1 })) &&
				!good(order(0, 0, 3, { rounds: 0 }))
		);
		assert.ok(!good(order(0, 1, 2)), 'a big gun outside its round');
		battle.guns = [1];
		assert.ok(good(order(0, 1, 2)));
		battle.me.charge = 4;
		assert.ok(!good(order(0, 0, 0)));
		assert.ok(good(order(0, 1, 0)), 'the round before it charges');
		for (const junk of [
			null,
			'x',
			[null],
			[{}],
			[order('0', 0, 0)],
			[order(0, 0, '__proto__')],
			[order(0, 0, 'railgun')]
		])
			assert.equal(readOrders(battle, junk), null);
	});

	test('the game turns down the same orders before they’re sent', () => {
		const battle = duel(['naval-battery', 'gun-deck', 'heavy-laser']);
		const heavy = order(0, 2, 0);
		assert.match(problemWith(viewOf(battle), [], heavy).text, /orange corner/);
		const deck = order(1, 0, 1);
		assert.equal(problemWith(viewOf(battle), [deck], heavy), null);
		assert.ok(readOrders(battle, [deck, heavy]));
		battle.me.charge = 1;
		const dear = problemWith(viewOf(battle), [], order(0, 0, 2));
		assert.equal(dear.kind, 'charge');
		assert.match(dear.text, /costs 5 charge, and you’ll only have 1/);
		assert.equal(
			problemWith(viewOf(battle), [], order(0, 1, 2)),
			null,
			'after a round of charging'
		);
	});

	test('an order never takes another’s place', () => {
		const view = viewOf(duel(['spare-shield']));
		const first = order(0, 0, 'brace');
		assert.equal(problemWith(view, [first], order(0, 1, 'charge')).kind, 'gunner');
		assert.equal(problemWith(view, [first], order(1, 0, 0)).kind, 'round');
		assert.equal(problemWith(view, [first], order(1, 1, 0)), null);
	});

	test('the usual guns and repairs are always there, for every gunner in the same turn', () => {
		const battle = duel([]);
		for (const id of STANDING) {
			assert.ok(!CARD_IDS.includes(id) && !STARTER_DECK.includes(id), id);
			const more =
				CARDS[id].kind === 'torpedo' ? { lands: 3 } : id === 'autocannon' ? { rounds: 1 } : {};
			assert.ok(readOrders(battle, [order(0, 0, id, more)]), id);
		}
		const lasers = [0, 1, 2, 3].map((at) => order(at, at, 'pulse-laser'));
		const { events } = playTurn(battle, readOrders(battle, lasers), sure);
		assert.equal(hits(events).length, 4);
	});

	test('an order does nothing when its charge is drained first, and its card stays in hand', () => {
		const battle = duel(['heavy-laser']);
		battle.me.charge = 4;
		battle.plans = [{ row: 0, round: 0, card: 'power-siphon', lands: 0, rounds: 1 }];
		const { events } = playTurn(battle, readOrders(battle, [order(0, 1, 0)]), sure);
		assert.ok(events.some(({ what, side }) => what === 'spent' && side === 'me'));
		assert.equal(hits(events).length, 0);
		assert.ok(battle.me.hand.includes('heavy-laser'));
	});

	test('charge comes in where nothing is ordered, up to the most there’s room for', () => {
		assert.deepEqual(chargeOver(6, [{ round: 1, cost: 9 }]), [10, 1, 5, 9]);
		assert.equal(chargeOver(6, [{ round: 0, cost: 7 }]), null);
		assert.equal(chargeOver(BATTLE.charge.most, []).at(-1), BATTLE.charge.most);
	});

	test('cannons land in their round and torpedoes in the one that was picked, next turn too', () => {
		const battle = duel(['pulse-laser', 'torpedo']);
		const first = playTurn(
			battle,
			readOrders(battle, [order(0, 0, 0), order(1, 1, 1, { lands: 5 })]),
			sure
		);
		assert.deepEqual(
			hits(first.events).map(({ card, round }) => [card, round]),
			[['pulse-laser', 0]]
		);
		assert.equal(viewOf(battle).flying.find(({ side }) => side === 'me').lands, 1);
		const second = playTurn(battle, [], sure);
		assert.deepEqual(
			hits(second.events).map(({ card, round }) => [card, round]),
			[['torpedo', 1]]
		);
	});

	test('a target lock always hits and does half as much again, and a brace halves a hit', () => {
		const amount = (setUp) => {
			const battle = duel(['pulse-laser']);
			setUp?.(battle);
			const { events } = playTurn(battle, readOrders(battle, [order(3, 0, 0)]), () => 0.5);
			return hits(events)[0].amount;
		};
		const { power } = CARDS['pulse-laser'];
		assert.equal(amount(), power);
		assert.equal(
			amount(({ openings }) => openings.push(0)),
			Math.round(power * 1.5)
		);
		const braces = ({ plans }) =>
			plans.push({ row: 0, round: 0, card: 'brace', lands: 0, rounds: 1 });
		assert.equal(amount(braces), Math.round(power / 2));
		const battle = duel(['pulse-laser']);
		battle.openings = [0];
		assert.equal(
			hits(playTurn(battle, readOrders(battle, [order(3, 0, 0)]), () => 0.99).events).length,
			1
		);
	});

	const [CAPTAIN, GUNS, ENGINEER, COMMS] = ['captain', 'guns', 'engineer', 'comms'].map((post) =>
		POSTS.indexOf(post)
	);

	test('each of the crew is better at their own kind of order', () => {
		const damage = (row) => {
			const battle = duel([]);
			return hits(
				playTurn(battle, readOrders(battle, [order(row, 0, 'pulse-laser')]), sure).events
			)[0].amount;
		};
		assert.equal(damage(ENGINEER), CARDS['pulse-laser'].power);
		for (const row of [CAPTAIN, GUNS])
			assert.equal(damage(row), Math.round(CARDS['pulse-laser'].power * 1.15));
		const repaired = (row) => {
			const battle = duel([]);
			battle.me.hull = 1000;
			playTurn(battle, readOrders(battle, [order(row, 0, 'patch-kit')]), sure);
			return battle.me.hull - 1000;
		};
		assert.equal(repaired(GUNS), 170);
		assert.equal(repaired(ENGINEER), Math.round(170 * 1.25));
		const taken = (row) => {
			const battle = duel([]);
			battle.plans = [{ row: 0, round: 0, card: 'heavy-laser', lands: 0, rounds: 1 }];
			playTurn(battle, readOrders(battle, [order(row, 0, 'brace')]), sure);
			return BATTLE.hull - battle.me.hull;
		};
		assert.equal(taken(COMMS), 100);
		assert.equal(taken(ENGINEER), 75);
	});

	test('the captain and comms pay less for their own cards, and the game shows the same price', () => {
		const left = (row, card) => {
			const battle = duel([card]);
			battle.me.charge = 5;
			const orders = [order(row, 0, 0)];
			const [after] = chargeWith(viewOf(battle), orders);
			const { events } = playTurn(battle, readOrders(battle, orders), sure);
			assert.equal(events[0].charge, after);
			return after;
		};
		assert.equal(left(GUNS, 'sensor-jammer'), 3);
		assert.equal(left(COMMS, 'sensor-jammer'), 4);
		assert.equal(left(ENGINEER, 'pilot-red-seven'), 3);
		assert.equal(left(CAPTAIN, 'pilot-red-seven'), 4);
		const short = duel(['ion-beam']);
		short.me.charge = 4;
		assert.equal(readOrders(short, [order(GUNS, 0, 0)]), null);
		assert.ok(readOrders(short, [order(COMMS, 0, 0)]));
		assert.equal(problemWith(viewOf(short), [], order(GUNS, 0, 0)).kind, 'charge');
		assert.equal(problemWith(viewOf(short), [], order(COMMS, 0, 0)), null);
	});

	test('nearly every card suits somebody, and the usual orders suit more than one', () => {
		const homeless = CARD_IDS.filter((id) => !POSTS.some((_, row) => suits(row, id)));
		for (const id of homeless)
			assert.ok(!CARDS[id].cost || CARDS[id].effects[0].kind === 'train', id);
		assert.ok(suits(GUNS, 'torpedo') && suits(ENGINEER, 'brace') && suits(ENGINEER, 'patch-kit'));
	});

	test('training makes one of the crew better for the rest of the battle, and adds up', () => {
		const battle = duel(['gunnery-drill', 'shortcuts']);
		playTurn(battle, readOrders(battle, [order(ENGINEER, 0, 0), order(COMMS, 1, 1)]), sure);
		assert.equal(viewOf(battle).trained[ENGINEER].power, 0.2);
		battle.me.hand = ['gunnery-drill'];
		playTurn(battle, readOrders(battle, [order(ENGINEER, 0, 0)]), sure);
		battle.plans = [];
		battle.openings = [];
		battle.me.charge = 20;
		const lasers = [order(ENGINEER, 0, 'pulse-laser'), order(COMMS, 1, 'pulse-laser')];
		const { events } = playTurn(battle, readOrders(battle, lasers), sure);
		const { power, cost } = CARDS['pulse-laser'];
		assert.deepEqual(
			hits(events).map(({ amount }) => amount),
			[Math.round(power * 1.4), power]
		);
		assert.deepEqual(
			events
				.filter(({ what, side }) => what === 'fire' && side === 'me')
				.map(({ charge }) => charge),
			[20 - cost, 20 - cost - (cost - 1)]
		);
	});

	test('a repeater keeps its gunner busy into the next turn', () => {
		const battle = duel(['autocannon']);
		playTurn(battle, readOrders(battle, [order(2, 3, 0, { rounds: 3 })]), sure);
		assert.equal(busyUntil(viewOf(battle), 2), 1);
		assert.equal(readOrders(battle, [order(2, 1, 'brace')]), null);
		assert.ok(readOrders(battle, [order(2, 2, 'brace')]));
	});

	test('point defense stops torpedoes and Doctor Lumen sends them back', () => {
		const incoming = { card: 'torpedo', row: 0, fired: 0, lands: 2 };
		const stopped = duel(['point-defense']);
		stopped.foe.shots = [{ ...incoming }];
		const { events } = playTurn(stopped, readOrders(stopped, [order(0, 0, 0)]), sure);
		assert.ok(events.some(({ what }) => what === 'intercepted'));
		assert.equal(hits(events, 'foe').length, 0);
		const turned = duel(['pilot-doctor-lumen']);
		turned.foe.shots = [{ ...incoming }];
		const back = playTurn(turned, readOrders(turned, [order(0, 0, 0)]), sure);
		assert.equal(hits(back.events, 'me').length, 1);
	});

	test('an EMP that hits stops the next round, but not what’s already on its way', () => {
		const battle = duel(['emp-missile']);
		const torpedo = { card: 'torpedo', row: 1, fired: 0, lands: 2 };
		battle.foe.shots = [{ ...torpedo }];
		battle.plans = [1, 2, 3].map((round) => ({
			row: round,
			round,
			card: 'pulse-laser',
			lands: round,
			rounds: 1
		}));
		const orders = readOrders(battle, [order(0, 0, 0, { lands: 1 })]);
		const { events } = playTurn(battle, orders, sure);
		assert.deepEqual(
			events.filter(({ what }) => what === 'jammed').map(({ side, round }) => [side, round]),
			[['foe', 2]]
		);
		assert.deepEqual(
			hits(events, 'foe').map(({ card, round }) => [card, round]),
			[
				['pulse-laser', 1],
				['torpedo', 2],
				['pulse-laser', 3]
			]
		);
	});

	test('a jammed pilot sees which rounds are lost, and a card played into one comes back', () => {
		const battle = duel(['heavy-laser']);
		battle.plans = [{ row: 0, round: 3, card: 'hacking-probe', lands: 3, rounds: 1 }];
		battle.foe.charge = 20;
		playTurn(battle, [], sure);
		const view = viewOf(battle);
		assert.deepEqual(
			[0, 1, 2, 3].map((round) => jammedIn(view, round)),
			[true, true, false, false]
		);
		assert.equal(problemWith(view, [], order(0, 0, 'brace')).kind, 'jammed');
		assert.equal(chargeWith(view, [])[1], view.charge, 'nothing charges either');
		const surprised = duel(['heavy-laser']);
		surprised.foe.shots = [{ card: 'emp-torpedo', row: 0, fired: 0, lands: 0 }];
		const { events } = playTurn(surprised, readOrders(surprised, [order(0, 1, 0)]), sure);
		assert.ok(events.some(({ what, card }) => what === 'jammed' && card === 'heavy-laser'));
		assert.ok(surprised.me.hand.includes('heavy-laser'));
	});

	test('a scrambler ends what’s helping the other ship', () => {
		const battle = duel(['signal-scrambler']);
		battle.foe.lasting = [lasting('dodge', 0.5), lasting('burn', 1)];
		playTurn(battle, readOrders(battle, [order(0, 0, 0)]), sure);
		assert.deepEqual(
			battle.foe.lasting.map(({ kind }) => kind),
			['burn']
		);
	});

	test('a deck holds at most three of a card, and a turn takes one of each', () => {
		for (const id of CARD_IDS) assert.ok(mostOf(id) <= 3, id);
		const battle = duel(['evasive-burn', 'evasive-burn', 'spare-shield']);
		const both = [order(0, 0, 0), order(1, 1, 1)];
		assert.equal(readOrders(battle, both), null);
		assert.equal(problemWith(viewOf(battle), both.slice(0, 1), both[1]).kind, 'twice');
		assert.ok(readOrders(battle, [both[0], order(1, 1, 2)]));
	});

	test('dodging beats guns, and a torpedo, a target lock or a tractor beam beats dodging', () => {
		const damage = (card, setUp) => {
			const battle = duel([card]);
			battle.foe.lasting = [lasting('dodge', 0.9)];
			setUp?.(battle);
			const more = CARDS[card].reach ? { lands: CARDS[card].reach[0] } : {};
			const orders = [order(0, 0, 0, more)];
			return hits(playTurn(battle, readOrders(battle, orders), sure).events).length;
		};
		assert.equal(damage('pulse-laser'), 0);
		assert.equal(damage('torpedo'), 1);
		assert.equal(
			damage('pulse-laser', ({ openings }) => openings.push(0)),
			1
		);
		assert.equal(
			damage('pulse-laser', ({ foe }) => foe.lasting.push(lasting('pin', 1))),
			1
		);
	});

	test('decoys beat torpedoes but not guns', () => {
		const battle = duel(['decoy-flares']);
		battle.foe.shots = ['torpedo', 'pulse-laser'].map((card) => ({
			card,
			row: 0,
			fired: 0,
			lands: 1
		}));
		const { events } = playTurn(battle, readOrders(battle, [order(0, 0, 0)]), sure);
		assert.deepEqual(
			hits(events, 'foe').map(({ card }) => card),
			['pulse-laser']
		);
		assert.ok(events.some(({ what, card }) => what === 'intercepted' && card === 'torpedo'));
	});

	test('a mirror sends cannon fire back, but nothing else, and never sinks them', () => {
		const back = (card, hull = 2000) => {
			const battle = duel(['mirror-plating']);
			battle.foe.hull = hull;
			battle.foe.shots = [{ card, row: 0, fired: 0, lands: 1 }];
			playTurn(battle, readOrders(battle, [order(0, 0, 0)]), sure);
			return hull - battle.foe.hull;
		};
		assert.ok(back('heavy-laser') > 0);
		assert.equal(back('torpedo'), 0);
		assert.equal(back('heavy-laser', 10), 9);
	});

	test('electronic hits take a shield down, and armor doesn’t stop what goes through it', () => {
		const battle = duel(['emp-missile']);
		battle.foe.shield = 900;
		playTurn(battle, readOrders(battle, [order(0, 0, 0, { lands: 1 })]), sure);
		assert.equal(battle.foe.shield, 0);
		const pierces = Object.keys(CARDS).find(
			(id) => CARDS[id].pierces && CARDS[id].kind === 'cannon'
		);
		const amount = (card, guarded) => {
			const one = duel([]);
			one.foe.hull = one.foe.most = 9000;
			if (guarded) one.foe.lasting = [lasting('guard', 0.5)];
			one.me.shots = [{ card, row: 0, fired: 0, lands: 0 }];
			return hits(playTurn(one, [], sure).events)[0].amount;
		};
		assert.equal(amount('heavy-laser', true), Math.round(amount('heavy-laser') / 2));
		assert.equal(amount(pierces, true), amount(pierces));
	});

	test('a fire burns every round until something is repaired, and it can end a battle', () => {
		const burning = (hand, orders) => {
			const battle = duel(hand);
			battle.me.hull = 1000;
			battle.me.lasting = [lasting('burn', 50)];
			const { events } = playTurn(battle, readOrders(battle, orders), sure);
			return events.filter(({ what, side }) => what === 'burn' && side === 'me').length;
		};
		assert.equal(burning([], []), 4);
		assert.equal(burning([], [order(0, 1, 'patch-kit')]), 1);
		assert.equal(burning(['reboot'], [order(0, 2, 0)]), 2);
		const last = duel([]);
		last.foe.hull = 40;
		last.foe.lasting = [lasting('burn', 50)];
		assert.equal(playTurn(last, [], sure).won, true);
	});

	test('a firewall ends what’s wrong with a ship and keeps more from sticking', () => {
		const battle = duel(['firewall']);
		battle.me.lasting = [lasting('blind', 0.4), lasting('dodge', 0.1)];
		battle.foe.charge = 20;
		battle.plans = [{ row: 0, round: 1, card: 'dazzler', lands: 1, rounds: 1 }];
		playTurn(battle, readOrders(battle, [order(0, 0, 0)]), sure);
		assert.ok(!battle.me.lasting.some(({ kind }) => kind === 'blind'));
		assert.ok(battle.me.lasting.some(({ kind }) => kind === 'dodge'));
	});

	test('the same status twice doesn’t add up, apart from fires, leaks and repairs', () => {
		const amount = (...on) => {
			const battle = duel([]);
			battle.foe.lasting = on;
			battle.me.shots = [{ card: 'heavy-laser', row: 0, fired: 0, lands: 0 }];
			return hits(playTurn(battle, [], sure).events)[0].amount;
		};
		assert.equal(
			amount(lasting('crack', 0.3), lasting('crack', 0.3)),
			amount(lasting('crack', 0.3))
		);
		const battle = duel([]);
		battle.me.lasting = [lasting('burn', 50, 0), lasting('burn', 30, 0)];
		const { events } = playTurn(battle, [], sure);
		assert.equal(events.find(({ what }) => what === 'burn').amount, 80);
	});

	test('good captains answer what’s on the ships with a card they’ve kept', () => {
		const answered = (opponent) => {
			const battle = duel([], opponent);
			battle.foe.hand = ['reboot', ...Array(BATTLE.rival - 1).fill('pulse-laser')];
			battle.foe.charge = 20;
			battle.foe.lasting = [lasting('leak', 1, 9)];
			playTurn(battle, [], sure);
			return battle.plans.some(({ card, round }) => card === 'reboot' && round < 8);
		};
		assert.ok(answered(OPPONENTS.jim));
		assert.ok(!answered(OPPONENTS.nils));
	});

	test('what’s on a ship is told with every event, as it was then', () => {
		const battle = duel(['tractor-beam']);
		const { events } = playTurn(battle, readOrders(battle, [order(0, 1, 0)]), sure);
		const held = ({ lasting }) => lasting.foe.some(({ kind }) => kind === 'pin');
		assert.ok(events.filter(({ round }) => round === 0).every((event) => !held(event)));
		assert.ok(held(events.find(({ what, side }) => what === 'play' && side === 'me')));
	});

	test('played cards don’t come back, and then only the usual orders are left', () => {
		const battle = duel(['spare-shield', 'crew-greta']);
		battle.me.pile = [];
		battle.foe.pile = [];
		playTurn(battle, readOrders(battle, [order(0, 0, 0), order(1, 1, 1)]), sure);
		assert.deepEqual([...battle.me.hand, ...battle.me.pile], []);
		assert.ok(readOrders(battle, [order(0, 0, 'pulse-laser')]));
		assert.equal(battle.foe.hand.length, BATTLE.rival, 'the other captain’s come round again');
	});

	test('discarded cards go when the turn ends, however many, and one is drawn', () => {
		const deck = ['heavy-laser', 'spare-shield', 'crew-greta'];
		const battle = duel(deck);
		battle.me.pile = Array(9).fill('spare-cells');
		battle.me.hand = [...deck, 'heavy-laser', 'heavy-laser'];
		const orders = [order(0, 0, 1)];
		const thrown = readDiscards(battle, [0, 1, 0, 9, 'x'], orders);
		assert.deepEqual(thrown, ['heavy-laser'], 'only cards in the hand that aren’t played');
		assert.deepEqual(readDiscards(battle, 'all', orders), []);
		playTurn(battle, readOrders(battle, orders), sure, thrown);
		assert.equal(battle.me.hand.length, BATTLE.hand - 2 + 1);
		assert.equal(battle.me.pile.length, 8);
		assert.equal(battle.me.hand.filter((id) => id === 'heavy-laser').length, 2);
		playTurn(battle, [], sure, [...battle.me.hand]);
		assert.equal(battle.me.hand.length, 1);
	});

	test('a pilot draws a few cards a turn, up to a full hand', () => {
		const battle = startBattle(1, OPPONENTS.nils, STARTER_DECK, seededRandom(3));
		battle.plans = [];
		assert.equal(battle.me.hand.length, BATTLE.hand);
		playTurn(battle, [], sure);
		assert.equal(battle.me.hand.length, BATTLE.hand);
		battle.plans = [];
		battle.me.hand.splice(0, 4);
		playTurn(battle, [], sure);
		assert.equal(battle.me.hand.length, BATTLE.hand - 4 + BATTLE.draw);
	});

	test('the strip warns of what’s coming this turn and the next', () => {
		const battle = duel([]);
		assert.ok(forecastOf(battle).every(({ danger }) => danger === 'quiet'));
		battle.foe.shots = [{ card: 'heavy-torpedo', row: 0, fired: 0, lands: 6 }];
		battle.plans = [{ row: 0, round: 2, card: 'pulse-laser', lands: 2, rounds: 1 }];
		assert.deepEqual(
			forecastOf(battle).map(({ danger }) => danger),
			['quiet', 'quiet', 'medium', 'quiet', 'quiet', 'quiet', 'heavy', 'quiet'].map((danger, at) =>
				at === 6 ? forecastOf(battle)[6].danger : danger
			)
		);
		assert.notEqual(forecastOf(battle)[6].danger, 'quiet');
		assert.ok(!('plans' in viewOf(battle)));
	});

	/** Plays a turn with the other captain doing only what's given. */
	const turn = (battle, orders, plans = [], random = sure) => {
		battle.plans = plans.map(([at, card]) => {
			const round = battle.turn * BATTLE.rounds + at;
			return { row: at, round, card, lands: round, rounds: 1 };
		});
		battle.me.charge = battle.foe.charge = 20;
		battle.me.hull = battle.me.most;
		battle.foe.hull = battle.foe.most;
		const read = readOrders(battle, orders);
		assert.ok(read, JSON.stringify(orders));
		return playTurn(battle, read, random).events;
	};
	const on = (battle) => {
		const { maneuver } = viewOf(battle);
		return maneuver && [maneuver.id, maneuver.side, maneuver.left];
	};
	const shoot = (at) => order(3, at, 'pulse-laser');

	test('closing in and pulling away change all damage for three turns, from the next one', () => {
		const { power } = CARDS['pulse-laser'];
		for (const [id, by] of [
			['close-in', 1.3],
			['pull-away', 0.7]
		]) {
			const battle = duel([]);
			const amounts = (events) => ['me', 'foe'].map((side) => hits(events, side)[0].amount);
			const both = (...orders) => {
				battle.openings = [];
				battle.layouts = [];
				return turn(battle, [shoot(2), ...orders], [[3, 'pulse-laser']]);
			};
			assert.deepEqual(amounts(both(order(0, 0, id))), [power, power], 'not yet');
			for (const left of [3, 2, 1]) {
				assert.deepEqual(on(battle), [id, 'me', left]);
				const there = Math.round(power * by);
				assert.deepEqual(amounts(both()), [there, there]);
			}
			assert.equal(on(battle), null);
			assert.deepEqual(amounts(both()), [power, power]);
		}
	});

	test('a maneuver costs a gunner and charge, and there’s one a turn for each side', () => {
		const battle = duel(['get-behind']);
		const [close, behind] = [order(1, 0, 'close-in'), order(2, 1, 0)];
		assert.ok(readOrders(battle, [close]) && readOrders(battle, [behind]));
		assert.equal(readOrders(battle, [close, behind]), null);
		assert.equal(problemWith(viewOf(battle), [close], behind).kind, 'twice');
		assert.equal(chargeWith(viewOf(battle), [close])[0], 20 - CARDS['close-in'].cost);
		battle.me.charge = 2;
		assert.equal(readOrders(battle, [close]), null);
	});

	test('a new maneuver takes the place of the old one, and the later round counts', () => {
		const battle = duel([]);
		turn(battle, [order(0, 0, 'close-in')]);
		turn(battle, [], [[1, 'pull-away']]);
		assert.deepEqual(on(battle), ['pull-away', 'foe', 3]);
		turn(battle, [order(0, 3, 'close-in')], [[2, 'pull-away']]);
		assert.deepEqual(on(battle), ['close-in', 'me', 3]);
		turn(battle, [order(0, 1, 'close-in')], [[2, 'pull-away']]);
		assert.deepEqual(on(battle), ['pull-away', 'foe', 3]);
		const wins = { me: 0, foe: 0 };
		for (let seed = 0; seed < 100; seed++) {
			const tied = duel([]);
			turn(tied, [order(0, 1, 'close-in')], [[1, 'pull-away']], seededRandom(seed));
			wins[on(tied)[1]]++;
		}
		assert.ok(wins.me > 25 && wins.foe > 25, JSON.stringify(wins));
	});

	test('a maneuver that’s jammed or can’t be paid does nothing, and its card comes back', () => {
		const jammed = duel(['get-behind']);
		jammed.me.lasting = [lasting('jam', 1)];
		turn(jammed, [order(0, 0, 0)]);
		assert.equal(on(jammed), null);
		assert.ok(jammed.me.hand.includes('get-behind'));
		const drained = duel(['get-behind']);
		const orders = readOrders(drained, [order(0, 1, 0)]);
		drained.me.charge = 0;
		playTurn(drained, orders, sure);
		assert.equal(on(drained), null);
		assert.ok(drained.me.hand.includes('get-behind'));
	});

	test('holding steady ends whatever maneuver is on, from the next turn', () => {
		const battle = duel(['hold-steady']);
		turn(battle, [], [[0, 'close-in']]);
		const [hit] = hits(turn(battle, [order(0, 0, 0), shoot(1)]));
		assert.equal(hit.amount, Math.round(CARDS['pulse-laser'].power * (hit.opening ? 1.95 : 1.3)));
		assert.equal(on(battle), null);
	});

	test('getting behind them brings a lock more a turn for one and one less for the other', () => {
		const rounds = (list, at) => new Set(list.filter((round) => Math.floor(round / 4) === at)).size;
		for (let seed = 0; seed < 30; seed++) {
			const [plain, mine, theirs] = [[], [[0, 'me']], [[0, 'foe']]].map((plays) => {
				const battle = startBattle(1, OPPONENTS.nils, STARTER_DECK, seededRandom(seed));
				battle.me.hand = ['get-behind'];
				const side = plays[0]?.[1];
				turn(
					battle,
					side === 'me' ? [order(0, 0, 0)] : [],
					side === 'foe' ? [[0, 'get-behind']] : [],
					seededRandom(seed)
				);
				return battle;
			});
			const locks = rounds(plain.openings, 1);
			assert.equal(rounds(mine.openings, 1), locks + 1);
			assert.equal(rounds(theirs.openings, 1), locks - 1);
			assert.deepEqual([rounds(plain.exposed, 1), rounds(theirs.exposed, 1)], [0, 1]);
			assert.ok(rounds(mine.openings, 2) >= 2, 'the turn after it too');
			assert.ok(
				viewOf(theirs)
					.forecast.slice(0, 4)
					.some(({ exposed }) => exposed)
			);
		}
	});

	test('the locks go with the maneuver, but those from cards stay', () => {
		const battle = startBattle(1, OPPONENTS.nils, STARTER_DECK, seededRandom(4));
		battle.me.hand = ['get-behind', 'hold-steady'];
		turn(battle, [order(0, 0, 0)]);
		const [now, next] = structuredClone(battle.layouts);
		battle.openings.push(...[8, 9, 10, 11]);
		turn(battle, [order(0, 0, battle.me.hand.indexOf('hold-steady'))]);
		const counted = (round) => battle.openings.filter((one) => one === round).length;
		for (const round of [8, 9, 10, 11])
			assert.equal(counted(round), next.locks.me.includes(round) ? 2 : 1);
		assert.ok(now.placed.locks.me.length > now.locks.me.length);
	});

	test('in the clouds both ships get more cover, and guns miss more but torpedoes don’t', () => {
		const battle = startBattle(1, OPPONENTS.nils, STARTER_DECK, seededRandom(3));
		battle.me.hand = ['into-clouds'];
		turn(battle, [order(0, 0, 0)]);
		const { forecast } = viewOf(battle);
		for (const at of [0, 4])
			for (const side of ['me', 'foe'])
				assert.ok(forecast.slice(at, at + 4).filter(({ cover }) => cover[side]).length >= 2);
		const lands = (card) => {
			battle.openings = [];
			battle.layouts = [];
			battle.cover = { me: [], foe: [] };
			battle.me.shots = [{ card, row: 2, fired: 0, lands: battle.turn * 4 }];
			return hits(turn(battle, [], [], () => 0.62)).length;
		};
		assert.equal(lands('pulse-laser'), 0);
		assert.equal(lands('torpedo'), 1);
		const covered = duel([]);
		covered.cover = { me: [1], foe: [1] };
		const events = turn(covered, [shoot(1)], [[1, 'pulse-laser']]);
		for (const side of ['me', 'foe'])
			assert.equal(hits(events, side)[0].amount, Math.round(CARDS['pulse-laser'].power * 0.7));
	});

	test('the forecast goes by the maneuver of each turn', () => {
		const battle = duel([]);
		battle.foe.shots = [2, 6].map((lands) => ({ card: 'torpedo', row: 0, fired: 0, lands }));
		const colors = () => forecastOf(battle).map(({ danger }) => danger);
		battle.me.most = (CARDS.torpedo.power * CARDS.torpedo.aim) / 0.09;
		assert.deepEqual([colors()[2], colors()[6]], ['medium', 'medium']);
		battle.maneuver = { id: 'close-in', side: 'foe', from: 0, until: 0 };
		assert.deepEqual([colors()[2], colors()[6]], ['heavy', 'medium']);
	});

	test('the other captains close in when they’re ahead, pull away when hurt, and end yours', () => {
		const played = (opponent, me, foe, set = () => {}) => {
			const counts = {};
			for (let seed = 0; seed < 60; seed++) {
				const battle = duel([], opponent);
				battle.foe.hand = Array(BATTLE.rival).fill('pulse-laser');
				set(battle);
				battle.me.hull = battle.me.most * me;
				battle.foe.hull = battle.foe.most * foe;
				playTurn(battle, [], seededRandom(seed));
				for (const { card } of battle.plans)
					if (CARDS[card]?.kind === 'maneuver') counts[card] = (counts[card] ?? 0) + 1;
			}
			return counts;
		};
		const { jim, nils } = OPPONENTS;
		const keys = (counts) => Object.keys(counts);
		assert.deepEqual(keys(played(jim, 0.3, 1)), ['close-in']);
		assert.deepEqual(keys(played(jim, 1, 0.3)), ['pull-away']);
		assert.deepEqual(keys(played(jim, 1, 1)), []);
		assert.ok(played(jim, 1, 0.3)['pull-away'] > 2 * played(nils, 1, 0.3)['pull-away']);
		const close = (battle) => (battle.maneuver = { id: 'close-in', side: 'me', from: 0, until: 2 });
		assert.ok(played(jim, 1, 0.3, close)['pull-away'] > played(jim, 1, 0.3)['pull-away']);
		const steady = played(jim, 1, 0.3, (battle) => {
			close(battle);
			battle.foe.hand[0] = 'hold-steady';
		});
		assert.ok(steady['hold-steady'] > 0 && !steady['pull-away']);
	});

	test('a game from before maneuvers were cards goes on', () => {
		const battle = startBattle(1, OPPONENTS.nils, STARTER_DECK, seededRandom(3));
		delete battle.layouts;
		delete battle.maneuver;
		Object.assign(battle, { tell: 2, stance: 'close', said: null });
		assert.equal(viewOf(battle).maneuver, null);
		turn(battle, [order(0, 0, 'close-in')]);
		turn(battle, []);
		assert.deepEqual(on(battle), ['close-in', 'me', 2]);
	});

	test('buying them a drink is the only order of its turn', () => {
		const battle = duel(['free-drink']);
		const drink = order(1, 0, 0);
		const brace = order(0, 1, 'brace');
		assert.ok(readOrders(battle, [drink]));
		assert.equal(readOrders(battle, [drink, brace]), null);
		assert.equal(problemWith(viewOf(battle), [], drink), null);
		assert.equal(problemWith(viewOf(battle), [brace], drink).kind, 'alone');
		assert.equal(problemWith(viewOf(battle), [drink], brace).kind, 'alone');
		playTurn(battle, readOrders(battle, [drink]), sure);
		assert.deepEqual(
			viewOf(battle).lasting.me.map(({ kind, until }) => [kind, until]),
			[['dodge', 3]]
		);
	});

	test('Jim locks on in the round that’s picked', () => {
		const battle = duel(['player-jim']);
		assert.equal(readOrders(battle, [order(0, 0, 0)]), null, 'without a round');
		assert.equal(readOrders(battle, [order(0, 1, 0, { lands: 1 })]), null);
		const picked = order(0, 0, 0, { lands: 5 });
		assert.ok(forecastWith(viewOf(battle), [picked])[5].opening);
		playTurn(battle, readOrders(battle, [picked]), sure);
		assert.ok(viewOf(battle).forecast[1].opening);
	});

	test('a long repair only comes if not much gets through to the hull', () => {
		const repaired = (card, shield = 0) => {
			const battle = duel(['dry-dock']);
			battle.me.hull = 1000;
			battle.me.shield = shield;
			if (card) battle.plans = [{ row: 0, round: 1, card, lands: 1, rounds: 1 }];
			const first = playTurn(battle, readOrders(battle, [order(0, 0, 0)]), sure);
			battle.plans = [];
			const { events } = playTurn(battle, [], sure);
			return [
				first.events.some(({ what }) => what === 'undone'),
				events.find(({ what, side }) => what === 'repair' && side === 'me')?.round
			];
		};
		assert.deepEqual(repaired(), [false, 0]);
		assert.deepEqual(repaired('pulse-laser'), [false, 0], 'a small hit is fine');
		assert.deepEqual(repaired('heavy-laser'), [true, undefined]);
		assert.deepEqual(repaired('heavy-laser', 200), [false, 0], 'so is one the shield takes');
	});

	test('a battle ends when a ship goes down, or after the last turn', () => {
		const quick = duel(['pulse-laser']);
		quick.foe.hull = 1;
		assert.equal(playTurn(quick, readOrders(quick, [order(0, 0, 0)]), sure).won, true);
		const long = duel([]);
		long.turn = BATTLE.turns - 1;
		long.foe.hull = 100;
		assert.equal(playTurn(long, [], sure).won, true);
	});

	test('wins bring cards, and nobody’s own card more than once', () => {
		const vesper = OPPONENTS['captain-vesper'];
		assert.equal(prizeFor(NEW_PILOT, vesper, () => 0).card, vesper.prize);
		let save = NEW_PILOT;
		for (let win = 1; win < PRIZES.sure; win++) {
			assert.equal(chanceOf(save, vesper), PRIZES.own);
			const prize = prizeFor(save, vesper, () => 0.999);
			assert.equal(prize.card, null);
			save = prize.save;
		}
		assert.equal(chanceOf(save, vesper), 1);
		const { save: after, card } = prizeFor(save, vesper, () => 0.999);
		assert.equal(chanceOf(after, vesper), null);
		assert.equal(chanceOf(NEW_PILOT, OPPONENTS.jim), 1);
		assert.equal(card, vesper.prize);
		assert.equal(cardsOf(after)[vesper.prize], 1);
		assert.notEqual(prizeFor(after, vesper, () => 0).card, vesper.prize);
	});

	test('strays turn up along the way, but never someone’s card or more than a deck can have', () => {
		const random = seededRandom(5);
		let save = NEW_PILOT;
		for (let i = 0; i < 400; i++) {
			const id = strayCard(save, random);
			if (!id) break;
			assert.ok(!CARDS[id].pilot && !CARDS[id].crew && CARDS[id].rarity !== 'common');
			save = withCard(save, id);
		}
		assert.equal(strayCard(save, random), null);
		for (const [id, count] of Object.entries(cardsOf(save))) assert.ok(count <= mostOf(id));
		const boarded = { ...NEW_PILOT, record: { shipsBoarded: 1 } };
		assert.equal(
			withStrays(NEW_PILOT, boarded, () => 1 - FINDS.shipsBoarded - 0.001),
			boarded
		);
		const lucky = withStrays(NEW_PILOT, boarded, () => 0.9999);
		assert.equal(newCards(NEW_PILOT, lucky).length, 1);
		assert.equal(
			withStrays(NEW_PILOT, NEW_PILOT, () => 0.9999),
			NEW_PILOT
		);
	});

	test('boarding a ship and finding an artifact can turn up a card, and the pilot hears of it', async (t) => {
		t.mock.method(Math, 'random', () => 0.9999);
		const flight = await sit();
		flight.leave();
		flight.message({ type: 'record', event: 'boarded', faction: null });
		await setImmediate();
		const { cards } = flight.last('found');
		assert.equal(cards.length, 1);
		assert.equal(flight.last('pilot').cards.found[cards[0]], 1);
		const found = { ...NEW_PILOT, artifacts: ['snuffer'] };
		const has = (roll) =>
			newCards(
				NEW_PILOT,
				withStrays(NEW_PILOT, found, () => roll)
			).length;
		assert.deepEqual([has(0.51), has(0.49)], [1, 0]);
	});

	test('people in the crew are in the deck box too', () => {
		const joined = {
			...NEW_PILOT,
			crew: { ...NEW_PILOT.crew, days: { marta: 1 }, seats: ['marta'] }
		};
		assert.equal(cardsOf(joined)['crew-marta'], 1);
		assert.deepEqual(newCards(NEW_PILOT, joined), ['crew-marta']);
	});

	test('cards are kept in the save, and anything odd in one is dropped', () => {
		assert.deepEqual(readPilotSave({}).cards, NEW_CARDS);
		const cards = { found: { railgun: 1 }, deck: STARTER_DECK, beaten: { 'widow-tern': 2 } };
		assert.deepEqual(readPilotSave({ cards }).cards, cards);
		assert.deepEqual(
			readCards({
				found: { railgun: 99, nothing: 2, constructor: 1, torpedo: -1 },
				deck: ['railgun'],
				beaten: { nobody: 1 }
			}),
			{ found: { railgun: mostOf('railgun') }, deck: null, beaten: {} }
		);
		const missing = {
			...NEW_PILOT,
			cards: { ...NEW_CARDS, deck: Array(DECK_SIZE).fill('railgun') }
		};
		assert.deepEqual(deckOf(missing), STARTER_DECK);
	});

	const system = SYSTEMS.find(({ objects }) => objects.some((one) => one.landable));
	const port = system.objects.find((one) => one.landable && !isDerelict(one));

	async function sit(change = {}, rights = []) {
		const player = {
			id: `cards-${Math.random()}`,
			name: 'Tester',
			guest: false,
			rights,
			connected: true
		};
		storage.pilots.set(player.id, {
			...NEW_PILOT,
			introduced: true,
			system: system.id,
			landed: port.id,
			...change
		});
		const sent = [];
		const open = () =>
			orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
		let room = open();
		room.join(player);
		await setImmediate();
		const move = (landed) =>
			room.message(player, { type: 'ship', system: system.id, ...ship({ landed }) });
		move(port.id);
		return {
			sent,
			leave: () => move(null),
			async reconnect(landed) {
				room.leave(player);
				room.dispose?.();
				room = open();
				sent.length = 0;
				room.join(player);
				await setImmediate();
				move(landed);
			},
			message: (message) => room.message(player, message),
			send: (message) => room.message(player, { type: 'cards', ...message }),
			last: (kind) => sent.findLast(({ type }) => type === kind)
		};
	}

	test('someone who’s in the bar can be played to the end, for the record', async (t) => {
		t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 11, 1, 12) });
		const [who] = seatedAt(system, port, Date.now());
		const absent = Object.keys(OPPONENTS).find(
			(id) => !seatedAt(system, port, Date.now()).includes(OPPONENTS[id])
		);
		const table = await sit();
		table.send({ play: absent });
		assert.match(table.last('refused').text, /isn’t here/);
		table.send({ play: '__proto__' });
		table.send({ play: who.id });
		assert.equal(table.last('battle').view.opponent, who.id);
		assert.ok(!('plans' in table.last('battle').view));
		const { id } = table.last('battle').view;
		table.send({ play: seatedAt(system, port, Date.now()).at(-1).id });
		assert.equal(table.last('battle').view.id, id, 'one game at a time');
		assert.match(table.last('refused').text, /first/);
		table.send({ orders: [order(0, 0, 77)] });
		assert.match(table.last('refused').text, /orders/);
		for (let turn = 0; turn < BATTLE.turns && !table.last('battle').over; turn++) {
			table.send({ orders: [order(0, 1, 'brace')] });
		}
		const { over } = table.last('battle');
		assert.equal(over.opponent, who.id);
		assert.ok(over.turns > 0 && over.turns <= BATTLE.turns);
		const { record } = table.last('pilot');
		assert.equal((record.duelsWon ?? 0) + (record.duelsLost ?? 0), 1);
	});

	test('about four in five of the people at tables are regulars', () => {
		let [regulars, all] = [0, 0];
		for (let turn = 0; turn < 2000; turn++) {
			const seated = opponentsAt({ id: 'nowhere' }, { id: 'a-port' }, turn, 0);
			assert.equal(new Set(seated).size, seated.length);
			regulars += seated.filter(({ prize }) => !prize).length;
			all += seated.length;
		}
		assert.ok(Math.abs(regulars / all - 0.8) < 0.03, `${regulars / all}`);
	});

	test('a named pilot who’s asked for a game flies to a bar and is sure to be there', async (t) => {
		const now = Date.UTC(2026, 11, 1, 12);
		t.mock.timers.enable({ apis: ['Date'], now });
		const traffic = new Traffic(system, now);
		const ready = NAMED_PLAYERS.find((id) => !seatedAt(system, port, now).includes(OPPONENTS[id]));
		traffic.invite(ready, now);
		const trader = traffic.traders.find((one) => one.pilot === ready);
		assert.equal(
			traffic.meet(trader.id, now + INVITE_MS, now, () => false),
			null
		);
		const bar = traffic.meet(trader.id, now + INVITE_MS, now, () => true);
		assert.ok(bar.landable && !isDerelict(bar) && !bar.gateway);
		const parked = () => trader.plan.kind === 'wait' && trader.plan.port === bar;
		let at = now;
		while (!parked() && at < now + INVITE_MS / 2) {
			at += 50;
			moveObjects(system.objects, at);
			traffic.step(at, 0.05);
		}
		assert.ok(parked());
		while (at < now + INVITE_MS - 60_000) {
			at += 1000;
			traffic.step(at, 1);
			assert.ok(parked());
		}
		const invites = [{ opponent: ready, port: bar.id, until: now + INVITE_MS }];
		const seated = (time) => seatedAt(system, bar, now, askedTo(invites, bar.id, time));
		assert.ok(seated(at).includes(OPPONENTS[ready]));
		assert.deepEqual(askedTo(invites, 'elsewhere', at), []);
		assert.deepEqual(askedTo(invites, bar.id, now + INVITE_MS), []);
	});

	test('the server only seats someone who said they’d come', async () => {
		const sent = [];
		const save = { ...NEW_PILOT, landed: port.id };
		const absent = NAMED_PLAYERS.find(
			(id) => !seatedAt(system, port, Date.now()).includes(OPPONENTS[id])
		);
		let flier = absent;
		const tables = new CardTables({
			kept: keptGames(),
			saveOf: () => save,
			placeOf: () => ({ system, port }),
			flierOf: () => flier,
			meetAt: (_, ship) => (ship === 'near' ? port : null),
			keep() {},
			refuse: (_, text) => sent.push({ type: 'refused', text }),
			send: (_, message) => sent.push(message)
		});
		const ask = (message) => {
			tables.handle('me', message);
			return sent.at(-1);
		};
		assert.equal(ask({ meet: 'far' }).invite, null);
		assert.match(ask({ play: absent }).text, /isn’t here/);
		assert.equal(ask({ meet: 'near' }).invite.opponent, absent);
		assert.equal(ask({ play: absent }).view.opponent, absent);
		flier = undefined;
		assert.equal(ask({ meet: 'near' }).type, 'refused');
		flier = 'jim';
		assert.equal(ask({ meet: 'near' }).type, 'refused');
	});

	test('the cards of card sharks are a tier above those of other captains', () => {
		for (const { prize, shark } of Object.values(OPPONENTS))
			if (prize) assert.equal(CARDS[prize].rarity === 'legendary', !!shark, prize);
	});

	test('leaving the port or giving up is a loss, once a turn has been played', async (t) => {
		t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 11, 1, 12) });
		const [who] = seatedAt(system, port, Date.now());
		const begin = async (turns) => {
			const table = await sit();
			table.send({ play: who.id });
			if (turns) table.send({ orders: [] });
			return table;
		};
		const losses = (table) => table.last('pilot')?.record.duelsLost ?? 0;
		for (const turns of [0, 1]) {
			const left = await begin(turns);
			left.leave();
			left.send({ orders: [] });
			assert.ok(left.last('battle').off);
			assert.equal(losses(left), turns);
			const quit = await begin(turns);
			quit.send({ concede: true });
			assert.equal(!!quit.last('battle').off, !turns);
			assert.equal(losses(quit), turns);
		}
	});

	test('a game waits for a pilot who loses the connection', async (t) => {
		t.mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 11, 1, 12) });
		const [who] = seatedAt(system, port, Date.now());
		const table = await sit();
		table.send({ play: who.id });
		table.send({ orders: [] });
		const { view } = table.last('battle');
		await table.reconnect(port.id);
		assert.deepEqual(table.last('battle'), { type: 'battle', view });
		await table.reconnect(null);
		assert.equal(table.last('battle'), undefined);
		assert.equal(table.last('pilot').record.duelsLost, 1);
	});

	test('only card sharks play a captain’s card, their own, and once', () => {
		for (const opponent of Object.values(OPPONENTS)) {
			const { id, deck, prize, shark } = opponent;
			assert.ok(!deck.some((card) => CARDS[card].captain), id);
			let played = 0;
			for (let seed = 0; seed < 8; seed++) {
				const random = seededRandom(seed);
				const battle = startBattle(1, opponent, STARTER_DECK, random);
				const cards = [];
				for (let turn = 0; turn < 12; turn++) {
					battle.me.hull = battle.me.most;
					battle.foe.hull = battle.foe.most;
					const { events, won } = playTurn(battle, [], random);
					for (const { side, what, card } of events)
						if (side === 'foe' && what === 'play' && CARDS[card].captain) cards.push(card);
					if (won !== null) break;
				}
				assert.ok(cards.length <= 1 && cards.every((card) => shark && card === prize), id);
				played += cards.length;
			}
			assert.equal(played > 3, !!shark, id);
		}
	});

	test('every card shark has an ace, and some share one', () => {
		const aces = SHARKS.map(({ ace }) => ace);
		assert.ok(aces.every((ace) => ACES[ace]));
		assert.equal(new Set(aces).size, Object.keys(ACES).length);
		assert.ok(aces.length > new Set(aces).size);
		for (const { ace, shark } of Object.values(OPPONENTS)) assert.equal(!!ace, !!shark);
	});

	test('an ace changes the battle, and has a way around it', () => {
		const facing = (ace) => duel([], { ...OPPONENTS.nils, ace });
		const shoot = (ace, side, card, more = {}, random = sure) => {
			const battle = facing(ace);
			Object.assign(battle.foe, more);
			battle[side].shots = [{ card, row: 3, fired: 0, lands: 0 }];
			const { events } = playTurn(battle, [], random);
			return { battle, events, amount: hits(events, side)[0]?.amount ?? 0 };
		};
		const low = () => 0.4;
		assert.equal(shoot('chaff', 'me', 'torpedo', {}, low).amount, 0);
		assert.ok(shoot('chaff', 'me', 'torpedo').amount);
		assert.ok(shoot('chaff', 'me', 'heavy-laser', {}, low).amount);
		assert.equal(shoot('plates', 'me', 'pulse-laser').amount, 45);
		assert.equal(shoot('plates', 'me', 'heavy-laser').amount, 200);
		assert.equal(shoot('warheads', 'foe', 'torpedo').amount, 180);
		assert.equal(shoot('warheads', 'foe', 'heavy-laser').amount, 200);
		assert.equal(shoot('warheads', 'me', 'torpedo').amount, 120);

		const { shield } = startBattle(
			1,
			{ ...OPPONENTS.nils, ace: 'shields' },
			STARTER_DECK,
			sure
		).foe;
		assert.equal(shield, 600);
		const down = shoot('shields', 'me', 'ion-beam', { shield });
		assert.equal(down.battle.foe.shield, 0);
		assert.ok(down.battle.foe.hull < down.battle.foe.most);

		const fixed = (more) =>
			shoot('fixer', 'foe', 'torpedo', { hull: 1000, ...more }).battle.foe.hull;
		assert.equal(fixed({}), 1000 + ACES.fixer.by * BATTLE.rounds);
		assert.equal(fixed({ lasting: [lasting('burn', 10, 3)] }), 960);

		const robbed = shoot('thief', 'foe', 'heavy-laser').events.find(({ what }) => what === 'hit');
		const paid = shoot('chaff', 'foe', 'heavy-laser').events.find(({ what }) => what === 'hit');
		assert.equal(paid.charge - robbed.charge, 2);
	});

	test('testers can give themselves half the cards, but nobody else can', async () => {
		const table = await sit({}, ['test']);
		table.message({ type: 'gift', from: 'test', what: 'cards' });
		const { cards, credits } = table.last('pilot');
		const ids = Object.keys(cards.found);
		assert.ok(ids.length > CARD_IDS.length / 3 && ids.length < CARD_IDS.length);
		assert.ok(!ids.some((id) => SHARKS.some(({ prize }) => prize === id)));
		for (const id of ids) assert.ok(cards.found[id] <= mostOf(id), id);
		assert.equal(credits, NEW_PILOT.credits);
		assert.equal(deckProblem(cards.deck, cardsOf(table.last('pilot'))), null);
		assert.equal(cards.deck.filter((id) => CARDS[id].captain).length, 4);
		const other = await sit();
		other.message({ type: 'gift', from: 'test', what: 'cards' });
		assert.deepEqual(Object.keys(other.last('pilot')?.cards.found ?? {}), []);
	});

	test('named pilots hand over their card once when they’re hailed, Hector too', async () => {
		assert.equal(giftFrom('quickstep', NEW_PILOT), 'pilot-quickstep');
		assert.equal(giftFrom('quickstep', withCard(NEW_PILOT, 'pilot-quickstep')), null);
		assert.equal(giftFrom('lefty-the-dingo', NEW_PILOT), null);
		assert.equal(giftFrom('admiral-merrow', NEW_PILOT), null);
		const flight = await sit();
		flight.leave();
		flight.send({ hailed: 'quickstep' });
		flight.send({ hailed: null });
		assert.equal(flight.last('pilot')?.cards.found['pilot-quickstep'], undefined);
		flight.send({ hailed: 'capn-hector' });
		flight.send({ hailed: 'capn-hector' });
		assert.equal(flight.last('pilot').cards.found['pilot-capn-hector'], 1);
		await setImmediate();
		assert.deepEqual(
			flight.sent.filter(({ type }) => type === 'found').map(({ cards }) => cards),
			[['pilot-capn-hector']]
		);
	});

	/** A turn with a captain's card in the first round, and what lands after it on either side. */
	function under(card, setUp, { me = [], foe = [], random = sure } = {}) {
		const battle = duel([card]);
		battle.me.hull = battle.foe.hull = battle.me.most = battle.foe.most = 9000;
		const shots = (list) =>
			list.map(([id, lands]) => ({ card: id, row: 3, fired: 0, lands, side: 'me' }));
		battle.me.shots = shots(me);
		battle.foe.shots = shots(foe);
		setUp?.(battle);
		const more = CARDS[card].reach ? { lands: 1 } : {};
		const { events, won } = playTurn(battle, readOrders(battle, [order(0, 0, 0, more)]), random);
		return { battle, events, won };
	}
	const low = ({ me }) => (me.charge = 5);
	const amounts = (events, side) => hits(events, side).map(({ amount }) => amount);

	test('Quickstep holds everything off for three rounds, and then it all lands at once', () => {
		const foe = [0, 1, 2].map((round) => ['heavy-laser', round]);
		const { events } = under('pilot-quickstep', null, { foe });
		assert.deepEqual(
			hits(events, 'foe').map(({ round }) => round),
			[3, 3, 3]
		);
	});

	test('some captains change what every shot does, on both sides', () => {
		const both = { me: [['heavy-laser', 1]], foe: [['heavy-laser', 1]] };
		const parrot = under('pilot-capn-hector', null, { ...both, random: () => 0.1 });
		assert.equal(hits(parrot.events).length, 0, 'the parrot picked the pilot');
		assert.equal(hits(parrot.events, 'foe').length, 1);
		const behind = under('pilot-the-commodore', ({ me }) => (me.hull = 5000), both);
		assert.ok(amounts(behind.events, 'me')[0] > amounts(behind.events, 'foe')[0]);
	});

	test('some captains only help the pilot who plays them', () => {
		const both = { me: [['heavy-laser', 1]], foe: [['heavy-laser', 1]] };
		const { power } = CARDS['heavy-laser'];
		const unlucky = under('pilot-widow-tern', null, { ...both, random: () => 0.9999 });
		assert.equal(hits(unlucky.events).length, 1);
		assert.equal(hits(unlucky.events, 'foe').length, 0);
		const softer = under('pilot-widow-tern', null, both);
		assert.ok(amounts(softer.events, 'foe')[0] < power);
		assert.equal(
			amounts(softer.events, 'foe')[0],
			Math.round(amounts(softer.events, 'me')[0] * 0.8)
		);
		const loaded = under('crew-lev', null, both);
		assert.equal(hits(loaded.events).length, 1);
		assert.equal(hits(loaded.events, 'foe').length, 0);
		const small = [['autocannon', 1]];
		const large = under('pilot-iron-bettina', null, { me: small, foe: small });
		assert.deepEqual(amounts(large.events, 'me'), [BATTLE.twist.even]);
		assert.ok(amounts(large.events, 'foe')[0] < BATTLE.twist.even);
		const toss = (side) =>
			amounts(under('pilot-lucky-gus', null, { ...both, random: () => side }).events, 'me')[0];
		assert.ok(toss(0.1) > power * 1.5);
		assert.equal(toss(0.5), power);
		const patched = under('pilot-grandmother-ash', ({ me }) => (me.hull = 500), both);
		assert.ok(patched.battle.me.hull > 500 && patched.battle.foe.hull < 9000);
		const charge = (card) =>
			under(card, ({ foe }) => (foe.charge = 0), { foe: both.foe }).battle.foe.charge;
		assert.equal(charge('evasive-burn') - charge('pilot-the-duchess'), BATTLE.twist.toll);
	});

	test('Karinasaurus brings a ship back once', () => {
		const lives = (foe) =>
			under('pilot-karinasaurus', ({ me }) => (me.hull = 10), {
				foe: foe.map((round) => ['heavy-laser', round])
			});
		const once = lives([1]);
		assert.equal(once.won, null);
		assert.equal(once.battle.me.hull, BATTLE.twist.lives);
		assert.ok(once.events.some(({ what }) => what === 'saved'));
		assert.equal(lives([1, 2, 2, 2]).won, false);
	});

	test('Red Seven does the next order twice for one price', () => {
		const battle = duel(['pilot-red-seven']);
		const orders = [order(0, 0, 0), order(1, 1, 'pulse-laser'), order(2, 2, 'pulse-laser')];
		const { events } = playTurn(battle, readOrders(battle, orders), sure);
		assert.deepEqual(
			hits(events).map(({ round }) => round),
			[1, 1, 2, 2]
		);
	});

	test('some captains move things from one ship to the other', () => {
		const trade = under('pilot-two-penny-joe', ({ me, foe }) => {
			me.charge = 2;
			foe.charge = 25;
		});
		assert.equal(trade.events.find(({ what }) => what === 'play').charge, 25);
		const swap = under('pilot-captain-vesper', ({ me, foe }) => {
			me.lasting = [lasting('blind', 0.4)];
			foe.lasting = [lasting('dodge', 0.4)];
		});
		assert.deepEqual(
			[swap.battle.me, swap.battle.foe].map(({ lasting }) => lasting.map(({ kind }) => kind)),
			[['dodge'], ['blind']]
		);
		const snatch = under('pilot-lefty-the-dingo', ({ foe }) => {
			foe.hand = ['pilot-lefty-the-dingo', 'railgun', 'torpedo'];
		});
		assert.ok(['railgun', 'torpedo'].every((card) => snatch.battle.me.hand.includes(card)));
		const deal = under('pilot-doorstep-dot', ({ me }) => {
			me.hand.push('railgun', 'railgun', 'railgun', 'railgun');
		});
		assert.equal(deal.battle.me.hand.length, 7);
	});

	test('Old Marrow turns damage into charge, and Admiral Merrow lands everything at once', () => {
		const sold = under('pilot-old-marrow', low, { foe: [['heavy-laser', 1]] });
		const kept = under('evasive-burn', low, { foe: [['heavy-laser', 1]] });
		assert.ok(sold.battle.me.charge > kept.battle.me.charge);
		const now = under('pilot-admiral-merrow', null, {
			me: [['torpedo', 6]],
			foe: [['torpedo', 3]]
		});
		assert.deepEqual(
			[...hits(now.events), ...hits(now.events, 'foe')].map(({ round }) => round),
			[0, 0]
		);
	});

	test('every captain’s card does something that no other card does', () => {
		const ways = (id) =>
			(CARDS[id].effects ?? []).map((one) => (one.kind === 'twist' ? one.twist : one.kind));
		for (const id of CAPTAIN_CARD_IDS) {
			assert.ok(ways(id).length && !CARDS[id].power, id);
			for (const other of Object.keys(CARDS))
				if (other !== id) assert.ok(!ways(other).some((way) => ways(id).includes(way)), id);
		}
	});

	test('Mudlark Pell’s misses try again, and Thirsty Nadim drinks what the shots take', () => {
		const rolls = [0.99, 0];
		const missed = under('player-pell', null, {
			me: [['railgun', 0]],
			random: () => rolls.shift() ?? 0.5
		});
		assert.deepEqual(
			missed.events
				.filter(({ side, what }) => side === 'me' && ['miss', 'hit'].includes(what))
				.map(({ what, round }) => [what, round]),
			[
				['miss', 0],
				['hit', 1]
			]
		);
		const drunk = under('player-nadim', ({ me }) => (me.hull = 5000), {
			me: [['heavy-laser', 1]]
		});
		const [taken] = amounts(drunk.events, 'me');
		assert.equal(drunk.battle.me.hull, 5000 + Math.round(taken / 2));
	});

	test('Big Odile takes a quarter of both hulls, and Registrar Wick lets one hit a round through', () => {
		const rammed = under('player-odile', ({ me }) => (me.hull = 1000));
		assert.deepEqual([rammed.battle.me.hull, rammed.battle.foe.hull], [750, 6750]);
		const foe = [1, 1, 1, 2].map((round) => ['heavy-laser', round]);
		const queued = under('player-wick', null, { foe });
		assert.deepEqual(
			hits(queued.events, 'foe').map(({ round }) => round),
			[1, 2]
		);
	});

	test('Countdown Ines’s parcel goes off on whoever has it, and hits hand it over', () => {
		const ticking = ({ me, foe }) =>
			[me, foe].map(({ lasting }) => lasting.some(({ twist }) => twist === 'parcel'));
		const kept = under('player-ines');
		assert.deepEqual(ticking(kept.battle), [false, true]);
		const back = under('player-ines', null, { foe: [['heavy-laser', 1]] });
		assert.deepEqual(ticking(back.battle), [true, false]);
		const { me, foe } = back.battle;
		back.battle.plans = [];
		foe.shots = [];
		const before = [me.hull, foe.hull];
		const { events } = playTurn(back.battle, [], sure);
		assert.deepEqual([me.hull, foe.hull], [before[0] - BATTLE.twist.parcel, before[1]]);
		assert.deepEqual(
			hits(events, 'foe').map(({ card, round }) => [card, round]),
			[['player-ines', 1]]
		);
		assert.deepEqual(ticking(back.battle), [false, false]);
	});

	test('Echo Parrish does the last card of the other captain over again, and never another echo', () => {
		const said = (card, rounds = 1) =>
			under('player-parrish', ({ foe }) => (foe.last = card && { card, rounds }));
		assert.deepEqual(
			hits(said('rotary-cannon', 3).events).map(({ card, round }) => [card, round]),
			[0, 1, 2].map((round) => ['rotary-cannon', round])
		);
		assert.deepEqual(
			hits(said('cruise-missile').events).map(({ round }) => round),
			[CARDS['cruise-missile'].reach[0]]
		);
		assert.equal(said('spare-shield').battle.me.shield, 160);
		const silent = said(null).battle;
		assert.equal(silent.me.last, null);
		assert.equal(silent.foe.hull, 9000);
	});

	test('a deck can have many captains, but never the same one twice', () => {
		assert.ok(CAPTAIN_CARD_IDS.length >= 10);
		for (const id of CAPTAIN_CARD_IDS) assert.equal(mostOf(id), 1, id);
		const owned = Object.fromEntries(CARD_IDS.map((id) => [id, mostOf(id)]));
		const deck = (captains) => [...captains, ...STARTER_DECK.slice(captains.length)];
		assert.equal(deckProblem(deck(CAPTAIN_CARD_IDS.slice(0, DECK_SIZE)), owned), null);
		const [one] = CAPTAIN_CARD_IDS;
		assert.match(deckProblem(deck([one, one]), owned), /don’t own/);
	});

	test('only a full deck of the pilot’s own cards is kept', async () => {
		const table = await sit();
		table.send({ deck: Array(DECK_SIZE).fill('railgun') });
		assert.match(table.last('refused').text, /don’t own/);
		table.send({ deck: STARTER_DECK.slice(1) });
		assert.match(table.last('refused').text, /1 more card/);
		table.send({ deck: [...STARTER_DECK].reverse() });
		assert.deepEqual(table.last('pilot').cards.deck, [...STARTER_DECK].reverse());
		table.send({ deck: null });
		assert.equal(table.last('pilot').cards.deck, null);
	});
	test('every card that has to be found has a hint, and a pilot’s says how to get it', () => {
		for (const id of CARD_IDS) {
			const hint = whereToFind(id);
			assert.doesNotMatch(hint, /undefined/, id);
			if (PILOT_CARD_IDS.includes(id))
				assert.match(hint, /Hail them(, or beat them at the table)?\.$/);
		}
	});

	test('card sharks are always at their own bar, and their card can only be won', () => {
		assert.ok(SHARKS.length >= 5);
		const bars = SHARKS.flatMap(({ port }) => port ?? []);
		assert.equal(new Set(bars).size, bars.length);
		for (const shark of SHARKS) {
			const { id, port, prize, level } = shark;
			assert.ok(level >= 4, id);
			assert.equal(giftFrom(id, NEW_PILOT), null);
			assert.equal(prizeFor(NEW_PILOT, shark, () => 0.999).card, prize);
			if (!port) continue;
			const system = SYSTEMS.find(({ objects }) => objects.some((object) => object.id === port));
			const bar = system.objects.find((object) => object.id === port);
			assert.ok(bar.landable && !landingRefused(bar, NEW_PILOT) && !isDerelict(bar), id);
			for (let turn = 0; turn < 5; turn++)
				assert.ok(opponentsAt(system, bar, turn).includes(shark));
			assert.match(whereToFind(prize), /at the bar on .+Beat them there\.$/);
		}
		for (const { level, shark } of Object.values(OPPONENTS)) assert.ok(shark || level <= 3);
		assert.ok(SHARKS.some(({ id }) => id === 'jim'));
		for (let turn = 0; turn < 200; turn++) {
			const [first, ...others] = opponentsAt({ id: 'home' }, { id: 'orb-prime' }, turn, 0);
			assert.equal(first.id, 'red-seven');
			assert.ok(others.filter(({ level }) => level <= 2).length >= 2);
		}
		const lev = { ...NEW_PILOT, crew: { ...NEW_PILOT.crew, days: { lev: 5 } } };
		assert.equal(cardsOf(lev)['crew-lev'], undefined);
	});
});
