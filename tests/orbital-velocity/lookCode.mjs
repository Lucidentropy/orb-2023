import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { close, data, logic, page } from './game.mjs';
import seedTable3 from '../../src/lib/data/orbitalVelocity/seedTable3.json' with { type: 'json' };

const {
	changedPhenomenon,
	changedPlanet,
	changedScenery,
	currentSeedTable,
	packPhenomenon,
	packPlanet,
	packScenery,
	phenomenonChanges,
	planetChanges,
	sceneryChanges,
	unpackPhenomenon,
	unpackPlanet,
	unpackScenery
} = await logic('lookCode');
const { readCreationSeed } = await logic('creationSeed');
const { DEFAULT_LIGHT } = await data('lighting');
const { STARTING_SKY } = await data('skyTuning');
const { randomSky } = await data('systems/generate');
const { planetLook } = await data('lookTuning');
const { PHENOMENA, startingPhenomenon } = await data('phenomena');
const {
	planetFor,
	randomEffects,
	randomLight,
	randomPhenomenonColors,
	randomPhenomenonEffects,
	randomRocks,
	randomSurface
} = await page('creatorRandom.ts');
const { randomColors } = await logic('randomLook');

const settingsOf = (seed) => {
	const planet = planetFor(seed);
	return { look: planetLook(planet), spin: planet.spin, axis: [...planet.axis] };
};

describe('Planet Creator codes', () => {
	test('a changed planet comes back the same from its seed and code', () => {
		for (let seed = 0; seed < 60; seed++) {
			const start = settingsOf(seed);
			let { look } = start;
			if (look.surface.type !== 'star') look = randomEffects(look);
			look = randomColors(randomSurface(look));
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
			const look = randomPhenomenonColors(randomPhenomenonEffects(start));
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
			let { look } = start;
			if (look.surface.type !== 'star') look = randomEffects(look);
			const now = { ...start, look: randomColors(randomSurface(look)) };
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
			const code = packPhenomenon(start, randomPhenomenonColors(randomPhenomenonEffects(start)));
			assert.equal(packPhenomenon(start, unpackPhenomenon(start, code)), code);
		}
	});

	test('packed seeds go by a table that matches the sliders', () => {
		assert.deepEqual(
			seedTable3,
			JSON.parse(JSON.stringify(currentSeedTable())),
			'Keep the seed tables there are as they are, so old seeds still open. Add seedTable4.json from `node scripts/planet-seed.mjs --table` and make it the current VERSION in lookCode.ts.'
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

	test('no changes need no code, and a broken code is turned down', () => {
		const start = settingsOf(100);
		assert.equal(planetChanges(start, start), '');
		assert.deepEqual(changedPlanet(start, ''), start);
		const code = planetChanges(start, { ...start, look: randomColors(start.look) });
		assert.equal(changedPlanet(start, code.slice(0, -4)), null);
		assert.equal(changedPlanet(start, 'hello!'), null);
	});
});
