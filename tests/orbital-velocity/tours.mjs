import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, server, ship, storage } from './game.mjs';

const { dayAboard } = await data('cargoAging');
const { cantTake, factsOf, landWith, MISSIONS, nextStep, portsOf, stillThere, systemsOf, taken } =
	await data('missions');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { regionOf } = await data('regions');
const { SHIPS } = await data('ships');
const { sizeClassOf } = await data('sizeClasses');
const { specialOffersAt } = await data('specialMissions');
const { findSystem, pathBetween, SYSTEMS } = await data('systems/index');
const { appealOf, complain, sightAt, sightsLeft, tipOf, TOURS } = await data('tours');
const { orbitalVelocity } = await server('orbitalVelocity');

const toursAt = (system, port, boards) =>
	Array.from({ length: boards }, (_, i) => specialOffersAt(system, port, i * MISSIONS.boardMs))
		.flat()
		.filter(({ kind }) => kind === 'tour');
const offers = SYSTEMS.flatMap((system) =>
	portsOf(system).flatMap((port) => toursAt(system, port, 12))
);
const home = findSystem('home');
const start = home.objects.find(({ id }) => id === 'orb-station');
const offer = toursAt(home, start, 200).find(
	({ sizeClass, cargo, tour }) =>
		sizeClass === 'small' &&
		cargo.count <= 6 &&
		tour.stops.some(({ system }) => system !== 'home' && portsOf(findSystem(system)).length)
);
const see = (mission) => ({ ...mission, seen: mission.tour.stops.map(({ object }) => object) });

describe('Sightseeing tours', () => {
	test('they go past different sights worth seeing and back, in reach and out of pirate space', () => {
		const classes = new Set(offers.map(({ sizeClass }) => sizeClass));
		assert.deepEqual([...classes].sort(), Object.keys(TOURS.groups).sort());
		for (const { from, back, tour, jumps, pay, title, description } of offers) {
			assert.deepEqual(back, from);
			const { stops, tip, days } = tour;
			assert.ok(stops.length >= TOURS.sights[0] && stops.length <= TOURS.sights[1]);
			assert.equal(new Set(stops.map(({ object }) => object)).size, stops.length);
			for (const stop of stops) {
				assert.ok(appealOf(sightAt(stop)) > 0);
				assert.ok(!regionOf(stop.system)?.hostile);
				const away = pathBetween(findSystem(from.system), findSystem(stop.system)).length;
				assert.ok(away <= TOURS.reach);
			}
			assert.ok(jumps > 0 && jumps <= TOURS.most && days > jumps);
			assert.ok(tip > 0 && tip < pay);
			assert.ok(!/[{}]|undefined/.test(title + description), description);
		}
	});
	test('they fill seats instead of the hold, and a ship of the class has enough', () => {
		for (const { sizeClass, cargo } of offers) {
			assert.equal(cargo.kind, 'passengers');
			const seats = Object.values(SHIPS)
				.filter((one) => !one.special && !one.notSold && sizeClassOf(one).id === sizeClass)
				.map(({ specs }) => specs.passengers);
			assert.ok(cargo.count <= Math.max(...seats), `${sizeClass}: ${cargo.count}`);
		}
		const pilot = { ...NEW_PILOT, missions: [] };
		assert.equal(cantTake({ ...pilot, cargo: { ore: 1000 } }, offer), null);
		assert.match(cantTake({ ...pilot, ship: newShip('fighter') }, offer), /passenger/);
	});
	test('it ends back at the port once every sight has been seen', () => {
		const mission = taken(offer, 1);
		assert.ok(stillThere(mission));
		assert.equal(nextStep(mission).system, offer.tour.stops[0].system);
		for (const { system } of offer.tour.stops) assert.ok(systemsOf(mission).includes(system));
		assert.equal(landWith(mission, offer.back, NEW_PILOT).done, false);
		const [first] = offer.tour.stops;
		const one = { ...mission, seen: [first.object] };
		assert.equal(sightsLeft(one).length, offer.tour.stops.length - 1);
		assert.equal(landWith(one, offer.back, NEW_PILOT).done, false);
		assert.equal(nextStep(see(mission)).port, offer.back.port);
		assert.equal(landWith(see(mission), offer.back, NEW_PILOT).done, true);
	});
	test('the tip shrinks with each complaint, down to nothing', () => {
		let mission = see(taken(offer, 1));
		const paid = () => landWith(mission, offer.back, NEW_PILOT).mission.pay;
		assert.equal(paid(), offer.pay + offer.tour.tip);
		for (const what of ['fight', 'hull', 'late']) {
			const before = paid();
			mission = complain(mission, what);
			assert.ok(paid() < before);
			assert.ok(factsOf(mission, 1).some(([label]) => label === 'Complaints'));
		}
		assert.equal(tipOf(mission), 0);
		assert.equal(paid(), offer.pay);
	});
	test('they complain once when they’re kept out too long', () => {
		const mission = taken(offer, 1);
		const on = (day) => dayAboard({ ...NEW_PILOT, day, missions: [mission] });
		assert.deepEqual(on(mission.homeBy).notes, []);
		const late = on(mission.homeBy + 1);
		assert.equal(late.notes.length, 1);
		assert.deepEqual(late.save.missions[0].complaints, ['late']);
		assert.deepEqual(dayAboard(late.save).notes, []);
	});
	test('a save keeps how far along it is', () => {
		const mission = complain({ ...taken(offer, 4), seen: [offer.tour.stops[0].object] }, 'hull');
		const saved = structuredClone({ ...NEW_PILOT, missions: [mission] });
		const [read] = readPilotSave(saved).missions;
		assert.deepEqual(
			[read.kind, read.tour, read.seen, read.complaints, read.homeBy],
			['tour', mission.tour, mission.seen, ['hull'], mission.homeBy]
		);
	});
});

describe('Sightseeing tours on the server', () => {
	test('sights count where they are, complaints count once, and it all shows in the pay', async (t) => {
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		const id = 'tour-pilot';
		const player = { id, name: 'Pilot', guest: false, rights: [], connected: true };
		const stop = offer.tour.stops.find(
			({ system }) => system !== 'home' && portsOf(findSystem(system)).length
		);
		const mission = {
			...taken({ ...offer, tour: { ...offer.tour, stops: [stop] } }, 1),
			back: { system: stop.system, port: portsOf(findSystem(stop.system))[0].id }
		};
		storage.reset();
		storage.pilots.set(id, {
			...structuredClone(NEW_PILOT),
			introduced: true,
			missions: [mission],
			system: stop.system,
			landed: null
		});
		const sent = [];
		const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
		room.join(player);
		await setImmediate();
		const last = (type) => sent.findLast((one) => one.type === type);
		const say = async (message) => {
			now += 5000;
			room.message(player, message);
			await setImmediate();
		};
		const fly = (landed) => say({ type: 'ship', system: stop.system, ...ship({ landed }) });
		const job = () => last('pilot')?.missions[0];
		await fly(null);
		await say({ type: 'mission', sight: 'orb-prime' });
		await say({ type: 'mission', sight: 'nothing' });
		assert.equal(job()?.seen, undefined);
		await say({ type: 'mission', fought: true });
		await say({ type: 'mission', fought: true });
		assert.deepEqual(job().complaints, ['fight']);
		assert.equal(sent.filter(({ type }) => type === 'missions').length, 1);
		await say({ type: 'mission', sight: stop.object });
		assert.deepEqual(job().seen, [stop.object]);
		assert.equal(last('missions').notes.at(-1), offer.arrived);
		await say({ type: 'mission', bumped: true });
		assert.deepEqual(job().complaints, ['fight', 'hull']);
		const { credits } = last('pilot');
		await fly(mission.back.port);
		assert.equal(last('missions').done.length, 1);
		assert.equal(last('pilot').credits, credits + offer.pay + Math.round(offer.tour.tip / 3));
	});
});
