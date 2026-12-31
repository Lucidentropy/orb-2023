import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { close, data, logic, page, server, ship, storage } from './game.mjs';

const { fishBuyerAt, FISH_PRICES } = await data('fishBuyers');
const { FISH_PER_TON, FISHING } = await data('fishing');
const { cargoSpaceOf, fishFits, roomFor, spaceTaken } = await data('missions');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { SHIPS, STARTING_SHIP } = await data('ships');
const { SYSTEMS } = await data('systems/index');
const { seededRandom } = await logic('random');
const { Fishing } = await page('fishing.ts');
const { orbitalVelocity } = await server('orbitalVelocity');

const STEP = 1 / 60;
const here = { x: 0, y: 0 };
const HULL = 30;

/** Casts a line and runs until something bites. Returns the seconds that took. */
function untilBite(fishing, place = { x: 500, y: 0 }, nomad = false) {
	fishing.cast(here, place, HULL, nomad);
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
	test('a nomad waits half as long and has twice the time to click', () => {
		const flight = Math.max(FISHING.shortest, 500 / FISHING.speed);
		const wait = (nomad) => untilBite(new Fishing(seededRandom(4)), undefined, nomad) - flight;
		close(wait(true), wait(false) / 2, 0.05);
		const held = (nomad) => {
			const fishing = new Fishing(seededRandom(4));
			untilBite(fishing, undefined, nomad);
			let seconds = 0;
			for (; fishing.biting; seconds += STEP) fishing.step(STEP, here, HULL);
			return seconds;
		};
		close(held(false), FISHING.bite, 0.05);
		close(held(true), FISHING.bite * 2, 0.05);
	});
	test('even the soonest catch takes longer than the server wants between two', () => {
		const { shortest, settles, between, nibbles, nomad, gap } = FISHING;
		const soonest = shortest + (settles[0] + between[0] * nibbles[0]) * nomad.waits;
		assert.ok(soonest * 1000 > gap);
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

describe('Selling space fish', () => {
	const ports = SYSTEMS.flatMap(({ objects }) => objects.filter(({ landable }) => landable));
	const buyers = ports.filter(fishBuyerAt);

	test('some bars have a buyer, always the same one, and Orb Station does', () => {
		const bars = ports.filter(({ quiet, gateway }) => !quiet && !gateway);
		assert.ok(buyers.length > bars.length * 0.1 && buyers.length < bars.length * 0.35);
		assert.ok(buyers.every(({ quiet }) => !quiet));
		for (const port of buyers) {
			const buyer = fishBuyerAt(port);
			assert.deepEqual(fishBuyerAt(port), buyer);
			assert.ok(buyer.price >= FISH_PRICES.least && buyer.price <= FISH_PRICES.most);
		}
		const home = buyers.find(({ id }) => id === 'orb-station');
		assert.equal(fishBuyerAt(home).price, FISH_PRICES.least);
	});
	test('all of it is sold at once, only while landed where someone buys it', async () => {
		const pilot = { id: 'one', name: 'One', connected: true, guest: false, rights: [] };
		const sell = async (portId, { fly = false, fish = 12 } = {}) => {
			storage.reset();
			const system = SYSTEMS.find(({ objects }) => objects.some(({ id }) => id === portId));
			const save = {
				...structuredClone(NEW_PILOT),
				introduced: true,
				ship: newShip(STARTING_SHIP),
				system: system.id,
				landed: portId,
				credits: 1000,
				fish
			};
			storage.pilots.set(pilot.id, save);
			const sent = [];
			const room = orbitalVelocity.createRoom({
				send: (_, message) => sent.push(message),
				sendAll() {}
			});
			room.join(pilot);
			await setImmediate();
			const landed = fly ? null : portId;
			room.message(pilot, {
				type: 'ship',
				system: save.system,
				...ship({ shipClass: STARTING_SHIP, landed })
			});
			sent.length = 0;
			room.message(pilot, { type: 'sell-fish' });
			room.message(pilot, { type: 'sell-fish' });
			return {
				refused: sent.filter(({ type }) => type === 'refused').length,
				pilot: sent.findLast(({ type }) => type === 'pilot')
			};
		};
		const sold = await sell('orb-station');
		assert.equal(sold.pilot.fish, 0);
		assert.equal(sold.pilot.credits, 1000 + 12 * FISH_PRICES.least);
		assert.equal(sold.pilot.record.tradeEarned, 12 * FISH_PRICES.least);
		assert.equal(sold.refused, 1);

		const nobody = ports.find((port) => !port.quiet && !port.gateway && !fishBuyerAt(port));
		for (const failed of [
			await sell('orb-station', { fly: true }),
			await sell('orb-station', { fish: 0 }),
			await sell(nobody.id)
		]) {
			assert.equal(failed.refused, 2);
			assert.equal(failed.pilot, undefined);
		}
	});
});
