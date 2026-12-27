import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data, logic } from './game.mjs';

const { brightnessOf, dipNow, novaNow, spanOf } = await logic('starChanges');
const { startingLook } = await data('lookTuning');

const star = (settings) => ({ ...startingLook('star').surface, seed: 7, ...settings });
const DAY = Array.from({ length: 24 * 360 }, (_, i) => 1_800_000_000 + i * 10);

describe('Stars that change', () => {
	test('an ordinary star stays the same', () => {
		assert.ok(DAY.every((at) => brightnessOf(star({}), at) === 1));
		assert.equal(spanOf(star({})), 0);
	});

	test('a nova flares once every so many minutes, and is over well before the next', () => {
		const surface = star({ nova: 240 });
		const flaring = DAY.map((at) => !!novaNow(surface, at));
		const starts = DAY.filter((_, i) => i && flaring[i] && !flaring[i - 1]);
		assert.equal(starts.length, 6);
		for (let i = 1; i < starts.length; i++) assert.equal(starts[i] - starts[i - 1], 240 * 60);
		assert.ok(flaring.filter(Boolean).length < DAY.length / 10);
		assert.ok(Math.max(...DAY.map((at) => brightnessOf(surface, at))) > 2);
		assert.ok(DAY.every((at) => brightnessOf(surface, at) >= 1));
	});

	test('a star with dust in front of it dims now and then, but never goes out', () => {
		const surface = star({ dips: 1 });
		const levels = DAY.map((at) => brightnessOf(surface, at));
		assert.ok(DAY.some((at) => !dipNow(surface, at)));
		assert.ok(Math.min(...levels) < 0.6 && Math.min(...levels) > 0.1);
		assert.ok(Math.max(...levels) <= 1);
	});
});
