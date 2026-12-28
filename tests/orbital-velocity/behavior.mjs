import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data, logic, page, server, ship } from './game.mjs';

const { BEHAVIOR_CLASSES, behaviorOf } = await data('behaviorClasses');
const { TEMPERAMENTS } = await data('temperaments');
const { SHIPS } = await data('ships');
const { SYSTEMS } = await data('systems/index');
const { moveObjects } = await data('orbits');
const { Traffic } = await server('orbitalVelocityTraffic');
const { readFight } = await logic('sharedFights');
const { NpcCombat } = await page('npcCombat.ts');

const START = Date.UTC(2026, 0, 2, 12);
const home = SYSTEMS.find(({ id }) => id === 'home');

describe('behavior classes', () => {
	test('every class is whole, and every ship has one', () => {
		for (const [id, one] of Object.entries(BEHAVIOR_CLASSES)) {
			assert.equal(one.id, id);
			assert.ok(one.name && one.description, id);
			assert.ok(one.temperament in TEMPERAMENTS, id);
			assert.ok(one.routine.length, id);
		}
		for (const one of Object.values(SHIPS)) {
			assert.ok(behaviorOf(one) in BEHAVIOR_CLASSES, one.id);
			assert.equal(behaviorOf(one, 'pirates'), 'raider');
		}
	});
	test('traffic always has one, escorts too', (t) => {
		let now = START;
		t.mock.method(Date, 'now', () => now);
		const traffic = new Traffic(home, now);
		const seen = new Set();
		for (let i = 0; i < 3000; i++) {
			now += 200;
			moveObjects(home.objects, now);
			traffic.step(now, 0.2);
			for (const { behaviorClass } of traffic.traders) seen.add(behaviorClass);
		}
		assert.ok(seen.size > 2);
		for (const id of seen) assert.ok(id in BEHAVIOR_CLASSES, `${id}`);
	});
	test('a ship in a fight has the one the server gave it, and other players hear which', () => {
		const combat = new NpcCombat();
		combat.who = () => ({ name: 'Test', behaviorClass: 'hauler' });
		const at = ship({ shipClass: 'corvette' });
		combat.provoke('trader-1', at, [['trader-1', at]]);
		const { ships } = combat.report();
		assert.equal(ships[0].behaviorClass, 'hauler');
		const report = { list: 1, moves: [], shots: [], own: [0], aim: null, out: false };
		const heard = (change) =>
			readFight({ ...report, ships: [{ ...ships[0], ...change }] }).ships[0];
		assert.equal(heard({}).behaviorClass, 'hauler');
		assert.equal(heard({ behaviorClass: 'toString' }).behaviorClass, 'patrol');
	});
});
