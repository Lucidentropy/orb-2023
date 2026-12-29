import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, logic, page, server, storage } from './game.mjs';

const {
	crewHelmet,
	EARNED_HELMETS,
	HELMET_IDS,
	HELMETS,
	helmetOf,
	mayWear,
	OPEN_HELMETS,
	randomHelmet,
	readHelmet,
	RESERVED_HELMETS
} = await data('helmets');
const { DEEDS } = await data('deeds');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
const { SPECIAL_PILOTS } = await data('specialPilots');
const { INTRO_SPEAKER } = await data('intro');
const { FACTIONS } = await data('factions');
const { toHex } = await logic('colors');
const { seededRandom } = await logic('random');
const { helmetShape, shouldersShape } = await page('helmetModels.ts');
const { MATERIALS, STRIDE } = await page('helmetForms.ts');
const { orbitalVelocity } = await server('orbitalVelocity');
const { labelsOf } = await data('../../types/auth');

const colors = { shell: '#102030', trim: '#aabbcc', visor: '#ffb648', suit: '#000000' };

describe('Helmets', () => {
	test('a random helmet is always one that anybody can wear, and all of those come up', () => {
		const random = seededRandom(7);
		const seen = new Set();
		for (let at = 0; at < 300; at++) {
			const helmet = randomHelmet(random);
			assert.deepEqual(readHelmet(helmet), helmet);
			seen.add(helmet.id);
		}
		const usual = OPEN_HELMETS.filter((id) => !HELMETS[id].picked);
		assert.deepEqual([...seen].sort(), usual.sort());
	});
	test('some helmets have to be earned, and some are never for players', () => {
		assert.deepEqual(
			[OPEN_HELMETS, EARNED_HELMETS, RESERVED_HELMETS].map(({ length }) => length),
			[18, 44, 6]
		);
		for (const id of OPEN_HELMETS) assert.ok(mayWear(id, []));
		for (const id of EARNED_HELMETS) {
			assert.ok(!mayWear(id, []) && mayWear(id, [id]));
			assert.equal(DEEDS[HELMETS[id].unlock].helmet, id);
		}
		for (const id of RESERVED_HELMETS) {
			assert.ok(!mayWear(id, [...HELMET_IDS]));
			assert.equal(SPECIAL_PILOTS.filter(({ helmet }) => helmet.id === id).length, 1, id);
		}
	});
	test('every faction has a helmet for the best standing with it', () => {
		const factions = EARNED_HELMETS.map((id) => DEEDS[HELMETS[id].unlock].by.standing).filter(
			Boolean
		);
		assert.deepEqual(factions.sort(), Object.keys(FACTIONS).sort());
	});
	test('earned helmets are saved, and what was done before they existed counts', () => {
		const old = {
			...NEW_PILOT,
			helmets: undefined,
			record: { jumps: 100 },
			standing: { blue: 100 }
		};
		const read = readPilotSave(old);
		assert.deepEqual([...read.helmets].sort(), ['riot', 'winged']);
		const later = readPilotSave({ ...read, standing: { blue: -50 } });
		assert.ok(later.helmets.includes('riot'));
		assert.deepEqual(readPilotSave({ ...NEW_PILOT, helmets: ['moon', 'none', 7] }).helmets, []);
	});
	test('nobody has on one of the newer helmets without picking it', () => {
		const looks = Array.from({ length: 60 }, (_, at) => `Pilot ${at}`);
		const worn = [
			...looks.map((name) => helmetOf(null, name)),
			...looks.map((look) => crewHelmet(look))
		];
		for (const { id } of worn) assert.ok(!HELMETS[id].picked && !HELMETS[id].unlock);
		assert.equal(helmetOf(null, 'Lucid').id, 'parade', 'pilots keep the one their name gave them');
	});
	test('crews are dressed for what they do', () => {
		const worn = (faction, ship) =>
			new Set(Array.from({ length: 80 }, (_, at) => crewHelmet(`trader-${at}`, faction, ship).id));
		assert.ok(worn('blue', 'cruiser').has('trooper'));
		assert.ok(worn('blue', 'fighter').has('fighter'));
		assert.ok(worn('gold', 'light-freighter').has('trucker'));
		assert.ok(worn('red').has('prospector') && worn('green').has('lab'));
		assert.ok(!worn('blue', 'cruiser').has('fishbowl'));
		assert.ok(worn('pirates', 'cruiser').has('corsair'));
		assert.ok(!worn('gold', 'light-freighter').has('trooper'));
		for (const faction of [null, ...Object.keys(FACTIONS)])
			for (const ship of [undefined, 'cruiser', 'light-freighter'])
				for (const id of worn(faction, ship)) assert.ok(!RESERVED_HELMETS.includes(id));
	});
	test('a pilot without one always looks the same, and one they picked comes first', () => {
		assert.deepEqual(helmetOf(null, 'Lucid'), helmetOf(undefined, 'Lucid'));
		const picked = { id: 'wasp', colors };
		assert.equal(helmetOf(picked, 'Lucid'), picked);
	});
	test('saved helmets are read back, and nonsense is left out', () => {
		const helmet = { id: 'diver', colors };
		assert.deepEqual(readPilotSave({ ...NEW_PILOT, helmet }).helmet, helmet);
		assert.equal(readPilotSave({ ...NEW_PILOT, helmet: undefined }).helmet, null);
		assert.equal(readPilotSave({ ...NEW_PILOT, helmet: { id: 'cat', colors } }).helmet, null);
		for (const bad of [
			null,
			'diver',
			{ id: 'diver' },
			{ id: 'toString', colors },
			{ id: 'diver', colors: { ...colors, suit: 'red' } },
			{ id: 'diver', colors: { ...colors, suit: '#0000000' } }
		])
			assert.equal(readHelmet(bad), null);
		assert.deepEqual(readHelmet({ ...helmet, extra: 1, colors: { ...colors, extra: 1 } }), helmet);
	});
	test('everyone with a name has a helmet that nobody else has', () => {
		const worn = [...SPECIAL_PILOTS, INTRO_SPEAKER].map(({ name, helmet }) => {
			assert.deepEqual(readHelmet(helmet), helmet, name);
			return JSON.stringify(helmet);
		});
		assert.equal(new Set(worn).size, worn.length);
	});
	test('crews keep their helmet, and wear the color of who they fly for', () => {
		for (const faction of [null, ...Object.keys(FACTIONS)]) {
			const worn = Array.from({ length: 60 }, (_, at) => crewHelmet(`trader-${at}`, faction));
			assert.deepEqual(worn[7], crewHelmet('trader-7', faction));
			assert.ok(new Set(worn.map(({ id }) => id)).size > 2, 'they are not all alike');
			for (const helmet of worn) {
				assert.deepEqual(readHelmet(helmet), helmet);
				if (faction) assert.equal(helmet.colors.trim, toHex(FACTIONS[faction].color));
			}
		}
	});
	test('everyone online sees a helmet once its pilot picks one', async () => {
		storage.reset();
		const pilot = { id: 'one', name: 'One', guest: false, connected: true, rights: [] };
		const sent = [];
		const room = orbitalVelocity.createRoom({
			players: new Map([[pilot.id, pilot]]),
			send: (id, message) => sent.push(message),
			sendAll: () => {}
		});
		storage.pilots.set(pilot.id, NEW_PILOT);
		room.join(pilot);
		await setImmediate();
		const online = () => {
			room.message(pilot, { type: 'who' });
			return sent.at(-1).pilots.find(({ id }) => id === pilot.id).helmet;
		};
		assert.equal(online(), undefined);
		room.message(pilot, { type: 'helmet', helmet: { id: 'heron', colors } });
		assert.deepEqual(sent.at(-1).helmet, { id: 'heron', colors });
		room.message(pilot, { type: 'helmet', helmet: { id: 'none', colors } });
		assert.deepEqual(online(), { id: 'heron', colors });
		for (const id of ['ace', 'moon']) {
			room.message(pilot, { type: 'helmet', helmet: { id, colors } });
			assert.deepEqual(online(), { id: 'heron', colors }, 'one that is locked stays off');
		}
		room.leave(pilot);
		assert.deepEqual(storage.writes.at(-1).save.helmet, { id: 'heron', colors });
	});
	test('the server says which labels an account has', () => {
		const pilot = {
			id: 'one',
			name: 'One',
			guest: true,
			connected: true,
			rights: [],
			labels: labelsOf({ OV_TESTER: true, OV_ALPHA: true })
		};
		const sent = [];
		const room = orbitalVelocity.createRoom({
			players: new Map([[pilot.id, pilot]]),
			send: (id, message) => sent.push(message),
			sendAll: () => {}
		});
		room.join(pilot);
		const online = () => {
			room.message(pilot, { type: 'who' });
			return sent.at(-1).pilots.find(({ id }) => id === pilot.id).labels;
		};
		assert.deepEqual(online(), ['OV_ALPHA']);
		pilot.labels = labelsOf({ OV_TESTER: true, OV_ALPHA: false });
		assert.equal(online(), undefined);
		room.leave(pilot);
	});
	test('every model is whole and fits in the picture', () => {
		const shapes = [...HELMET_IDS.map((id) => [HELMETS[id].name, helmetShape(id)])];
		for (const [name, { corners: points, triangles }] of [
			...shapes,
			['Shoulders', shouldersShape()]
		]) {
			assert.ok(points.length && points.length % STRIDE === 0, name);
			assert.ok(triangles.length && triangles.length % 3 === 0, name);
			assert.ok(
				triangles.every((corner) => corner < points.length / STRIDE),
				name
			);
			assert.ok(points.every(Number.isFinite), name);
			for (let at = 0; at < points.length; at += STRIDE) {
				assert.ok(points[at + 6] < MATERIALS.length, name);
				if (name !== 'Shoulders')
					assert.ok(Math.hypot(points[at], points[at + 2]) < 2.4 && points[at + 1] < 1.8, name);
			}
		}
	});
});
