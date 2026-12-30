import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data, page, server, ship } from './game.mjs';

const { NpcCombat } = await page('npcCombat.ts');
const { Traffic } = await server('orbitalVelocityTraffic');
const { Fights } = await server('ovFights');
const { SYSTEMS } = await data('systems/index');
const { factionOf, isRaided, regionOf } = await data('regions');
const { eventsBetween } = await data('systemEvents');
const { atOdds, RELATIONS } = await data('law');
const { SHIPS } = await data('ships');
const { temperamentOf } = await data('temperaments');
const { WEAPONS } = await data('weapons');
const { hasUndesiredCargo } = await data('shipCareers');

const covers = (_, x, y) => Math.hypot(x, y) < 40;
const renderer = { covers, muzzle: () => [0, 0] };
const rocks = { strike: () => null, hit: () => null, within: () => [], nearest: () => null };
const DT = 1 / 30;

/** One browser with a player who only watches, and ships that the server has in one place. */
function scene(ships, feuds = true) {
	const combat = new NpcCombat();
	Object.assign(combat, { me: 'ann', feuds });
	const known = new Map(ships.map((one) => [one.id, one]));
	combat.who = (id) => known.get(id) && { name: id, faction: known.get(id).faction };
	const served = ships.map(({ id, shipClass, x = 0, y = 0 }) => [id, ship({ shipClass, x, y })]);
	const me = { id: 'ann', name: 'ann', x: 0, y: 900, vx: 0, vy: 0, size: 60 };
	const player = { ...me, shield: 1, shielded: true, covers: () => false };
	const events = [];
	const around = () => combat.place(served);
	const run = (seconds, until = () => false) => {
		for (let i = 0; i < seconds / DT && !until(); i++) {
			for (const { ship: id, by, weapon, share } of combat.step(
				DT,
				around(),
				player,
				[],
				rocks,
				renderer
			)) {
				assert.notEqual(id, 'ann');
				const at = around().find(([other]) => other === id)?.[1];
				if (at && by) combat.splashed(id, at, weapon, share, by);
			}
			events.push(...combat.drain());
		}
	};
	const target = (id) => combat.report().ships.find((one) => one.id === id);
	const strike = (id, share) => {
		const at = around().find(([other]) => other === id)[1];
		return combat.struck(id, at, WEAPONS.laser, share, around());
	};
	return { combat, run, events, target, strike };
}

const navy = { id: 'navy', shipClass: 'corvette', faction: 'blue' };
const raider = { id: 'raider', shipClass: 'corvette', faction: 'pirates', x: 600 };

describe('Escorts sent after a ship', () => {
	const near = { covers, muzzle: () => [0, 0] };
	/** Two escorts sent after a warship that turned on the player, and then broke off. */
	const calledOff = () => {
		const combat = new NpcCombat();
		combat.who = (id) => (id === 'navy' ? { name: 'Navy', faction: 'blue' } : undefined);
		const target = ship({ shipClass: 'destroyer', x: 900 });
		const mates = ['a', 'b'].map((id) => ({ id, shipClass: 'corvette', name: id, look: id }));
		combat.follow(mates, { ship: ship(), target: null }, 'space');
		const hostile = () => combat.isHostile('navy');
		const fight = (seconds) => {
			for (let i = 0; i < seconds / DT && !hostile(); i++) {
				const around = combat.place([['navy', target]]);
				for (const hit of combat.step(DT, around, null, [], rocks, near)) {
					const at = around.find(([id]) => id === hit.ship)?.[1];
					if (at) combat.struck(hit.ship, at, hit.weapon, hit.share, around);
				}
			}
			return hostile();
		};
		assert.ok(combat.sendAfter('navy', target, 'blue'));
		assert.ok(fight(60));
		const { sentAfter, hostiles } = combat.fightNow();
		assert.deepEqual([sentAfter, hostiles.map(({ id }) => id)], ['navy', ['navy']]);
		combat.callOff();
		assert.ok(!hostile());
		return { combat, fight };
	};
	test('keep the fight going after it breaks off, unless they’re called back to formation', () => {
		assert.equal(calledOff().fight(20), true);
		const { combat, fight } = calledOff();
		combat.order = 'form';
		assert.equal(combat.fightNow().sentAfter, null);
		assert.equal(fight(20), false);
	});
});

describe('Factions that are at odds', () => {
	test('being at odds goes both ways', () => {
		for (const one of Object.keys(RELATIONS))
			for (const other of Object.keys(RELATIONS))
				assert.equal(atOdds(one, other), atOdds(other, one));
		assert.ok(atOdds('blue', 'red'));
		assert.ok(!atOdds('blue', 'white'));
		assert.ok(!atOdds(undefined, 'pirates'));
	});
	test('their warships fight each other until one is down, and leave the player alone', () => {
		const { combat, run, events } = scene([navy, raider]);
		run(240, () => ['navy', 'raider'].some((id) => combat.downOf(id)));
		assert.ok(['navy', 'raider'].some((id) => combat.downOf(id)));
		assert.ok(!combat.isHostile('navy') && !combat.isHostile('raider'));
		assert.deepEqual([...combat.angryFactions()], []);
		assert.ok(events.find(({ kind }) => kind === 'disabled').aside);
		run(100);
		assert.ok(events.some(({ kind }) => kind === 'breaks'));
		assert.equal(combat.active && combat.report().moves.length > 1, false);
	});
	test('friends, ships too far apart and a Sandbox without law stay calm', () => {
		for (const [other, feuds] of [
			[{ ...raider, faction: 'white' }, true],
			[{ ...raider, x: 3000 }, true],
			[raider, false]
		]) {
			const { combat, run } = scene([navy, other], feuds);
			run(60);
			assert.equal(combat.active, false);
		}
	});
	test('a player’s stray shot doesn’t turn one on them, but going on does', () => {
		const { combat, run, target, strike } = scene([navy, raider]);
		run(60, () => target('raider')?.feuding);
		assert.equal(strike('raider', 0.1).provoked, false);
		assert.ok(!combat.isHostile('raider'));
		let turned = false;
		for (let i = 0; i < 60 && !turned; i++) turned = strike('raider', 1).provoked;
		assert.ok(turned && combat.isHostile('raider'));
		assert.ok(!combat.isHostile('navy'));
	});
	test('pirates only count as provoked once the player has turned one on them', () => {
		const { combat, run, strike } = scene([navy, raider]);
		run(60, () => combat.active);
		assert.equal(combat.hasProvoked('pirates'), false);
		const squad = {
			id: 'test',
			callsign: 'Test',
			leader: { ship: 'fighter', name: 'Leader' },
			wings: []
		};
		combat.hunt(squad, ship(), 900);
		assert.equal(combat.hasProvoked('pirates'), false);
		for (let i = 0; i < 60 && !combat.isHostile('raider'); i++) strike('raider', 1);
		assert.equal(combat.hasProvoked('pirates'), true);
		assert.equal(combat.hasProvoked('blue'), false);
		combat.callOff();
		assert.equal(combat.hasProvoked('pirates'), false);
	});
	test('pirates have no use for the cargo of Miner class ships', () => {
		for (const { id, career } of Object.values(SHIPS))
			assert.equal(hasUndesiredCargo(id), career === 'miner', id);
	});
	test('somebody else goes on with one when the browser that runs it goes quiet', (t) => {
		let now = 1000;
		t.mock.method(Date, 'now', () => now);
		const sent = [];
		const fights = new Fights({
			playersIn: () => ['ann', 'bob'],
			sendAll: (ids, message) => sent.push({ ids, message }),
			changed: () => {}
		});
		const base = { shipClass: 'corvette', name: 'x' };
		const ships = [
			{ ...base, id: 'feud', foes: [], feuding: true },
			{ ...base, id: 'mine', foes: ['ann'], feuding: true },
			{ ...base, id: 'calm', foes: [] }
		];
		fights.heard('ann', 'home', { list: 1, ships, moves: [], shots: [], own: [], aim: null });
		now += 2000;
		fights.step();
		const given = sent.filter(({ message }) => message.type === 'inherit');
		assert.deepEqual(
			given.map(({ ids, message }) => [ids, message.ships]),
			[[['bob'], ['feud']]]
		);
	});
	test('raids bring rivals to systems whose owner has any, but only to one where pilots start', (t) => {
		const now = Date.UTC(2026, 0, 2, 12);
		t.mock.method(Date, 'now', () => now);
		const raided = (id) => {
			const system = SYSTEMS.find((one) => one.id === id);
			const traffic = new Traffic(system, now);
			const before = traffic.traders.length;
			const came = traffic.raid(now);
			const enemies = traffic.traders
				.slice(before)
				.filter(({ faction }) => atOdds(faction, factionOf(system)));
			assert.equal(came, enemies.length > 1, id);
			return came;
		};
		for (const id of ['foundry', 'gutter', 'saltmarsh', 'crown']) assert.ok(raided(id), id);
		for (const id of regionOf('home').systems.filter((id) => id !== 'crown'))
			assert.ok(!raided(id), id);
	});
	test('where pilots start, pirates only turn up in Hollow Crown, among many more warships', (t) => {
		let now = Date.UTC(2026, 0, 2, 12);
		t.mock.method(Date, 'now', () => now);
		for (const id of regionOf('home').systems) {
			const traffic = new Traffic(
				SYSTEMS.find((one) => one.id === id),
				now
			);
			const seen = new Map();
			for (let i = 0; i < 20 * 60; i++) {
				traffic.step((now += 1000), 1);
				for (const { id, faction, ship } of traffic.traders)
					seen.set(id, { faction, ...temperamentOf(SHIPS[ship.shipClass], faction) });
			}
			const ships = [...seen.values()];
			const pirates = ships.filter(({ faction }) => faction === 'pirates').length;
			if (id !== 'crown') assert.equal(pirates, 0, id);
			else {
				const guards = ships.filter(
					({ faction, id }) => id === 'warship' && atOdds(faction, 'pirates')
				);
				assert.ok(pirates > 0 && guards.length > pirates * 2, `${guards.length} to ${pirates}`);
			}
		}
	});
	test('pirate raid events stay away from where pilots start', () => {
		const from = Date.UTC(2026, 0, 1);
		const raids = eventsBetween(from, from + 90 * 86400_000).filter(
			({ kind }) => kind === 'pirate-raid'
		);
		assert.ok(raids.length > 50);
		assert.ok(raids.every(({ system }) => isRaided(system)));
	});
	test('one comes by itself within six minutes of the first player', (t) => {
		let now = Date.UTC(2026, 0, 2, 12);
		t.mock.method(Date, 'now', () => now);
		const traffic = new Traffic(
			SYSTEMS.find(({ id }) => id === 'foundry'),
			now
		);
		const raid = t.mock.method(traffic, 'raid');
		for (let i = 0; i < 6 * 60 * 5 + 5; i++) traffic.step((now += 200), 0.2);
		assert.ok(raid.mock.callCount() >= 1);
	});
});
