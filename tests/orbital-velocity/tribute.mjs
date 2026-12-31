import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';
import { data, page, server, ship } from './game.mjs';

const { RATINGS, portFaction, shipDiscountAt, discountAt, TRIBUTE_DISCOUNT } = await data('law');
const { refitBill } = await data('deals');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { swapCost, techOf } = await data('prices');
const { SHIPS } = await data('ships');
const { findSystem, SYSTEMS } = await data('systems/index');
const { cantDemand, defendersOf, defenseOf, TRIBUTE, tributeOf, tributeRating, wavesOf } =
	await data('tribute');
const { NpcCombat } = await page('npcCombat.ts');
const { billFor, Dealings } = await server('ovDealings');

const ports = SYSTEMS.flatMap(({ objects }) => objects).filter(({ landable }) => landable);
const stations = ports.filter((port) => port.kind === 'station' && portFaction(port));
const station = findSystem('home').objects.find(({ id }) => id === 'orb-station');
const prime = findSystem('home').objects.find(({ id }) => id === 'orb-prime');
const BEST = RATINGS.length - 1;

describe('Tribute', () => {
	test('only stations hear a demand, and planets that paid before no longer do', () => {
		for (const port of ports)
			if (port.kind !== 'station') assert.ok(cantDemand(port, NEW_PILOT, BEST), port.id);
		for (const port of stations) assert.equal(cantDemand(port, NEW_PILOT, BEST), null, port.id);
		const save = readPilotSave({ ...NEW_PILOT, dominated: [prime.id, station.id, 'nowhere'] });
		assert.deepEqual(save.dominated, [station.id]);
	});
	test('a better combat rating is needed the higher a station’s tech', () => {
		for (const port of stations) {
			const needed = tributeRating(port);
			assert.ok(needed >= 6, port.id);
			assert.match(cantDemand(port, NEW_PILOT, needed - 1), new RegExp(RATINGS[needed].name));
			assert.equal(cantDemand(port, NEW_PILOT, needed), null);
		}
	});
	test('no more stations pay than the limit', () => {
		const dominated = stations.slice(0, TRIBUTE.most).map(({ id }) => id);
		assert.ok(cantDemand(stations[TRIBUTE.most], { dominated }, BEST));
	});
	test('higher tech means a harder fight and more pay', () => {
		const byTech = stations.toSorted((a, b) => techOf(a) - techOf(b));
		for (const [i, port] of byTech.entries()) {
			const before = byTech[i - 1];
			if (!before || techOf(before) === techOf(port)) continue;
			assert.ok(wavesOf(port) >= wavesOf(before));
			assert.ok(defenseOf(port) >= defenseOf(before));
			assert.ok(tributeOf(port) > tributeOf(before));
		}
	});
	test('one-faction ships only defend their own faction’s stations', () => {
		for (const port of stations)
			for (let wave = 0; wave < wavesOf(port); wave++) {
				const { leader, wings } = defendersOf(port, wave);
				for (const { ship: id } of [leader, ...wings])
					assert.ok([undefined, portFaction(port)].includes(SHIPS[id].faction), id);
			}
	});
	test('a station that pays sells ships for less, and equipment for the same', () => {
		const save = { ...NEW_PILOT, standing: {}, dominated: [station.id] };
		assert.equal(shipDiscountAt(station, save), TRIBUTE_DISCOUNT);
		assert.equal(shipDiscountAt(prime, save), 0);
		const next = newShip('courier');
		assert.equal(
			billFor(save, next, station).cost,
			swapCost(save.ship, 'courier', TRIBUTE_DISCOUNT)
		);
		const refit = { ...save.ship, outfits: [] };
		const back = { ...save, ship: refit };
		assert.equal(discountAt(station, save.standing), 0);
		assert.equal(billFor(back, save.ship, station).cost, refitBill({}, refit, save.ship).cost);
	});
	test('the server refuses planets and low ratings, and takes time for every wave', () => {
		mock.timers.enable({ apis: ['Date'], now: 0 });
		try {
			let save = { ...NEW_PILOT, landed: null };
			const sent = [];
			const refused = [];
			const dealings = new Dealings({
				saveOf: () => save,
				placeOf: () => ({ system: findSystem('home'), port: null }),
				keep: (_, next) => (save = next),
				refuse: (_, text) => refused.push(text),
				send: (_, message) => sent.push(message.step),
				due: () => true,
				canPay: () => true
			});
			const tell = (port, step) => dealings.handle('one', { type: 'tribute', port: port.id, step });
			tell(station, 'demand');
			save = { ...save, record: { killPoints: RATINGS[BEST].from } };
			tell(prime, 'demand');
			assert.equal(refused.length, 2);
			tell(station, 'demand');
			tell(station, 'won');
			assert.deepEqual(save.dominated, []);
			mock.timers.tick(wavesOf(station) * TRIBUTE.leastWave * 1000);
			tell(station, 'won');
			assert.deepEqual(save.dominated, [station.id]);
			assert.deepEqual(sent, ['defended', 'won']);
		} finally {
			mock.timers.reset();
		}
	});
});

describe('A fight for tribute', () => {
	test('can be called off for the ships it brought and nobody else', () => {
		const combat = new NpcCombat();
		const squad = defendersOf(station, 0);
		const player = ship({ shipClass: 'dreadnought' });
		const theirs = combat.hunt(squad, player, 3000, 60, { quest: 'siege:1', stays: true });
		const others = combat.hunt(squad, player, 3000, 60, { quest: 'target:a', stays: true });
		combat.callOff('siege:1');
		const moods = (ships) => new Set(ships.map(([id]) => combat.fighters.get(id).mood));
		assert.deepEqual([...moods(theirs)], ['leaving']);
		assert.deepEqual([...moods(others)], ['fighting']);
	});
});
