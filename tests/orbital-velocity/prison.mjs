import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, logic, server, ship, storage } from './game.mjs';

const { FIRST_JOB } = await data('intro');
const { taken } = await data('missions');
const { landingWarnings } = await data('clearance');
const { STORY_STEPS } = await data('missionStories');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
const { answered, afterShift, STORY_EVENTS } = await data('storyEvents');
const { FACTIONS } = await data('factions');
const {
	caughtWith,
	COLONIES,
	colonyOf,
	COMMON_JOBS,
	groundsOf,
	isHeld,
	lockUp,
	PRISON,
	PRISON_ESCAPES,
	PRISON_JOBS
} = await data('prison');
const { seededRandom } = await logic('random');
const { portFaction, contrabandFor } = await data('law');
const { SYSTEMS } = await data('systems/index');
const { moveObjects } = await data('orbits');
const { behaviorOf } = await data('behaviorClasses');
const { PRISON_TRANSPORT } = await data('traffic');
const { SHIPS } = await data('ships');
const { prisonIn } = await data('prisonPlaces');
const { PRISON_RADIO, PRISON_WELCOMES, TOO_CLOSE } = await data('prisonRadio');
const { PrisonWatch } = await logic('prisonWatch');
const { orbitalVelocity } = await server('orbitalVelocity');
const { Traffic } = await server('orbitalVelocityTraffic');

const JOBS = Object.keys(PRISON_JOBS);
const jailed = (save, random) => lockUp({ ...NEW_PILOT, introduced: true, ...save }, random);
const kindOf = (job) => {
	const { days, favors } = PRISON_JOBS[job];
	return favors ? 'helpful' : days > 1 ? 'hard' : 'quick';
};

const strict = SYSTEMS.flatMap((system) =>
	system.objects
		.filter((port) => port.landable && !port.standing)
		.map((port) => ({ system, port, faction: portFaction(port) }))
).find(
	({ faction }) =>
		faction &&
		faction !== 'pirates' &&
		contrabandFor({ ...NEW_PILOT, cargo: { arms: 1 } }, faction).goods.length
);

describe('The prison colony', () => {
	test('any mix of work and answers gets a pilot without credits out', () => {
		for (const job of JOBS)
			for (const choice of [0, 1]) {
				let save = jailed({ credits: 0 });
				let shifts = 0;
				while (save.sentence) {
					assert.ok(++shifts <= PRISON.days, `${job} ${choice}`);
					save = afterShift(save, job);
					if (save.sentence) save = answered(save, save.events[0].id, choice);
				}
				assert.deepEqual(
					save.events.map(({ id }) => id),
					['freed']
				);
			}
	});

	test('every faction that arrests people has somewhere to put them', () => {
		for (const faction of [...Object.keys(FACTIONS), null]) {
			const colony = colonyOf({ faction });
			const { planet, system } = groundsOf(colony);
			assert.equal(planet.kind, 'planet', colony.name);
			assert.equal(!!system, faction in COLONIES, colony.name);
			if (system) assert.equal(portFaction(planet, system), faction, colony.name);
		}
	});

	test('a stay has one job of each kind, from the common ones and the colony’s own', () => {
		const ports = SYSTEMS.flatMap((system) =>
			system.objects.filter(({ landable }) => landable).map((port) => ({ system, port }))
		);
		for (const [faction, { jobs: own }] of Object.entries(COLONIES)) {
			const { system, port } = ports.find(({ port }) => portFaction(port) === faction);
			const drawn = Array.from(
				{ length: 200 },
				(_, seed) => jailed({ system: system.id, landed: port.id }, seededRandom(seed)).sentence
			);
			for (const { faction: by, jobs } of drawn) {
				assert.equal(by, faction);
				assert.deepEqual(jobs.map(kindOf), ['hard', 'quick', 'helpful']);
				assert.ok(jobs.every((job) => COMMON_JOBS.includes(job) || own.includes(job)));
			}
			assert.ok(new Set(drawn.map(({ jobs }) => jobs.join())).size > 20, faction);
			for (const job of own)
				assert.ok(
					drawn.some(({ jobs }) => jobs.includes(job)),
					job
				);
			assert.equal(new Set(drawn.map(({ escape }) => escape)).size, 4, faction);
		}
	});

	test('every job is common or belongs to one colony', () => {
		const own = Object.values(COLONIES).flatMap(({ jobs }) => jobs);
		assert.deepEqual([...COMMON_JOBS, ...own].sort(), JOBS.toSorted());
	});

	test('the work and the way out stay the same for the whole stay', () => {
		const save = jailed({ credits: 0 }, seededRandom(4));
		const { jobs, escape } = save.sentence;
		const later = readPilotSave(afterShift(readPilotSave(save), jobs[1])).sentence;
		assert.deepEqual([later.jobs, later.escape], [jobs, escape]);
		const mended = (broken) =>
			readPilotSave({ ...save, sentence: { ...save.sentence, ...broken } }).sentence;
		for (const jobs of [undefined, ['quarry'], ['laundry', 'quarry', 'kitchen'], [1, 2, 3]])
			assert.deepEqual(mended({ jobs }).jobs, ['quarry', 'laundry', 'kitchen']);
		assert.equal(mended({ escape: 'tunnel' }).escape, 'laundry');
	});

	test('a colony has trouble of its own, and says where it is', () => {
		const save = jailed({ credits: 0 });
		for (const [faction, { name, incident }] of Object.entries(COLONIES)) {
			const [event] = afterShift(
				{ ...save, sentence: { ...save.sentence, faction } },
				'laundry'
			).events;
			assert.deepEqual(event, { id: incident, words: { colony: name } });
		}
	});

	test('serving it makes up for some bad standing, but never more than all of it', () => {
		const faction = jailed().sentence.faction;
		const out = (level) => {
			let save = jailed({ standing: { [faction]: level } });
			while (save.sentence) save = { ...afterShift(save, 'quarry'), events: [] };
			return save.standing[faction] ?? 0;
		};
		assert.equal(out(-25), -25 + PRISON.forgiven);
		assert.equal(out(-3), 0);
		assert.equal(out(20), 20);
	});

	test('a save keeps the sentence, and mends a broken one', () => {
		const save = jailed();
		assert.deepEqual(readPilotSave(save).sentence, save.sentence);
		assert.equal(readPilotSave({ ...save, sentence: 'forever' }).sentence, null);
		const odd = readPilotSave({ ...save, sentence: { days: 1e9, of: 1e9, faction: 'nobody' } });
		assert.deepEqual(odd.sentence, {
			faction: null,
			days: PRISON.days,
			of: PRISON.days,
			favors: 0,
			shifts: 0,
			jobs: ['quarry', 'laundry', 'kitchen'],
			escape: 'laundry'
		});
	});

	test('nobody is locked up in a borrowed ship or out in space', () => {
		assert.equal(jailed({ landed: null }).sentence, null);
		assert.equal(jailed({ quest: { mission: null, seenAt: 0, kept: {} } }).sentence, null);
	});

	test('ports only look through the hold of pilots they already don’t trust', () => {
		const { port, faction } = strict;
		const pilot = (level, more) => ({
			...NEW_PILOT,
			cargo: { arms: 3, water: 2 },
			standing: { [faction]: level },
			...more
		});
		assert.deepEqual(caughtWith(pilot(PRISON.wanted), port), ['arms']);
		assert.deepEqual(caughtWith(pilot(PRISON.wanted + 1), port), []);
		assert.deepEqual(caughtWith(pilot(-100), port), []);
		assert.deepEqual(caughtWith(pilot(PRISON.wanted, { cargo: { water: 2 } }), port), []);
		assert.deepEqual(caughtWith(pilot(PRISON.wanted, { dominated: [port.id] }), port), []);
	});

	test('a port warns about a search before the pilot lands, and about being hostile there', () => {
		const { system, port, faction } = strict;
		const warned = (level, cargo, atTruce) =>
			landingWarnings(
				{ ...NEW_PILOT, cargo, standing: { [faction]: level } },
				port,
				system,
				atTruce
			);
		assert.deepEqual(warned(0, { arms: 3 }), []);
		assert.deepEqual(warned(PRISON.wanted, { water: 2 }), []);
		const [search, ...others] = warned(PRISON.wanted, { arms: 3 });
		assert.match(search, /arrested for the small arms/);
		assert.deepEqual(others, []);
		const [hostile, ...rest] = warned(-100, { arms: 3 });
		assert.match(hostile, /hostile/);
		assert.deepEqual(rest, []);
		assert.deepEqual(
			warned(-100, { arms: 3 }, () => true),
			[]
		);
	});

	test('the sealed crate only goes to ports with someone to arrest the pilot', () => {
		const step = STORY_STEPS.find(({ id }) => id === 'sealed-crate');
		const { system, port } = strict;
		const lawless = { ...port, kind: 'planet', cities: null };
		const scene = (to) => ({
			random: () => 0,
			system,
			port,
			places: [{ system, port: to, jumps: 1 }],
			systems: []
		});
		assert.equal(step.offer(scene(lawless)), null);
		assert.equal(step.offer(scene(port)).events.arrived, 'arrested-crate');
	});
});

describe('Prison systems', () => {
	/** The leaders of everything that comes to a system in some minutes. */
	function visitors(system, minutes) {
		const start = Date.now();
		const traffic = new Traffic(system, start);
		const seen = new Map();
		for (let s = 0; s < minutes * 60; s += 0.1) {
			moveObjects(system.objects, start + s * 1000);
			traffic.step(start + s * 1000, 0.1);
			for (const trader of traffic.traders) seen.set(trader.id, trader);
		}
		return [...seen.values()];
	}
	const isTransport = ({ name }) => name === PRISON_TRANSPORT.name;

	for (const [faction, { place }] of Object.entries(COLONIES))
		test(`${place.system} has a closed station, and patrols and transports of whoever runs it`, () => {
			const system = SYSTEMS.find(({ id }) => id === place.system);
			assert.ok(
				system.objects.some((one) => one.stationClass === 'fortress' && !one.landable),
				'no watch post'
			);
			const ships = visitors(system, 6);
			const transports = ships.filter(isTransport);
			assert.ok(transports.length);
			for (const { id, faction: flies } of transports) {
				assert.equal(flies, faction);
				const escorts = ships.filter(({ leader }) => leader?.id === id);
				assert.equal(escorts.length, 2);
				assert.ok(escorts.every((escort) => escort.faction === faction));
			}
			const patrols = ships.filter(
				({ ship, leader, pilot }) =>
					!leader && !pilot && behaviorOf(SHIPS[ship.shipClass]) === 'patrol'
			);
			assert.ok(patrols.some((patrol) => patrol.faction === faction));
		});

	test('transports go nowhere else', () => {
		const system = SYSTEMS.find(({ id }) => id === 'home');
		assert.equal(prisonIn(system.id), null);
		assert.deepEqual(visitors(system, 6).filter(isTransport), []);
	});

	const hears = (watch, seconds, around = {}) =>
		Array.from({ length: seconds }, () =>
			watch.step(1, { quiet: true, colony: null, guards: [], ...around })
		).filter(Boolean);

	test('pilots who jump in are warned once, and nobody else is', () => {
		for (const [faction, { place }] of Object.entries(COLONIES)) {
			const watch = new PrisonWatch();
			watch.enter(place.system, true);
			const heard = hears(watch, 600);
			assert.equal(heard.length, 1, faction);
			assert.equal(heard[0].from, null);
			assert.ok(PRISON_WELCOMES[faction].includes(heard[0].text));
			watch.enter(place.system, false);
			assert.deepEqual(hears(watch, 600), []);
			watch.enter('home', true);
			assert.deepEqual(hears(watch, 600, { guards: ['a'] }), []);
		}
	});

	test('the warning waits for quiet, and is left out when that takes too long', () => {
		const watch = new PrisonWatch();
		watch.enter('canopus', true);
		assert.deepEqual(hears(watch, 20, { quiet: false }), []);
		assert.equal(hears(watch, 1).length, 1);
		watch.enter('canopus', true);
		assert.deepEqual(hears(watch, PRISON_RADIO.late + 1, { quiet: false }), []);
		assert.deepEqual(hears(watch, 100), []);
	});

	test('flying close to the colony gets one warning for each approach, some time apart', () => {
		const watch = new PrisonWatch();
		watch.enter('canopus', false);
		const near = { colony: { distance: 1000, radius: 500 } };
		const far = { colony: { distance: 5000, radius: 500 } };
		const heard = hears(watch, 300, near);
		assert.equal(heard.length, 1);
		assert.ok(TOO_CLOSE.includes(heard[0].text));
		hears(watch, 1, far);
		assert.equal(hears(watch, 5, near).length, 1);
		hears(watch, 1, far);
		assert.deepEqual(hears(watch, 5, near), []);
	});

	test('guards say something now and then', () => {
		const watch = new PrisonWatch();
		watch.enter('canopus', false);
		const heard = hears(watch, 600, { guards: ['a', 'b'] });
		assert.ok(heard.length >= 4 && heard.length <= 9, String(heard.length));
		assert.ok(heard.every(({ from }) => ['a', 'b'].includes(from)));
	});
});

describe('The prison colony on the server', () => {
	async function fly(save) {
		const player = { id: 'convict', name: 'Pilot', guest: false, rights: [], connected: true };
		storage.reset();
		storage.pilots.set(player.id, { ...NEW_PILOT, introduced: true, ...save });
		const sent = [];
		const room = orbitalVelocity.createRoom({
			players: new Map([[player.id, player]]),
			send: (_, one) => sent.push(one),
			sendAll() {}
		});
		room.join(player);
		await setImmediate();
		return {
			async at(system, landed) {
				room.message(player, { type: 'ship', system, ...ship({ landed }) });
				await setImmediate();
			},
			say: (message) => room.message(player, message),
			pilot: () => sent.findLast(({ type }) => type === 'pilot'),
			refused: () => sent.filter(({ type }) => type === 'refused').length,
			leave() {
				room.leave(player);
				return readPilotSave(storage.pilots.get(player.id));
			}
		};
	}

	const smuggler = () => ({
		system: strict.system.id,
		landed: null,
		cargo: { arms: 3 },
		standing: { [strict.faction]: PRISON.wanted }
	});

	test('landing with contraband ends at the colony, and leaving the game doesn’t help', async () => {
		const one = await fly(smuggler());
		await one.at(strict.system.id, null);
		await one.at(strict.system.id, strict.port.id);
		assert.equal(one.pilot().events[0].id, 'arrested-contraband');
		assert.deepEqual(one.pilot().cargo, {});
		assert.equal(one.pilot().sentence, null);
		one.say({ type: 'event', answer: 'arrested-contraband', choice: 0 });
		assert.equal(one.pilot().sentence.days, PRISON.days);
		await one.at(strict.system.id, null);
		const save = one.leave();
		assert.equal(save.landed, strict.port.id);
		assert.ok(isHeld(save));
	});

	test('coming back to the game in port isn’t a landing', async () => {
		const one = await fly({ ...smuggler(), landed: strict.port.id });
		await one.at(strict.system.id, strict.port.id);
		assert.deepEqual(one.pilot().events, []);
		assert.deepEqual(one.pilot().cargo, { arms: 3 });
	});

	test('a mission can end there, and still pays afterwards', async () => {
		const mission = {
			...taken(FIRST_JOB, 1),
			back: FIRST_JOB.from,
			events: { arrived: 'arrested-crate' }
		};
		const one = await fly({ landed: null, missions: [mission] });
		await one.at('home', mission.to.port);
		one.say({ type: 'event', answer: 'arrested-crate', choice: 0 });
		assert.ok(one.pilot().sentence);
		assert.equal(one.pilot().missions.length, 1);
	});

	test('shops, missions and the ship are out of reach until the pilot is out', async () => {
		const one = await fly(jailed({ credits: 100_000 }));
		await one.at('home', NEW_PILOT.landed);
		const before = one.refused();
		one.say({ type: 'trade', good: 'water', tons: 1 });
		one.say({ type: 'gamble', stake: 100, table: 0 });
		assert.equal(one.refused(), before + 2);
		assert.equal(one.pilot().credits, 100_000);
		one.say({ type: 'prison', leave: 'fine' });
		assert.equal(one.pilot().sentence, null);
		assert.equal(one.pilot().credits, 100_000 - PRISON.days * PRISON.fine);
		assert.equal(one.pilot().events[0].id, 'fine-paid');
	});

	test('only work that’s on offer in this stay counts', async () => {
		const save = jailed({ credits: 0 });
		const jobs = ['drill', 'mop', 'store'];
		const one = await fly({ ...save, sentence: { ...save.sentence, faction: 'teal', jobs } });
		await one.at('home', NEW_PILOT.landed);
		one.say({ type: 'prison', work: 'quarry' });
		assert.equal(one.pilot().sentence.days, PRISON.days);
		one.say({ type: 'prison', work: 'drill' });
		assert.equal(one.pilot().sentence.days, PRISON.days - PRISON_JOBS.drill.days);
	});

	test('shifts take their time, and sneaking out takes favors', async () => {
		const usual = jailed({ credits: 0 });
		usual.sentence.jobs = ['quarry', 'laundry', 'kitchen'];
		const one = await fly(usual);
		await one.at('home', NEW_PILOT.landed);
		one.say({ type: 'prison', leave: 'fine' });
		one.say({ type: 'prison', leave: 'escape' });
		assert.ok(one.pilot().sentence);
		assert.equal(one.refused(), 2);
		one.say({ type: 'prison', work: 'quarry' });
		one.say({ type: 'prison', work: 'quarry' });
		assert.equal(one.pilot().sentence.days, PRISON.days - PRISON_JOBS.quarry.days);
		assert.ok(STORY_EVENTS[one.pilot().events[0].id]);
		for (const [escape, { event }] of Object.entries(PRISON_ESCAPES)) {
			const save = jailed();
			Object.assign(save.sentence, { favors: PRISON.favors, escape });
			const two = await fly(save);
			two.say({ type: 'prison', leave: 'escape' });
			assert.equal(two.pilot().sentence, null);
			assert.equal(two.pilot().standing[save.sentence.faction], PRISON.escape);
			assert.deepEqual(two.pilot().events, [{ id: event }]);
			assert.ok(STORY_EVENTS[event].choices.length);
		}
		const endings = Object.values(PRISON_ESCAPES).map(({ event }) => event);
		assert.equal(new Set(endings).size, endings.length);
	});
});
