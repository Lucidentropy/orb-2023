import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readdir } from 'node:fs/promises';
import http from 'node:http';
import { connect } from 'node:net';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { api, data, database, server, ship as flying, storage } from './game.mjs';

const { attachGameHubOnListen } = await server('hub');
const { Markets } = await server('ovMarkets');
const { orbitalVelocity } = await server('orbitalVelocity');
const { readIssueReport } = await data('issueReports');
const { checkedPrices, marketOf } = await data('goods');
const { canCarry, hardpointsOf, OUTFITS, readFit, salvageFit, spaceOf, spaceUsed } =
	await data('outfits');
const { NEW_PILOT, newShip, readPilot, readPilotSave } = await data('pilotSave');
const { MOST_SPARES, storedAt } = await data('spares');
const { SHIPS } = await data('ships');
const { SYSTEMS } = await data('systems/index');

describe('Game connections', () => {
	test('a malformed upgrade request is closed and the server stays up', async (t) => {
		attachGameHubOnListen();
		const site = http.createServer((_, res) => res.end('up'));
		t.after(() => site.close());
		site.listen(0, '127.0.0.1');
		await once(site, 'listening');
		const { port } = site.address();
		for (const address of ['//', 'http://', '/\\', '//[', '/ws/games/%', '/ws/games/none']) {
			const socket = connect(port, '127.0.0.1');
			socket.on('error', () => {});
			socket.resume();
			socket.write(
				`GET ${address} HTTP/1.1\r\nHost: x\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n`
			);
			await once(socket, 'close');
		}
		const answer = await fetch(`http://127.0.0.1:${port}/`, { headers: { connection: 'close' } });
		assert.equal(await answer.text(), 'up');
	});
});

describe('The editors’ addresses', () => {
	/** Asks one of the game's addresses for something as a visitor to the live site. */
	const ask = async (name, method, role) => {
		const url = new URL(`https://example.invalid/api/orbital-velocity/${name}`);
		const { [method]: answer } = await api(name);
		return answer({
			url,
			request: new Request(url, {
				method,
				headers: { 'content-type': 'application/json' },
				...(method === 'GET' ? {} : { body: '{}' })
			}),
			locals: { user: role && { id: 'one', role, displayName: 'One', flags: {} } },
			getClientAddress: () => '127.0.0.1',
			fetch: async () => new Response('Missing', { status: 404 })
		});
	};

	test('the ones that change the game’s files don’t exist on the live site', async () => {
		const open = [
			'comments',
			'discord',
			'edits',
			'online',
			'options',
			'reports',
			'server-status',
			'stories',
			'users'
		];
		const names = (await readdir(new URL('../../src/routes/api/orbital-velocity', import.meta.url)))
			.filter((name) => !open.includes(name))
			.sort();
		assert.ok(names.includes('sandbox') && names.includes('ships'));
		for (const name of names)
			for (const method of Object.keys(await api(name))) {
				const { status } = await ask(name, method, 'owner');
				assert.equal(status, 404, `${method} ${name}`);
			}
	});
	test('a report is taken however much was going on in the fight', () => {
		const report = { kind: 'bug', severity: 'minor', happens: 'once', areas: [], summary: 'x' };
		const context = (count) => ({
			system: 'home',
			hostiles: Array(20).fill({ name: 'Zenith 2', mood: 'fighting', target: 'player' }),
			escorts: Array(count).fill({ name: 'Mara Voss', ship: 'corvette', target: 'Zenith 2' })
		});
		const read = (count) => readIssueReport({ ...report, context: context(count) }).context;
		assert.deepEqual(read(6), context(6));
		assert.deepEqual(read(5000), { system: 'home' });
	});
	test('only admins read and settle issue reports', async () => {
		for (const role of [undefined, 'member'])
			for (const method of ['GET', 'PATCH'])
				assert.equal((await ask('reports', method, role)).status, 404);
		assert.equal((await ask('reports', 'PATCH', 'owner')).status, 400);
	});
	test('only those who may create change the Codex', async () => {
		for (const role of [undefined, 'member'])
			for (const method of ['GET', 'PUT'])
				assert.equal((await ask('edits', method, role)).status, 404);
		assert.equal((await ask('edits', 'PUT', 'owner')).status, 400);
	});
	test('only the owner lists accounts', async () => {
		for (const role of [undefined, 'member', 'admin'])
			assert.equal((await ask('users', 'GET', role)).status, 404);
	});
	test('only admins see the server’s status and change the world', async () => {
		for (const role of [undefined, 'member'])
			for (const method of ['GET', 'POST'])
				assert.equal((await ask('server-status', method, role)).status, 404);
		assert.equal((await ask('server-status', 'POST', 'owner')).status, 400);
	});
});

describe('Saved market prices', () => {
	const port = SYSTEMS.flatMap(({ objects }) => objects).find(
		(object) => object.landable && Object.keys(marketOf(object)).length
	);
	const [good] = Object.keys(marketOf(port));
	const row = { port: port.id, good, pressure: 0.5, at: new Date() };

	test('stay as they are while the database can’t be read, and are read once it can', async (t) => {
		t.mock.method(console, 'error', () => {});
		t.after(() => database.reset());
		database.reset();
		database.rows.ov_markets = [row];
		database.down = true;
		const markets = new Markets();
		await setImmediate();
		assert.equal(markets.loaded, false);
		await markets.save();
		await markets.retry();
		assert.equal(markets.loaded, false);
		database.down = false;
		await markets.retry(Date.now() + 60_000);
		assert.equal(markets.loaded, true);
		assert.deepEqual(database.writes, []);
		const pressure = () => markets.pricesAt(port).find(({ id, good: g }) => (id ?? g) === good);
		assert.ok(pressure().pressure > 0.4);
		markets.trade(port, good, 1);
		await markets.save();
		assert.deepEqual(
			database.writes.map(({ table }) => table),
			['ov_markets']
		);
	});
});

describe('What the server says it can do', () => {
	const landed = (id) => ({
		type: 'ship',
		system: NEW_PILOT.system,
		...flying({ id, shipClass: NEW_PILOT.ship.shipClass, landed: NEW_PILOT.landed })
	});
	function open(t) {
		t.mock.method(console, 'error', () => {});
		t.after(() => {
			storage.reset();
			database.reset();
		});
		storage.reset();
		database.reset();
		const sent = [];
		const start = () =>
			orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
		const last = (type) => sent.findLast((one) => one.type === type);
		return { start, last };
	}
	const pilot = (guest = false) => ({ id: 'one', name: 'One', connected: true, guest, rights: [] });

	test('a pilot who can be saved is told so, and told when that stops', async (t) => {
		const { start, last } = open(t);
		const room = start();
		const player = pilot();
		room.join(player);
		room.message(player, { type: 'check' });
		await setImmediate();
		assert.equal(last('ready').saves, true);
		storage.down = true;
		room.message(player, { type: 'check' });
		await setImmediate();
		assert.equal(last('ready').saves, false);
	});
	test('a pilot who couldn’t be read isn’t ready, and a guest has nothing to save', async (t) => {
		const { start, last } = open(t);
		storage.down = true;
		for (const guest of [false, true]) {
			const room = start();
			const player = pilot(guest);
			room.join(player);
			room.message(player, { type: 'check' });
			await setImmediate();
			assert.equal(last('ready').saves, guest);
		}
	});
	test('a port has no prices until the market is read, and then they come by themselves', async (t) => {
		const { start, last } = open(t);
		database.down = true;
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		const room = start();
		const player = pilot();
		room.join(player);
		await setImmediate();
		room.message(player, landed('one'));
		assert.equal(last('port').prices, null);
		database.down = false;
		now += 60_000;
		room.tick(50);
		await setImmediate();
		assert.ok(checkedPrices(last('port').prices).length);
	});
	test('prices that make no sense count as none', () => {
		const fine = { good: 'food', level: 'low', pressure: 0, price: 80 };
		assert.deepEqual(checkedPrices([fine]), [fine]);
		for (const price of [null, NaN, 0, -5]) assert.equal(checkedPrices([{ ...fine, price }]), null);
		assert.equal(checkedPrices(null), null);
	});
});

describe('Equipment on a ship class that changes', () => {
	const id = 'corvette';
	/** A corvette with an outfit in every place it has, and its class then given less. */
	function changed(t, changes) {
		const ship = newShip(id);
		const hardpoints = hardpointsOf(id);
		const cheap = (mount) =>
			Object.values(OUTFITS)
				.filter((one) => one.mount === mount && canCarry(id, one))
				.sort((a, b) => a.mass - b.mass)[0].id;
		ship.mounts = hardpoints.map(({ mount }) => cheap(mount));
		for (const one of Object.values(OUTFITS)) {
			const more = { ...ship, outfits: [...ship.outfits, one.id] };
			if (!one.mount && readFit(id, more)) ship.outfits.push(one.id);
		}
		assert.ok(readFit(id, ship) && ship.outfits.length);
		const { specs } = SHIPS[id];
		t.after(() => (SHIPS[id].specs = specs));
		SHIPS[id].specs = { ...specs, ...changes(specs) };
		return ship;
	}
	const pieces = ({ mounts, outfits }) => [...mounts, ...outfits].filter(Boolean).sort();

	test('stays aboard where it fits, and the rest is left over', (t) => {
		const ship = changed(t, ({ guns, upgradeSpace }) => ({
			guns: guns - 1,
			upgradeSpace: Math.round(upgradeSpace / 2)
		}));
		assert.equal(readFit(id, ship), null);
		const { fit, left } = salvageFit(id, ship);
		assert.ok(spaceUsed(fit) <= spaceOf(id, fit));
		assert.ok(pieces(fit).length && left.length);
		assert.deepEqual([...pieces(fit), ...left.map(({ id }) => id)].sort(), pieces(ship));
	});
	test('weapons keep their edition wherever they go', (t) => {
		const ship = changed(t, ({ guns }) => ({ guns: guns - 1 }));
		ship.editions = ship.mounts.map((outfit) => (outfit ? 'tuned' : null));
		const { fit, left } = salvageFit(id, ship);
		const aboard = fit.mounts.flatMap((outfit, i) => (outfit ? [fit.editions?.[i]] : []));
		const loose = left.flatMap((one) => (OUTFITS[one.id].mount ? [one.edition] : []));
		assert.ok([...aboard, ...loose].every((edition) => edition === 'tuned'));
	});
	test('goes into storage for the ship flown and those in a hangar, and is paid back past that', (t) => {
		const ship = changed(t, ({ guns }) => ({ guns: guns - 1 }));
		const at = { system: NEW_PILOT.system, port: NEW_PILOT.landed };
		const saved = { ...NEW_PILOT, ship, hangar: [{ id: 'ship-1', ship, ...at }] };
		const { save, removed } = readPilot(saved);
		assert.ok(removed.length >= 2);
		assert.equal(save.credits, NEW_PILOT.credits);
		const all = [...pieces(save.ship), ...pieces(save.hangar[0].ship), ...removed.map((s) => s.id)];
		assert.deepEqual(all.sort(), [...pieces(ship), ...pieces(ship)].sort());
		assert.deepEqual(storedAt(save.storage, at.port), removed);
		assert.deepEqual(readPilotSave(structuredClone(save)), save);
		const full = Array.from({ length: MOST_SPARES }, () => ({ id: 'laser' }));
		const paid = readPilotSave({ ...saved, storage: [{ ...at, spares: full }] });
		const worth = removed.reduce((sum, spare) => sum + OUTFITS[spare.id].price, 0);
		assert.equal(paid.credits, NEW_PILOT.credits + worth);
		assert.equal(storedAt(paid.storage, at.port).length, MOST_SPARES);
	});
	test('a ship that was replaced by another becomes that one, wherever it is', () => {
		const old = { ...newShip('chandler'), shipClass: 'bailiff', name: 'Old Faithful' };
		const at = { system: NEW_PILOT.system, port: NEW_PILOT.landed };
		const { save, removed } = readPilot({
			...NEW_PILOT,
			ship: old,
			hangar: [{ id: 'ship-1', ship: old, ...at }]
		});
		for (const ship of [save.ship, save.hangar[0].ship]) {
			assert.equal(ship.shipClass, 'chandler');
			assert.equal(ship.name, 'Old Faithful');
			assert.deepEqual(pieces(ship), pieces(old));
		}
		assert.deepEqual(removed, []);
	});
	test('is saved and told to the pilot once', async (t) => {
		const ship = changed(t, ({ guns }) => ({ guns: guns - 1 }));
		const pilot = { id: 'one', name: 'One', connected: true, guest: false, rights: [] };
		storage.reset();
		storage.pilots.set(pilot.id, { ...structuredClone(NEW_PILOT), introduced: true, ship });
		const visit = async () => {
			const sent = [];
			const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
			room.join(pilot);
			await setImmediate();
			room.leave(pilot);
			await setImmediate();
			return sent.flatMap(({ type, asides = [] }) => (type === 'missions' ? asides : []));
		};
		const [note, ...others] = await visit();
		assert.match(note, /no longer fits/);
		assert.deepEqual(others, []);
		assert.deepEqual(await visit(), []);
	});
});
