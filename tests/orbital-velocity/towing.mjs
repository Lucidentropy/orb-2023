import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, logic, page, server, ship, storage } from './game.mjs';

const { canEscort, ESCORTS, escortShipId, missionTows } = await data('hiredEscorts');
const { cantTake, factsOf, landWith, MISSIONS, nextStep, portsOf, systemsOf, taken, towedFrom } =
	await data('missions');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave').then(async (save) => ({
	...save,
	...(await data('outfits'))
}));
const { regionOf } = await data('regions');
const { SHIPS } = await data('ships');
const { sizeClassOf } = await data('sizeClasses');
const { specialOffersAt } = await data('specialMissions');
const { findSystem, SYSTEMS } = await data('systems/index');
const { burdenOf, drag, towLength, trail } = await logic('tow');
const { NpcCombat } = await page('npcCombat.ts');
const { orbitalVelocity } = await server('orbitalVelocity');

const offers = SYSTEMS.flatMap((system) =>
	portsOf(system).flatMap((port) =>
		Array.from({ length: 6 }, (_, i) => specialOffersAt(system, port, i * MISSIONS.boardMs))
			.flat()
			.filter(({ kind }) => kind === 'tow')
	)
);
const pilot = { ...NEW_PILOT, introduced: true };
const small = offers.find(({ sizeClass }) => sizeClass === 'small');
const mission = taken(small, 1);
const elsewhere = SYSTEMS.find(({ id }) => id !== small.tow.system).id;

describe('Ships to tow on mission boards', () => {
	test('are adrift nearby, out of pirate space, and go to a port', () => {
		assert.ok(offers.length > 50, String(offers.length));
		for (const { tow, to, back, jumps, pay, sizeClass, description, done, failed } of offers) {
			assert.ok(!regionOf(tow.system)?.hostile);
			assert.ok(findSystem(to.system) && back === null);
			assert.ok(jumps >= 1 && pay > 0);
			assert.equal(sizeClassOf(SHIPS[tow.shipClass]).id, sizeClass);
			assert.ok(canEscort(tow.shipClass));
			assert.ok(!/[{}]|undefined|NaN/.test(description + done + failed));
		}
	});

	test('need a ship as big, and come one at a time', () => {
		const big = offers.find(({ sizeClass }) => sizeClass === 'medium');
		assert.equal(cantTake({ ...pilot, ship: newShip('shuttle') }, small), null);
		assert.match(cantTake({ ...pilot, ship: newShip('shuttle') }, big), /^Needs a size C ship/);
		const other = { ...small, id: 'other' };
		assert.match(cantTake({ ...pilot, missions: [mission] }, other), /one ship to tow/);
	});

	test('have to be hooked up before landing counts', () => {
		assert.deepEqual(nextStep(mission).system, small.tow.system);
		assert.match(nextStep(mission).text, /attach a tow line$/);
		assert.ok(systemsOf(small).includes(small.tow.system));
		const early = landWith(mission, small.to, pilot);
		assert.deepEqual([early.done, early.mission.visited], [false, false]);
		const hooked = towedFrom(mission, small.tow.system, true);
		assert.match(nextStep(hooked).text, /^Tow /);
		assert.equal(nextStep(hooked).port, small.to.port);
		assert.match(factsOf(hooked, 1).find(([label]) => label === 'Tow')[1], /on your tow line$/);
		assert.ok(landWith(hooked, small.to, pilot).done);
	});

	test('stay on a save, unless the ship is no longer in the game', () => {
		const hooked = towedFrom(mission, elsewhere, true);
		const read = (one) => readPilotSave(structuredClone({ ...pilot, missions: [one] })).missions;
		assert.deepEqual(read(mission), [mission]);
		assert.deepEqual(read(hooked), [hooked]);
		assert.deepEqual(read({ ...mission, tow: { ...small.tow, shipClass: 'gone' } }), []);
		assert.deepEqual(read({ ...mission, tow: { ...small.tow, system: 'gone' } }), []);
	});
});

describe('A tow line', () => {
	const lead = 100;
	const length = 60;

	test('keeps the ship behind, however the one in front flies', () => {
		const leader = ship({ vx: 0, vy: -300, angle: 0 });
		const towed = ship({ x: 0, y: 260, vx: 0, vy: 0, angle: 2 });
		let line = 215;
		for (let i = 0; i < 60 * 12; i++) {
			leader.angle += 0.01;
			leader.vx = Math.sin(leader.angle) * 300;
			leader.vy = -Math.cos(leader.angle) * 300;
			leader.x += leader.vx / 60;
			leader.y += leader.vy / 60;
			line = drag(towed, length, leader, lead, line, 1 / 60);
			const far = Math.hypot(towed.x - leader.x, towed.y - leader.y);
			assert.ok(Number.isFinite(far) && far <= line + 1, String(far));
		}
		assert.equal(line, towLength(lead, length));
	});

	test('a towed ship doesn’t end up on top of one that stops', () => {
		const leader = ship({ vx: 0, vy: 0, angle: 0 });
		const towed = ship();
		trail(towed, length, leader, lead);
		towed.vy = -400;
		for (let i = 0; i < 60 * 8; i++)
			drag(towed, length, leader, lead, towLength(lead, length), 1 / 60);
		assert.ok(Math.hypot(towed.x - leader.x, towed.y - leader.y) >= (lead + length) * 0.44);
	});

	test('a heavier ship slows the other down more, but never to a crawl', () => {
		const light = burdenOf(100, 20);
		const heavy = burdenOf(100, 300);
		for (const what of ['acceleration', 'maxSpeed', 'turnRate']) {
			assert.ok(light[what] < 1 && heavy[what] < light[what]);
			assert.ok(burdenOf(1, 1e6)[what] >= 0.35);
		}
	});
});

describe('A stranded ship in space', () => {
	const leader = ship({ shipClass: 'corvette' });
	const own = {
		...leader,
		id: 'me',
		name: 'Me',
		size: 120,
		shield: 1,
		shielded: true,
		covers: () => false
	};
	const renderer = { covers: () => false, muzzle: () => [0, 0] };
	const rocks = { strike: () => null, hit: () => null, within: () => [] };
	const flown = (combat) =>
		combat
			.locals()
			.map(([id]) => [id, combat.fighters.get(id).flown])
			.filter(([, state]) => state);
	const start = () => {
		const combat = new NpcCombat();
		combat.systemRadius = 20_000;
		combat.strandedAt = () => ({ x: leader.x + 2000, y: leader.y });
		const run = (missions, where = 'space', seconds = 1) => {
			for (let i = 0; i < seconds * 30; i++) {
				combat.follow(missionTows(missions), { ship: leader, target: null }, where);
				combat.step(1 / 30, flown(combat), own, [], rocks, renderer);
			}
		};
		return { combat, run };
	};
	const hooked = towedFrom(mission, small.tow.system, true);
	const [tow] = missionTows([mission]);
	const id = escortShipId(tow);
	const from = ({ x, y }) => Math.hypot(x - leader.x, y - leader.y);

	test('drifts until it’s hooked up, then is pulled along and lands with the pilot', () => {
		const { combat, run } = start();
		run([mission], 'space', 40);
		const fighter = combat.fighters.get(id);
		assert.equal(combat.towOf(id), 'adrift');
		assert.ok(from(fighter.flown) > 1900);
		assert.equal(fighter.shield, 0);
		assert.ok(fighter.health <= fighter.hull * ESCORTS.brokenHull);
		assert.equal(combat.sendAfter('x', ship()), false);
		run([mission], 'port');
		assert.ok(fighter.flown);
		run([hooked], 'space', 40);
		assert.equal(combat.towOf(id), 'hooked');
		assert.ok(from(fighter.flown) < 300, String(from(fighter.flown)));
		run([hooked], 'port', 2);
		assert.equal(fighter.flown, null);
	});

	test('comes out of hyperspace on the line, even with its hull gone, and isn’t left behind', () => {
		const { combat, run } = start();
		run([hooked]);
		const fighter = combat.fighters.get(id);
		Object.assign(fighter, { health: 0, mood: 'derelict' });
		run([hooked], 'space', 40);
		assert.equal(fighter.mood, 'derelict');
		combat.jumpOut();
		assert.deepEqual(combat.strand(), []);
		combat.clear();
		run([mission], 'arriving');
		assert.equal(combat.fighters.size, 0);
		run([hooked], 'arriving');
		assert.ok(from(combat.fighters.get(id).flown) < 300);
		assert.ok(combat.fighters.get(id).health <= 1);
	});

	test('stays where it is when the job is given up', () => {
		const { combat, run } = start();
		run([hooked]);
		run([], 'space', 5);
		assert.equal(combat.towOf(id), 'adrift');
		assert.equal(combat.wingmateOf(id), null);
		assert.ok(combat.fighters.get(id).flown);
	});
});

describe('Towing on the server', () => {
	async function fly(missions, system) {
		const player = { id: 'tug', name: 'Pilot', guest: false, rights: [], connected: true };
		storage.reset();
		storage.pilots.set(player.id, { ...pilot, missions });
		const sent = [];
		const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
		room.join(player);
		await setImmediate();
		const say = async (message) => {
			room.message(player, message);
			await setImmediate();
		};
		await say({ type: 'ship', system, ...ship() });
		return { say, last: (type) => sent.findLast((one) => one.type === type) };
	}
	const tow = (hook) => ({ type: 'mission', tow: mission.id, hook });

	test('a line only goes on where the ship is, and it stays where it’s let go', async () => {
		const near = await fly([mission], small.tow.system);
		await near.say(tow(false));
		assert.equal(near.last('pilot').missions[0].towed, undefined);
		await near.say(tow(true));
		assert.equal(near.last('pilot').missions[0].towed, true);
		await near.say(tow(false));
		const { towed, tow: left } = near.last('pilot').missions[0];
		assert.deepEqual([towed, left.system], [false, small.tow.system]);
		const far = await fly([mission], elsewhere);
		await far.say(tow(true));
		assert.ok(!far.last('pilot').missions[0].towed);
	});

	test('losing the ship ends the mission without pay', async () => {
		const { say, last } = await fly([mission], small.tow.system);
		const { credits } = last('pilot');
		await say({ type: 'escort', release: missionTows([mission])[0].id, lost: true });
		assert.deepEqual(last('missions').failed.map(({ id }) => id), [mission.id]);
		assert.deepEqual(last('pilot').missions, []);
		assert.equal(last('pilot').credits, credits);
	});
});
