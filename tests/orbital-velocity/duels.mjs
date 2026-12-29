import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data, logic, server } from './game.mjs';

const { deckOf, NEW_CARDS } = await data('arcadian');
const { CARDS, STANDING, STARTER_DECK } = await data('arcadianCards');
const { helmetOf } = await data('helmets');
const { NEW_PILOT } = await data('pilotSave');
const { isDerelict } = await data('projects');
const { SYSTEMS } = await data('systems/index');
const {
	BATTLE,
	eventsFor,
	fromAcross,
	playerAcross,
	playTurn,
	problemWith,
	readOrders,
	startDuel,
	viewOf,
	WINDOW
} = await logic('arcadian');
const { seededRandom } = await logic('random');
const { CardTables, keptGames } = await server('ovArcadian');
const { ASK_MS, AWAY_MS, TURN_MS } = await server('ovDuels');

const START = Date.UTC(2026, 11, 1, 12);
const system = SYSTEMS.find(
	({ objects }) => objects.filter((one) => one.landable && !isDerelict(one)).length > 1
);
const [port, elsewhere] = system.objects.filter((one) => one.landable && !isDerelict(one));
const looks = (id) => ({
	id,
	name: id.toUpperCase(),
	helmet: helmetOf(null, id),
	shipClass: 'freelancer'
});

/** Orders that fit, for whoever a view belongs to. */
function anyOrders(view, random) {
	const orders = [];
	for (let row = 0; row < BATTLE.rows; row++) {
		const cards = [...view.hand.keys(), ...STANDING, 'brace'];
		for (let tries = 0; tries < 12; tries++) {
			const card = cards[Math.floor(random() * cards.length)];
			const round = Math.floor(random() * BATTLE.rounds);
			const reach = CARDS[typeof card === 'number' ? view.hand[card] : card]?.reach;
			const order = { row, round, card, ...(reach ? { lands: round + reach[0] } : {}) };
			if ((order.lands ?? 0) >= WINDOW || problemWith(view, orders, order)) continue;
			orders.push(order);
			break;
		}
	}
	return orders;
}

/** A bar with players in it, and everything each of them was sent. */
function bar(...ids) {
	const sent = {};
	const where = {};
	const saves = {};
	const drinking = new Set(ids);
	const online = new Set(ids);
	for (const id of ids) {
		sent[id] = [];
		where[id] = port;
		saves[id] = { ...NEW_PILOT, landed: port.id };
	}
	const tables = new CardTables({
		kept: keptGames(),
		saveOf: (id) => saves[id] ?? null,
		placeOf: (id) => (online.has(id) && where[id] ? { system, port: where[id] } : null),
		playerOf: (id) => (online.has(id) ? looks(id) : null),
		inBar: (id) => online.has(id) && drinking.has(id),
		flierOf: () => undefined,
		meetAt: () => null,
		keep: (id, save) => (saves[id] = save),
		refuse: (id, text) => sent[id].push({ type: 'refused', text }),
		send: (id, message) => online.has(id) && sent[id].push(message)
	});
	const last = (id, type) => sent[id].findLast((one) => one.type === type);
	const sit = (from, to) => {
		tables.handle(from, { challenge: to });
		tables.handle(to, { answer: from, yes: true });
	};
	return { tables, sent, where, saves, drinking, online, last, sit };
}

describe('Card games between players', () => {
	test('both sides follow the same rules, and see the same game from their own end', () => {
		const wins = { me: 0, foe: 0, even: 0 };
		for (let seed = 0; seed < 60; seed++) {
			const random = seededRandom(seed);
			const [host, guest] = ['a', 'b'].map((id) => playerAcross(looks(id), STARTER_DECK));
			const duel = startDuel(1, host, guest, random);
			assert.equal(duel.me.hull, duel.foe.hull);
			for (let result; !result; ) {
				const views = [viewOf(duel), viewOf(fromAcross(duel))];
				assert.deepEqual(views[0].hull, { me: views[1].hull.foe, foe: views[1].hull.me });
				assert.deepEqual([views[0].rival.id, views[1].rival.id], ['b', 'a']);
				const [mine, theirs] = [duel, fromAcross(duel)].map((seen, at) => ({
					orders: readOrders(seen, anyOrders(views[at], random)),
					discarded: []
				}));
				assert.ok(mine.orders && theirs.orders);
				const played = playTurn(duel, mine.orders, random, [], theirs);
				const [own, across] = [eventsFor('me', played), eventsFor('foe', played)];
				own.forEach((event, at) => {
					assert.notEqual(event.side, across[at].side);
					assert.deepEqual(event.hull, { me: across[at].hull.foe, foe: across[at].hull.me });
				});
				if (played.won === null) {
					assert.ok(duel.me.hand.length <= BATTLE.hand + 4);
					assert.equal(duel.tell, null, 'no maneuvers');
					continue;
				}
				result = played.even ? 'even' : played.won ? 'me' : 'foe';
				wins[result]++;
			}
		}
		assert.ok(wins.me > 15 && wins.foe > 15, JSON.stringify(wins));
	});

	test('neither player is told what the other has in their hand or is about to do', () => {
		const { tables, sent, last, sit } = bar('ann', 'bob');
		const secret = Object.keys(CARDS).find((id) => !STARTER_DECK.includes(id) && CARDS[id].power);
		sit('ann', 'bob');
		const duel = tables.hooks.kept.duels.get('ann');
		duel.battle.foe.hand = Array(BATTLE.hand).fill(secret);
		duel.battle.foe.pile = Array(5).fill(secret);
		tables.handle('bob', { orders: [{ row: 0, round: 3, card: 'brace' }] });
		assert.ok(last('ann', 'duel').duel.done.foe);
		assert.ok(!JSON.stringify(sent.ann).includes(secret));
		assert.ok(!JSON.stringify(sent.ann).includes('brace'));
		tables.handle('ann', { orders: [] });
		assert.ok(last('ann', 'battle').events.some(({ what }) => what === 'brace'));
		assert.ok(!JSON.stringify(sent.ann).includes(secret));
		const event = {
			side: 'foe',
			what: 'jammed',
			card: secret,
			row: 1,
			hull: {},
			shield: {},
			lasting: {}
		};
		const played = { events: [event], charges: [3] };
		assert.ok(!('card' in eventsFor('me', played)[0]));
		assert.equal(eventsFor('foe', played)[0].card, secret);
		assert.equal(eventsFor('foe', played)[0].charge, 3);
	});

	test('a jammed player gets their card back', () => {
		const random = seededRandom(3);
		const [host, guest] = ['a', 'b'].map((id) => playerAcross(looks(id), STARTER_DECK));
		const duel = startDuel(1, host, guest, random);
		duel.foe.lasting.push({ kind: 'jam', by: 1, from: 0, until: 3 });
		const card = duel.foe.hand.find((id) => CARDS[id].cost <= duel.foe.charge);
		const order = { row: 0, round: 0, card, lands: 0, rounds: 1 };
		const count = () => duel.foe.hand.filter((id) => id === card).length;
		const before = count();
		playTurn(duel, [], random, [], { orders: [order], discarded: [] });
		assert.ok(count() >= before);
	});

	test('a challenge takes two people in the same bar and a yes', (t) => {
		t.mock.timers.enable({ apis: ['Date'], now: START });
		const { tables, where, drinking, last } = bar('ann', 'bob', 'cat');
		tables.handle('ann', { challenge: 'ann' });
		tables.handle('ann', { challenge: 'nobody' });
		assert.match(last('ann', 'refused').text, /left/);
		where.bob = elsewhere;
		tables.handle('ann', { challenge: 'bob' });
		assert.match(last('ann', 'refused').text, /BOB has left the bar/);
		where.bob = port;
		drinking.delete('bob');
		tables.handle('ann', { challenge: 'bob' });
		assert.equal(last('bob', 'card-asks'), undefined);
		drinking.add('bob');
		tables.handle('bob', { answer: 'ann', yes: true });
		assert.equal(last('bob', 'battle'), undefined, 'nobody asked');

		tables.handle('ann', { challenge: 'bob' });
		assert.deepEqual(
			last('bob', 'card-asks').asks.map(({ id, mine }) => [id, mine]),
			[['ann', false]]
		);
		tables.handle('ann', { withdraw: true });
		assert.deepEqual(last('bob', 'card-asks').asks, []);

		tables.handle('ann', { challenge: 'bob' });
		tables.handle('bob', { answer: 'ann', yes: false });
		assert.match(last('ann', 'refused').text, /doesn’t feel like/);
		tables.handle('ann', { challenge: 'bob' });
		assert.deepEqual(last('bob', 'card-asks').asks, [], 'no asking again right away');

		tables.handle('ann', { challenge: 'cat' });
		t.mock.timers.tick(ASK_MS);
		tables.step(Date.now());
		assert.deepEqual(last('cat', 'card-asks').asks, []);
		assert.match(last('ann', 'refused').text, /didn’t answer/);

		tables.handle('ann', { challenge: 'bob' });
		tables.handle('bob', { challenge: 'ann' });
		assert.equal(last('ann', 'battle').view.rival.id, 'bob', 'asking each other is a yes');
		assert.equal(last('bob', 'battle').view.rival.id, 'ann');
		tables.handle('cat', { challenge: 'ann' });
		assert.match(last('cat', 'refused').text, /in a game/);
	});

	test('a game can be played to the end, and changes nothing about either pilot', () => {
		const { tables, saves, last, sit } = bar('ann', 'bob');
		const before = structuredClone(saves);
		sit('ann', 'bob');
		const random = seededRandom(5);
		for (let turn = 0; turn < BATTLE.turns && !last('ann', 'battle').over; turn++)
			for (const id of ['ann', 'bob'])
				tables.handle(id, { orders: anyOrders(last(id, 'battle').view, random) });
		const [ann, bob] = ['ann', 'bob'].map((id) => last(id, 'battle').over);
		assert.ok(ann.even ? bob.even : ann.won !== bob.won);
		assert.equal(ann.rival.name, 'BOB');
		assert.deepEqual(saves, before);
		assert.deepEqual(saves.ann.cards, NEW_CARDS);
		sit('bob', 'ann');
		assert.ok(last('ann', 'battle').view, 'they can play again');
	});

	test('orders are checked against the player’s own hand, and can’t be changed', () => {
		const { tables, last, sit } = bar('ann', 'bob');
		sit('ann', 'bob');
		tables.handle('bob', { orders: [{ row: 0, round: 0, card: 77 }] });
		assert.match(last('bob', 'refused').text, /orders/);
		assert.ok(!last('ann', 'duel').duel.done.foe);
		tables.handle('bob', { orders: [{ row: 0, round: 0, card: 'brace' }] });
		tables.handle('bob', { orders: [] });
		tables.handle('ann', { orders: [] });
		assert.ok(
			last('ann', 'battle').events.some((one) => one.side === 'foe' && one.what === 'brace')
		);
	});

	test('the clock runs for whoever is last, and letting two turns go by loses', (t) => {
		t.mock.timers.enable({ apis: ['Date'], now: START });
		const { tables, last, sit } = bar('ann', 'bob');
		sit('ann', 'bob');
		t.mock.timers.tick(TURN_MS * 5);
		tables.step(Date.now());
		assert.equal(last('ann', 'battle').view.turn, 0, 'no hurry before anyone is done');
		tables.handle('ann', { orders: [] });
		assert.equal(last('bob', 'duel').duel.left, TURN_MS);
		t.mock.timers.tick(TURN_MS);
		tables.step(Date.now());
		assert.equal(last('ann', 'battle').view.turn, 1);
		assert.equal(last('ann', 'duel').duel.left, null);
		tables.handle('ann', { orders: [] });
		t.mock.timers.tick(TURN_MS);
		tables.step(Date.now());
		assert.equal(last('ann', 'battle').over.why, 'idle');
		assert.ok(last('ann', 'battle').over.won && !last('bob', 'battle').over.won);
	});

	test('giving up, leaving the port or staying away loses, and coming back in time doesn’t', (t) => {
		t.mock.timers.enable({ apis: ['Date'], now: START });
		const { tables, sent, online, last, sit } = bar('ann', 'bob');
		sit('ann', 'bob');
		tables.handle('bob', { concede: true });
		assert.deepEqual(
			[last('ann', 'battle').over.why, last('ann', 'battle').over.won],
			['forfeit', true]
		);

		sit('ann', 'bob');
		sent.bob.length = 0;
		tables.left('bob');
		assert.equal(last('ann', 'battle').over.why, 'left');
		assert.equal(last('bob', 'battle'), undefined);

		const drop = (id) => {
			tables.dropped(id);
			online.delete(id);
		};
		const back = (id) => {
			online.add(id);
			tables.back(id);
		};
		sit('ann', 'bob');
		drop('bob');
		assert.deepEqual(last('ann', 'duel').duel, {
			done: { me: false, foe: false },
			left: AWAY_MS,
			away: true
		});
		t.mock.timers.tick(AWAY_MS - 1000);
		tables.step(Date.now());
		sent.bob.length = 0;
		back('bob');
		assert.equal(last('bob', 'battle').view.rival.id, 'ann');
		assert.ok(!last('ann', 'duel').duel.away);

		drop('bob');
		t.mock.timers.tick(AWAY_MS);
		tables.step(Date.now());
		assert.deepEqual(
			[last('ann', 'battle').over.why, last('ann', 'battle').over.won],
			['gone', true]
		);
		sent.bob.length = 0;
		back('bob');
		assert.equal(last('bob', 'battle').over.won, false);
	});

	test('someone at another table can’t be challenged, and nobody plays two games at once', () => {
		const { tables, last, sit } = bar('ann', 'bob');
		tables.hooks.kept.battles.set('bob', { battle: {}, port: port.id });
		tables.handle('ann', { challenge: 'bob' });
		assert.match(last('ann', 'refused').text, /in a game already/);
		tables.hooks.kept.battles.clear();
		sit('ann', 'bob');
		tables.handle('ann', { play: 'jim' });
		assert.match(last('ann', 'refused').text, /first/);
		assert.ok(deckOf(NEW_PILOT).length);
	});
});
