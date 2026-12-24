import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { page } from './game.mjs';

const { fitted, MOST, placeAt, placesFor, RING, spotOf } = await page('radialMenu.ts');

const named = (count) => Array.from({ length: count }, (_, at) => ({ label: `Item ${at}` }));

describe('The radial menu', () => {
	test('pointing at the middle of a place picks that place', () => {
		for (let places = placesFor(1); places <= MOST; places++)
			for (let place = 0; place < places; place++)
				assert.equal(placeAt(...spotOf(place, places), places), place);
	});

	test('the first place is at the top, and the middle of the ring is none of them', () => {
		assert.equal(placeAt(0, -RING.label, 6), 0);
		assert.equal(placeAt(-10, -RING.label, 6), 0);
		assert.equal(placeAt(0, 0, 6), null);
	});

	test('a full ring stays as it is, and the rest goes under More', () => {
		assert.equal(fitted(named(MOST)).length, MOST);
		const ring = fitted(named(MOST + 3));
		assert.equal(ring.length, MOST);
		assert.deepEqual(
			[...ring.slice(0, -1), ...ring.at(-1).items].map(({ label }) => label),
			named(MOST + 3).map(({ label }) => label)
		);
	});
});
