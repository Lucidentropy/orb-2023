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
const { bootyOf } = await data('plunder');
const { contrabandIn } = await data('scanners');
const { workboatsFor } = await data('traffic');
const { NpcCombat } = await page('npcCombat.ts');

const START = Date.UTC(2026, 0, 2, 12);
const home = SYSTEMS.find(({ id }) => id === 'home');

/** Brings one ship of a class into an otherwise empty system and flies it until it leaves. */
function visit(t, id, players = () => []) {
	let now = START;
	const clock = t.mock.method(Date, 'now', () => now);
	const system = { ...home, traffic: { ...home.traffic, most: 0, fleets: 0, pilots: 0 } };
	const traffic = new Traffic(system, now);
	traffic.traders = [];
	traffic.show(id, now);
	const [trader] = traffic.traders;
	const seen = [];
	for (let i = 0; i < 6000 && traffic.traders.includes(trader); i++) {
		now += 100;
		moveObjects(system.objects, now);
		traffic.step(now, 0.1, players());
		seen.push({ plan: { ...trader.plan }, ...trader.ship });
	}
	clock.mock.restore();
	assert.ok(!traffic.traders.includes(trader), `${id} never left`);
	return seen;
}
const outOf = ({ x, y }) => Math.hypot(x, y);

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
	test('port workboats keep coming on top of the other traffic, from port to port', (t) => {
		let now = START;
		t.mock.method(Date, 'now', () => now);
		const system = { ...home, traffic: { ...home.traffic, most: 9, fleets: 0, pilots: 0 } };
		const traffic = new Traffic(system, now);
		const seen = new Map();
		const counts = { boats: 0, others: 0 };
		for (let i = 0; i < 9000; i++) {
			now += 100;
			moveObjects(system.objects, now);
			const before = traffic.traders;
			traffic.step(now, 0.1);
			const boats = traffic.traders.filter(({ ship }) => SHIPS[ship.shipClass].portWorkboat);
			for (const trader of boats) {
				assert.equal(trader.behaviorClass, 'port-service');
				assert.ok(!trader.ship.jumping);
				seen.set(trader.id, trader.ship.shipClass);
			}
			for (const trader of before)
				if (seen.has(trader.id) && !traffic.traders.includes(trader)) {
					assert.equal(trader.plan.kind, 'wait');
				}
			counts.boats += boats.filter(({ plan }) => plan.kind !== 'wait').length / 9000;
			counts.others += (traffic.traders.length - boats.length) / 9000;
		}
		assert.ok(counts.boats > 6 && counts.boats <= 9, `${counts.boats} workboats`);
		assert.ok(counts.others > 3, `${counts.others} others`);
		assert.ok(seen.size > 40, `${seen.size} workboats came`);
		assert.ok(new Set(seen.values()).size >= 8);
		assert.equal(workboatsFor(9, 0), 0);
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
	test('cruises pass slowly over the lit side of planets', (t) => {
		const passes = visit(t, 'cruise').filter(({ plan }) => plan.kind === 'sights' && plan.crossing);
		assert.ok(passes.length > 200);
		const over = passes.filter(({ plan, x, y }) => {
			const { sight, lit } = plan;
			const [dx, dy] = [x - sight.x, y - sight.y];
			return Math.hypot(dx, dy) < sight.radius && dx * lit.x + dy * lit.y > 0;
		});
		assert.ok(over.length > passes.length / 3);
	});
	test('miners work among the rocks before they dock, and survey ships stop far out', (t) => {
		const resting = (id) => visit(t, id).filter(({ plan }) => plan.rest);
		assert.ok(resting('miner').length > 200);
		const surveys = resting('survey');
		assert.ok(surveys.length > 200);
		for (const at of surveys) assert.ok(outOf(at) > 3000);
	});
	test('smugglers always carry contraband, and go around players who aren’t landed', (t) => {
		let found = 0;
		for (let i = 0; i < 200; i++) {
			const id = `trader-${i}`;
			if (behaviorOf(SHIPS.courier, 'gold', id) !== 'smuggler') continue;
			found++;
			assert.ok(contrabandIn(bootyOf(id, 'courier', 'gold').cargo, 'gold'), id);
		}
		assert.ok(found > 50);
		const station = home.objects.find(({ id }) => id === 'orb-station');
		const near = (landed) => {
			const me = () => ship({ x: station.x + 300, y: station.y, landed });
			return visit(t, 'smuggler', () => [me()]).some(({ plan }) => plan.kind === 'wait');
		};
		assert.equal(near(null), false);
		assert.equal(near('orb-station'), true);
	});
});
