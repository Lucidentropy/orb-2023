import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data } from './game.mjs';

const { STAMP_IDS, STAMP_JUMPS, stampName, stampNews, stampsAt, STAR_STAMP_IDS, STATION_STAMPS } =
	await data('stamps');
const { withDeeds } = await data('deeds');
const { newPilot, NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { STARTING_SHIPS } = await data('ships');
const { pathBetween, STARTING_SYSTEM, SYSTEMS } = await data('systems/index');

const go = (save, changes) => withDeeds(save, { ...save, ...changes });

describe('Stamps', () => {
	test('every one can be had, and has a name of its own', () => {
		const there = new Set(
			SYSTEMS.filter((system) => pathBetween(STARTING_SYSTEM, system)).flatMap(({ id, objects }) =>
				[null, ...objects.map((object) => object.id)].flatMap((landed) => stampsAt(id, landed))
			)
		);
		for (const id of STAMP_IDS) assert.ok(there.has(id), id);
		assert.equal(new Set(STAMP_IDS.map(stampName)).size, STAMP_IDS.length);
		assert.ok(STATION_STAMPS.length && STATION_STAMPS.every(({ jumps }) => jumps >= STAMP_JUMPS));
	});
	test('a kind of star gives one the first time, with the day', () => {
		const [first, second] = SYSTEMS.filter(({ id }) => stampsAt(id, null).includes('star:blue'));
		const once = go(NEW_PILOT, { system: first.id, landed: null, day: 5 });
		assert.equal(once.stamps['star:blue'], 5);
		const again = go(once, { system: second.id, day: 9 });
		assert.equal(again.stamps['star:blue'], 5);
	});
	test('a faraway station gives one for landing, not for flying by', () => {
		const { id } = STATION_STAMPS[0];
		const port = id.slice('port:'.length);
		const system = SYSTEMS.find(({ objects }) => objects.some((object) => object.id === port)).id;
		const by = go(NEW_PILOT, { system, landed: null });
		assert.equal(by.stamps[id], undefined);
		assert.equal(go(by, { landed: port, day: 12 }).stamps[id], 12);
	});
	test('a nomad’s ship also gets them in gold, but only for where it is now', () => {
		const [blue, red] = ['star:blue', 'star:red'].map((id) =>
			SYSTEMS.find((system) => stampsAt(system.id, null).includes(id))
		);
		const trader = { ...NEW_PILOT, ship: newShip('light-freighter'), goldStamps: {} };
		const usual = go(trader, { system: blue.id, landed: null, day: 5 });
		assert.equal(usual.stamps['star:blue'], 5);
		assert.deepEqual(usual.goldStamps, {});
		const away = go(usual, { system: red.id, day: 6 });
		const swapped = go(away, { ship: newShip('puffin') });
		assert.equal(swapped.goldStamps['star:blue'], undefined);
		assert.equal(swapped.goldStamps['star:red'], 6);
		const back = go(swapped, { system: blue.id, day: 9 });
		assert.equal(back.stamps['star:blue'], 5);
		assert.equal(back.goldStamps['star:blue'], 9);
		const port = STATION_STAMPS[0].id;
		const landed = go(back, { landed: port.slice('port:'.length), day: 12 });
		assert.deepEqual([landed.stamps[port], landed.goldStamps[port]], [12, 12]);
	});
	test('new pilots have Home’s star in both kinds, whichever ship they start in', () => {
		for (const id of STARTING_SHIPS) {
			const pilot = go(newPilot(id), { landed: null });
			assert.deepEqual([id, pilot.stamps], [id, { 'star:yellow': 1 }]);
			assert.deepEqual([id, pilot.goldStamps], [id, { 'star:yellow': 1 }]);
			const flown = go({ ...newPilot(id), goldStamps: {} }, { day: 3 });
			assert.deepEqual([id, flown.goldStamps], [id, { 'star:yellow': 3 }]);
		}
	});
	test('new ones of both kinds are told in one message', () => {
		const held = { stamps: { 'star:blue': 1, 'star:red': 1 }, goldStamps: { 'star:blue': 1 } };
		const count = `You have 2 of ${STAMP_IDS.length}`;
		const told = (fresh, gold) => stampNews(fresh, gold, held);
		assert.equal(told(['star:blue'], []), `New stamp: Blue star. ${count}`);
		assert.equal(told([], ['star:blue']), `New gold stamp: Blue star. ${count}, and 1 in gold`);
		assert.equal(
			told(['star:blue'], ['star:blue']),
			`New stamp: Blue star (gold too). ${count}, and 1 in gold`
		);
	});
	test('a save keeps them, and one from before gets those for where it has been', () => {
		assert.deepEqual(readPilotSave(NEW_PILOT).stamps, NEW_PILOT.stamps);
		const visited = SYSTEMS.map(({ id }) => id);
		const { stamps: none, ...old } = { ...NEW_PILOT, visited };
		const { stamps } = readPilotSave(old);
		assert.ok(none);
		for (const id of STAR_STAMP_IDS) assert.equal(stamps[id], 0, id);
		const odd = {
			...NEW_PILOT,
			stamps: { ...NEW_PILOT.stamps, 'star:nova': 7, 'star:cheese': 1, 'star:red': 'x' }
		};
		assert.deepEqual(readPilotSave(odd).stamps, { 'star:nova': 7, ...NEW_PILOT.stamps });
	});
});
