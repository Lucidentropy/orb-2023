import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, database, server, ship, storage } from './game.mjs';

const { CONFETTI_GAP, COSMETIC_IDS, COSMETICS, MERCHANT, readCosmetics, withWorn } =
	await data('cosmetics');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
const { ROAMERS, roamerAt, roamerStops } = await data('roamers');
const { newsAt, tonguesAt, turnAt } = await data('barLife');
const { SYSTEMS } = await data('systems/index');
const { orbitalVelocity } = await server('orbitalVelocity');
const { changeWorld } = await server('ovWorldAdmin');
const { dropChange } = await server('ovWorld');

const HOUR = 3600_000;
const merchant = ROAMERS.find(({ pilot }) => pilot.id === MERCHANT);
const pilot = (name) => ({ id: name, name, connected: true, guest: false, rights: [] });

async function meeting(t, cosmetics = {}, credits = 100_000_000) {
	database.reset();
	storage.reset();
	let now = Date.now();
	t.mock.method(Date, 'now', () => now);
	const send = (system) => changeWorld({ do: 'roamer', id: MERCHANT, system }, null);
	await send('home');
	t.after(async () => {
		await dropChange('roamer', MERCHANT);
		database.reset();
	});
	const names = ['ann', 'bob'];
	const sent = new Map(names.map((name) => [name, []]));
	const room = orbitalVelocity.createRoom({
		players: new Map(names.map((name) => [name, pilot(name)])),
		send: (to, message) => sent.get(to).push(structuredClone(message)),
		sendAll: (all, message) => all.forEach((to) => sent.get(to).push(structuredClone(message)))
	});
	t.after(() => room.dispose());
	for (const name of names) {
		const save = { ...structuredClone(NEW_PILOT), introduced: true, system: 'home', landed: null };
		storage.pilots.set(name, { ...save, credits, cosmetics });
		room.join(pilot(name));
	}
	await setImmediate();
	const fly = (name, changes = {}) =>
		room.message(pilot(name), { type: 'ship', system: 'home', ...ship(changes) });
	const run = (seconds) => {
		for (let i = 0; i < seconds * 20; i++) {
			now += 50;
			room.tick();
		}
	};
	for (const name of names) fly(name);
	run(2);
	return {
		send,
		run,
		fly,
		say: (name, changes) => room.message(pilot(name), changes),
		all: (name, type) => sent.get(name).filter((message) => message.type === type),
		saved(name) {
			room.leave(pilot(name));
			return readPilotSave(storage.pilots.get(name));
		}
	};
}

describe('The travelling merchant', () => {
	test('is always somewhere, and jumps far beyond the systems next to him', () => {
		const start = Date.UTC(2026, 0, 2);
		const seen = new Set();
		let linked = 0;
		let jumps = 0;
		for (let at = start; at < start + 5 * 24 * HOUR; at += HOUR) {
			assert.ok(roamerAt(merchant, at));
			const stops = roamerStops(merchant, at);
			for (const [i, { system }] of stops.entries()) {
				seen.add(system.id);
				if (!i) continue;
				jumps++;
				if (stops[i - 1].system.links.includes(system.id)) linked++;
			}
		}
		assert.ok(seen.size > SYSTEMS.length / 3, `${seen.size} systems`);
		assert.ok(linked < jumps / 5, `${linked} of ${jumps} to a neighbor`);
	});

	test('is never what people in bars talk about', () => {
		const turn = turnAt(Date.UTC(2026, 0, 2));
		for (const system of SYSTEMS)
			for (const port of system.objects.filter(({ landable }) => landable))
				for (const { text } of newsAt(system, port, turn, tonguesAt(port, turn)))
					assert.doesNotMatch(text, /Barnaby/);
	});

	test('sells each thing once, and only to those who can pay', async (t) => {
		const { say, all, saved } = await meeting(t, {}, 13_000_000);
		say('ann', { type: 'cosmetic', buy: 'rainbow-exhaust' });
		say('ann', { type: 'cosmetic', buy: 'rainbow-exhaust' });
		say('ann', { type: 'cosmetic', buy: 'gold-plating' });
		say('ann', { type: 'cosmetic', buy: 'the-moon' });
		assert.equal(all('ann', 'refused').length, 1);
		const { credits, cosmetics } = saved('ann');
		assert.equal(credits, 1_000_000);
		assert.deepEqual(cosmetics, { owned: ['rainbow-exhaust'], worn: ['rainbow-exhaust'] });
	});

	test('sells nothing to pilots who are landed, or once he’s gone', async (t) => {
		const { say, all, fly, send, run, saved } = await meeting(t);
		fly('bob', { landed: 'orb-station' });
		say('bob', { type: 'cosmetic', buy: 'plain-rock' });
		await send(null);
		run(90);
		say('ann', { type: 'cosmetic', buy: 'plain-rock' });
		for (const name of ['ann', 'bob']) {
			assert.equal(all(name, 'refused').length, 1);
			assert.deepEqual(saved(name).cosmetics.owned, []);
		}
	});

	test('other pilots see what someone has on, and the confetti of those with a cannon', async (t) => {
		const owned = ['party-exhaust', 'pink-lacquer', 'confetti-cannon'];
		const { say, all, run } = await meeting(t, { owned, worn: ['pink-lacquer'] });
		const worn = () => all('bob', 'ships').findLast((message) => message.worn)?.worn.ann;
		say('ann', { type: 'cosmetic', wear: 'party-exhaust', on: true });
		run(1);
		const ann = JSON.stringify(all('bob', 'ships'));
		assert.match(ann, /party-exhaust/, String(worn()));
		say('ann', { type: 'confetti' });
		say('ann', { type: 'confetti' });
		assert.deepEqual(all('bob', 'confetti'), [{ type: 'confetti', id: 'ann' }]);
		run(CONFETTI_GAP / 1000 + 1);
		say('ann', { type: 'confetti' });
		assert.equal(all('bob', 'confetti').length, 2);
	});

	test('nobody else is told about a viewscreen', async (t) => {
		const { say, all, run, saved } = await meeting(t, { owned: ['pink-lacquer'] });
		say('ann', { type: 'cosmetic', wear: 'pink-lacquer', on: true });
		say('ann', { type: 'cosmetic', buy: 'vintage-viewscreen' });
		run(1);
		const seen = JSON.stringify(all('bob', 'ships'));
		assert.match(seen, /pink-lacquer/);
		assert.doesNotMatch(seen, /vintage-viewscreen/);
		assert.deepEqual(saved('ann').cosmetics.worn, ['pink-lacquer', 'vintage-viewscreen']);
	});

	test('pilots in the real game can’t give themselves anything', async (t) => {
		const { say, saved } = await meeting(t);
		const cosmetics = { owned: ['plain-rock'], worn: [] };
		say('ann', { type: 'pilot', do: 'pilot', cosmetics, pilot: { cosmetics } });
		say('ann', { type: 'sandbox', do: 'pilot', cosmetics });
		say('ann', { type: 'cosmetic', wear: 'gold-plating', on: true });
		assert.deepEqual(saved('ann').cosmetics, { owned: [], worn: [] });
	});

	test('confetti takes a cannon', async (t) => {
		const { say, all } = await meeting(t);
		say('ann', { type: 'confetti' });
		assert.equal(all('bob', 'confetti').length, 0);
	});
});

describe('What the merchant sells', () => {
	test('only one exhaust and one paint job are on at a time', () => {
		const worn = ['rainbow-exhaust', 'gold-plating'];
		assert.deepEqual(withWorn(worn, 'party-exhaust', true), ['gold-plating', 'party-exhaust']);
		assert.deepEqual(withWorn(worn, 'gold-plating', false), ['rainbow-exhaust']);
	});

	test('saves keep what’s real and owned, and old saves have nothing', () => {
		assert.deepEqual(readCosmetics(undefined), { owned: [], worn: [] });
		assert.deepEqual(
			readCosmetics({
				owned: ['plain-rock', 'plain-rock', 'nonsense', 'gold-exhaust', 'party-exhaust'],
				worn: ['plain-rock', 'gold-plating', 'gold-exhaust', 'party-exhaust']
			}),
			{ owned: ['plain-rock', 'gold-exhaust', 'party-exhaust'], worn: ['party-exhaust'] }
		);
		for (const id of COSMETIC_IDS) assert.ok(COSMETICS[id].price >= 500_000, id);
	});
});
