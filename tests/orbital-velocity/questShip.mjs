import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, server, ship, storage } from './game.mjs';

const { backInGame, boardQuestShip, leaveQuestShip, QUEST_SHIP } = await data('questShip');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { cantTake, lentShip, offerOf, taken } = await data('missions');
const { FIRST_JOB } = await data('intro');
const { orbitalVelocity } = await server('orbitalVelocity');

const PORT = { system: 'home', port: 'orb-station' };
const PATROL = offerOf({
	...FIRST_JOB,
	id: 'patrol',
	letter: undefined,
	title: 'Patrol',
	source: 'ship',
	cargo: null,
	from: PORT,
	to: { system: 'home', port: 'orb-prime' },
	back: null,
	pay: 500,
	days: null,
	canAbort: true,
	lends: { shipClass: 'corvette', name: 'Loaner' }
});
const owned = { ...newShip('light-freighter'), name: 'Mine' };
const waiting = { ...taken({ ...FIRST_JOB, days: 5 }, 1), loaded: true };
const escort = {
	id: 'a',
	shipClass: 'fighter',
	name: 'Al',
	faction: null,
	look: 'x',
	kind: 'kept'
};
const pilot = {
	...NEW_PILOT,
	introduced: true,
	day: 3,
	credits: 5000,
	ship: owned,
	cargo: { food: 4 },
	spares: [{ id: 'pulse-laser' }],
	missions: [waiting]
};
const keptOf = ({ ship, cargo, spares, missions, escorts }) => ({
	ship,
	cargo,
	spares,
	missions,
	escorts
});

describe('Quest ship', () => {
	test('the pilot’s own ship waits with all that’s in it, and comes back the same', () => {
		const own = readPilotSave({ ...pilot, escorts: [escort] });
		const flying = boardQuestShip(own, lentShip(PATROL.lends), 'patrol', 1);
		assert.equal(flying.ship.shipClass, 'corvette');
		assert.deepEqual(
			[flying.cargo, flying.spares, flying.escorts, flying.missions],
			[{}, [], [], []]
		);
		assert.deepEqual(readPilotSave(structuredClone(flying)), flying);
		const back = leaveQuestShip(flying);
		assert.deepEqual(keptOf(back), keptOf(own));
		assert.equal(back.quest, null);
	});
	test('missions that waited get their days back, and what was picked up comes along if it fits', () => {
		const flying = boardQuestShip(pilot, lentShip(PATROL.lends), 'patrol', 1);
		const back = leaveQuestShip({
			...flying,
			day: 7,
			cargo: { food: 2, metal: 100000 },
			spares: [{ id: 'autocannon' }]
		});
		assert.equal(back.missions[0].deadline, waiting.deadline + 4);
		assert.equal(back.cargo.food, 6);
		assert.ok(!(back.cargo.metal >= 100000));
		assert.equal(back.spares.length, 2);
		assert.equal(cantTake({ ...back, missions: [] }, { ...PATROL, lends: undefined }), null);
	});
	test('a mission that lends a ship goes by that ship, and nothing else can be taken in it', () => {
		const big = { ...PATROL, sizeClass: 'light' };
		const shuttle = { ...NEW_PILOT, introduced: true };
		assert.equal(cantTake(shuttle, big), null);
		assert.match(cantTake(shuttle, { ...big, lends: undefined, sizeClass: 'capital' }), /Needs/);
		const flying = boardQuestShip(shuttle, lentShip(PATROL.lends), 'patrol', 1);
		assert.match(cantTake(flying, FIRST_JOB), /borrowed/);
	});
	test('a pilot who is gone for longer than a reload takes is back where they left their ship', () => {
		const flying = {
			...boardQuestShip(pilot, lentShip(PATROL.lends), 'patrol', 1000),
			missions: [taken(PATROL, 3)],
			system: 'sol',
			landed: null
		};
		const soon = backInGame(flying, 1000 + QUEST_SHIP.awayMs);
		assert.deepEqual([soon.left, soon.save], [false, flying]);
		const { left, save } = backInGame(flying, 1001 + QUEST_SHIP.awayMs);
		assert.ok(left);
		assert.deepEqual([save.system, save.landed], [PORT.system, PORT.port]);
		assert.deepEqual(keptOf(save), keptOf(pilot));
		assert.ok(backInGame({ ...flying, missions: [] }, 1000).left);
	});
});

describe('Quest ship on the server', () => {
	const borrowed = () => ({
		...boardQuestShip(pilot, lentShip(PATROL.lends), 'patrol', Date.now()),
		missions: [taken(PATROL, 3)]
	});

	async function fly(save, rights = []) {
		const player = { id: 'quest-pilot', name: 'Pilot', guest: false, rights, connected: true };
		storage.reset();
		storage.pilots.set(player.id, save);
		const sent = [];
		const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
		room.join(player);
		await setImmediate();
		const last = (type) => sent.findLast((one) => one.type === type);
		const say = async (message) => {
			room.message(player, message);
			await setImmediate();
		};
		return {
			last,
			say,
			update: (more) =>
				say({ type: 'ship', system: 'home', ...ship(more), swap: last('yours')?.swap }),
			async leave() {
				room.leave(player);
				await setImmediate();
				return readPilotSave(structuredClone(storage.pilots.get(player.id)));
			}
		};
	}

	test('taking a mission that lends a ship puts the pilot in it, and finishing gives theirs back', async (t) => {
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		const game = await fly(pilot);
		await game.update({ landed: 'orb-station' });
		for (let i = 0; i < 200 && !game.last('port').bar.length; i++) {
			now += 20 * 60_000;
			await game.say({ type: 'market' });
		}
		// The game has no mission that lends a ship yet, so one from the bar stands in.
		const [offer] = game.last('port').bar;
		Object.assign(offer, { ...PATROL, id: offer.id, source: 'bar' });
		await game.say({ type: 'mission', accept: offer.id });
		assert.equal(game.last('yours').ship.name, 'Loaner');
		assert.deepEqual(game.last('pilot').cargo, {});
		assert.deepEqual(
			game.last('pilot').missions.map(({ id }) => id),
			[offer.id]
		);
		await game.update({ landed: null });
		const { credits } = game.last('pilot');
		await game.update({ landed: 'orb-prime' });
		assert.ok(game.last('pilot').credits >= credits + PATROL.pay);
		assert.equal(game.last('yours').ship.name, 'Mine');
		assert.match(game.last('yours').note, /own ship, the Mine/);
		const save = await game.leave();
		assert.equal(save.quest, null);
		assert.deepEqual([save.ship.shipClass, save.cargo], ['light-freighter', pilot.cargo]);
	});
	test('giving the mission up gives the ship back', async () => {
		const game = await fly(borrowed());
		await game.update();
		await game.say({ type: 'mission', abandon: 'patrol' });
		assert.equal(game.last('yours').ship.name, 'Mine');
		assert.deepEqual(keptOf(await game.leave()).cargo, pilot.cargo);
	});
	test('losing a quest ship costs nothing, and the pilot respawns in their own', async () => {
		const game = await fly(borrowed());
		await game.update();
		await game.say({ type: 'record', event: 'lost' });
		assert.equal(game.last('pilot').credits, pilot.credits);
		assert.equal(game.last('yours'), undefined);
		await game.say({ type: 'respawned' });
		assert.equal(game.last('yours').ship.name, 'Mine');
		assert.equal(game.last('missions').failed[0].id, 'patrol');
		const save = await game.leave();
		assert.deepEqual([save.loss, save.quest, save.credits], [null, null, pilot.credits]);
		assert.deepEqual(save.cargo, pilot.cargo);
	});
	test('it can’t be sold, swapped or refitted, by testers either', async () => {
		const game = await fly(borrowed(), ['test']);
		await game.update({ landed: 'orb-station' });
		await game.update({ landed: 'orb-station', shipClass: 'dreadnought', gratis: true });
		assert.match(game.last('refused').text, /borrowed/);
		await game.say({ type: 'hangar', keep: 'shuttle' });
		await game.say({ type: 'spares', do: 'stow', id: 'area-map', to: 'port' });
		const save = await game.leave();
		assert.deepEqual([save.ship.shipClass, save.hangar], ['corvette', []]);
	});
	test('a reload keeps it, and leaving the game for good calls the mission off', async (t) => {
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		let game = await fly(borrowed());
		await game.update();
		now += 60 * 60_000;
		let save = await game.leave();
		assert.equal(save.quest.seenAt, now);
		now += 30_000;
		game = await fly(save);
		assert.equal(game.last('yours'), undefined);
		save = await game.leave();
		now += QUEST_SHIP.awayMs + 1;
		game = await fly(save);
		assert.match(game.last('yours').note, /mission is off/);
		assert.deepEqual(game.last('pilot').cargo, pilot.cargo);
		save = await game.leave();
		assert.deepEqual([save.quest, save.ship.name, save.landed], [null, 'Mine', 'orb-station']);
	});
});
