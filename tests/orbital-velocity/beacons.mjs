import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, database, page, server, ship, storage } from './game.mjs';

const { BEACON_MS, BEACONS, beaconSpot, readBeaconText } = await data('beacons');
const { NEW_PILOT, statsOf } = await data('pilotSave');
const { Beacons } = await server('ovBeacons');
const { orbitalVelocity } = await server('orbitalVelocity');
const { BeaconField } = await page('beacons.ts');

const ann = { id: 'ann', name: 'Ann' };
const here = { x: 100, y: 200 };

afterEach(() => database.reset());

describe('Message beacon text', () => {
	test('is one line, without characters that hide or turn text', () => {
		assert.equal(readBeaconText('  Free ore\n\there  '), 'Free ore here');
		assert.equal(readBeaconText('a\u202Eb\u200Bc\u0007d'), 'abcd');
		assert.equal(readBeaconText('q' + '\u0323'.repeat(40)), 'q\u0323\u0323');
		assert.equal(readBeaconText('<b>hi</b>'), '<b>hi</b>');
	});
	test('empty, too long and anything but text is refused', () => {
		assert.equal(readBeaconText('x'.repeat(BEACONS.length)).length, BEACONS.length);
		for (const bad of ['', ' \n', '\u200B', 'x'.repeat(BEACONS.length + 1), 5, null, ['a']])
			assert.equal(readBeaconText(bad), null);
	});
	test('a beacon goes no further from the ship than it reaches', () => {
		assert.deepEqual(beaconSpot({ x: 0, y: 0 }, { x: 50, y: 0 }, 20, 7500), { x: 50, y: 0 });
		assert.deepEqual(beaconSpot({ x: 0, y: 0 }, { x: 99999, y: 0 }, 20, 7500), {
			x: BEACONS.reach + 20,
			y: 0
		});
	});
});

describe('Stored message beacons', () => {
	test('are read on start and gone after their time', async () => {
		const at = new Date();
		const row = { id: 'one', system: 'sol', by: 'ann', name: 'Ann', text: 'Hi', ...here, at };
		database.rows.ov_beacons = [row];
		let loads = 0;
		const beacons = new Beacons(false, () => loads++);
		await setImmediate();
		assert.equal(loads, 1);
		const { system, ...shown } = { ...row, at: at.getTime() };
		assert.deepEqual(beacons.in(system), [shown]);
		assert.deepEqual(beacons.in('home'), []);
		assert.deepEqual(beacons.in('sol', at.getTime() + BEACON_MS), []);
	});
	test('one more than a pilot can have replaces their oldest, in any system', async () => {
		const beacons = new Beacons();
		await setImmediate();
		for (let i = 0; i < BEACONS.each; i++)
			await beacons.leave(i ? 'home' : 'sol', ann, `${i}`, here, Date.now() + i);
		const changed = await beacons.leave('home', ann, 'last', here, Date.now() + 99);
		assert.deepEqual(changed, ['home', 'sol']);
		assert.deepEqual(beacons.in('sol'), []);
		assert.equal(beacons.in('home').length, BEACONS.each);
		assert.equal(database.writes.length, BEACONS.each + 2);
	});
	test('a full system takes no more', async () => {
		const beacons = new Beacons(true);
		for (let i = 0; i < BEACONS.inSystem; i++)
			assert.deepEqual(await beacons.leave('sol', { id: `p${i}`, name: 'P' }, 'Hi', here), ['sol']);
		assert.equal(typeof (await beacons.leave('sol', ann, 'Hi', here)), 'string');
	});
	test('only whoever left it and admins can remove one', async () => {
		const beacons = new Beacons();
		await setImmediate();
		await beacons.leave('sol', ann, 'Hi', here);
		const [{ id }] = beacons.in('sol');
		assert.equal(await beacons.remove(id, 'bob', false), null);
		assert.equal(beacons.in('sol').length, 1);
		assert.equal(await beacons.remove(id, 'bob', true), 'sol');
		assert.deepEqual(beacons.in('sol'), []);
		assert.equal(await beacons.remove(id, 'ann', false), null);
	});
	test('nothing is left while the database is down, and Sandbox ones never reach it', async (t) => {
		t.mock.method(console, 'error', () => {});
		const beacons = new Beacons();
		await setImmediate();
		database.down = true;
		assert.equal(typeof (await beacons.leave('sol', ann, 'Hi', here)), 'string');
		assert.deepEqual(beacons.in('sol'), []);
		const apart = new Beacons(true);
		assert.deepEqual(await apart.leave('sol', ann, 'Hi', here), ['sol']);
	});
});

describe('Message beacons in the game', () => {
	async function room() {
		storage.reset();
		const inbox = new Map();
		const post = (id, message) => inbox.get(id)?.push(message);
		const handlers = orbitalVelocity.createRoom({
			players: new Map(),
			send: post,
			sendAll: (ids, message) => [...ids].forEach((id) => post(id, message))
		});
		const join = async (id, changes = {}) => {
			const player = { id, name: id, guest: false, rights: [], connected: true, ...changes };
			inbox.set(id, []);
			storage.pilots.set(id, { ...NEW_PILOT, introduced: true });
			handlers.join(player);
			await setImmediate();
			const say = async (message) => {
				handlers.message(player, message);
				await setImmediate();
			};
			const fly = (state = {}) => say({ type: 'ship', system: NEW_PILOT.system, ...ship(state) });
			const seen = () => inbox.get(id).findLast(({ type }) => type === 'beacons')?.beacons;
			const refused = () => inbox.get(id).filter(({ type }) => type === 'refused').length;
			return { say, fly, seen, refused };
		};
		return join;
	}
	const message = { type: 'beacon', leave: ' Hello  there ', x: 5000, y: 0 };

	test('a message is shown to everyone in the system, and to whoever comes later', async () => {
		const join = await room();
		const [one, two] = [await join('one'), await join('two')];
		await one.fly();
		await two.fly();
		assert.deepEqual(two.seen(), []);
		await one.say(message);
		const [{ by, name, text, x, y }] = two.seen();
		assert.deepEqual([by, name, text, y], ['one', 'one', 'Hello there', 0]);
		assert.equal(x, Math.round(BEACONS.reach + statsOf(NEW_PILOT.ship).length / 2));
		const three = await join('three', { rights: ['admin'] });
		await three.fly();
		assert.equal(three.seen().length, 1);
		await two.say({ type: 'beacon', remove: three.seen()[0].id });
		assert.equal(one.seen().length, 1);
		await three.say({ type: 'beacon', remove: three.seen()[0].id });
		assert.deepEqual(one.seen(), []);
	});
	test('guests, landed pilots and those who just left one can’t', async () => {
		const join = await room();
		const guest = await join('guest', { guest: true });
		await guest.fly();
		await guest.say(message);
		assert.equal(guest.refused(), 1);
		const pilot = await join('pilot');
		await pilot.fly({ landed: NEW_PILOT.landed });
		await pilot.say(message);
		assert.deepEqual(pilot.seen(), []);
		await pilot.fly();
		await pilot.say(message);
		await pilot.say(message);
		assert.equal(pilot.seen().length, 1);
		assert.equal(pilot.refused(), 1);
	});
});

describe('Finding message beacons', () => {
	test('someone else’s is read out once, when the ship comes close', () => {
		const field = new BeaconField();
		const beacon = { id: 'one', by: 'ann', name: 'Ann', text: 'Hi', x: 0, y: 0, at: 0 };
		field.receive([beacon, { ...beacon, id: 'own', by: 'me' }]);
		assert.equal(field.passed({ x: BEACONS.near + 1, y: 0 }, 'me'), null);
		assert.equal(field.passed({ x: BEACONS.near, y: 0 }, 'me'), beacon);
		assert.equal(field.passed({ x: 0, y: 0 }, 'me'), null);
	});
	test('a click picks the closest one in reach', () => {
		const field = new BeaconField();
		const at = (id, x) => ({ id, by: 'ann', name: 'Ann', text: 'Hi', x, y: 0, at: 0 });
		field.receive([at('far', 30), at('near', 10)]);
		assert.equal(field.at({ x: 0, y: 0 }, 40).id, 'near');
		assert.equal(field.at({ x: 90, y: 0 }, 40), null);
	});
});
