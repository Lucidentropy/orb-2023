import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data } from './game.mjs';

const { BULK, bulkOffersAt, bulkPay, bulkShips, bulkTons } = await data('bulkMissions');
const { MARKET, tradeAt } = await data('goods');
const { escortHold, ESCORTS } = await data('hiredEscorts');
const { cantTake, MISSIONS, portsOf, shipsFor, taken } = await data('missions');
const { newShip, readMissionParts } = await data('pilotSave');
const { SHIPS } = await data('ships');
const { SYSTEMS } = await data('systems/index');

const PORTS = SYSTEMS.flatMap((system) => portsOf(system).map((port) => ({ system, port })));
const offers = PORTS.flatMap(({ system, port }) =>
	[0, 1, 2].flatMap((time) => bulkOffersAt(system, port, time * MISSIONS.boardMs))
);
const flying = (shipClass) => ({
	ship: newShip(shipClass),
	cargo: {},
	missions: [],
	spares: [],
	escorts: []
});
const barons = bulkShips();
const traders = Object.values(SHIPS).filter(({ career }) => career === 'trader');

/** What a full hold of machinery and electronics, half each, earns from a low to a high port. */
const tripOf = ({ specs }) =>
	['machinery', 'electronics'].reduce((sum, good) => {
		const tons = specs.cargo / 2;
		const paid = tradeAt({ good, level: 'low', pressure: 0 }, tons).credits;
		return sum + tradeAt({ good, level: 'high', pressure: 0 }, -tons).credits - paid;
	}, 0);

describe('Freight barons', () => {
	test('each holds and costs more than the one before, and far more than any trader', () => {
		const most = (read) => Math.max(...traders.map(read));
		assert.equal(barons.length, 6);
		assert.ok(barons[0].specs.cargo > 4 * most(({ specs }) => specs.cargo));
		assert.ok(barons[0].specs.price > 3 * most(({ specs }) => specs.price));
		for (const [i, { specs, id }] of barons.slice(1).entries()) {
			assert.ok(specs.cargo > barons[i].specs.cargo, id);
			assert.ok(specs.price > barons[i].specs.price, id);
		}
	});
	test('a full hold earns more in each bigger ship, and none pays for itself right away', () => {
		const trips = barons.map(tripOf);
		assert.deepEqual(
			trips,
			trips.toSorted((a, b) => a - b)
		);
		assert.ok(trips[0] > 4 * Math.max(...traders.map(tripOf)));
		for (const [i, { specs, id }] of barons.entries())
			assert.ok(specs.price / trips[i] > 6 && specs.price / trips[i] < 25, id);
		assert.ok(MARKET.impact > 0);
	});
	test('an escort doesn’t bring a baron’s hold to other classes', () => {
		assert.equal(escortHold('hinterland'), ESCORTS.mostCargo);
		assert.equal(escortHold('handcart'), SHIPS.handcart.specs.cargo);
	});
});

describe('Bulk contracts', () => {
	test('all three kinds come up, with nothing left to fill in', () => {
		for (const title of [/^Resupply /, /^Repair /, /^Build a colony on /])
			assert.ok(
				offers.some((offer) => title.test(offer.title)),
				String(title)
			);
		for (const { title, description, done, jumps } of offers) {
			assert.ok(!/[{}]|undefined/.test(title + description + done), description);
			assert.ok(jumps >= 1 && jumps <= MISSIONS.reach);
		}
		assert.equal(new Set(offers.map(({ id }) => id)).size, offers.length);
	});
	test('each fits an empty baron, and every size of baron gets some', () => {
		for (const offer of offers) assert.equal(cantTake(flying('hinterland'), offer), null);
		for (const { id } of barons)
			assert.ok(
				offers.some((offer) => offer.id.endsWith(`:${id}`) && !cantTake(flying(id), offer))
			);
	});
	test('no other class can take one, whatever flies with it', () => {
		const escorts = Array.from({ length: 6 }, () => ({ shipClass: 'hinterland' }));
		for (const id of ['drover', 'heavy-freighter', 'dreadnought', 'slow-goods'])
			assert.match(cantTake({ ...flying(id), escorts }, offers[0]), /Only Freight baron/);
		assert.equal(shipsFor(offers[0]), 'Freight baron ships');
	});
	test('they pay better for dearer ships, longer trips and more tons', () => {
		const pays = barons.map((ship) => bulkPay(ship, bulkTons(ship, BULK.load[0]), 2));
		assert.deepEqual(
			pays,
			pays.toSorted((a, b) => a - b)
		);
		const [ship] = barons;
		assert.ok(bulkPay(ship, 4000, 3) > bulkPay(ship, 4000, 2));
		assert.ok(bulkPay(ship, 4000, 2) > bulkPay(ship, 3000, 2));
		for (const { id, pay } of offers) {
			const { price } = SHIPS[id.split(':').at(-1)].specs;
			assert.ok(pay > price * 0.05 && pay < price * 0.2, id);
		}
	});
	test('a saved one is still a baron’s', () => {
		const [read] = readMissionParts(JSON.parse(JSON.stringify(taken(offers[0], 3))));
		assert.deepEqual(
			[read.kind, read.career, read.cargo.tons],
			['bulk', 'freight-baron', offers[0].cargo.tons]
		);
	});
});
