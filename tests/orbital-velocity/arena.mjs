import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, database, server, ship, storage } from './game.mjs';

const { ARENA, ARENA_SHIPS, isArenaShip, pointsFor, waveAt, waveSquad, withBout } =
	await data('arena');
const { SHIPS, strengthOf } = await data('ships');
const { fitRandom, npcFit } = await data('loadouts');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { orbitalVelocity } = await server('orbitalVelocity');

const pilot = {
	...NEW_PILOT,
	introduced: true,
	credits: 5000,
	ship: { ...newShip('light-freighter'), name: 'Mine' },
	cargo: { food: 4 }
};

describe('Arena rules', () => {
	test('waves are the same every time, get harder up to the last, and go on after it', () => {
		const strength = (wave) => waveAt(wave).reduce((sum, id) => sum + strengthOf(id), 0);
		for (let wave = 1; wave <= 40; wave++) {
			const ships = waveAt(wave);
			assert.ok(ships.length && ships.length <= 5);
			assert.ok(ships.every((id) => SHIPS[id]));
			assert.deepEqual(waveAt(wave), ships);
			const { leader, wings } = waveSquad(wave);
			assert.deepEqual([leader.ship, ...wings.map(({ ship }) => ship)], ships);
			for (const { ship, kit } of [leader, ...wings]) {
				const [one, other] = ['a-1', 'b-2'].map((id) =>
					npcFit(ship, fitRandom(id), 'pirates', kit)
				);
				assert.deepEqual(one, other);
				assert.ok(one.mounts.some(Boolean));
			}
		}
		for (let wave = 2; wave <= 15; wave++) assert.ok(strength(wave) >= strength(wave - 1));
		assert.deepEqual(waveAt(18), waveAt(15));
		for (let wave = 1; wave <= 5; wave++)
			assert.ok(waveAt(wave).every((id) => SHIPS[id].stats.maxSpeed <= 500));
	});
	test('a quick wave is worth up to twice as much', () => {
		const slow = pointsFor(1, ARENA.fast * 2);
		assert.ok(slow > 0);
		assert.equal(pointsFor(1, 0), slow * 2);
		assert.equal(pointsFor(1, ARENA.fast), slow);
	});
	test('only its own ships are lent, and the best bout is kept', () => {
		for (const { shipClass } of ARENA_SHIPS) assert.ok(isArenaShip(shipClass));
		assert.ok(!isArenaShip('dreadnought'));
		const record = withBout({ jumps: 2, arenaScore: 50, arenaWave: 4 }, { wave: 3, score: 90 });
		assert.deepEqual(record, { jumps: 2, arenaScore: 90, arenaWave: 4 });
		assert.deepEqual(withBout({}, { wave: 0, score: 0 }), {});
	});
});

describe('Arena on the server', () => {
	async function play(save, guest = false) {
		const player = { id: 'gladiator', name: 'Pilot', guest, rights: [], connected: true };
		if (save) storage.pilots.set(player.id, save);
		const sent = [];
		const room = orbitalVelocity.createRoom({
			players: new Map([[player.id, player]]),
			send: (_, one) => sent.push(one),
			sendAll() {}
		});
		room.join(player);
		await setImmediate();
		const last = (type, key) => sent.findLast((one) => one.type === type && (!key || key in one));
		const say = async (message) => {
			room.message(player, message);
			await setImmediate();
			await setImmediate();
		};
		await say({ type: 'ship', system: 'home', ...ship({ landed: 'orb-station' }) });
		return {
			last,
			say,
			async leave() {
				room.leave(player);
				await setImmediate();
				return readPilotSave(structuredClone(storage.pilots.get(player.id)));
			}
		};
	}

	function clock(t) {
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		return (seconds) => (now += seconds * 1000);
	}

	test('a bout is in a lent ship, pays for each wave and gives the pilot’s own ship back', async (t) => {
		const pass = clock(t);
		storage.reset();
		database.reset();
		const game = await play(pilot);
		await game.say({ type: 'arena', enter: 'dreadnought' });
		assert.equal(game.last('arena'), undefined);
		await game.say({ type: 'arena', enter: 'corvette' });
		assert.equal(game.last('yours').ship.shipClass, 'corvette');
		assert.deepEqual(game.last('pilot').cargo, {});
		await game.say({ type: 'arena', cleared: 1 });
		assert.equal(game.last('arena').bout.wave, 0);
		pass(ARENA.pause + 10);
		await game.say({ type: 'arena', cleared: 2 });
		assert.equal(game.last('arena').bout.wave, 0);
		await game.say({ type: 'arena', cleared: 1 });
		pass(ARENA.pause + 20);
		await game.say({ type: 'arena', cleared: 2 });
		const score = pointsFor(1, 10) + pointsFor(2, 20);
		assert.deepEqual(game.last('arena').bout, { wave: 2, score, prize: 3 * ARENA.prize });
		await game.say({ type: 'arena', leave: true });
		assert.equal(game.last('yours').ship.name, 'Mine');
		assert.deepEqual(game.last('arena', 'over').over, {
			wave: 2,
			score,
			prize: 3 * ARENA.prize,
			best: true
		});
		const save = await game.leave();
		assert.deepEqual(
			[save.quest, save.landed, save.credits, save.cargo],
			[null, 'orb-station', pilot.credits + 3 * ARENA.prize, pilot.cargo]
		);
		assert.deepEqual([save.record.arenaScore, save.record.arenaWave], [score, 2]);
	});
	test('nothing in a fight reaches the pilot’s own save, and there’s no arena elsewhere', async () => {
		storage.reset();
		const game = await play(pilot);
		await game.say({ type: 'arena', enter: 'kestrel' });
		await game.say({ type: 'record', event: 'lost' });
		await game.say({ type: 'ship', system: 'home', ...ship({ x: 900 }) });
		await game.say({ type: 'arena', leave: true });
		await game.say({ type: 'ship', system: 'home', ...ship({ x: 900 }) });
		await game.say({ type: 'arena', enter: 'kestrel' });
		assert.match(game.last('refused').text, /no arena here/);
		const save = await game.leave();
		assert.deepEqual([save.loss, save.record.timesDestroyed], [null, undefined]);
	});
	test('leaving the game ends the bout at once, with what was won', async (t) => {
		const pass = clock(t);
		storage.reset();
		let game = await play(pilot);
		await game.say({ type: 'arena', enter: 'heavy-fighter' });
		pass(ARENA.pause + 10);
		await game.say({ type: 'arena', cleared: 1 });
		const left = await game.leave();
		assert.equal(left.ship.shipClass, 'heavy-fighter');
		game = await play(left);
		assert.match(game.last('yours').note, /arena is over/);
		assert.equal(game.last('arena'), undefined);
		const save = await game.leave();
		assert.deepEqual(
			[save.quest, save.ship.name, save.landed, save.credits],
			[null, 'Mine', 'orb-station', pilot.credits + ARENA.prize]
		);
	});
	test('high scores have everyone saved and whoever is playing, the best first', async () => {
		storage.reset();
		database.reset();
		database.rows.game_saves = [
			{ id: 'other', name: 'Other', score: 500, wave: 5 },
			{ id: 'gladiator', name: 'Pilot', score: 100, wave: 1 }
		];
		const game = await play({ ...pilot, record: { arenaScore: 700, arenaWave: 6 } });
		await game.say({ type: 'arena', scores: true });
		assert.deepEqual(game.last('arena').scores, [
			{ id: 'gladiator', name: 'Pilot', score: 700, wave: 6 },
			{ id: 'other', name: 'Other', score: 500, wave: 5 }
		]);
	});
	test('guests can fight, but aren’t on the list', async (t) => {
		const pass = clock(t);
		storage.reset();
		database.reset();
		const game = await play(null, true);
		await game.say({ type: 'arena', enter: 'kestrel' });
		pass(ARENA.pause + 5);
		await game.say({ type: 'arena', cleared: 1 });
		await game.say({ type: 'arena', leave: true });
		assert.ok(game.last('arena', 'over').over.best);
		assert.deepEqual(game.last('arena', 'scores').scores, []);
	});
});
