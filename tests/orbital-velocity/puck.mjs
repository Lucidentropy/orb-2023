import assert from 'node:assert/strict';
import { test } from 'node:test';
import { close, data, logic, page, server } from './game.mjs';

const {
	EASY_PADDLE_WIDTH,
	acrossTable,
	barOpponent,
	newPuckMatch,
	PUCK_MULTIPLAYER,
	PUCK_OPPONENTS,
	PUCK_TABLE,
	stepPuck
} = await logic('puckTable');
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

test('Online invitations are limited to the bar and either end seat sees the same authoritative match', () => {
	const visitor = (id, bar, atTable) => ({ id, name: id, bar, atTable, helmet: {} });
	const pilots = new Map([
		['a', visitor('a', 'port-1', true)],
		['b', visitor('b', 'port-1', false)],
		['c', visitor('c', 'port-2', true)]
	]);
	const sent = [];
	let state;
	const tables = new PuckTables(
		(id) => pilots.get(id) ?? null,
		(id, message) => {
			if (message.type === 'puck-state') state = message.state;
			sent.push([id, structuredClone(message)]);
		}
	);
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
	const aim = { x: 0.15, y: length - 0.2 };
	tables.handle('b', { match: right.id, aim }, 4201);
	tables.handle('b', { match: right.id, aim: { x: Infinity, y: -10 } }, 4202);
	for (let time = 4250; time <= 4950; time += 50) tables.tick(time);
	const snapshot = sent.at(-1)[1].state;
	assert.deepEqual(snapshot, sent.at(-2)[1].state);
	assert.equal(snapshot.cards[1].x, acrossTable(aim).x);
	assert.ok(Math.abs(snapshot.cards[1].y - acrossTable(aim).y) < 0.001);
	const live = state;
	live.pause = 0;
	live.puck = { ...still(0.5, length / 2), vx: 1 };
	tables.tick(5000);
	const moved = (live.puck.x - 0.5) / 0.05;
	assert.ok(Math.abs(moved - PUCK_MULTIPLAYER.pace) < 0.02);
	pilots.delete('b');
	tables.tick(5050);
	assert.equal(sent.at(-2)[1].type, 'puck-end');
	assert.match(sent.at(-2)[1].note, /left the table/);
});
