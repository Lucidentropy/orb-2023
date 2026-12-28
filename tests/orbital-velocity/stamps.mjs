import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data } from './game.mjs';

const { STAMP_IDS, STAMP_JUMPS, stampName, stampsAt, STAR_STAMP_IDS, STATION_STAMPS } =
	await data('stamps');
const { withDeeds } = await data('deeds');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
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
