import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, page, server, ship, storage } from './game.mjs';

const {
	aboard,
	bonusAfter,
	bonusText,
	CREW,
	CREW_BONUSES,
	CREW_IDS,
	crewAfterBoarding,
	crewAfterDay,
	crewAfterDeeds,
	crewAfterMissions,
	crewBonus,
	crewedStats,
	crewInBar,
	NEW_CREW,
	pirateTruce,
	profitOn,
	readCrew,
	SEASONED,
	seatsOn,
	withCrew,
	withoutLost
} = await data('crew');
const { NEW_PILOT, newShip, readPilotSave, statsOf } = await data('pilotSave');
const { HELMETS } = await data('helmets');
const { boardQuestShip } = await data('questShip');
const { MISSION_KINDS } = await data('missions');
const { isDerelict } = await data('projects');
const { RECORD_IDS } = await data('record');
const { SHIPS } = await data('ships');
const { sizeClassOf } = await data('sizeClasses');
const { SYSTEMS } = await data('systems/index');
const { orbitalVelocity } = await server('orbitalVelocity');
const { paidForDay } = await server('ovDealings');
const { Condition } = await page('shipCondition.ts');

const PORTS = SYSTEMS.flatMap((system) =>
	system.objects.filter(({ landable }) => landable).map((port) => ({ system, port }))
);
const with_ = (days, seats = Object.keys(days)) => ({ ...NEW_CREW, days, seats });

describe('Crew', () => {
	test('there are 21 people, each with their own bonus and a way to find them', () => {
		assert.equal(CREW_IDS.length, 21);
		const people = Object.values(CREW);
		assert.equal(new Set(people.map(({ name }) => name)).size, 21);
		assert.equal(new Set(people.map(({ bonus }) => bonus.kind)).size, 21);
		assert.equal(Object.keys(CREW_BONUSES).length, 21);
		for (const { name, find, helmet, bonus, hint, quote } of people) {
			assert.ok(hint && quote, name);
			assert.ok(HELMETS[helmet.id] && !HELMETS[helmet.id].reserved, name);
			assert.ok(bonus.from > 0 && bonus.to > bonus.from, name);
			if (find.in === 'bar') {
				const place = PORTS.find(({ port }) => port.id === find.port);
				assert.ok(place && !isDerelict(place.port), `${name} drinks somewhere that's open`);
				continue;
			}
			if (find.in === 'story') continue;
			assert.ok(find.chance > 0 && find.sure >= 1, name);
			if (find.in === 'record') assert.ok(RECORD_IDS.includes(find.count), name);
			if (find.in === 'missions') assert.ok(find.kinds.every((kind) => MISSION_KINDS[kind]));
		}
	});
	test('bigger ships have more seats, from one to five', () => {
		const seats = {};
		for (const { id, career } of Object.values(SHIPS))
			if (career !== 'passengers') seats[sizeClassOf(SHIPS[id]).letter] = seatsOn(id);
		assert.deepEqual(seats, { A: 1, B: 2, C: 3, D: 4, E: 5, F: 5 });
	});
	test('every Passenger pilot ship has five seats, whatever its size', () => {
		const ships = Object.values(SHIPS).filter(({ career }) => career === 'passengers');
		assert.ok(new Set(ships.map((one) => sizeClassOf(one).letter)).size > 1);
		for (const { id } of ships) assert.equal(seatsOn(id), 5, id);
		const crew = with_({ marta: 0, sam: 3, milo: SEASONED, wes: 0, bo: 0 });
		assert.equal(aboard(crew, 'jitney').length, 5);
		assert.deepEqual(aboard(crew, 'shuttle'), ['marta']);
	});
	test('a bonus grows with days in a seat, and only for those who have one', () => {
		assert.equal(bonusAfter('marta', 0), 0.05);
		assert.equal(bonusAfter('marta', SEASONED / 2), 0.15);
		assert.equal(bonusAfter('marta', SEASONED), 0.25);
		assert.equal(bonusAfter('marta', SEASONED * 5), 0.25);
		assert.match(bonusText('marta', 0), /5%/);
		const crew = with_({ marta: 0, sam: 3, milo: SEASONED }, ['marta', 'sam', 'milo']);
		assert.deepEqual(aboard(crew, 'shuttle'), ['marta']);
		assert.equal(crewBonus(crew, 'shuttle', 'reload'), 0.05);
		assert.equal(crewBonus(crew, 'shuttle', 'shields'), 0);
		assert.equal(crewBonus(crew, 'cruiser', 'shields'), 0.25);
		assert.equal(pirateTruce(crew, 'shuttle'), false);
		assert.equal(pirateTruce(crew, 'cruiser'), true);
		assert.deepEqual(crewAfterDay(crew, 'shuttle').days, { marta: 1, sam: 3, milo: SEASONED });
		const full = with_({ milo: SEASONED });
		assert.equal(crewAfterDay(full, 'shuttle'), full);
	});
	test('people turn up by chance, and for certain in the end', (t) => {
		const random = t.mock.method(Math, 'random', () => 0.999);
		let crew = NEW_CREW;
		for (let i = 1; i < CREW.sam.find.sure; i++)
			crew = crewAfterBoarding(crew, 'shuttle', 'pirates');
		assert.equal(crew.tries.sam, CREW.sam.find.sure - 1);
		assert.equal(crewAfterBoarding(crew, 'shuttle', 'gold'), crew, 'only aboard pirate ships');
		crew = crewAfterBoarding(crew, 'shuttle', 'pirates');
		assert.deepEqual([crew.days, crew.seats, crew.tries], [{ sam: 0 }, ['sam'], {}]);
		assert.equal(crewAfterBoarding(crew, 'shuttle', 'pirates'), crew, 'there is only one of him');
		random.mock.mockImplementation(() => 0);
		crew = crewAfterMissions(crew, 'shuttle', [{ kind: 'delivery' }]);
		assert.ok('wes' in crew.days);
		assert.deepEqual(crew.seats, ['sam'], 'the only seat is taken');
		crew = crewAfterDeeds(crew, 'cruiser', (id) => (id === 'rocksBroken' ? 1 : 0));
		assert.deepEqual(crew.seats, ['sam', 'bo']);
	});
	test('people in bars wait for the right pilot', () => {
		assert.deepEqual(crewInBar('muster-station-1', NEW_PILOT), [{ id: 'marta', ready: false }]);
		const fighter = { ...NEW_PILOT, record: { shipsDestroyed: 25 } };
		assert.deepEqual(crewInBar('muster-station-1', fighter), [{ id: 'marta', ready: true }]);
		const hired = { ...fighter, crew: withCrew(NEW_CREW, 'marta', 'shuttle') };
		assert.deepEqual(crewInBar('muster-station-1', hired), []);
		assert.deepEqual(crewInBar('orb-station', fighter), []);
	});
	test('profit goes by what was paid, so selling straight back makes none', () => {
		const half = profitOn({ food: 1000 }, 'food', { sold: 5, held: 10, credits: 800 });
		assert.deepEqual(half, { profit: 300, paid: { food: 500 } });
		assert.deepEqual(profitOn(half.paid, 'food', { sold: 5, held: 5, credits: 400 }), {
			profit: 0,
			paid: {}
		});
	});
	test('lost goods take what was paid for them along', () => {
		const holding = (cargo, paid) => ({ ...NEW_PILOT, cargo, crew: { ...NEW_CREW, paid } });
		const paidAfter = (before, next) => withoutLost(before, next).crew.paid;
		const before = holding({ food: 10, ore: 4 }, { food: 1000, ore: 80 });
		assert.deepEqual(paidAfter(before, { ...before, cargo: { food: 5 } }), { food: 500 });
		assert.deepEqual(paidAfter(before, { ...before, cargo: { food: 20, ore: 4 } }), {
			food: 1000,
			ore: 80
		});
		const sold = holding({ food: 5, ore: 4 }, { food: 500, ore: 80 });
		assert.equal(withoutLost(before, sold), sold, 'a sale has already taken its share');
		const lent = boardQuestShip(before, newShip('corvette'), 'patrol', 1);
		assert.equal(withoutLost(before, lent), lent, 'goods in the pilot’s own ship aren’t lost');
	});
	test('saves keep the crew, and leave out what makes no sense', () => {
		assert.deepEqual(readPilotSave({}).crew, NEW_CREW);
		const crew = {
			days: { sam: 12, marta: 0 },
			seats: ['sam'],
			tries: { bo: 3 },
			paid: { food: 9 }
		};
		assert.deepEqual(readPilotSave({ ...NEW_PILOT, crew }).crew, crew);
		const read = readCrew({
			days: { sam: 1e9, nobody: 4, milo: 'x' },
			seats: ['sam', 'sam', 'milo', 7],
			tries: { sam: 4, bo: -1 },
			paid: { gold: 4 }
		});
		assert.deepEqual(read, { days: { sam: SEASONED }, seats: ['sam'], tries: {}, paid: {} });
	});
	test('the crew helps in flight', () => {
		const own = newShip('shuttle');
		const stats = statsOf(own);
		const fast = crewedStats(stats, with_({ hattie: SEASONED }), 'shuttle');
		assert.ok(Math.abs(fast.maxSpeed / stats.maxSpeed - 1.12) < 1e-9);
		assert.equal(fast.turnRate, stats.turnRate);
		const [plain, crewed] = [new Condition(own), new Condition(own)];
		Object.assign(crewed.crew, {
			fuel: 0.25,
			hull: 0.25,
			armor: 0.15,
			shields: 0.25,
			cooling: 0.4
		});
		for (const one of [plain, crewed]) {
			one.burnJump();
			one.shield = 0;
			one.hit({ damage: { shield: 0, hull: 20 }, type: 'kinetic' }, 1, own);
		}
		assert.equal(crewed.fuel - plain.fuel, 25);
		assert.ok(crewed.health > plain.health);
		for (const one of [plain, crewed]) one.parts.generator = 1;
		for (const one of [plain, crewed]) one.step(1, own);
		assert.ok(crewed.shield > plain.shield);
		assert.ok(crewed.heat.cooling > plain.heat.cooling);
	});
	test('a day pays more with a collector aboard, and counts for those in their seats', () => {
		const save = { ...NEW_PILOT, dominated: ['orb-station'], crew: with_({ alder: SEASONED }) };
		const plain = paidForDay({ ...save, crew: NEW_CREW }).credits - save.credits;
		assert.ok(plain > 0);
		assert.equal(paidForDay(save).credits - save.credits, Math.round(plain * 1.5));
		const served = paidForDay({ ...NEW_PILOT, crew: with_({ sam: 4 }) });
		assert.equal(served.crew.days.sam, 5);
	});
});

describe('Crew on the server', () => {
	async function fly(save, port = 'muster-station-1') {
		const { system } = PORTS.find((place) => place.port.id === port);
		const player = { id: 'crew-pilot', name: 'Pilot', guest: false, rights: [], connected: true };
		storage.reset();
		const at = { system: system.id, landed: port };
		storage.pilots.set(player.id, { ...NEW_PILOT, introduced: true, ...at, ...save });
		const sent = [];
		const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
		room.join(player);
		await setImmediate();
		const move = (landed) =>
			room.message(player, { type: 'ship', system: system.id, ...ship({ landed }) });
		move(port);
		return {
			sent,
			leave: () => move(null),
			send: (message) => room.message(player, { type: 'crew', ...message }),
			crew: () => sent.findLast(({ type }) => type === 'pilot').crew,
			refused: () => sent.findLast(({ type }) => type === 'refused')?.text
		};
	}

	test('someone in a bar joins once the pilot is ready, and only there', async () => {
		const green = await fly({});
		green.send({ join: 'marta' });
		assert.match(green.refused(), /won’t join you yet/);
		green.send({ join: 'benno' });
		assert.match(green.refused(), /isn’t here/);
		const ready = await fly({ record: { shipsDestroyed: 25 } });
		ready.send({ join: 'marta' });
		assert.deepEqual(ready.crew().seats, ['marta']);
		await setImmediate();
		assert.ok(ready.sent.some(({ type, crew }) => type === 'joined' && crew === 'marta'));
	});
	test('seats only change hands in port, and only as many as there are', async () => {
		const pilot = await fly({ crew: with_({ sam: 3, marta: 0 }, ['sam']) });
		pilot.send({ seat: 'marta' });
		assert.match(pilot.refused(), /Every seat is taken/);
		pilot.send({ rest: 'sam' });
		pilot.send({ seat: 'marta' });
		assert.deepEqual(pilot.crew().seats, ['marta']);
		pilot.send({ seat: 'milo' });
		assert.deepEqual(pilot.crew().seats, ['marta'], 'nobody the pilot hasn’t found');
		pilot.leave();
		pilot.send({ rest: 'marta' });
		assert.match(pilot.refused(), /Land somewhere/);
		assert.deepEqual(pilot.crew().seats, ['marta']);
	});
	test('each boarded ship is only looked around once', async (t) => {
		t.mock.method(Math, 'random', () => 0.999);
		const pilot = await fly({ crew: { ...NEW_CREW, tries: { sam: CREW.sam.find.sure - 2 } } });
		pilot.leave();
		pilot.send({ searched: 'a', faction: 'pirates' });
		pilot.send({ searched: 'a', faction: 'pirates' });
		assert.deepEqual(pilot.crew().days, {});
		pilot.send({ searched: 'b', faction: 'pirates' });
		assert.deepEqual(pilot.crew().days, { sam: 0 });
	});
});
