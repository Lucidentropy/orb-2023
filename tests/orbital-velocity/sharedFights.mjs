import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data, logic, page, server, ship } from './game.mjs';

const { NpcCombat } = await page('npcCombat.ts');
const { FightReports } = await page('fightReports.ts');
const { OtherShots } = await page('otherShots.ts');
const { Shots } = await page('shots.ts');
const { Fights } = await server('ovFights');
const { hasFlag, readFight } = await logic('sharedFights');
const { SHIPS } = await data('ships');
const { WEAPONS } = await data('weapons');

const inside = (at, x, y) => Math.hypot(at.x - x, at.y - y) < 40;
const renderer = { covers: (_, x, y) => Math.hypot(x, y) < 40, muzzle: () => [0, 0] };
const rocks = { strike: () => null, hit: () => null, within: () => [], nearest: () => null };
const squad = {
	id: 'test',
	callsign: 'Test',
	leader: { ship: 'corvette', name: 'Leader' },
	wings: []
};
const DT = 1 / 30;

/** Two or more browsers in one system, with the server between them. Time only moves with `run`. */
function world(t, ...names) {
	let now = 100_000;
	t.mock.method(Date, 'now', () => now);
	t.mock.method(performance, 'now', () => now);
	const players = new Map();
	const fights = new Fights({
		playersIn: () => [...players.keys()],
		sendAll: (ids, message) => ids.forEach((id) => players.get(id)?.receive(message)),
		changed: () => {}
	});
	const add = (id, at = {}) => {
		const combat = new NpcCombat();
		combat.me = id;
		combat.isTraffic = (ship) => ship.startsWith('trader-');
		const me = {
			id,
			me: ship({ shipClass: 'corvette', ...at }),
			combat,
			shots: new Shots(),
			reports: new FightReports(),
			seen: new Map(),
			hits: [],
			events: [],
			quiet: false,
			foe: () => ({
				...me.me,
				id,
				name: id,
				size: SHIPS.corvette.stats.length,
				shield: 1,
				shielded: true,
				covers: (x, y) => inside(me.me, x, y)
			}),
			around: () => combat.place([...me.seen]),
			receive(message) {
				if (message.type === 'fight')
					for (const one of combat.heard(message.by, message.news)) me.seen.set(one.id, one);
				else if (message.type === 'hits')
					for (const hit of message.hits) combat.hitFrom(message.by, hit, me.around());
				else if (message.type === 'inherit') combat.adopt(message.from, message.ships, me.around());
			}
		};
		players.set(id, me);
		return me;
	};
	const list = () => {
		for (const [id, { combat, seen }] of players) {
			const rest = [...players.keys()].filter((other) => other !== id);
			for (const other of rest) {
				const fight = fights.of(other);
				combat.watch(other, fight?.list ?? 0, fight?.ships ?? []);
			}
			combat.watchOnly(new Set(rest));
			for (const ship of seen.keys()) if (!combat.isRemote(ship)) seen.delete(ship);
		}
	};
	const run = (seconds) => {
		for (let i = 0; i < seconds / DT; i++) {
			now += DT * 1000;
			for (const [id, one] of players) {
				if (one.quiet) continue;
				const others = [...players.values()].filter((other) => other !== one);
				one.combat.players = new Map(others.map((other) => [other.id, other.foe()]));
				one.hits.push(...one.combat.step(DT, one.around(), one.foe(), [], rocks, renderer));
				one.events.push(...one.combat.drain());
				const report = one.reports.next(now, one.combat, one.shots, null, false);
				const read = report && readFight(JSON.parse(JSON.stringify(report)));
				if (report) assert.ok(read);
				if (read) fights.heard(id, 'home', read);
			}
			fights.step();
			list();
		}
	};
	const leave = (id) => {
		players.delete(id);
		fights.left(id);
		list();
	};
	return { players: names.map((name) => add(name)), run, leave, add, fights };
}

const strike = (one, id, weapon = 'laser', share = 1) => {
	const at = one.around().find(([other]) => other === id)[1];
	return one.combat.struck(id, at, WEAPONS[weapon], share, one.around());
};
const hunted = (one, distance = 500) => one.combat.hunt(squad, one.me, distance)[0][0];

describe('Shared fights', () => {
	test('a ship after one player shows to the other where it is, as it is, and firing', (t) => {
		const { players, run } = world(t, 'one', 'two');
		const [one, two] = players;
		const id = hunted(one);
		strike(one, id, 'laser', 5);
		run(3);
		const fighter = one.combat.fighters.get(id);
		const seen = two.seen.get(id);
		assert.ok(Math.hypot(seen.x - fighter.flown.x, seen.y - fighter.flown.y) < 150);
		assert.equal(two.combat.isRemote(id), true);
		assert.equal(two.combat.isHostile(id), false);
		assert.equal(one.combat.isHostile(id), true);
		const [mine, theirs] = [one, two].map(({ combat }) => combat.conditionOf(id)?.shield ?? 1);
		assert.ok(Math.abs(mine - theirs) < 0.1);
		assert.deepEqual(two.combat.fighters.get(id).fit, fighter.fit);
		assert.ok(two.events.some((event) => event.kind === 'launched' && event.id === id));
		let fired = 0;
		for (let i = 0; i < 40 && !fired; i++) {
			run(0.5);
			fired = two.combat.fighters.get(id).shots.inFlight + two.hits.length;
		}
		assert.ok(fired);
		assert.ok(two.hits.every((hit) => hit.seen));
	});
	test('both players’ hits come off the same ship, and it turns on whoever joins in', (t) => {
		const { players, run } = world(t, 'one', 'two');
		const [one, two] = players;
		two.me.x = 400;
		const id = hunted(one);
		run(1);
		const health = () => {
			const { shield, health } = one.combat.fighters.get(id);
			return shield + health;
		};
		const before = health();
		strike(two, id, 'laser', 6);
		run(0.2);
		assert.ok(health() < before);
		run(0.5);
		assert.equal(two.combat.isHostile(id), true);
		let joined = false;
		for (let i = 0; i < 80 && !joined; i++) {
			run(0.5);
			joined = one.combat.fighters.get(id)?.target === 'two';
		}
		assert.ok(joined);
	});
	test('a ship the second player finishes off counts for both, once each', (t) => {
		const { players, run } = world(t, 'one', 'two');
		const [one, two] = players;
		const id = hunted(one);
		run(1);
		strike(one, id);
		one.combat.credit(id);
		strike(two, id, 'laser', 90);
		two.combat.credit(id);
		run(0.5);
		for (let i = 0; i < 20 && !one.combat.downOf(id); i++) {
			strike(two, id, 'laser', 90);
			run(0.2);
		}
		run(0.5);
		for (const player of [one, two]) {
			const felled = player.events.filter((event) => event.kind === 'felled');
			assert.ok(felled.length);
			assert.equal(new Set(felled.map(({ down }) => down)).size, felled.length);
			assert.ok(player.combat.downOf(id));
		}
	});
	test('disabling torpedoes leave a ship whole, whoever runs it', (t) => {
		const { players, run } = world(t, 'one', 'two');
		const [one, two] = players;
		const id = hunted(one);
		run(1);
		for (let i = 0; i < 10; i++) {
			strike(two, id, 'disabling-torpedo', 5);
			strike(one, id, 'disabling-torpedo', 5);
			run(0.2);
		}
		for (const { combat } of players) assert.equal(combat.downOf(id), 'derelict');
		strike(two, id, 'torpedo', 5);
		run(0.5);
		assert.notEqual(one.combat.downOf(id), 'derelict');
	});
	test('a ship goes on with the damage it has when the player running it leaves', (t) => {
		const { players, run, leave } = world(t, 'one', 'two');
		const [one, two] = players;
		const id = hunted(one);
		run(1);
		strike(two, id, 'laser', 8);
		run(0.5);
		const { hull, shield } = two.combat.conditionOf(id);
		leave('one');
		assert.equal(two.combat.isRemote(id), false);
		assert.equal(two.combat.isHostile(id), true);
		assert.deepEqual(two.combat.conditionOf(id), { hull, shield, heat: 0 });
		run(2);
		assert.equal(two.combat.fighters.get(id).target, 'two');
	});
	test('one that only fought the player who left goes too, and so do that player’s own', (t) => {
		const { players, run, leave } = world(t, 'one', 'two');
		const [one, two] = players;
		const id = hunted(one);
		one.combat.follow(
			[{ id: 'mate', shipClass: 'fighter', name: 'Mate', look: 'trader-9' }],
			{ ship: one.me, target: null },
			'space'
		);
		run(1);
		const mate = [...two.seen.keys()].find((other) => other !== id);
		assert.ok(mate);
		leave('one');
		assert.equal(two.combat.isHostile(id), false);
		assert.equal(two.combat.flies(mate) && !two.combat.isRemote(mate), true);
		assert.ok(!two.around().some(([other]) => other === mate));
		run(6);
		assert.ok(!two.around().some(([other]) => other === id));
	});
	test('a browser that goes quiet has its fight taken over, and comes back to watch it', (t) => {
		const { players, run } = world(t, 'one', 'two');
		const [one, two] = players;
		const id = hunted(one);
		run(1);
		strike(two, id, 'laser', 8);
		run(0.5);
		one.quiet = true;
		run(2);
		assert.equal(two.combat.isRemote(id), false);
		one.quiet = false;
		run(1);
		assert.equal(one.combat.isRemote(id), true);
		assert.equal(two.combat.isRemote(id), false);
		assert.equal(one.around().filter(([other]) => other === id).length, 1);
	});
	test('ships after a quiet player that nobody else fights wait for them', (t) => {
		const { players, run } = world(t, 'one', 'two');
		const [one, two] = players;
		const id = hunted(one);
		run(1);
		strike(one, id, 'laser', 5);
		run(0.5);
		const before = one.combat.conditionOf(id);
		one.quiet = true;
		run(6);
		assert.equal(two.combat.isRemote(id), true);
		assert.ok(two.around().some(([other]) => other === id));
		assert.deepEqual(one.combat.conditionOf(id), before);
		one.quiet = false;
		run(1);
		assert.equal(one.combat.isRemote(id), false);
		assert.equal(one.combat.isHostile(id), true);
	});
	test('a trader two players shoot at once ends up in one fight', (t) => {
		const { players, run } = world(t, 'one', 'two');
		const trader = ship({ shipClass: 'heavy-freighter', x: 300 });
		for (const { seen } of players) seen.set('trader-7', trader);
		for (const one of players) strike(one, 'trader-7', 'laser', 20);
		run(0.5);
		const runs = players.filter(({ combat }) => !combat.isRemote('trader-7'));
		assert.equal(runs.length, 1);
	});
	test('only the first to go aboard a ship without power gets anything', (t) => {
		const { players, run } = world(t, 'one', 'two');
		const [one, two] = players;
		const id = hunted(one);
		run(0.5);
		const fighter = one.combat.fighters.get(id);
		Object.assign(fighter, { shield: 0, health: 0 });
		one.combat.sink(fighter, fighter.flown);
		run(0.5);
		assert.equal(two.combat.downOf(id), 'derelict');
		assert.equal(two.combat.goAboard(id, two.seen.get(id)), 'aboard');
		run(1.5);
		assert.equal(one.combat.isRemote(id), true);
		assert.equal(two.combat.isRemote(id), false);
		assert.equal(one.combat.goAboard(id, one.seen.get(id)), 'stripped');
		assert.equal(two.combat.capturable(id), true);
	});
	test('another player’s shots fly here without doing anything to rocks or ships', (t) => {
		const { run } = world(t);
		const others = new OtherShots();
		const broken = [];
		const field = {
			...rocks,
			strike: (x0, y0) => ({ rock: { x: 0, y: -50, radius: 10 }, at: { x: x0, y: y0 } }),
			damage: (rock) => broken.push(rock)
		};
		others.fit('two', 'jitney', { mounts: ['laser'], outfits: [] });
		others.heard('two', { own: [0], aim: null });
		const step = () =>
			others.step(
				DT,
				[['two', ship()]],
				() => [],
				() => () => null,
				field,
				renderer
			);
		assert.deepEqual(step(), []);
		run(0.2);
		const hits = [step(), step(), step()].flat();
		assert.equal(hits.length, 1);
		assert.equal(hits[0].seen, true);
		assert.deepEqual(broken, []);
	});
	test('what a browser says about its fights is checked before anyone else gets it', () => {
		const good = { list: 1, moves: [], shots: [], own: [0], aim: null, out: false };
		const enemy = { id: 'hunter-1', shipClass: 'corvette', name: 'Test', foes: ['one'] };
		assert.ok(readFight({ ...good, ships: [enemy] }));
		for (const bad of [null, 'x', {}, { ...good, list: -1 }]) assert.equal(readFight(bad), null);
		for (const change of [{ shipClass: 'nope' }, { id: 5 }, { id: '' }])
			assert.equal(readFight({ ...good, ships: [{ ...enemy, ...change }] }), null);
		assert.equal(
			readFight({ ...good, ships: [{ ...enemy, kit: 'nope' }] }).ships[0].kit,
			undefined
		);
		const move = [0, 1, 2, 3, 4, 5, 8, 1, 1, null];
		assert.equal(hasFlag(move[6], 'fighting'), true);
		const moves = [move, move.with(1, NaN), move.with(7, 5), move.slice(1), 'x'];
		assert.deepEqual(readFight({ ...good, moves }).moves, [move]);
		const hit = { to: 'one', id: 'a', weapon: 'laser', share: 1, zone: 2 };
		const hits = [hit, { ...hit, weapon: 'toString' }, { ...hit, share: -5 }];
		assert.deepEqual(readFight({ ...good, hits }).hits, [hit]);
	});
});
