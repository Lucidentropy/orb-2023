import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, server, ship, storage } from './game.mjs';

const { bannedBy, contrabandFound, isSuspect, PATROL_WORK } = await data('patrols');
const { boardAt, landWith, lentShip, nextStep, portsOf, stillThere, systemsOf, taken } =
	await data('missions');
const { contrabandIn } = await data('scanners');
const { effectsOf } = await data('outfits');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { boardQuestShip } = await data('questShip');
const { factionOf } = await data('regions');
const { findSystem, SYSTEMS } = await data('systems/index');
const { orbitalVelocity } = await server('orbitalVelocity');

const offers = SYSTEMS.flatMap((system) =>
	portsOf(system).flatMap((port) =>
		[1, 2, 3, 4].flatMap((time) => boardAt(system, port, time * 20 * 60_000))
	)
).filter(({ kind }) => kind === 'patrol');
const offer = offers.find(
	({ patrol, back }) =>
		patrol.system === back.system &&
		findSystem(back.system).objects.find(({ id }) => id === back.port).standing === undefined
);
const rules = factionOf(findSystem(offer.patrol.system));

/** Traders with nothing illegal of their own, by ID. */
const clean = Array.from({ length: 200 }, (_, i) => `trader-${i}`).filter(
	(id) => !contrabandFound(null, id, 'light-freighter', null, rules)
);

describe('Patrol missions', () => {
	test('lawful factions offer them close by, in a ship with the scanner', () => {
		assert.ok(offers.length > 10);
		for (const { from, patrol, favor, lends, back } of offers) {
			const system = findSystem(patrol.system);
			assert.equal(factionOf(system), factionOf(findSystem(from.system)));
			assert.equal(factionOf(system), favor.faction);
			assert.notEqual(favor.faction, 'pirates');
			assert.ok(bannedBy(favor.faction).length);
			assert.deepEqual(back, from);
			const lent = lentShip(lends);
			assert.equal(lent.shipClass, PATROL_WORK.ship);
			assert.ok(effectsOf(lent).scanContraband);
			assert.ok(lent.mounts.some(Boolean));
		}
	});
	test('the last ship it takes is always carrying something, and the rest go by their holds', () => {
		const mission = taken({ ...offer, patrol: { ...offer.patrol, searches: 3 } }, 1);
		const [a, b, c] = clean;
		const find = (searched, id, shipClass = 'light-freighter', faction = null) =>
			contrabandFound({ ...mission, searched }, id, shipClass, faction, rules);
		assert.equal(find(undefined, a), null);
		assert.equal(find([a], b), null);
		assert.equal(find([a, b], b), null);
		const found = find([a, b], c);
		assert.ok(found.tons >= 1);
		assert.deepEqual(contrabandIn(found, rules), found);
		assert.ok(!isSuspect('corvette', rules));
		assert.equal(
			find([a, b], c, 'corvette', rules),
			contrabandFound(null, c, 'corvette', rules, rules)
		);
	});
	test('it goes to the system first, then back for the pay', () => {
		const mission = taken(offer, 1);
		assert.ok(stillThere(mission));
		assert.ok(systemsOf(mission).includes(offer.patrol.system));
		assert.equal(nextStep(mission).system, offer.patrol.system);
		const load = { ...NEW_PILOT, ship: lentShip(offer.lends) };
		assert.equal(landWith(mission, offer.back, load).done, false);
		const done = { ...mission, patrolDone: true };
		assert.equal(nextStep(done).port, offer.back.port);
		assert.equal(landWith(done, offer.back, load).done, true);
	});
});

describe('Patrol missions on the server', () => {
	test('searches count once each, only out there, until one finds something and it pays', async (t) => {
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		const id = 'patrol-pilot';
		const player = { id, name: 'Pilot', guest: false, rights: [], connected: true };
		const own = { ...NEW_PILOT, introduced: true, ship: newShip('shuttle') };
		const mission = taken({ ...offer, patrol: { ...offer.patrol, searches: 3 } }, own.day);
		storage.reset();
		storage.pilots.set(id, {
			...boardQuestShip(own, lentShip(offer.lends), offer.id, now),
			missions: [mission],
			system: offer.patrol.system,
			landed: null
		});
		const sent = [];
		const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
		room.join(player);
		await setImmediate();
		const last = (type) => sent.findLast((one) => one.type === type);
		const say = async (message) => {
			room.message(player, message);
			await setImmediate();
		};
		const search = async (searched, more = {}) => {
			now += 5000;
			await say({
				type: 'mission',
				patrol: offer.id,
				searched,
				shipClass: 'light-freighter',
				faction: null,
				...more
			});
			return readPilotSave(structuredClone(last('pilot') ?? {})).missions[0];
		};
		const fly = (landed) =>
			say({
				type: 'ship',
				system: offer.patrol.system,
				...ship({ shipClass: PATROL_WORK.ship, landed }),
				swap: last('yours')?.swap
			});
		await search(clean[0]);
		await fly(null);
		assert.deepEqual((await search(clean[0])).searched, [clean[0]]);
		await search(clean[0]);
		await search('patrol-ship', { shipClass: 'corvette', faction: rules });
		await search('nothing', { shipClass: 'no-such-ship' });
		const two = await search(clean[1]);
		assert.deepEqual([two.searched, two.patrolDone], [[clean[0], clean[1]], undefined]);
		const three = await search(clean[2]);
		assert.equal(three.patrolDone, true);
		assert.deepEqual(last('missions').notes, [offer.arrived]);
		const { credits } = last('pilot');
		await fly(offer.back.port);
		assert.ok(last('pilot').credits >= credits + offer.pay);
		assert.equal(last('yours').ship.shipClass, 'shuttle');
	});
});
