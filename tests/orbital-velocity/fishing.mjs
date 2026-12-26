import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, logic, page, server, ship, storage } from './game.mjs';

const { FISH_PER_TON, FISHING } = await data('fishing');
const { cargoSpaceOf, fishFits, roomFor, spaceTaken } = await data('missions');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { SHIPS, STARTING_SHIP } = await data('ships');
const { seededRandom } = await logic('random');
const { Fishing } = await page('fishing.ts');
const { orbitalVelocity } = await server('orbitalVelocity');

const STEP = 1 / 60;
const here = { x: 0, y: 0 };
const HULL = 30;

/** Casts a line and runs until something bites. Returns the seconds that took. */
function untilBite(fishing, place = { x: 500, y: 0 }) {
	fishing.cast(here, place, HULL);
	let seconds = 0;
	for (; !fishing.biting && seconds < 60; seconds += STEP) fishing.step(STEP, here, HULL);
	assert.ok(fishing.biting);
	return seconds;
}

describe('Casting a line', () => {
	test('it bites after a random wait, within what the settings allow', () => {
		const [least, most] = FISHING.nibbles;
		const flight = Math.max(FISHING.shortest, 500 / FISHING.speed);
		const waits = Array.from({ length: 40 }, (_, seed) =>
			untilBite(new Fishing(seededRandom(seed + 1)))
		);
		for (const wait of waits) {
			assert.ok(wait >= flight + FISHING.settles[0] + least * FISHING.between[0] - 0.1);
			assert.ok(wait <= flight + FISHING.settles[1] + most * FISHING.between[1] + 0.1);
		}
		assert.ok(Math.max(...waits) - Math.min(...waits) > 2);
	});
	test('a click in time catches, and only once', () => {
		const fishing = new Fishing(seededRandom(3));
		untilBite(fishing);
		assert.ok(fishing.covers({ x: 500, y: 0 }, 20));
		assert.equal(fishing.reel(), true);
		assert.ok(!fishing.covers({ x: 500, y: 0 }, 20));
		for (let i = 0; i < 60; i++) fishing.step(STEP, here, HULL);
		assert.equal(fishing.busy, false);
	});
	test('a click too early pulls in an empty line', () => {
		const fishing = new Fishing(seededRandom(3));
		fishing.cast(here, { x: 500, y: 0 }, HULL);
		for (let i = 0; i < 90; i++) fishing.step(STEP, here, HULL);
		assert.equal(fishing.reel(), false);
	});
	test('a late one gets away, and the line can be cast again', () => {
		const fishing = new Fishing(seededRandom(5));
		untilBite(fishing);
		const news = [];
		for (let t = 0; t < FISHING.bite + 1; t += STEP) news.push(fishing.step(STEP, here, HULL));
		assert.deepEqual(news.filter(Boolean), ['missed']);
		assert.equal(fishing.busy, false);
		untilBite(fishing);
	});
	test('it only reaches so far, and snaps if the ship leaves', () => {
		const fishing = new Fishing(seededRandom(7));
		untilBite(fishing, { x: 9000, y: 0 });
		assert.ok(fishing.covers({ x: HULL + FISHING.range, y: 0 }, 20));
		assert.equal(fishing.step(STEP, { x: -5000, y: 0 }, HULL), 'snapped');
	});
});

describe('Space fish', () => {
	const load = (changes = {}) => ({
		...structuredClone(NEW_PILOT),
		ship: newShip(STARTING_SHIP),
		...changes
	});

	test('stack in the hold at ten to the ton, and leave whole tons for the rest', () => {
		const room = roomFor(load(), 'water');
		assert.equal(spaceTaken(load({ fish: 3 })), 3 / FISH_PER_TON);
		assert.equal(roomFor(load({ fish: 1 }), 'water'), room - 1);
		assert.equal(roomFor(load({ fish: FISH_PER_TON }), 'water'), room - 1);
		assert.equal(cargoSpaceOf(load({ fish: 5 })), cargoSpaceOf(load()));
	});
	test('fit until the hold is full to the last tenth of a ton', () => {
		const most = cargoSpaceOf(load()) * FISH_PER_TON;
		assert.ok(fishFits(load({ fish: most - 1 })));
		assert.ok(!fishFits(load({ fish: most })));
	});
	test('take a fifth of the space on the Puffin, whatever else is aboard', () => {
		const ship = { ...newShip('puffin'), outfits: [] };
		const { cargo, specialtyRoom } = SHIPS.puffin.specs;
		const most = cargo * 5 * FISH_PER_TON;
		assert.equal(specialtyRoom, 5);
		assert.ok(fishFits(load({ ship, fish: most - 1 })));
		assert.ok(!fishFits(load({ ship, fish: most })));
		assert.equal(roomFor(load({ ship, fish: most }), 'water'), 0);
		assert.equal(roomFor(load({ ship, fish: most / 2 }), 'water'), cargo / 2);
		const mixed = { ship, cargo: { water: cargo / 2 } };
		assert.ok(fishFits(load({ ...mixed, fish: most / 2 - 1 })));
		assert.ok(!fishFits(load({ ...mixed, fish: most / 2 })));
	});
	test('are saved, and older saves have none', () => {
		assert.equal(readPilotSave({ fish: 7 }).fish, 7);
		assert.equal(readPilotSave({}).fish, 0);
		assert.equal(readPilotSave({ fish: -2 }).fish, 0);
	});
	test('come aboard only in flight, with a rig, one at a time', async () => {
		const pilot = { id: 'one', name: 'One', connected: true, guest: false, rights: [] };
		const join = async (outfits) => {
			storage.reset();
			const save = load({ introduced: true, ship: { ...newShip(STARTING_SHIP), outfits } });
			storage.pilots.set(pilot.id, save);
			const sent = [];
			const room = orbitalVelocity.createRoom({
				send: (_, message) => sent.push(message),
				sendAll() {}
			});
			room.join(pilot);
			await setImmediate();
			const fly = (landed) =>
				room.message(pilot, {
					type: 'ship',
					system: save.system,
					...ship({ shipClass: STARTING_SHIP, landed })
				});
			fly(save.landed);
			return {
				sent,
				fly,
				fish: () => room.message(pilot, { type: 'fish' }),
				caught: () => sent.filter(({ type }) => type === 'caught')
			};
		};
		const rigged = await join(['fishing-rig']);
		rigged.fish();
		assert.equal(rigged.caught().length, 0);
		rigged.fly(null);
		rigged.fish();
		rigged.fish();
		assert.deepEqual(rigged.caught(), [{ type: 'caught', kept: true }]);
		assert.equal(rigged.sent.findLast(({ type }) => type === 'pilot').fish, 1);

		const bare = await join([]);
		bare.fly(null);
		bare.fish();
		assert.equal(bare.caught().length, 0);
	});
});
