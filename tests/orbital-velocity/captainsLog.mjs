import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, page, render, server, ship, storage } from './game.mjs';

const { daysOf, lineOf, LOG_KINDS, logged, readLog, sameUntil, withLog, withMissions } =
	await data('captainsLog');
const { withDeeds } = await data('deeds');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
const { counted } = await data('record');
const { SYSTEMS } = await data('systems/index');
const { default: LogTab } = await page('LogTab.svelte');
const { orbitalVelocity } = await server('orbitalVelocity');

const after = (save, { add = {}, destroyed, ...rest }) =>
	withLog(
		save,
		withDeeds(save, { ...save, ...rest, record: counted(save.record, add) }, destroyed),
		destroyed
	);
const kinds = ({ log }) => log.map(({ what }) => what);
const kill = { add: { shipsDestroyed: 1 }, destroyed: 'fighter' };
const other = SYSTEMS.find(({ id }) => id !== NEW_PILOT.system);

describe('The captain’s log', () => {
	test('a change with nothing to tell leaves it alone', () => {
		assert.equal(after(NEW_PILOT, { credits: 5 }).log, NEW_PILOT.log);
		assert.equal(after(NEW_PILOT, { add: { minutesPlayed: 1 } }).log, NEW_PILOT.log);
	});
	test('a jump is written with its day, and the first visit is marked', () => {
		const there = after(NEW_PILOT, { add: { jumps: 1 }, system: other.id, landed: null, day: 2 });
		const [, jump] = there.log;
		assert.deepEqual(jump, { day: 2, what: 'jump', at: other.id, first: true });
		const home = after(there, { add: { jumps: 1 }, system: NEW_PILOT.system, day: 3 });
		const back = home.log.find(({ what, day }) => what === 'jump' && day === 3);
		assert.equal(back.first, undefined);
	});
	test('loading the game at a port isn’t another landing', () => {
		const again = after(NEW_PILOT, { add: { landings: 1 } });
		assert.ok(!kinds(again).includes('land'));
		const away = after(NEW_PILOT, { add: { jumps: 1 }, system: other.id, landed: null, day: 2 });
		const back = { system: NEW_PILOT.system, landed: NEW_PILOT.landed };
		const home = after(after(away, { add: { jumps: 1 }, ...back, landed: null, day: 3 }), {
			add: { landings: 1 },
			...back
		});
		assert.ok(kinds(home).includes('land'));
	});
	test('the first kill stands alone, and later ones of a class add up', () => {
		let save = { ...NEW_PILOT, deeds: ['destroy-ships'], record: { killPoints: 1e6 } };
		for (let i = 0; i < 4; i++) save = after(save, kill);
		const kills = save.log.filter(({ what }) => what === 'kill');
		assert.deepEqual(
			kills.map(({ first, times }) => [first, times]),
			[
				[true, undefined],
				[undefined, 3]
			]
		);
	});
	test('missions go after landing where they were finished', () => {
		const away = { ...NEW_PILOT, landed: null, log: [{ day: 1, what: 'jump', at: other.id }] };
		const log = withMissions(away, [{ title: 'Milk run', pay: 500 }], [{ title: 'Late' }]);
		const save = after(away, { landed: 'orb-station', log, add: { landings: 1, missionsDone: 1 } });
		assert.deepEqual(kinds(save).slice(0, 4), ['jump', 'land', 'done', 'failed']);
		assert.equal(lineOf(save.log[2]), 'Finished “Milk run” for 500 cr.');
		assert.equal(save.log[2].first, true);
	});
	test('trades say what, how much and for how much', () => {
		const bought = after(NEW_PILOT, {
			cargo: { food: 10 },
			add: { tonsBought: 10, tradeSpent: 1100 }
		});
		assert.equal(lineOf(bought.log.at(-1)), 'Bought 10 t of food for 1,100 cr at Orb Station.');
	});
	test('every kind reads as a sentence, even about things that are gone', () => {
		for (const what of Object.keys(LOG_KINDS))
			for (const more of [{}, { at: 'gone', name: 'gone', times: 2 }]) {
				const line = lineOf({ day: 1, what, ...more });
				assert.match(line, /^[A-Z].*\.$/, what);
				assert.doesNotMatch(line, /undefined|null|NaN/, what);
			}
	});
	test('a save keeps it, and an older one begins its log', () => {
		assert.deepEqual(readPilotSave(NEW_PILOT).log, NEW_PILOT.log);
		const { log, ...old } = { ...NEW_PILOT, day: 40 };
		assert.ok(log);
		assert.deepEqual(readPilotSave(old).log, [{ day: 40, what: 'begin', at: 'orb-station' }]);
		const odd = [
			null,
			{ day: 1, what: 'cheese' },
			{ what: 'jump' },
			{ day: 2, what: 'jump', at: 7 }
		];
		assert.deepEqual(readLog(odd, 1, null), [{ day: 2, what: 'jump' }]);
	});
	test('only the changed end of it counts as new', () => {
		const one = logged(NEW_PILOT.log, { day: 1, what: 'fish' });
		const two = logged(one, { day: 1, what: 'fish' });
		assert.equal(sameUntil(NEW_PILOT.log, one), 1);
		assert.equal(two.length, one.length);
		assert.equal(sameUntil(one, two), 1);
	});
	test('it shows by the day, the latest first', () => {
		const log = [
			{ day: 1, what: 'jump', at: other.id, first: true },
			{ day: 1, what: 'fish' },
			{ day: 3, what: 'jump', at: other.id }
		];
		assert.deepEqual(
			daysOf(log, 'all').map(({ day, entries }) => [day, entries.length]),
			[
				[3, 1],
				[1, 2]
			]
		);
		assert.equal(daysOf(log, 'firsts').length, 1);
		const { body } = render(LogTab, { props: { log } });
		assert.ok(body.includes(`Jumped to ${other.name}.`) && body.includes('First time'));
		assert.ok(render(LogTab, { props: { log: [] } }).body.includes('Nothing like that'));
	});
	test('the server writes it, sends what’s new and saves it', async () => {
		storage.reset();
		const pilot = { id: 'one', name: 'One', connected: true, guest: false, rights: [] };
		const sent = [];
		const room = orbitalVelocity.createRoom({
			players: new Map([[pilot.id, pilot]]),
			send: (_, one) => sent.push(one),
			sendAll() {}
		});
		storage.pilots.set(pilot.id, { ...NEW_PILOT, introduced: true, landed: null });
		room.join(pilot);
		await setImmediate();
		let log = [];
		const read = () => {
			for (const one of sent.splice(0))
				if (one.type === 'log') log = [...log.slice(0, one.from), ...one.entries];
		};
		read();
		assert.deepEqual(log, NEW_PILOT.log);
		room.message(pilot, { type: 'ship', system: 'home', ...ship() });
		room.message(pilot, {
			type: 'record',
			event: 'destroyed',
			faction: 'pirates',
			shipClass: 'fighter'
		});
		assert.equal(sent.find(({ type }) => type === 'log').from, 1);
		read();
		assert.ok(log.some(({ what, ship }) => what === 'kill' && ship === 'fighter'));
		room.leave(pilot);
		assert.deepEqual(storage.writes.at(-1).save.log, log);
	});
});
