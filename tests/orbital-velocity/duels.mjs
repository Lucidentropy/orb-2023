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
	forecastOf,
	forecastWith,
	fromAcross,
	playerAcross,
	playTurn,
	problemWith,
	readOrders,
	startDuel,
	viewOf,
	watchedEvents,
	watchedView,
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
	const tied = new Set();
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
		isTiedUp: (id) => tied.has(id),
		flierOf: () => undefined,
		meetAt: () => null,
		keep: (id, save) => (saves[id] = save),
		refuse: (id, text) => sent[id].push({ type: 'refused', text }),
		send: (id, message) => online.has(id) && sent[id].push(message)
	});
	const last = (id, type) => sent[id].findLast((one) => one.type === type);
	const sit = (from, to, starter = false) => {
		tables.handle(from, { challenge: to, starter });
		tables.handle(to, { answer: from, yes: true });
	};
	return { tables, sent, where, saves, drinking, tied, online, last, sit };
}

const newDuel = (random) =>
	startDuel(1, ...['a', 'b'].map((id) => playerAcross(looks(id), STARTER_DECK)), random);

describe('Card games between players', () => {
	test('both sides follow the same rules, and see the same game from their own end', () => {
		const wins = { me: 0, foe: 0, even: 0 };
		const steered = new Set();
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
					const [near, far] = [duel, fromAcross(duel)].map((seen) => viewOf(seen).maneuver);
					assert.deepEqual([near?.id, near?.left], [far?.id, far?.left]);
					if (near) assert.notEqual(near.side, far.side);
					steered.add(near?.id);
					continue;
				}
				result = played.even ? 'even' : played.won ? 'me' : 'foe';
				wins[result]++;
			}
		}
		assert.ok(wins.me > 15 && wins.foe > 15, JSON.stringify(wins));
		assert.ok(steered.has('close-in') && steered.has('pull-away'));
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

	test('both players get one or two locks on them and some cover each turn, by the same odds', () => {
		const counts = { me: { heavy: 0, quiet: 0 }, foe: { heavy: 0, quiet: 0 } };
		for (let seed = 0; seed < 400; seed++) {
			const random = seededRandom(seed);
			const duel = newDuel(random);
			playTurn(duel, [], random, [], { orders: [], discarded: [] });
			const forecast = forecastOf(duel);
			assert.equal(forecast.length, WINDOW);
			for (const [side, key] of [
				['me', 'danger'],
				['foe', 'theirs']
			])
				for (const turn of [forecast.slice(0, BATTLE.rounds), forecast.slice(BATTLE.rounds)]) {
					const many = (look) => turn.filter((round) => round[key] === look).length;
					assert.ok([1, 2].includes(many('heavy')) && [1, 2].includes(many('quiet')));
					for (const look of ['heavy', 'quiet']) counts[side][look] += many(look);
				}
		}
		for (const look of ['heavy', 'quiet'])
			assert.ok(Math.abs(counts.me[look] / counts.foe[look] - 1) < 0.1, JSON.stringify(counts));
	});

	test('each player sees the other’s positions the other way around, and locks from cards too', () => {
		const duel = newDuel(seededRandom(8));
		const across = forecastOf(fromAcross(duel));
		forecastOf(duel).forEach((round, at) => {
			assert.deepEqual([round.danger, round.theirs], [across[at].theirs, across[at].danger]);
			assert.equal(round.opening, round.theirs === 'heavy');
		});
		duel.openings = [];
		duel.cover = { me: [0], foe: [1, 2] };
		duel.me.hand = [Object.keys(CARDS).find((id) => CARDS[id].effects?.[0].kind === 'mark')];
		const order = { row: 0, round: 0, card: 0, lands: 2 };
		assert.equal(forecastWith(viewOf(duel), [order])[2].theirs, 'heavy');
		duel.exposed = [0];
		assert.equal(forecastOf(duel)[0].danger, 'heavy', 'a lock beats cover');
	});

	test('cover takes off a share of a hit, for either player, and a lock undoes that', () => {
		const damage = (side, change) => {
			const duel = newDuel(seededRandom(1));
			Object.assign(duel, { openings: [], exposed: [], cover: { me: [], foe: [] } });
			change(duel);
			const order = { row: 2, round: 0, card: 'pulse-laser', lands: 0, rounds: 1 };
			const [mine, theirs] = side === 'me' ? [[order], []] : [[], [order]];
			const sure = () => 0.5;
			const { events } = playTurn(duel, mine, sure, [], { orders: theirs, discarded: [] });
			return events.find(({ what }) => what === 'hit');
		};
		for (const [side, target, locks] of [
			['me', 'foe', 'openings'],
			['foe', 'me', 'exposed']
		]) {
			const open = damage(side, () => {});
			const covered = damage(side, ({ cover }) => cover[target].push(0));
			const own = damage(side, ({ cover }) => cover[side].push(0));
			const locked = damage(side, (duel) => {
				duel.cover[target].push(0);
				duel[locks].push(0);
			});
			assert.ok(Math.abs(covered.amount - open.amount * (1 - BATTLE.cover)) <= 1);
			assert.ok(covered.covered && !open.covered && !locked.covered);
			assert.equal(own.amount, open.amount);
			assert.ok(Math.abs(locked.amount - open.amount * BATTLE.opening) <= 1);
		}
	});

	test('a maneuver moves the locks and cover of both, and each sees it from their own side', () => {
		const look = (rounds, key, kind) =>
			rounds.slice(0, 4).filter((one) => one[key] === kind).length;
		for (let seed = 0; seed < 30; seed++) {
			const after = (card) => {
				const random = seededRandom(seed);
				const duel = newDuel(random);
				const order = { row: 0, round: 0, card, lands: 0, rounds: 1 };
				duel.foe.charge = 20;
				playTurn(duel, [], random, [], { orders: [order], discarded: [] });
				return [forecastOf(duel), forecastOf(fromAcross(duel)), duel];
			};
			const [plain] = after('brace');
			const [mine, theirs, duel] = after('get-behind');
			assert.deepEqual(viewOf(duel).maneuver, { id: 'get-behind', side: 'foe', left: 3 });
			assert.equal(look(mine, 'danger', 'heavy'), look(plain, 'danger', 'heavy') + 1);
			assert.equal(look(mine, 'theirs', 'heavy'), look(plain, 'theirs', 'heavy') - 1);
			mine.forEach(({ danger, theirs: across }, at) =>
				assert.deepEqual([danger, across], [theirs[at].theirs, theirs[at].danger])
			);
			const [clouds] = after('into-clouds');
			for (const key of ['danger', 'theirs']) {
				assert.ok(
					look(clouds, key, 'quiet') > look(plain, key, 'quiet') || !look(plain, key, 'medium')
				);
				assert.equal(look(clouds, key, 'heavy'), look(plain, key, 'heavy'));
			}
		}
	});

	test('nobody hears of a maneuver before the turn is played, and watchers see it then', () => {
		const { tables, sent, last, sit } = bar('ann', 'bob', 'cat');
		sit('ann', 'bob');
		tables.handle('cat', { watch: 'ann' });
		tables.handle('bob', { orders: [{ row: 0, round: 3, card: 'pull-away' }] });
		for (const id of ['ann', 'cat']) assert.ok(!JSON.stringify(sent[id]).includes('pull-away'));
		tables.handle('ann', { orders: [] });
		const expected = { id: 'pull-away', left: BATTLE.maneuver.turns };
		for (const [id, side] of [
			['ann', 'foe'],
			['bob', 'me'],
			['cat', 'foe']
		])
			assert.deepEqual(last(id, 'battle').view.maneuver, { ...expected, side });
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

	test('a challenge takes two people in ports with a bar and a yes', (t) => {
		t.mock.timers.enable({ apis: ['Date'], now: START });
		const { tables, where, tied, last } = bar('ann', 'bob', 'cat');
		tables.handle('ann', { challenge: 'ann' });
		tables.handle('ann', { challenge: 'nobody' });
		assert.match(last('ann', 'refused').text, /left/);
		for (const place of [null, { ...elsewhere, quiet: true }]) {
			where.bob = place;
			tables.handle('ann', { challenge: 'bob' });
			assert.match(last('ann', 'refused').text, /BOB isn’t in a port with a bar/);
		}
		where.bob = port;
		tied.add('bob');
		tables.handle('ann', { challenge: 'bob' });
		assert.match(last('ann', 'refused').text, /BOB is busy/);
		assert.equal(last('bob', 'card-asks'), undefined);
		tied.delete('bob');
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

	test('players in different ports can play, and each only has to stay in their own', () => {
		const { tables, where, drinking, online, last, sit, sent } = bar('ann', 'bob');
		where.bob = elsewhere;
		drinking.delete('bob');
		tables.handle('ann', { challenge: 'bob' });
		assert.equal(last('bob', 'card-asks').asks[0].port, port.name);
		assert.equal(last('ann', 'card-asks').asks[0].port, elsewhere.name);
		tables.handle('bob', { answer: 'ann', yes: true });
		assert.ok(last('ann', 'battle').view && last('bob', 'battle').view);

		const lose = (id) => {
			tables.dropped(id);
			online.delete(id);
		};
		const back = (id) => {
			online.add(id);
			sent[id].length = 0;
			tables.back(id);
		};
		lose('bob');
		back('bob');
		assert.ok(last('bob', 'battle').view, 'bob is back at their own port');
		tables.left('bob');
		assert.equal(last('ann', 'battle').over.why, 'left');

		sit('ann', 'bob');
		lose('bob');
		tables.handle('ann', { concede: true });
		back('bob');
		assert.ok(last('bob', 'battle').over.won, 'told at their own port');

		sit('ann', 'bob');
		lose('bob');
		where.bob = port;
		back('bob');
		assert.equal(last('ann', 'battle').over.why, 'left', 'the other’s port doesn’t count');
	});

	test('a challenge is off once either of them takes off', () => {
		const { tables, where, last } = bar('ann', 'bob');
		where.bob = elsewhere;
		tables.handle('ann', { challenge: 'bob' });
		where.bob = null;
		tables.step(Date.now());
		assert.deepEqual(last('ann', 'card-asks').asks, []);
		assert.match(last('ann', 'refused').text, /isn’t in a port/);
	});

	test('the challenger picks the decks, and a different pick isn’t a yes', () => {
		const { tables, saves, last, sit } = bar('ann', 'bob');
		const own = Object.keys(CARDS)
			.filter((id) => CARDS[id].captain)
			.slice(0, 2);
		const deck = [...STARTER_DECK.slice(2), ...own];
		for (const save of Object.values(saves))
			save.cards = { ...save.cards, found: Object.fromEntries(own.map((id) => [id, 1])), deck };
		const before = structuredClone(saves);
		const cardsOf = (side) => {
			const { hand, pile } = tables.hooks.kept.duels.get('ann').battle[side];
			return [...hand, ...pile].toSorted();
		};
		tables.handle('ann', { challenge: 'bob', starter: true });
		assert.ok(last('bob', 'card-asks').asks[0].starter);
		tables.handle('bob', { challenge: 'ann', starter: false });
		assert.match(last('bob', 'refused').text, /already asked you, with starter decks/);
		assert.equal(last('bob', 'battle'), undefined);
		tables.handle('bob', { challenge: 'ann', starter: true });
		assert.ok(last('bob', 'battle').view.starter && last('ann', 'battle').view.starter);
		for (const side of ['me', 'foe']) assert.deepEqual(cardsOf(side), STARTER_DECK.toSorted());
		tables.handle('ann', { concede: true });

		sit('ann', 'bob');
		assert.ok(!last('ann', 'battle').view.starter);
		for (const side of ['me', 'foe']) assert.deepEqual(cardsOf(side), deck.toSorted());
		assert.deepEqual(saves, before);
	});

	test('a game can be watched from either player’s bar, without anything hidden', (t) => {
		t.mock.timers.enable({ apis: ['Date'], now: START });
		const { tables, where, drinking, online, sent, last, sit } = bar('ann', 'bob', 'cat', 'dan');
		const secret = Object.keys(CARDS).find((id) => !STARTER_DECK.includes(id) && CARDS[id].power);
		where.bob = elsewhere;
		tables.handle('cat', { watch: 'ann' });
		assert.match(last('cat', 'refused').text, /over/);
		sit('ann', 'bob');
		const { battle } = tables.hooks.kept.duels.get('ann');
		for (const fighter of [battle.me, battle.foe]) {
			fighter.hand = Array(BATTLE.hand).fill(secret);
			fighter.pile = Array(5).fill(secret);
			fighter.charge = 23;
		}
		tables.handle('cat', { watch: 'bob' });
		assert.match(last('cat', 'refused').text, /not in this bar/);
		where.dan = elsewhere;
		tables.handle('cat', { watch: 'ann' });
		tables.handle('dan', { watch: 'bob' });
		const views = ['cat', 'dan'].map((id) => last(id, 'battle').view);
		assert.deepEqual(
			views.map(({ host, rival }) => [host.id, rival.id]),
			[
				['ann', 'bob'],
				['bob', 'ann']
			]
		);
		const before = sent.cat.length;
		tables.handle('bob', { orders: [{ row: 0, round: 3, card: 'brace' }] });
		assert.equal(sent.cat.length, before, 'nothing about a turn that isn’t over');
		tables.handle('ann', { orders: [] });
		assert.ok(
			last('cat', 'battle').events.some((one) => one.side === 'foe' && one.what === 'brace')
		);
		assert.ok(
			last('dan', 'battle').events.some((one) => one.side === 'me' && one.what === 'brace')
		);
		for (const id of ['cat', 'dan']) {
			assert.ok(!JSON.stringify(sent[id]).includes(secret));
			for (const { view, events = [] } of sent[id].filter(({ type }) => type === 'battle')) {
				assert.deepEqual([view.hand, view.pile, view.charge], [[], 0, 0]);
				assert.ok(events.every(({ charge }) => !charge));
			}
			assert.ok(!sent[id].some(({ type }) => type === 'duel'));
		}

		tables.handle('dan', { watch: null });
		assert.ok(last('dan', 'battle').off);
		tables.dropped('cat');
		online.delete('cat');
		tables.step(Date.now());
		online.add('cat');
		sent.cat.length = 0;
		tables.back('cat');
		assert.equal(last('cat', 'battle').view.host.id, 'ann', 'back after a lost connection');
		const gone = sent.dan.length;
		tables.handle('ann', { concede: true });
		assert.deepEqual(
			[last('cat', 'battle').over.host.id, last('cat', 'battle').over.won],
			['ann', false]
		);
		assert.equal(sent.dan.length, gone);

		sit('ann', 'bob');
		tables.handle('cat', { watch: 'ann' });
		drinking.delete('cat');
		tables.step(Date.now());
		t.mock.timers.tick(AWAY_MS);
		tables.step(Date.now());
		assert.equal(tables.hooks.kept.watchers.size, 0, 'someone who left the bar isn’t watching');
		tables.handle('ann', { watch: 'bob' });
		assert.match(last('ann', 'refused').text, /first/);
	});

	test('someone watching never hears of a card that stayed in a hand', () => {
		const event = {
			what: 'spent',
			card: 'x',
			row: 1,
			charge: 9,
			hull: {},
			shield: {},
			lasting: {}
		};
		const events = ['me', 'foe'].map((side) => ({ ...event, side }));
		for (const side of ['me', 'foe'])
			for (const one of watchedEvents(side, { events, charges: [3, 3] }))
				assert.ok(!('card' in one) && !('row' in one) && !one.charge);
		const duel = newDuel(seededRandom(2));
		duel.me.trained[0].power = 1;
		assert.ok(watchedView(duel).trained.every(({ power }) => !power));
	});

	test('a game against someone who isn’t a player can’t be watched', () => {
		const { tables, last } = bar('ann', 'bob');
		tables.hooks.kept.battles.set('bob', { battle: {}, port: port.id });
		assert.equal(tables.rivalOf('bob'), null);
		assert.equal(tables.rivalOf('ann'), undefined);
		tables.handle('ann', { watch: 'bob' });
		assert.match(last('ann', 'refused').text, /over/);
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
