import assert from 'node:assert/strict';
import { once } from 'node:events';
import http from 'node:http';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { WebSocket } from 'ws';
import { api, data, database, env, page, render, server, ship, storage } from './game.mjs';

const { newPilot, NEW_PILOT, readPilotSave, startingShipOf } = await data('pilotSave');
const { orbitalVelocity } = await server('orbitalVelocity');
const { listPilotCopies, restorePilot } = await server('../admin/pilotCopies');
const { LONGEST_COPY, openPilot, sealPilot } = await server('sealedCopies');
const { copiesFor, storeCopy } = await page('savedCopies.ts');
const { default: SavedCopies } = await page('SavedCopies.svelte');
const { POST: sendIn } = await api('pilot-copy');

const ID = '7d3f3f0e-5a0c-4a52-9a53-0d5f0c8f2b11';
const letter = (read) => ({ id: 'welcome', day: 1, read });
const start = { ...NEW_PILOT, day: 2, introduced: true, landed: null, mail: [letter(false)] };

/** A game server of its own, which shares only the database with any others. */
function open(player = {}) {
	const pilot = { id: ID, name: 'Pilot', guest: false, rights: [], connected: true, ...player };
	const sent = [];
	const dropped = [];
	const room = orbitalVelocity.createRoom({
		players: new Map([[ID, pilot]]),
		send: (_, one) => sent.push(one),
		sendAll() {},
		replaced(id) {
			dropped.push(id);
			room.leave(pilot);
		}
	});
	const settle = async () => {
		for (let i = 0; i < 3; i++) await setImmediate();
	};
	return {
		sent,
		dropped,
		settle,
		join: () => (room.join(pilot), settle()),
		leave: () => (room.leave(pilot), settle()),
		reconnect: () => (room.connection(pilot), settle()),
		tick: () => (room.tick(0), settle()),
		tell: (message) => (room.message(pilot, message), settle()),
		land: (landed) =>
			room.message(pilot, { type: 'ship', system: 'home', ...ship({ landed }) }) ?? settle(),
		saving: () => sent.filter(({ type }) => type === 'saving').map(({ saving }) => saving),
		ready: () => sent.findLast(({ type }) => type === 'ready')?.saves
	};
}
const saved = () => readPilotSave(storage.pilots.get(ID));

describe('Gold stamps', () => {
	test('are kept, and a pilot from before has none for where they’ve been', () => {
		const { goldStamps, ...old } = { ...start, visited: ['home'] };
		assert.deepEqual(readPilotSave(start).goldStamps, goldStamps);
		assert.deepEqual(readPilotSave(old).goldStamps, {});
		assert.ok(Object.keys(readPilotSave(old).stamps).length);
		const odd = { 'star:nova': 7.5, 'star:cheese': 1, 'star:red': 'x', 'star:blue': -1 };
		assert.deepEqual(readPilotSave({ ...old, goldStamps: odd }).goldStamps, { 'star:nova': 7 });
	});
});

describe('A pilot opened on two servers', () => {
	test('is only saved by the newest one, so a letter that was read stays read', async (t) => {
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		storage.reset();
		storage.pilots.set(ID, start);
		const [older, newer] = [open(), open()];
		await older.join();
		await older.land(null);
		await newer.join();
		await newer.land('orb-station');
		await newer.tell({ type: 'mail', read: 'welcome' });
		now += 2000;
		await newer.tick();
		assert.deepEqual(saved().mail, [letter(true)]);

		const { length } = storage.writes;
		now += 61_000;
		await older.tick();
		assert.deepEqual(older.dropped, [ID]);
		assert.equal(storage.writes.length, length);
		await older.tick();
		assert.deepEqual(older.dropped, [ID]);
		assert.deepEqual(saved().mail, [letter(true)]);

		await newer.tick();
		await newer.leave();
		assert.deepEqual(newer.dropped, []);
		assert.equal(storage.writes.length, length + 1);
	});
	test('isn’t saved by the older one as they leave it, or said to be ready there', async () => {
		storage.reset();
		storage.pilots.set(ID, start);
		const [leaving, checking] = [open(), open()];
		await leaving.join();
		await leaving.land('orb-station');
		await checking.join();
		const { length } = storage.writes;
		await leaving.leave();
		assert.equal(storage.writes.length, length);
		assert.deepEqual(leaving.dropped, []);

		await open().join();
		await checking.tell({ type: 'check' });
		assert.equal(checking.ready(), undefined);
		assert.deepEqual(checking.dropped, [ID]);
	});
	test('is noticed when a server that knows nothing of claims saves over it', async (t) => {
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		storage.reset();
		storage.pilots.set(ID, start);
		const one = open();
		await one.join();
		await one.land(null);
		storage.pilots.set(ID, { ...start, credits: 5 });
		now += 61_000;
		await one.tick();
		assert.deepEqual(one.dropped, [ID]);
		assert.equal(saved().credits, 5);
	});
	test('keeps everything when the first server closes before the next one opens', async () => {
		storage.reset();
		storage.pilots.set(ID, start);
		const [before, after] = [open(), open()];
		await before.join();
		await before.land('orb-station');
		await before.tell({ type: 'mail', read: 'welcome' });
		await before.leave();
		await after.join();
		assert.deepEqual(after.sent.findLast(({ type }) => type === 'pilot').mail, [letter(true)]);
	});
});

describe('Earlier copies of a pilot', () => {
	test('are looked for as a pilot is opened and every ten minutes of play', async (t) => {
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		storage.reset();
		storage.pilots.set(ID, start);
		const one = open();
		await one.join();
		assert.equal(storage.copies.length, 1);
		await one.land(null);
		for (let minute = 1; minute <= 11; minute++) {
			now += 60_000;
			await one.tick();
		}
		assert.equal(storage.copies.length, 2);
		assert.equal(storage.copies[0].save.record.minutesPlayed, undefined);
		assert.ok(storage.copies[1].save.record.minutesPlayed >= 9);
	});
	test('don’t get in the way of saving when they can’t be kept', async (t) => {
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		const log = t.mock.method(console, 'error', () => {});
		storage.reset();
		storage.copiesDown = true;
		storage.pilots.set(ID, start);
		const one = open();
		await one.join();
		await one.land('orb-station');
		await one.tell({ type: 'mail', read: 'welcome' });
		now += 2000;
		await one.tick();
		assert.equal(log.mock.callCount(), 1);
		assert.deepEqual(saved().mail, [letter(true)]);
		assert.deepEqual(one.dropped, []);
	});
	test('can be put back while the pilot is in the game, and so can what that replaced', async (t) => {
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		storage.reset();
		storage.pilots.set(ID, { ...start, credits: 111 });
		const one = open();
		await one.join();
		storage.pilots.set(ID, { ...storage.pilots.get(ID), credits: 222 });
		const [first] = await listPilotCopies(ID);
		assert.equal(first.credits, 111);
		assert.equal(first.ship, 'Shuttlecraft');
		assert.ok(await restorePilot(ID, first.id));
		assert.equal(saved().credits, 111);

		await one.land('orb-station');
		await one.tell({ type: 'mail', read: 'welcome' });
		now += 2000;
		await one.tick();
		assert.deepEqual(one.dropped, [ID]);
		assert.deepEqual(saved().mail, [letter(false)]);

		const [before] = await listPilotCopies(ID);
		assert.ok(before.replaced);
		await restorePilot(ID, before.id);
		assert.equal(saved().credits, 222);
		assert.equal(await restorePilot(ID, '999'), null);
		assert.equal(await restorePilot(ID, 'x'), null);
	});
});

describe('Saving a pilot', () => {
	test('is tried again after the database fails, without dropping the pilot', async (t) => {
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		t.mock.method(console, 'error', () => {});
		storage.reset();
		storage.pilots.set(ID, start);
		const one = open();
		await one.join();
		await one.land('orb-station');
		await one.tell({ type: 'mail', read: 'welcome' });
		storage.down = true;
		now += 2000;
		await one.tick();
		assert.deepEqual(saved().mail, [letter(false)]);
		await one.tell({ type: 'check' });
		assert.equal(one.ready(), false);
		storage.down = false;
		now += 2000;
		await one.tick();
		assert.deepEqual(saved().mail, [letter(true)]);
		assert.deepEqual(one.dropped, []);
	});
	test('tells a pilot in flight once it has failed for a while, and when it works again', async (t) => {
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		t.mock.method(console, 'error', () => {});
		storage.reset();
		storage.pilots.set(ID, start);
		const one = open();
		const after = async (ms) => {
			now += ms;
			await one.tick();
		};
		await one.join();
		await one.land(null);
		await after(2000);
		storage.down = true;
		await after(61_000);
		await after(3000);
		assert.deepEqual(one.saving(), []);
		await after(3000);
		await after(3000);
		assert.deepEqual(one.saving(), ['stuck']);
		await one.reconnect();
		await after(2000);
		assert.deepEqual(one.saving(), ['stuck', 'stuck']);
		storage.down = false;
		await after(2000);
		await after(2000);
		assert.deepEqual(one.saving(), ['stuck', 'stuck', 'works']);
		assert.equal(saved().record.minutesPlayed, 1);
	});
	test('tells a pilot who couldn’t be read, but not guests or trials', async (t) => {
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		t.mock.method(console, 'error', () => {});
		storage.reset();
		storage.pilots.set(ID, start);
		storage.down = true;
		const [member, guest, trial] = [open(), open({ guest: true }), open({ rights: ['admin'] })];
		for (const one of [member, guest, trial]) await one.join();
		await trial.tell({ type: 'trial' });
		now += 6000;
		for (const one of [member, guest, trial]) await one.tick();
		assert.deepEqual(member.saving(), ['unread']);
		assert.deepEqual(guest.saving(), []);
		assert.deepEqual(trial.saving(), []);
		storage.down = false;
		await member.leave();
		assert.deepEqual(storage.pilots.get(ID), start);
	});
	test('works for a new pilot, and for one who reconnects to the same server', async () => {
		storage.reset();
		storage.pilots.set(ID, null);
		const one = open();
		await one.join();
		assert.equal(storage.writes.length, 1);
		assert.deepEqual(saved(), newPilot(startingShipOf(ID)));
		await one.tell({ type: 'check' });
		assert.equal(one.ready(), true);
		await one.reconnect();
		await one.land('orb-station');
		await one.leave();
		assert.equal(storage.writes.length, 2);
		assert.deepEqual(one.dropped, []);
	});
	test('leaves guests and trials out, and never sends the claim to the game', async () => {
		storage.reset();
		storage.pilots.set(ID, start);
		const [guest, trial] = [open({ guest: true }), open({ rights: ['admin'] })];
		for (const one of [guest, trial]) {
			await one.join();
			if (one === trial) {
				await one.tell({ type: 'trial', ship: 'clinker' });
				assert.equal(one.sent.findLast(({ type }) => type === 'log').entries[0].ship, 'clinker');
			}
			await one.land('orb-station');
			await one.tell({ type: 'check' });
			assert.equal(one.ready(), true);
			await one.leave();
			assert.deepEqual(one.dropped, []);
			assert.ok(!JSON.stringify(one.sent).includes('"claim"'));
		}
		assert.deepEqual(storage.writes, []);
		assert.ok(!('claim' in saved()));
	});
	test('tells the browser it was opened somewhere else, in a way that it won’t reconnect', async (t) => {
		const { handleGameUpgrade } = await server('hub');
		const { mintGameToken } = await server('../auth/gameTokens');
		storage.reset();
		storage.pilots.set(ID, start);
		const site = http.createServer();
		site.on('upgrade', handleGameUpgrade);
		site.listen(0, '127.0.0.1');
		await once(site, 'listening');
		const ws = new WebSocket(`ws://127.0.0.1:${site.address().port}/ws/games/orbital-velocity`);
		t.after(() => {
			ws.terminate();
			site.close();
		});
		await once(ws, 'open');
		const claims = { sub: ID, game: 'orbital-velocity', name: 'Pilot', guest: false, rights: [] };
		ws.send(JSON.stringify({ type: 'auth', token: mintGameToken(claims).token }));
		const check = () => ws.send(JSON.stringify({ type: 'game', data: { type: 'check' } }));
		const ready = new Promise((resolve) =>
			ws.on('message', (raw) => {
				const { type, data } = JSON.parse(raw);
				if (type === 'game' && data.type === 'ready') resolve(data.saves);
			})
		);
		check();
		assert.equal(await ready, true);
		await open().join();
		check();
		const [code, reason] = await once(ws, 'close');
		assert.equal(code, 4002);
		assert.equal(reason.toString(), 'Opened somewhere else.');
	});
});

describe('Copies of a pilot in the browser', () => {
	const KEY = 'a key for tests that is long enough';
	const OTHER = '11111111-2222-4333-8444-555555555555';
	const withKey = (t, key = KEY) => {
		env.OV_COPY_KEY = key;
		t.after(() => delete env.OV_COPY_KEY);
	};
	const send = async (copy, { user = { id: ID }, body = JSON.stringify({ copy }) } = {}) => {
		const account = user && {
			displayName: 'Pilot',
			role: 'member',
			flags: { OV_ACCESS: true },
			...user
		};
		const url = new URL('https://example.invalid/api/orbital-velocity/pilot-copy');
		const request = new Request(url, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body
		});
		const answer = await sendIn({
			url,
			request,
			locals: { user: account },
			getClientAddress: () => '203.0.113.9',
			fetch: async () => new Response('', { status: 404 })
		});
		return answer.status;
	};

	test('are given to a landed pilot, at most every ten minutes, and never without a key', async (t) => {
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		const given = async (minutes, player) => {
			storage.reset();
			storage.pilots.set(ID, start);
			const one = open(player);
			await one.join();
			await one.land(null);
			now += 2000;
			await one.tick();
			const inFlight = one.sent.filter(({ type }) => type === 'copy').length;
			await one.land('orb-station');
			for (let minute = 0; minute < minutes; minute++) {
				now += 60_000;
				await one.tick();
			}
			await one.leave();
			assert.equal(inFlight, 0);
			return one.sent.filter(({ type }) => type === 'copy');
		};
		assert.equal((await given(3)).length, 0);
		withKey(t, 'too short');
		assert.equal((await given(3)).length, 0);
		withKey(t);
		const copies = await given(12);
		assert.equal(copies.length, 2);
		assert.equal((await given(3, { guest: true })).length, 0);
		const { account, name, at, save } = openPilot(copies[0].copy);
		assert.deepEqual([account, name, at], [ID, 'Pilot', copies[0].at]);
		assert.equal(save.landed, 'orb-station');
		assert.ok(!('claim' in save));
	});
	test('can’t be read, changed or opened with another key', (t) => {
		withKey(t);
		const copy = sealPilot(ID, 'Pilot', start, 5);
		assert.ok(copy.length < LONGEST_COPY);
		assert.ok(!Buffer.from(copy.split('.')[1], 'base64url').includes('credits'));
		assert.deepEqual(openPilot(copy).save, readPilotSave(start));
		for (const at of [6, 24, 60, copy.length - 3]) {
			const changed = copy.slice(0, at) + (copy[at] === 'A' ? 'B' : 'A') + copy.slice(at + 1);
			assert.equal(openPilot(changed), null);
		}
		for (const nonsense of [
			'',
			'ov1',
			'ov1.',
			'ov1.AAAA',
			`${copy}.x`,
			copy.slice(4),
			copy.slice(0, 80)
		])
			assert.equal(openPilot(nonsense), null);
		env.OV_COPY_KEY = KEY + '!';
		assert.equal(openPilot(copy), null);
	});
	test('change nothing when sent in, and can then be restored by an admin', async (t) => {
		withKey(t);
		storage.reset();
		database.reset();
		storage.pilots.set(ID, { ...start, credits: 5 });
		const at = Date.now() - 86_400_000;
		assert.equal(await send(sealPilot(ID, 'Pilot', { ...start, credits: 900 }, at)), 200);
		assert.equal(saved().credits, 5);
		const [copy] = await listPilotCopies(ID);
		assert.deepEqual([copy.credits, copy.createdAt], [900, new Date(at).toISOString()]);
		assert.ok(copy.sentAt);
		assert.equal(copy.sentFrom, null);
		await restorePilot(ID, copy.id);
		assert.equal(saved().credits, 900);
		assert.equal((await listPilotCopies(ID))[0].credits, 5);
	});
	test('from another account are only taken once that one is gone', async (t) => {
		withKey(t);
		storage.reset();
		database.reset();
		const copy = sealPilot(OTHER, 'Old name', start, 5);
		const user = { id: '22222222-2222-4333-8444-555555555555' };
		database.rows.users = [{ id: OTHER }];
		assert.equal(await send(copy, { user }), 400);
		assert.equal(storage.copies.length, 0);
		database.rows.users = [];
		assert.equal(await send(copy, { user }), 200);
		assert.equal((await listPilotCopies(user.id))[0].sentFrom, 'Old name');
		database.reset();
	});
	test('are refused when they’re damaged, too big, too many, or from nobody', async (t) => {
		const user = { id: '33333333-2222-4333-8444-555555555555' };
		assert.equal(await send('ov1.AAAA', { user }), 404);
		withKey(t);
		storage.reset();
		assert.equal(await send('ov1.AAAA', { user: null }), 404);
		assert.equal(await send('ov1.AAAA', { user: { ...user, anonymous: true } }), 401);
		assert.equal(await send('x'.repeat(LONGEST_COPY + 1), { user }), 400);
		for (const copy of ['ov1.AAAA', 7, null]) assert.equal(await send(copy, { user }), 400);
		assert.equal(await send('ov1.AAAA', { user }), 400);
		assert.equal(await send('ov1.AAAA', { user }), 429);
		assert.equal(storage.copies.length, 0);
	});
	test('are kept for the last days played, apart for each account, and a full browser is fine', (t) => {
		const kept = new Map();
		globalThis.localStorage = {
			getItem: (key) => kept.get(key) ?? null,
			setItem: (key, value) => void kept.set(key, value)
		};
		t.after(() => delete globalThis.localStorage);
		const day = (n, hour) => new Date(2026, 11, n, hour).getTime();
		const store = (id, at) => storeCopy(id, `Name of ${id}`, { at, copy: `${id} ${at}` });
		for (const at of [day(1, 9), day(2, 9), day(3, 9), day(4, 9), day(4, 20)]) store('one', at);
		store('two', day(4, 12));
		const listed = (id) => copiesFor(id).map(({ at, name }) => [at, name]);
		const own = [day(4, 20), day(3, 9), day(2, 9)];
		assert.deepEqual(listed('one'), [...own.map((at) => [at, null]), [day(4, 12), 'Name of two']]);
		assert.deepEqual(listed('two'), [[day(4, 12), null], ...own.map((at) => [at, 'Name of one'])]);
		const { body } = render(SavedCopies, { props: { account: 'two' } });
		assert.equal(body.match(/Send in\s*</g).length, 4);
		assert.match(body, /From Name of one/);

		globalThis.localStorage.setItem = () => {
			throw new Error('QuotaExceededError');
		};
		store('one', day(5, 9));
		assert.equal(copiesFor('one')[0].at, day(4, 20));
		for (const broken of [
			'{',
			'[]',
			'null',
			'7',
			'{"one":{"copies":[null,{"at":1}]}}',
			'{"one":null}'
		]) {
			kept.set('orbital-velocity:copies', broken);
			assert.deepEqual(copiesFor('one'), []);
		}
		globalThis.localStorage.getItem = () => {
			throw new Error('SecurityError');
		};
		assert.deepEqual(copiesFor('one'), []);
	});
});
