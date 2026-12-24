import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, logic, page, server, storage } from './game.mjs';

const { crewHelmet, HELMET_IDS, HELMETS, helmetOf, randomHelmet, readHelmet } =
	await data('helmets');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
const { SPECIAL_PILOTS } = await data('specialPilots');
const { INTRO_SPEAKER } = await data('intro');
const { FACTIONS } = await data('factions');
const { toHex } = await logic('colors');
const { seededRandom } = await logic('random');
const { helmetShape, shouldersShape } = await page('helmetModels.ts');
const { MATERIALS, STRIDE } = await page('helmetForms.ts');
const { orbitalVelocity } = await server('orbitalVelocity');

const colors = { shell: '#102030', trim: '#aabbcc', visor: '#ffb648', suit: '#000000' };

describe('Helmets', () => {
	test('a random helmet is always one that can be saved, and every helmet comes up', () => {
		const random = seededRandom(7);
		const seen = new Set();
		for (let at = 0; at < 300; at++) {
			const helmet = randomHelmet(random);
			assert.deepEqual(readHelmet(helmet), helmet);
			seen.add(helmet.id);
		}
		assert.equal(seen.size, HELMET_IDS.length);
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
			assert.ok(new Set(worn.map(({ id }) => id)).size > 6, 'they are not all alike');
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
		room.leave(pilot);
		assert.deepEqual(storage.writes.at(-1).save.helmet, { id: 'heron', colors });
	});
	test('every model is whole and fits in the picture', () => {
		const shapes = [...HELMET_IDS.map((id) => [HELMETS[id].name, helmetShape(id)])];
		for (const [name, points] of [...shapes, ['Shoulders', shouldersShape()]]) {
			assert.ok(points.length && points.length % (STRIDE * 3) === 0, name);
			assert.ok(points.every(Number.isFinite), name);
			for (let at = 0; at < points.length; at += STRIDE) {
				assert.ok(points[at + 6] < MATERIALS.length, name);
				if (name !== 'Shoulders')
					assert.ok(Math.hypot(points[at], points[at + 2]) < 2.4 && points[at + 1] < 1.8, name);
			}
		}
	});
});
