import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, database, server, ship, storage } from './game.mjs';

const { beforeStep, MADE_MISSIONS, TESTER_MISSIONS, WRITTEN_MISSIONS } =
	await data('testerMissions');
const { RANDOM_MISSIONS, SET_MISSIONS } = await data('sandboxMissions');
const { MISSION_KINDS, cantTake } = await data('missions');
const { NEW_PILOT, newShip } = await data('pilotSave');
const { PATHFINDER } = await data('farSide');
const { findSystem } = await data('systems/index');
const { testerMission } = await server('testerMissions');
const { orbitalVelocity } = await server('orbitalVelocity');

const PORT = 'orb-station';
const home = findSystem('home');
const here = { system: home, port: home.objects.find(({ id }) => id === PORT) };
const idsOf = (groups) => groups.flatMap(({ missions }) => missions.map(({ id }) => id));
const flying = (shipClass) => ({ ...NEW_PILOT, introduced: true, ship: newShip(shipClass) });

describe('The list', () => {
	test('has every kind of mission and every story step once', () => {
		const ids = idsOf(TESTER_MISSIONS);
		assert.equal(new Set(ids).size, ids.length);
		for (const id of Object.keys(RANDOM_MISSIONS)) assert.ok(idsOf(MADE_MISSIONS).includes(id), id);
		assert.deepEqual(idsOf(WRITTEN_MISSIONS).sort(), Object.keys(SET_MISSIONS).sort());
		const kinds = TESTER_MISSIONS.flatMap(({ missions }) => missions.map(({ kind }) => kind));
		for (const kind of Object.keys(MISSION_KINDS)) assert.ok(kinds.includes(kind), kind);
	});
});

describe('Starting one', () => {
	test('every kind can be had in a ship that can take it', async () => {
		for (const id of idsOf(MADE_MISSIONS)) {
			if (id === 'project') continue;
			const save = flying(id === 'bulk' ? 'hinterland' : 'light-freighter');
			const offer = await testerMission(id, here, save);
			assert.equal(typeof offer, 'object', `${id}: ${offer}`);
			assert.equal(cantTake(save, offer), null, id);
		}
	});

	test('every written one can be had, under the name it’s listed by', async () => {
		for (const { id, name } of WRITTEN_MISSIONS.flatMap(({ missions }) => missions)) {
			const offer = await testerMission(id, here, flying('light-freighter'));
			assert.equal(offer.title, name, `${id}: ${offer}`);
		}
	});

	test('says why a ship can’t take it', async () => {
		assert.match(await testerMission('bulk', here, flying('shuttle')), /Freight baron/);
		assert.equal(typeof (await testerMission('nonsense', here, flying('shuttle'))), 'string');
	});

	test('undoes a story step, and only that', () => {
		const crew = { ...NEW_PILOT.crew, days: { [PATHFINDER]: 4, sam: 2 }, seats: [PATHFINDER] };
		const bits = ['errand', 'into-the-dark', 'clipper-run', 'clipper-kept', 'dov-told'];
		const save = { ...NEW_PILOT, bits, crew };
		assert.deepEqual(beforeStep(save, 'clipper-run').bits, ['errand', 'into-the-dark']);
		assert.deepEqual(beforeStep(save, 'clipper-run').crew, crew);
		const lost = beforeStep(save, 'into-the-dark');
		assert.ok(!lost.bits.includes('into-the-dark') && lost.bits.includes('clipper-run'));
		assert.deepEqual([lost.crew.days, lost.crew.seats], [{ sam: 2 }, []]);
	});
});

describe('In the game', () => {
	async function land(rights, save) {
		storage.reset();
		database.reset();
		const sent = [];
		const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
		const pilot = { id: 'one', name: 'One', connected: true, guest: false, rights };
		storage.pilots.set(pilot.id, structuredClone({ ...save, system: 'home', landed: PORT }));
		room.join(pilot);
		await setImmediate();
		const { x, y } = here.port;
		const say = (message) => room.message(pilot, message);
		const { shipClass } = save.ship;
		const fly = (landed) =>
			say({ type: 'ship', system: 'home', ...ship({ shipClass, x, y, landed }) });
		fly(PORT);
		return {
			say,
			fly,
			last: (type) => sent.findLast((one) => one.type === type),
			start: async (id) => {
				const before = sent.length;
				const answered = () =>
					sent.slice(before).some(({ type }) => type === 'pilot' || type === 'refused');
				say({ type: 'mission', test: id });
				for (let i = 0; i < 200 && !answered(); i++) await setImmediate();
			}
		};
	}

	test('testers and admins can start them in port, and nobody else', async () => {
		for (const [rights, count] of [[['test'], 1], [['admin'], 1], [['text'], 0], [[], 0]]) {
			const { last, start } = await land(rights, flying('light-freighter'));
			await start('delivery');
			assert.equal(last('pilot')?.missions.length ?? 0, count, `${rights}`);
		}
	});

	const settled = async () => {
		for (let i = 0; i < 200; i++) await setImmediate();
	};

	test('a double click starts only one', async () => {
		const { last, say } = await land(['test'], flying('light-freighter'));
		for (let i = 0; i < 2; i++) say({ type: 'mission', test: 'delivery' });
		await settled();
		assert.equal(last('pilot').missions.length, 1);
		say({ type: 'mission', test: 'delivery' });
		await settled();
		assert.equal(last('pilot').missions.length, 2);
	});

	test('taking off while one is looked for calls it off', async () => {
		for (const [landed, count] of [[PORT, 1], [null, 0]]) {
			const { last, say, fly } = await land(['test'], flying('light-freighter'));
			say({ type: 'mission', test: 'first-job' });
			fly(landed);
			await settled();
			assert.equal(last('pilot')?.missions.length ?? 0, count);
		}
	});

	test('a story that’s done starts again, in the ship it lends', async () => {
		const bits = ['clipper-run', 'clipper-returned'];
		const { last, start } = await land(['test'], { ...flying('light-freighter'), bits });
		await start('clipper-run');
		const save = last('pilot');
		assert.equal(save.missions[0].story, 'clipper-run');
		assert.equal(last('yours').ship.shipClass, 'clipper');
		assert.ok(!save.bits?.includes('clipper-returned'));
		await start('delivery');
		assert.match(last('refused').text, /borrowed ship/);
	});
});
