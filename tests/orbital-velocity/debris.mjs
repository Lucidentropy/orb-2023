import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, logic, page, server, ship as pilotShip, storage } from './game.mjs';

const { cratesOf, PLUNDER, spillOf } = await data('plunder');
const { SHIPS } = await data('ships');
const { temperamentOf } = await data('temperaments');
const { WEAPONS } = await data('weapons');
const { putAstern, scatter, driftOn, CRATE_DRAG } = await logic('drift');
const { AdriftCargo } = await server('ovCrates');
const { orbitalVelocity } = await server('orbitalVelocity');
const { NEW_PILOT } = await data('pilotSave');
const { Crates } = await page('crates.ts');
const { Shots } = await page('shots.ts');
const { breakupSeconds, Wrecks } = await page('wrecks.ts');

const sum = (loads) => loads.reduce((all, tons) => all + tons, 0);
const me = { x: 0, y: 0, vx: 0, vy: 0, reach: 40, pull: 0 };
const ship = { x: 0, y: 0, vx: 0, vy: 0, angle: 0, length: 60 };

describe('Cargo adrift', () => {
	test('a load is split without losing any of it, into crates the server takes', () => {
		for (const tons of [1, 7, 20, 161, 800, 2400, 5000]) {
			const loads = cratesOf(tons);
			assert.equal(sum(loads), tons);
			assert.ok(loads.every((load) => load > 0 && load <= PLUNDER.largestCrate));
		}
		assert.deepEqual(cratesOf(0), []);
		assert.equal(cratesOf(30, 12).length, 12);
	});
	test('jettisoned cargo goes out behind the ship and waits before it can be picked up', () => {
		const crates = new Crates();
		const out = new AdriftCargo().add('home', putAstern(ship, 'food', [10, 10, 10]), 'me');
		crates.receive(out, false, 'me');
		assert.equal(crates.crates.length, 3);
		assert.ok(crates.crates.every(({ y, vy }) => y > 30 && vy > 0));
		const over = { ...me, reach: 5000 };
		assert.equal(crates.step(1, over, true, () => 100).taken.length, 0);
		for (let i = 0; i < 4; i++) crates.step(1, null, false, () => 100);
		assert.equal(crates.step(0.1, over, true, () => 100).taken.length, 1);
	});
	test('a tractor beam brings a crate in, and it stays out while the hold is full', () => {
		const run = (room, hauls) => {
			const crates = new Crates();
			const loads = [{ good: 'food', tons: 10, x: 400, y: 0, vx: 0, vy: 40 }];
			crates.receive(new AdriftCargo().add('home', loads), false, 'me');
			const [crate] = crates.crates;
			for (let i = 0; i < 60 * 8; i++) {
				if (hauls) crates.haul(crate, WEAPONS['tractor-beam'].tractor);
				if (crates.step(1 / 60, me, true, () => room).taken.length) return true;
			}
			return false;
		};
		assert.ok(run(100, true));
		assert.ok(!run(100, false));
		assert.ok(!run(5, true));
	});
	test('tractor beams go for the targeted crate by themselves, within reach and ahead', () => {
		const held = (id, mount, haul) => {
			const shots = new Shots();
			shots.haul = haul;
			const rocks = { strike: () => null, nearest: () => null, within: () => [] };
			const mounted = { index: 0, mount, weapon: WEAPONS[id] };
			const pilot = { ...ship, shipClass: 'shuttle' };
			let hits = [];
			for (let i = 0; i < 120; i++) {
				shots.fire(pilot, [mounted], false, 1 / 60, rocks, () => [0, 0]);
				hits = hits.concat(shots.step(1 / 60, rocks));
			}
			return hits.some(({ hauls }) => hauls);
		};
		assert.ok(held('tractor-beam', 'gun', { x: 100, y: -300 }));
		assert.ok(!held('tractor-beam', 'gun', { x: 0, y: 300 }));
		assert.ok(!held('tractor-beam', 'gun', { x: 0, y: -900 }));
		assert.ok(!held('tractor-beam', 'gun', null));
		assert.ok(held('tractor-turret', 'turret', { x: 0, y: 300 }));
		assert.ok(!held('laser-turret', 'turret', { x: 0, y: -300 }));
	});
	test('a big freighter leaves many crates, but no more cargo than a wreck may', () => {
		const freighters = Object.values(SHIPS).filter(
			(one) => temperamentOf(one).id === 'hauler' && one.stats.length > 300
		);
		assert.ok(freighters.length);
		for (const { id } of freighters) {
			const spill = spillOf('wreck-1', id);
			assert.ok(spill.crates.length >= 15 && spill.crates.length <= PLUNDER.debris.most);
			assert.ok(sum(spill.crates) <= PLUNDER.mostSpilled);
		}
	});
});

describe('Cargo everyone can go for', () => {
	const [ann, bob, far] = ['ann', 'bob', 'far'].map((id) => ({
		id,
		name: id,
		connected: true,
		guest: true,
		rights: []
	}));
	const wreck = {
		ship: 'hunter-1-0',
		name: 'Wreck',
		shipClass: 'bulk-hauler',
		faction: null,
		...{ x: 900, y: 0, vx: 0, vy: 0, angle: 0 }
	};
	const fly = async () => {
		storage.reset();
		let sent = [];
		const room = orbitalVelocity.createRoom({
			players: new Map(),
			send: (id, message) => sent.push({ id, message }),
			sendAll: (ids, message) => ids.forEach((id) => sent.push({ id, message }))
		});
		for (const player of [ann, bob, far]) room.join(player);
		await setImmediate();
		for (const player of [ann, bob, far])
			room.message(player, {
				type: 'ship',
				system: player === far ? 'ashfall' : 'home',
				...pilotShip({ shipClass: NEW_PILOT.ship.shipClass, x: 900, y: 0 })
			});
		const say = (player, message) => {
			sent = [];
			room.message(player, message);
			return sent;
		};
		const got = (id, type) =>
			sent.filter((one) => one.id === id && one.message.type === type).map((one) => one.message);
		return { room, say, got };
	};

	test('the blast flings some crates much further than the rest', () => {
		const at = { ...ship, length: 300 };
		const speeds = (blast) =>
			scatter(at, 'food', Array(200).fill(2), blast).map(({ vx, vy }) => Math.hypot(vx, vy));
		const flung = speeds(true).filter((speed) => speed > 160).length;
		assert.ok(flung > 50 && flung < 130);
		assert.equal(speeds(false).filter((speed) => speed > 160).length, 0);
	});
	test('a crate is in the same place for the server and the game', () => {
		const crates = new Crates();
		const start = { good: 'food', tons: 5, x: 0, y: 0, vx: 300, vy: -100 };
		crates.receive([{ ...start, id: 'a', age: 0 }], true, 'me');
		for (let i = 0; i < 600; i++) crates.step(1 / 60, null, false, () => 0);
		const there = driftOn(start, 10);
		assert.ok(Math.abs(crates.crates[0].x - there.x) < 5 && CRATE_DRAG > 0);
		assert.ok(Math.abs(crates.crates[0].y - there.y) < 5);
	});
	test('everyone in the system sees the same crates, and only the first to reach one gets it', async () => {
		const { say, got } = await fly();
		say(ann, { type: 'spill', handed: false, ...wreck });
		const [{ crates }] = got('bob', 'crates');
		assert.ok(crates.length > 15);
		assert.deepEqual(got('ann', 'crates')[0].crates, crates);
		assert.equal(got('far', 'crates').length, 0);
		const { id, good, tons } = crates[0];
		say(bob, { type: 'scoop', crate: id });
		assert.deepEqual(got('bob', 'scooped')[0], { type: 'scooped', good, tons });
		assert.equal(got('bob', 'pilot')[0].cargo[good], tons);
		assert.deepEqual(got('ann', 'crate')[0], { type: 'crate', id, to: null });
		say(ann, { type: 'scoop', crate: id });
		assert.equal(got('ann', 'missed').length, 1);
		assert.equal(got('ann', 'pilot').length, 0);
	});
	test('someone who arrives later sees what is there, and everyone sees where it’s pulled', async () => {
		const { room, say, got } = await fly();
		say(ann, { type: 'spill', handed: false, ...wreck });
		const [{ crates }] = got('ann', 'crates');
		room.connection(bob);
		const [{ all, crates: later }] = got('bob', 'crates').slice(-1);
		assert.ok(all && later.length === crates.length);
		say(bob, { type: 'haul', crate: crates[0].id, x: 1000, y: 50, vx: 10, vy: 0 });
		assert.deepEqual(got('ann', 'crate')[0].to, { x: 1000, y: 50, vx: 10, vy: 0 });
		say(bob, { type: 'haul', crate: crates[1].id, x: 90000, y: 0, vx: 0, vy: 0 });
		assert.equal(got('ann', 'crate').length, 0);
	});
	test('jettisoned cargo is there for others too', async () => {
		const { say, got } = await fly();
		say(ann, { type: 'spill', handed: false, ...wreck });
		const { id, good, tons } = got('ann', 'crates')[0].crates[0];
		say(ann, { type: 'scoop', crate: id });
		say(ann, { type: 'jettison', good, tons });
		const [{ crates }] = got('bob', 'crates');
		assert.equal(sum(crates.map((crate) => crate.tons)), tons);
		assert.ok(crates.every(({ by }) => by === 'ann'));
	});
	test('a trader is destroyed for everyone, and leaves its cargo once', async () => {
		const { room, say, got } = await fly();
		const seen = () => {
			say(ann, { type: 'who' });
			room.connection(ann);
			return got('ann', 'ships')[0].ships.filter(({ id }) => id.startsWith('trader-'));
		};
		room.tick();
		const [trader] = seen();
		const lost = { ...wreck, ship: trader.id };
		say(ann, { type: 'breakup', ...lost });
		assert.equal(got('bob', 'breakup').length, 1);
		assert.ok(!seen().some(({ id }) => id === trader.id));
		say(bob, { type: 'breakup', ...lost });
		assert.equal(got('ann', 'breakup').length, 0);
		say(ann, { type: 'spill', handed: false, ...lost });
		assert.equal(got('bob', 'crates').length, 1);
		say(bob, { type: 'spill', handed: false, ...lost });
		assert.equal(got('bob', 'crates').length, 0);
	});
	test('others see ships break up, a pilot’s own included until they have it back', async () => {
		const { say, got } = await fly();
		say(ann, { type: 'breakup', ...wreck });
		assert.deepEqual(got('bob', 'breakup')[0].lost, wreck);
		assert.equal(got('ann', 'breakup').length + got('far', 'breakup').length, 0);
		say(ann, { type: 'breakup' });
		assert.deepEqual(got('bob', 'fallen')[0], { type: 'fallen', id: 'ann', back: false });
		say(ann, { type: 'respawned' });
		assert.deepEqual(got('bob', 'fallen')[0], { type: 'fallen', id: 'ann', back: true });
		say(ann, { type: 'breakup', ...wreck, x: 'far' });
		assert.equal(got('bob', 'breakup').length, 0);
	});
});

describe('Escape pods', () => {
	const podsFrom = (shipClass) => {
		let pods = 0;
		const renderer = { wreck() {}, piecesOf: () => [], covers: () => true };
		const wrecks = new Wrecks(renderer);
		const effects = { burst() {} };
		const lights = { add() {}, glow() {} };
		const nothing = { add() {}, ball() {}, wave() {} };
		const stage = { lights, blasts: nothing, shotModels: { add: () => pods++ } };
		const { length } = SHIPS[shipClass].stats;
		const wreck = { ...ship, shipClass };
		const counts = [];
		for (let i = 0; i < (breakupSeconds(length) + 6) * 60; i++) {
			wrecks.show('big', wreck, 0, 'wrecked');
			wrecks.step(1 / 60, effects);
			pods = 0;
			wrecks.addLights(stage, 0, 0);
			counts.push(pods);
		}
		return { counts, end: Math.round(breakupSeconds(length) * 60) };
	};
	test('only capital ships send any out, before they blow up, and they’re gone soon after', () => {
		const { counts, end } = podsFrom('dreadnought');
		assert.ok(Math.max(...counts.slice(0, end)) > 30);
		assert.equal(counts[60], 0);
		assert.equal(counts.at(-1), 0);
		assert.equal(Math.max(...podsFrom('shuttle').counts), 0);
	});
});
