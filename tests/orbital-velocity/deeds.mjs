import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, server, ship, storage } from './game.mjs';

const { ACHIEVEMENTS, DEEDS, isDone, MILESTONES, progressOf, withDeeds } = await data('deeds');
const { CAPTAIN_CARD_IDS, SHARKS } = await data('arcadian');
const { EARNED_HELMETS, HELMETS } = await data('helmets');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { readTitle, titled, TITLES } = await data('titles');
const { counted, RECORD_IDS, STANDING_LIMIT } = await data('record');
const { SYSTEMS } = await data('systems/index');
const { orbitalVelocity } = await server('orbitalVelocity');

const start = structuredClone(NEW_PILOT);
/** Goes through changes to a pilot one by one, each adding counts, days or whatever else it has. */
const after = (save, ...steps) =>
	steps.reduce((before, { add = {}, days = 0, destroyed, ...rest }) => {
		const record = counted(before.record, add);
		return withDeeds(before, { ...before, ...rest, record, day: before.day + days }, destroyed);
	}, save);
const times = (count, step) => Array.from({ length: count }, () => step);
const done = (save, id) => save.deeds.includes(id);

describe('Milestones and achievements', () => {
	test('each has its own ID and goal, and only achievements have names', () => {
		const all = [...MILESTONES, ...ACHIEVEMENTS];
		assert.equal(new Set(all.map(({ id }) => id)).size, all.length);
		assert.equal(new Set(all.map(({ how }) => how)).size, all.length);
		for (const { id, name, count, by } of all) {
			assert.equal(!!name, ACHIEVEMENTS.includes(DEEDS[id]), id);
			assert.ok(count > 0, id);
			if ('record' in by) assert.ok(by.record === 'killPoints' || RECORD_IDS.includes(by.record));
			if ('standing' in by) assert.equal(count, STANDING_LIMIT);
			if ('run' in by) assert.equal(by.run, id);
		}
		assert.ok(DEEDS['visit-systems'].count <= SYSTEMS.length);
	});
	test('a milestone is reached once, for good, with its helmet', () => {
		for (const deed of MILESTONES.filter(({ by }) => 'record' in by || 'standing' in by)) {
			const { by, count, id, helmet } = deed;
			const at = (level) =>
				'record' in by
					? { ...start, record: { [by.record]: level } }
					: { ...start, standing: { [by.standing]: level } };
			assert.equal(progressOf(deed, at(-20)), 0);
			assert.equal(progressOf(deed, at(count - 1)), count - 1);
			assert.ok(!done(after(at(count - 1), {}), id));
			const reached = after(at(count), {});
			assert.ok(done(reached, id) && reached.helmets.includes(helmet), id);
			assert.equal(withDeeds(reached, reached), reached, 'it is only reached once');
			const later = after(reached, { standing: {} });
			assert.ok(done(later, id) && later.helmets.includes(helmet), 'it is kept');
		}
	});
	test('what goes on in a row starts over when it goes wrong', () => {
		const LOST = { add: { timesDestroyed: 1 } };
		const DARK = { add: { timesDisabled: 1 } };
		const missions = [{ id: 'a' }];
		for (const [id, step, wrong] of [
			['days-alive', { add: { jumps: 1 }, days: 1 }, LOST],
			['pirates-in-a-row', { add: { shipsDestroyed: 1, piratesDestroyed: 1 } }, LOST],
			['never-dark', { add: { shipsDestroyed: 1 } }, DARK],
			['never-dark', { add: { shipsDestroyed: 1 } }, LOST],
			['on-time', { add: { missionsDone: 1 } }, { add: { missionsFailed: 1 }, missions: [] }],
			['on-time', { add: { missionsDone: 1 } }, { missions: [] }],
			['no-harm', { add: { missionsDone: 1 } }, { add: { shipsDisabled: 1 } }],
			['no-stops', { add: { jumps: 1 }, days: 1 }, { add: { landings: 1 } }],
			['hot-hand', { add: { gamesPlayed: 1, gambleWon: 100 } }, { add: { gambleLost: 100 } }],
			['card-streak', { add: { duelsWon: 1 } }, { add: { duelsLost: 1 } }]
		]) {
			const { count, helmet } = DEEDS[id];
			const pilot = { ...start, missions };
			const near = after(pilot, ...times(count - 1, step));
			assert.equal(progressOf(DEEDS[id], near), count - 1, id);
			const reached = after(near, step);
			assert.ok(done(reached, id) && reached.helmets.includes(helmet), id);
			assert.ok(done(after(reached, wrong), id), 'it is kept');
			const over = after(near, wrong);
			assert.equal(progressOf(DEEDS[id], over), 0, id);
			assert.ok(!done(after(over, step), id));
		}
	});
	test('a finished mission leaves the list without breaking a row', () => {
		const pilot = { ...start, missions: [{ id: 'a' }] };
		const next = after(pilot, { add: { missionsDone: 1 }, missions: [] });
		assert.equal(next.runs['on-time'], 1);
	});
	test('a break-even throw neither adds to a winning row nor ends it', () => {
		const won = after(start, ...times(3, { add: { gamesPlayed: 1, gambleWon: 100 } }));
		assert.equal(after(won, { add: { gamesPlayed: 1 } }).runs['hot-hand'], 3);
	});
	test('a giant only counts from a small craft', () => {
		const by = (shipClass, destroyed) =>
			done(
				after({ ...start, ship: newShip(shipClass) }, { add: { shipsDestroyed: 1 }, destroyed }),
				'giant-killer'
			);
		assert.ok(by('fighter', 'dreadnought') && by('shuttle', 'spearhead'));
		assert.ok(!by('fighter', 'battlecruiser') && !by('cruiser', 'dreadnought'));
	});
	test('contraband counts by the ton sold, until a patrol finds some', () => {
		const held = { ...start, cargo: { stims: 60, food: 60 } };
		const food = after(held, { add: { tonsSold: 60 }, cargo: { stims: 60 } });
		assert.equal(food.runs.smuggler, undefined);
		const some = after(held, { add: { tonsSold: 20 }, cargo: { stims: 40, food: 60 } });
		assert.equal(some.runs.smuggler, 20);
		const dumped = after(some, { add: { tonsJettisoned: 10 }, cargo: { stims: 30, food: 60 } });
		assert.equal(dumped.runs.smuggler, 20);
		assert.equal(after(some, { add: { timesFined: 1 }, cargo: {} }).runs.smuggler, 0);
	});
	test('the rest go by what the pilot has or did at once', () => {
		const pay = { add: { missionPay: DEEDS['shuttle-pay'].count } };
		assert.ok(done(after(start, pay), 'shuttle-pay'));
		assert.ok(!done(after({ ...start, ship: newShip('scout') }, pay), 'shuttle-pay'));
		const tribute = { add: { portsDominated: 1 } };
		assert.ok(done(after(start, tribute), 'solo-tribute'));
		const escorts = [{ id: 'pip' }];
		assert.ok(!done(after({ ...start, escorts }, tribute), 'solo-tribute'));
		const jump = { add: { jumps: 1 }, days: 1 };
		assert.ok(done(after({ ...start, escorts }, ...times(20, jump)), 'escorts-home'));
		assert.ok(!done(after(start, ...times(20, jump)), 'escorts-home'));
		assert.ok(!done(after(start, ...times(5, { add: { tradeEarned: 100_000 } })), 'big-sale'));
		assert.ok(done(after(start, { add: { tradeEarned: 250_000 } }), 'big-sale'));
		const languages = { signal: 50, shoal: 80, ledger: 49, relay: 50 };
		assert.ok(!done(after(start, { languages }), 'polyglot'));
		assert.ok(done(after(start, { languages: { ...languages, ledger: 50 } }), 'polyglot'));
		assert.ok(!done(after(start, { standing: { blue: 90, pirates: 40 } }), 'both-sides'));
		assert.ok(done(after(start, { standing: { blue: 50, pirates: 50 } }), 'both-sides'));
	});
	test('card sharks and captains count once each', () => {
		const beaten = Object.fromEntries(SHARKS.map(({ id }) => [id, 1]));
		const book = (more) => ({ cards: { ...start.cards, ...more } });
		assert.ok(!done(after(start, book({ beaten: { ...beaten, [SHARKS[0].id]: 0, nils: 3 } })), 'card-sharks'));
		assert.ok(done(after(start, book({ beaten })), 'card-sharks'));
		const found = Object.fromEntries(CAPTAIN_CARD_IDS.map((id) => [id, 1]));
		assert.ok(done(after(start, book({ found })), 'captain-cards'));
		assert.ok(!done(after(start, book({ found: { ...found, 'player-jim': 0 } })), 'captain-cards'));
	});
	test('systems count once each', () => {
		const systems = SYSTEMS.slice(0, 30).map(({ id }) => ({ system: id }));
		const most = after(start, ...systems.slice(0, 29), ...systems.slice(0, 29));
		assert.equal(progressOf(DEEDS['visit-systems'], most), 29);
		assert.ok(done(after(most, systems[29]), 'visit-systems'));
		assert.equal(after(start, { system: 'sandbox' }).visited.length, 1);
	});
	test('pilots from before keep their helmets, and what they did counts', () => {
		const old = { ...start, helmets: EARNED_HELMETS.slice(0, 25), standing: {}, record: {} };
		for (const key of ['deeds', 'runs', 'visited']) delete old[key];
		const worn = {
			id: 'riot',
			colors: { shell: '#102030', trim: '#aabbcc', visor: '#ffb648', suit: '#000000' }
		};
		const read = readPilotSave({ ...old, helmet: worn });
		assert.deepEqual(read.helmet, worn);
		assert.deepEqual([...read.helmets].sort(), [...old.helmets].sort());
		for (const id of old.helmets) assert.ok(isDone(DEEDS[HELMETS[id].unlock], read), id);
		const busy = readPilotSave({ ...old, helmets: [], record: { jumps: 100, killPoints: 4000 } });
		assert.deepEqual(busy.helmets.sort(), ['dragon', 'winged']);
		assert.deepEqual(busy.runs, {});
		assert.equal(busy.record.killPoints, 4000, 'a combat rating lasts between visits');
	});
	test('saves are read back, and nonsense is left out', () => {
		const flying = { ...start, landed: null };
		const save = after(flying, ...times(3, { add: { jumps: 1 }, days: 1 }), { system: 'sol' });
		assert.deepEqual(readPilotSave(JSON.parse(JSON.stringify(save))), save);
		const read = readPilotSave({
			...start,
			deeds: ['days-alive', 'none', 7],
			runs: { 'on-time': 4.5, 'hot-hand': -2, none: 3, smuggler: 'x' },
			visited: ['sol', 'sol', 'nowhere', null]
		});
		assert.deepEqual([read.deeds, read.helmets], [['days-alive'], ['roach']]);
		assert.deepEqual(read.runs, { 'on-time': 4 });
		assert.deepEqual([...read.visited].sort(), ['home', 'sol']);
	});
	test('the server keeps count and tells the pilot', async () => {
		mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 0, 1) });
		try {
			storage.reset();
			const pilot = { id: 'one', name: 'One', connected: true, guest: false, rights: [] };
			storage.pilots.set(pilot.id, { ...start, landed: null, introduced: true });
			const sent = [];
			const room = orbitalVelocity.createRoom({
				players: new Map([[pilot.id, pilot]]),
				send: (_, one) => sent.push(one),
				sendAll() {}
			});
			room.join(pilot);
			await setImmediate();
			room.message(pilot, { type: 'ship', system: 'home', ...ship() });
			const report = (event, more) => {
				mock.timers.tick(1000);
				room.message(pilot, { type: 'record', event, ...more });
				return sent.filter(({ type }) => type === 'pilot').at(-1);
			};
			const pirate = { faction: 'pirates', shipClass: 'fighter' };
			assert.equal(report('destroyed', pirate).runs['pirates-in-a-row'], 1);
			assert.equal(report('destroyed', pirate).runs['never-dark'], 2);
			const dark = report('downed').runs;
			assert.deepEqual([dark['pirates-in-a-row'], dark['never-dark']], [2, 0]);
			assert.equal(report('lost').runs['pirates-in-a-row'], 0);
			const giant = report('destroyed', { faction: 'red', shipClass: 'anvil' });
			assert.ok(giant.deeds.includes('giant-killer') && giant.helmets.includes('underdog'));
			room.leave(pilot);
			assert.ok(storage.writes.at(-1).save.deeds.includes('giant-killer'));
		} finally {
			mock.timers.reset();
		}
	});
	test('each earns a title of its own', () => {
		assert.deepEqual(Object.keys(TITLES).sort(), Object.keys(DEEDS).sort());
		assert.equal(new Set(Object.values(TITLES)).size, Object.keys(TITLES).length);
		assert.equal(titled('Lucid', 'combat-rating'), 'Lucid the Feared');
		assert.equal(titled('Lucid', 'hire-escorts'), 'Commander Lucid');
		assert.equal(titled('$&', 'land'), '$& the Grounded');
		for (const title of Object.values(TITLES)) assert.equal(title.split('<Pilot>').length, 2);
		assert.equal(titled('Lucid', null), 'Lucid');
		for (const bad of [undefined, null, 7, 'none', 'toString']) assert.equal(readTitle(bad), null);
		assert.equal(readPilotSave({ ...start, title: undefined }).title, null);
		assert.equal(readPilotSave({ ...start, title: 'land' }).title, 'land');
	});
	test('a pilot goes by a title they have earned, and others see it', async () => {
		storage.reset();
		const pilot = { id: 'one', name: 'One', connected: true, guest: false, rights: [] };
		const sent = [];
		const room = orbitalVelocity.createRoom({
			players: new Map([[pilot.id, pilot]]),
			send: (_, one) => sent.push(one),
			sendAll() {}
		});
		storage.pilots.set(pilot.id, { ...start, landed: null, introduced: true, deeds: ['land'] });
		room.join(pilot);
		await setImmediate();
		room.message(pilot, { type: 'ship', system: 'home', ...ship() });
		const seen = () => {
			room.message(pilot, { type: 'who' });
			const listed = sent.at(-1).pilots.find(({ id }) => id === pilot.id).title;
			room.connection(pilot);
			const { ships } = sent.findLast(({ type }) => type === 'ships');
			assert.equal(ships.find(({ id }) => id === pilot.id).title, listed);
			return listed;
		};
		assert.equal(seen(), undefined);
		room.message(pilot, { type: 'title', title: 'land' });
		assert.equal(seen(), 'land');
		for (const title of ['make-jumps', 'none', undefined]) {
			room.message(pilot, { type: 'title', title });
			assert.equal(seen(), 'land', 'one that is locked or unknown changes nothing');
		}
		room.leave(pilot);
		assert.equal(storage.writes.at(-1).save.title, 'land');
		room.join(pilot);
		await setImmediate();
		room.message(pilot, { type: 'title', title: null });
		room.leave(pilot);
		assert.equal(storage.writes.at(-1).save.title, null);
	});
});
