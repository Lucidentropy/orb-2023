import assert from 'node:assert/strict';
import { test } from 'node:test';
import { close, data, logic, page, server } from './game.mjs';

const {
	EASY_PADDLE_WIDTH,
	acrossTable,
	barOpponent,
	newPuckMatch,
	PUCK_OPPONENTS,
	PUCK_TABLE,
	stepPuck
} = await logic('puckTable');
const { PuckRally } = await logic('puckRally');
const { PuckTables } = await server('ovPuck');
const { slideBlocker } = await page('puckBoard.ts');
const { length, radius, win } = PUCK_TABLE;
const still = (x, y) => ({ x, y, vx: 0, vy: 0 });

test('Pilot saves keep distinct Cyberpuck wins per difficulty and read old saves', async () => {
	const { NEW_PILOT, readPilotSave } = await data('pilotSave');
	const old = { ...NEW_PILOT };
	delete old.puckWins;
	assert.deepEqual(readPilotSave(old).puckWins, []);
	const save = readPilotSave({
		...old,
		puckWins: [
			'Easy:Rook',
			'Medium:Rook',
			'Easy:Rook',
			'Hard:Blink',
			'Slow:Rook',
			'Hard:Unknown',
			null
		]
	});
	assert.deepEqual(save.puckWins, ['Easy:Rook', 'Medium:Rook', 'Hard:Blink']);
});

test('Pointer travel is relative to the blocker and reverses immediately at the rails', () => {
	const origin = { x: 0.6, y: length - 0.17 };
	const stationary = slideBlocker(origin, { x: 0, y: 0 });
	close(stationary.x, origin.x);
	close(stationary.y, origin.y);

	const edge = slideBlocker(origin, { x: 500, y: -500 });
	const back = slideBlocker(edge, { x: -5, y: 5 });
	assert.ok(back.x < edge.x);
	assert.ok(back.y > edge.y);
});

test('A diagonal blocker flick launches a resting puck and a planted blocker returns a fast shot', () => {
	const state = newPuckMatch();
	state.pause = 0;
	stepPuck(state, [{ x: 0.8, y: 1.4 }, state.cards[1]], 0.065);
	assert.ok(state.puck.vx > 1.1);
	assert.ok(state.puck.vy < -3);
	state.puck = { ...still(0.5, 0.35), vy: -6 };
	stepPuck(state, state.cards, 0.045);
	assert.ok(state.puck.vy > 4.5);
});

test('Rook takes speed off hard returns while retaining a faster moving strike', () => {
	const rook = PUCK_OPPONENTS[0];
	const shot = (targetY) => {
		const state = newPuckMatch();
		state.pause = 0;
		state.puck = { ...still(0.5, 0.25), vy: -5.7 };
		stepPuck(state, [state.cards[0], still(0.5, targetY)], 0.04, rook.speed, rook.returnSpeed);
		return state.puck.vy;
	};
	const block = shot(0.09);
	const drive = shot(0.23);
	assert.ok(block > 2 && block < drive);
	assert.ok(drive <= rook.returnSpeed);
});

test('Either paddle can pull back through its unserved puck before striking forward', () => {
	for (const side of [0, 1]) {
		const state = newPuckMatch(side);
		state.pause = 0;
		const spot = { ...state.puck };
		const direction = side === 0 ? 1 : -1;
		state.cards[side] = still(spot.x, spot.y - direction * 0.08);
		const targets = [...state.cards];
		targets[side] = still(spot.x, spot.y + direction * 0.075);
		stepPuck(state, targets, 0.1);
		assert.ok((state.cards[side].y - spot.y) * direction > 0);
		assert.deepEqual(state.puck, spot);
		targets[side] = still(spot.x, spot.y - direction * 0.14);
		stepPuck(state, targets, 0.05);
		assert.ok(state.puck.vy * direction < -2);
		assert.deepEqual(state.score, [0, 0]);
	}
});

test('Side rails still reflect, and corner shots score across either open end', () => {
	const state = newPuckMatch();
	state.pause = 0;
	state.puck = { ...still(radius + 0.01, 0.9), vx: -4, vy: -1 };
	stepPuck(state, state.cards, 1 / 60);
	assert.ok(state.puck.x > radius);
	assert.ok(state.puck.vx > 3);
	state.puck = { ...still(0.08, 0.07), vy: -4 };
	stepPuck(state, state.cards, 0.055);
	assert.deepEqual(state.score, [1, 0]);
	assert.equal(state.serve, 1);

	state.pause = 0;
	state.score[1] = win - 1;
	state.puck = { ...still(0.92, length - 0.06), vy: 4 };
	stepPuck(state, state.cards, 0.055);
	assert.equal(state.winner, 1);
	assert.deepEqual(state.score, [1, win]);
});

test('The bar regular holds its serve until the player returns, then can score at an angle', () => {
	const state = newPuckMatch(1);
	const rook = barOpponent(PUCK_OPPONENTS[0], () => 0);
	const puck = { ...state.puck };
	const player = still(0.15, length - 0.09);
	for (let frame = 0; frame < 180; frame++) {
		stepPuck(state, [player, rook(state, (frame * 1000) / 60, false)], 1 / 60, 2.35);
	}
	assert.deepEqual(state.puck, puck);
	assert.deepEqual(state.score, [0, 0]);

	let sideways = 0;
	let served = false;
	for (let frame = 180; frame < 380 && !state.score[1]; frame++) {
		stepPuck(state, [player, rook(state, (frame * 1000) / 60, !served)], 1 / 60, 2.35);
		served ||= Math.hypot(state.puck.vx, state.puck.vy) > 0;
		sideways = Math.max(sideways, Math.abs(state.puck.vx));
	}
	assert.ok(sideways > 0.45);
	assert.equal(state.score[1], 1);
});

test('Consecutive NPC serves use different angles even when the random draw repeats', () => {
	const rook = barOpponent(PUCK_OPPONENTS[0], () => 0);
	let frame = 0;
	const serve = () => {
		const state = newPuckMatch(1);
		for (let i = 0; i < 120 && state.puck.vy === 0; i++) {
			stepPuck(state, [state.cards[0], rook(state, (++frame * 1000) / 60, true)], 1 / 60, 2.35);
		}
		assert.ok(state.puck.vy > 0);
		frame += 30;
		return state.puck.vx;
	};
	assert.ok(serve() > 0.1);
	assert.ok(serve() < -0.1);
});

test('An Easy paddle catches an edge shot only on the player side', () => {
	const shot = (side, width) => {
		const state = newPuckMatch();
		state.pause = 0;
		const direction = side === 0 ? 1 : -1;
		state.puck = { ...still(0.659, state.cards[side].y - 0.11 * direction), vy: 4 * direction };
		stepPuck(state, state.cards, 0.035, undefined, undefined, 1, width);
		return state.puck.vx;
	};
	assert.equal(shot(0, 1), 0);
	assert.ok(shot(0, EASY_PADDLE_WIDTH) > 0);
	assert.equal(shot(1, EASY_PADDLE_WIDTH), 0);
});
test('Puck pace changes travel without changing paddle movement', () => {
	const run = (pace) => {
		const state = newPuckMatch();
		state.pause = 0;
		state.puck = { ...still(0.4, 0.95), vy: -3 };
		stepPuck(state, [still(0.7, length - 0.2), state.cards[1]], 0.05, undefined, undefined, pace);
		return state;
	};
	const slow = run(0.65);
	const standard = run(1);
	const fast = run(1.3);
	assert.ok(slow.puck.y > standard.puck.y && standard.puck.y > fast.puck.y);
	assert.deepEqual(slow.cards, fast.cards);
});

test('Rook retrieves a puck behind its paddle, including at either corner', () => {
	for (const [x, y] of [
		[0.22, 0.105],
		[radius, 0.105],
		[1 - radius, 0.105],
		[0.45, 0.25]
	]) {
		const state = newPuckMatch();
		state.pause = 0;
		state.puck = still(x, y);
		state.cards[1] = still(x, y + 0.075);
		const rook = barOpponent();
		for (let i = 0; i < 120 && state.puck.vy <= 0.1; i++) {
			stepPuck(state, [state.cards[0], rook(state, (i * 1000) / 60, true)], 1 / 60, 2.35);
		}
		assert.ok(state.puck.vy > 0.1, `puck at ${x}, ${y}`);
		assert.deepEqual(state.score, [0, 0]);
	}
});

test('A dead puck behind either blocker is re-served without scoring', () => {
	for (const side of [0, 1]) {
		const state = newPuckMatch(side);
		state.pause = 0;
		state.puck = still(0.22, side === 0 ? length - 0.045 : 0.045);
		for (let frame = 0; frame < 90; frame++) stepPuck(state, state.cards, 1 / 60);
		assert.deepEqual(state.score, [0, 0]);
		assert.equal(state.serve, side);
		assert.deepEqual(state.puck, newPuckMatch(side).puck);
	}
});

test('The drifting serve waits for the player and completes without a dead-puck reset', () => {
	const state = newPuckMatch(1);
	const player = still(0.15, length - 0.09);
	const profile = PUCK_OPPONENTS.find(({ tactic }) => tactic === 'drift');
	const rival = barOpponent(profile);
	let frame = 0;
	const advance = (ready) =>
		stepPuck(state, [player, rival(state, (++frame * 1000) / 60, ready)], 1 / 60, profile.speed);
	while (!state.guided && frame < 90) advance(true);
	assert.equal(state.guided, true);
	const held = { ...state.puck };
	for (let i = 0; i < 180; i++) advance(false);
	assert.deepEqual(state.puck, held);
	while (state.guided && frame < 400) advance(true);
	assert.equal(state.guided, false);
	assert.ok(state.puck.vy > 2);
});

function seatTwo() {
	const visitor = (id, bar, atTable) => ({ id, name: id, bar, atTable, helmet: {} });
	const pilots = new Map([
		['a', visitor('a', 'port-1', true)],
		['b', visitor('b', 'port-1', false)],
		['c', visitor('c', 'port-2', true)]
	]);
	const sent = [];
	const tables = new PuckTables(
		(id) => pilots.get(id) ?? null,
		(id, message) => sent.push([id, structuredClone(message)])
	);
	return { pilots, sent, tables };
}

const play = (turn, changes = {}) => ({
	turn,
	puck: { ...still(0.5, 0.9), vy: -2 },
	score: [0, 0],
	pause: 0,
	serve: 0,
	winner: null,
	...changes
});

test('Online invitations are limited to the bar, and the server passes each play on once', () => {
	const { pilots, sent, tables } = seatTwo();
	tables.handle('a', { invite: 'c' }, 100);
	assert.deepEqual(
		sent.map(([id]) => id),
		['a']
	);
	sent.length = 0;
	tables.handle('a', { invite: 'b' }, 4000);
	assert.equal(sent[1][1].invite.incoming, true);
	tables.handle('c', { answer: 'a', yes: true }, 4100);
	assert.equal(sent.length, 2);
	tables.handle('b', { answer: 'a', yes: true }, 4200);
	const [left, right] = sent
		.filter(([, message]) => message.type === 'puck-start')
		.map(([, message]) => message.match);
	assert.equal(left.id, right.id);
	assert.deepEqual([left.side, right.side], [0, 1]);
	pilots.get('b').atTable = true;

	sent.length = 0;
	const news = (id, more) =>
		tables.handle(id, { match: left.id, news: { card: still(0.5, 0.5), at: 1, ...more } });
	news('a', { play: play(1) });
	assert.equal(sent[0][0], 'b');
	assert.deepEqual(sent[0][1].news.play, play(1));
	news('b', { play: play(1) });
	assert.equal(sent[1][0], 'a');
	assert.equal(sent[1][1].news.play, undefined);
	news('b', { play: play(2, { puck: still(0.5, null) }) });
	assert.equal(sent[2][1].news.play, undefined);
	news('b', { card: still(Infinity, 0) });
	assert.equal(sent.length, 3);

	pilots.delete('b');
	tables.tick(5050);
	assert.equal(sent.at(-2)[1].type, 'puck-end');
	assert.match(sent.at(-2)[1].note, /left the table/);
});

function rallyOver(ping, { spread = 0, seconds = 60, random = () => 0.5 } = {}) {
	const { pilots, tables } = seatTwo();
	pilots.get('b').atTable = true;
	const wire = [];
	const last = { a: 0, b: 0 };
	let now = 0;
	const later = (lane, run) => {
		last[lane] = Math.max(last[lane], now + ping / 2 + random() * spread);
		wire.push({ at: last[lane], run });
	};
	const rallies = { a: new PuckRally(0), b: new PuckRally(1) };
	const jumps = [];
	const hits = { a: 0, b: 0 };
	const direct = new PuckTables(
		(id) => pilots.get(id) ?? null,
		(id, message) => {
			if (message.type !== 'puck-news') return;
			later(id, () => {
				const rally = rallies[id];
				const before = { ...rally.state.puck };
				rally.receive(structuredClone(message.news), now);
				const { puck, pause } = rally.state;
				if (message.news.play && !pause && (before.vx || before.vy))
					jumps.push(Math.hypot(puck.x - before.x, puck.y - before.y));
			});
		}
	);
	direct.handle('a', { invite: 'b' }, 4000);
	direct.handle('b', { answer: 'a', yes: true }, 4001);
	const bots = { a: barOpponent(PUCK_OPPONENTS[0], random), b: barOpponent(undefined, random) };
	const mirror = ({ puck, cards, serve, ...rest }) => {
		const flip = (one) => ({ ...acrossTable(one), vx: -one.vx, vy: -one.vy });
		return { ...rest, puck: flip(puck), cards: [flip(cards[1]), flip(cards[0])], serve: 1 - serve };
	};
	const frame = (id) => {
		const rally = rallies[id];
		const target =
			id === 'b'
				? bots.b(structuredClone(rally.state), now, true)
				: acrossTable(bots.a(mirror(rally.state), now, true));
		rally.step(target, 1 / 60);
		const news = rally.report(now);
		if (!news) return;
		if (news.play) hits[id]++;
		later(id, () => direct.handle(id, { match: 1, news: structuredClone(news) }, now));
	};
	for (let i = 0; i < seconds * 60; i++) {
		for (const [id, at] of [
			['a', (i * 1000) / 60],
			['b', (i * 1000) / 60 + 8]
		]) {
			while (true) {
				const next = wire.reduce((a, b) => (b.at < (a?.at ?? Infinity) ? b : a), null);
				if (!next || next.at > at) break;
				wire.splice(wire.indexOf(next), 1);
				now = next.at;
				next.run();
			}
			now = at;
			frame(id);
		}
	}
	return { ...rallies, jumps: jumps.sort((x, y) => x - y), hits };
}

test('A hit shows at once for whoever makes it, whatever the delay', () => {
	const rally = new PuckRally(0);
	rally.state.pause = 0;
	rally.step({ x: 0.5, y: 1.4 }, 0.1);
	assert.ok(rally.state.puck.vy < -2);
	assert.equal(rally.report(0).play.turn, 1);
});

test('Two browsers keep the same score, and the puck hardly jumps between them', () => {
	for (const [ping, spread, most] of [
		[20, 0, 0.06],
		[80, 10, 0.12],
		[160, 30, 0.2]
	]) {
		let seed = 7;
		const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
		const { a, b, jumps, hits } = rallyOver(ping, { spread, random });
		const median = jumps[Math.floor(jumps.length / 2)];
		assert.ok(hits.a > 10 && hits.b > 10);
		assert.deepEqual(a.state.score, b.state.score);
		assert.ok(median < most, `median jump of ${median} at ${ping} ms`);
	}
});

test('A point still counts when the other browser has gone quiet', () => {
	const rally = new PuckRally(0);
	rally.state.pause = 0;
	rally.state.puck = { ...still(0.1, 0.05), vy: -3 };
	rally.step({ x: 0.5, y: length - 0.09 }, 0.2);
	assert.deepEqual(rally.state.score, [0, 0]);
	for (let i = 0; i < 12; i++) rally.step({ x: 0.5, y: length - 0.09 }, 0.2);
	assert.deepEqual(rally.state.score, [1, 0]);
});

test('When both browsers claim the same turn, both end up with the one the server took', () => {
	const rally = new PuckRally(1);
	rally.state.pause = 0;
	rally.state.puck = { ...still(0.5, 0.2), vy: -2 };
	rally.step({ x: 0.5, y: 0.3 }, 0.1);
	assert.equal(rally.report(0).play.turn, 1);
	rally.receive({ card: still(0.5, 1.7), at: 0, play: play(1, { score: [2, 1] }) }, 10);
	assert.deepEqual(rally.state.score, [2, 1]);
	assert.equal(rally.state.puck.y, 0.9);
});
