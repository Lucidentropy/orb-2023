import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, page, server, ship, storage } from './game.mjs';

const { COUNTRIES, FLAG, FLAG_SECONDS, readCountry } = await data('flags');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
const { SHIPS } = await data('ships');
const { orbitalVelocity } = await server('orbitalVelocity');
const { cockpitOf } = await page('cockpit.ts');
const { liftOf } = await page('flags.ts');

describe('A pilot’s country', () => {
	test('is not set until they pick one, and only known ones are read', () => {
		assert.equal(NEW_PILOT.country, null);
		assert.equal(readPilotSave({ ...NEW_PILOT, country: undefined }).country, null);
		assert.equal(readPilotSave({ ...NEW_PILOT, country: 'mx' }).country, 'mx');
		for (const bad of ['fr', 'toString', '', 5, {}, null]) assert.equal(readCountry(bad), null);
	});
	test('each has a picture of its flag', () => {
		for (const { flag } of Object.values(COUNTRIES))
			assert.ok(existsSync(new URL(`../../static${flag}`, import.meta.url)), flag);
	});
});

describe('Raising a flag', () => {
	async function room() {
		storage.reset();
		const inbox = new Map();
		const post = (id, message) => inbox.get(id)?.push(message);
		const players = new Map();
		const handlers = orbitalVelocity.createRoom({
			players,
			send: post,
			sendAll: (ids, message) => [...ids].forEach((id) => post(id, message))
		});
		return async (id, system = NEW_PILOT.system) => {
			const player = { id, name: id, guest: false, rights: [], connected: true };
			players.set(id, player);
			inbox.set(id, []);
			storage.pilots.set(id, { ...NEW_PILOT, introduced: true });
			handlers.join(player);
			await setImmediate();
			const say = (message) => handlers.message(player, message);
			const fly = (state = {}) => say({ type: 'ship', system, ...ship(state) });
			fly();
			const flags = () => inbox.get(id).filter(({ type }) => type === 'flag');
			return { say, fly, flags, inbox: () => inbox.get(id) };
		};
	}

	test('shows it to everyone in the system and nobody elsewhere', async () => {
		const join = await room();
		const [one, two, far] = [await join('one'), await join('two'), await join('far', 'sol')];
		one.say({ type: 'country', country: 'ca' });
		one.say({ type: 'flag' });
		const flag = { type: 'flag', id: 'one', country: 'ca' };
		assert.deepEqual(one.flags(), [flag]);
		assert.deepEqual(two.flags(), [flag]);
		assert.deepEqual(far.flags(), []);
	});
	test('nobody is told a country before its flag is raised', async () => {
		const join = await room();
		const [one, two] = [await join('one'), await join('two')];
		two.inbox().length = 0;
		one.say({ type: 'country', country: 'mx' });
		one.fly({ x: 5 });
		two.say({ type: 'who' });
		assert.ok(two.inbox().some(({ type }) => type === 'online'));
		assert.ok(!JSON.stringify(two.inbox()).includes('"mx"'));
	});
	test('needs a country, a ship in flight and a pause since the last one', async () => {
		const join = await room();
		const one = await join('one');
		one.say({ type: 'flag' });
		one.say({ type: 'country', country: 'nowhere' });
		one.say({ type: 'flag' });
		assert.equal(one.flags().length, 0);
		one.say({ type: 'country', country: 'gb' });
		one.fly({ landed: NEW_PILOT.landed });
		one.say({ type: 'flag' });
		assert.equal(one.flags().length, 0);
		one.fly();
		one.say({ type: 'flag' });
		one.say({ type: 'flag' });
		assert.equal(one.flags().length, 1);
	});
	test('it can be taken off again', async () => {
		const one = await (await room())('one');
		one.say({ type: 'country', country: 'us' });
		one.say({ type: 'country', country: null });
		one.say({ type: 'flag' });
		assert.equal(one.flags().length, 0);
	});
	test('it swings up past upright, stays up and drops flat', () => {
		assert.equal(liftOf(0), 0);
		assert.ok(liftOf(FLAG.rises * 0.8) > 1);
		assert.equal(liftOf(FLAG.rises + FLAG.flies / 2), 1);
		assert.ok(liftOf(FLAG_SECONDS - 0.1) < 1);
		assert.equal(liftOf(FLAG_SECONDS), 0);
	});
	test('every ship has a place for it on its hull', () => {
		for (const ship of Object.values(SHIPS)) {
			const { id, model, look } = ship;
			const at = cockpitOf(ship, model.build(look.details), look.colors);
			assert.ok(at.every(Number.isFinite), id);
			assert.ok(Math.abs(at[0]) <= 1 && Math.abs(at[1]) <= 1.1, `${id} ${at}`);
		}
	});
});
