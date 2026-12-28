import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { close, data, logic, page } from './game.mjs';
import seedTable3 from '../../src/lib/data/orbitalVelocity/seedTable3.json' with { type: 'json' };

const {
	changedPhenomenon,
	changedPlanet,
	changedScenery,
	currentSeedTable,
	FRESH_ORIGIN,
	packPhenomenon,
	packPlanet,
	packRolledPhenomenon,
	packRolledPlanet,
	packScenery,
	phenomenonChanges,
	PLAIN_ORIGIN,
	planetChanges,
	sceneryChanges,
	slotsOf,
	unpackPhenomenon,
	unpackPlanet,
	unpackScenery,
	VERSION
} = await logic('lookCode');
const { readCreationSeed } = await logic('creationSeed');
const { DEFAULT_LIGHT } = await data('lighting');
const { STARTING_SKY } = await data('skyTuning');
const { randomSky } = await data('systems/generate');
const { planetLook } = await data('lookTuning');
const { PHENOMENA, startingPhenomenon } = await data('phenomena');
const {
	creationOf,
	phenomenonFrom,
	planetFor,
	planetFrom,
	randomLight,
	randomRocks,
	standardSeed
} = await page('creatorRandom.ts');
const { freshLook, rolledLook, rolledPhenomenon } = await logic('rollLook');

const ROLLS = [
	['effects', 5],
	['surface', 70000],
	['colors', 262143]
];
const randomized = (look) => ROLLS.reduce((now, roll) => rolledLook(now, VERSION, roll), look);
const randomizedPhenomenon = (look) =>
	ROLLS.reduce((now, roll) => rolledPhenomenon(now, VERSION, roll), look);
const at = (look, path) => path.split('.').reduce((part, key) => part?.[key], { look });

const settingsOf = (seed) => {
	const planet = planetFor(seed);
	return { look: planetLook(planet), spin: planet.spin, axis: [...planet.axis] };
};

describe('Planet Creator codes', () => {
	test('a changed planet comes back the same from its seed and code', () => {
		for (let seed = 0; seed < 60; seed++) {
			const start = settingsOf(seed);
			const look = randomized(start.look);
			const code = planetChanges(start, { look, spin: 0.4, axis: [0.1, 0.9, 0.38] });
			const back = changedPlanet(start, code);
			assert.ok(back, `seed ${seed}`);
			assert.equal(planetChanges(back, { look, spin: 0.4, axis: [0.1, 0.9, 0.38] }), '');
			assert.equal(planetChanges(start, back), code);
			const whole = planetChanges(start, start, true);
			assert.equal(planetChanges(start, changedPlanet(start, whole)), '');
			assert.ok(readCreationSeed(`${seed}.${planetChanges(start, back, true)}`));
		}
	});

	test('a changed phenomenon does too', () => {
		for (const id of Object.keys(PHENOMENA)) {
			const start = startingPhenomenon(id);
			const look = randomizedPhenomenon(start);
			const back = changedPhenomenon(start, phenomenonChanges(start, look));
			assert.equal(phenomenonChanges(back, look), '');
		}
	});

	test('so do the sky, light and asteroids', () => {
		const start = { sky: STARTING_SKY, light: DEFAULT_LIGHT, rocks: null };
		assert.equal(sceneryChanges(start, start), '');
		for (let i = 0; i < 50; i++) {
			const now = {
				sky: randomSky(Math.random),
				light: randomLight(DEFAULT_LIGHT),
				rocks: i % 2 ? randomRocks() : null
			};
			const back = changedScenery(start, sceneryChanges(start, now));
			assert.equal(sceneryChanges(back, now), '');
			assert.deepEqual(back.rocks, now.rocks);
			const packed = packScenery(start, now);
			const unpacked = unpackScenery(start, packed);
			assert.equal(packScenery(start, unpacked), packed);
			assert.deepEqual(unpacked.rocks, now.rocks);
		}
	});

	test('a packed seed comes back the same, and is much shorter', () => {
		for (let seed = 0; seed < 60; seed++) {
			const start = settingsOf(seed);
			const now = { ...start, look: randomized(start.look) };
			const code = packPlanet(start, now);
			const back = unpackPlanet(start, code);
			assert.ok(back, `seed ${seed}`);
			assert.equal(packPlanet(start, back), code);
			assert.ok(code.length < planetChanges(start, now, true).length / 2);
			assert.ok(readCreationSeed(`${seed}~${code}`)?.packed);
			assert.deepEqual(unpackPlanet(start, packPlanet(start, start)), start);
			assert.equal(unpackPlanet(start, code.slice(0, -3)), null);
		}
		for (const id of Object.keys(PHENOMENA)) {
			const start = startingPhenomenon(id);
			const code = packPhenomenon(start, randomizedPhenomenon(start));
			assert.equal(packPhenomenon(start, unpackPhenomenon(start, code)), code);
		}
	});

	test('packed seeds go by a table that matches the sliders', () => {
		assert.deepEqual(
			seedTable3,
			JSON.parse(JSON.stringify(currentSeedTable())),
			'Keep the seed tables there are as they are, so old seeds still open. See Packed seeds in docs/orbital-velocity.md for how to add a new one.'
		);
	});

	test('a packed seed from before the sliders changed still opens', () => {
		const start = settingsOf(25);
		const { surface } = unpackPlanet(start, 'BnCARl5F').look;
		close(surface.companion, 0.3);
		close(surface.spots, 0.4);
		assert.equal(surface.nova, 0);
		assert.equal(unpackPhenomenon(startingPhenomenon('pinwheel'), 'BrC'), null);
	});

	test('randomized seeds save only what the buttons rolled, and changes by hand', () => {
		for (let seed = 0; seed < 60; seed++) {
			const origin = { ...(seed % 2 ? FRESH_ORIGIN : PLAIN_ORIGIN), rolls: ROLLS };
			const start = planetFrom(seed, origin);
			const code = packRolledPlanet(origin, start, start);
			assert.ok(code.length < 16, code);
			const same = creationOf(readCreationSeed(`${seed}~${code}`));
			assert.deepEqual(same, { tuned: start, origin });
			assert.equal(creationOf(readCreationSeed(`${seed}~${code}AB`)), null);

			const now = structuredClone(start);
			now.spin = 1;
			now.look.surface.scale = 2;
			now.look.rings = null;
			if (now.look.features) now.look.features = null;
			const changed = packRolledPlanet(origin, start, now);
			const { tuned } = creationOf(readCreationSeed(`${seed}~${changed}`));
			assert.equal(packRolledPlanet(origin, start, tuned), changed);
			assert.equal(tuned.look.surface.scale, 2);
			assert.equal(tuned.look.rings, null);
			const whole = creationOf(readCreationSeed(standardSeed(readCreationSeed(`${seed}~${code}`))));
			assert.equal(planetChanges(whole.tuned, start), '');
		}
		for (const id of Object.keys(PHENOMENA)) {
			const origin = { ...PLAIN_ORIGIN, rolls: ROLLS };
			const start = phenomenonFrom(id, 7, origin);
			const code = packRolledPhenomenon(origin, start, start);
			assert.deepEqual(creationOf(readCreationSeed(`${id}-7~${code}`)), { look: start, origin });
		}
	});

	test('a new seed can move every slider, color and switch the page has', () => {
		const seen = {};
		for (let seed = 0; seed < 4000; seed++) {
			const look = freshLook(seed, VERSION);
			const values = (seen[look.surface.type] ??= {});
			for (const [path, kind] of slotsOf(VERSION, look.surface.type)) {
				const value = at(look, path);
				if (kind === 'part') (values[path] ??= new Set()).add(!!value);
				else if (value !== undefined) (values[path] ??= new Set()).add(`${value}`);
			}
		}
		for (const type of slotsOf(VERSION)) {
			const hidden = { star: /^look\.(?!surface)/, gas: /^look\.cities/ }[type];
			for (const [path] of slotsOf(VERSION, type)) {
				if (!path.startsWith('look.') || hidden?.test(path)) continue;
				assert.ok(seen[type][path]?.size > 1, `${type}: ${path} never changes`);
			}
		}
	});

	test('no changes need no code, and a broken code is turned down', () => {
		const start = settingsOf(100);
		assert.equal(planetChanges(start, start), '');
		assert.deepEqual(changedPlanet(start, ''), start);
		const code = planetChanges(start, { ...start, look: randomized(start.look) });
		assert.equal(changedPlanet(start, code.slice(0, -4)), null);
		assert.equal(changedPlanet(start, 'hello!'), null);
	});
});
