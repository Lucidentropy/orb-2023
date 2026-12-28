import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { close, data, logic, ship } from './game.mjs';

const { pullShip, savedGravity, GRAVITY, MOST_PULL } = await logic('gravity');
const { distortionNear, distortionOf } = await logic('distortion');
const { fly } = await logic('flight');
const { SHIPS } = await data('ships');
const { SYSTEMS } = await data('systems/index');

const planet = (radius, place = {}) => ({
	kind: 'planet',
	radius,
	x: 0,
	y: 0,
	surface: { type: 'terran' },
	...place
});
const star = planet(400, {
	surface: { type: 'star', light: 1.2, lightReach: 4, colors: { light: [1, 1, 1] } }
});
const pulled = (objects, place, acceleration = 1000, gravity = 1) => {
	const s = ship(place);
	pullShip(s, objects, gravity, acceleration, 1);
	return s;
};

describe('Gravity', () => {
	test('is off unless a system has it, but for black holes, and pulls harder the more it has', () => {
		const at = (gravity) => pulled([planet(400)], { x: 400 }, 1000, gravity).vx;
		assert.equal(at(0), 0);
		close(at(3), at(1) * 3);
		const far = { kind: 'phenomenon', radius: 25, x: 0, y: 0 };
		const near = (phenomenon, gravity) =>
			pulled([{ ...far, phenomenon }], { x: 200 }, 1000, gravity).vx;
		assert.ok(near('black-hole', 0) < 0);
		close(near('black-hole', 0), near('black-hole', 1));
		assert.ok(near('black-hole', 2) < near('black-hole', 1));
		assert.equal(near('neutron-star', 0), 0);
		assert.equal(savedGravity({}), 0);
		assert.equal(savedGravity({ gravity: 2 }), 2);
		assert.equal(savedGravity({ gravity: 99 }), 0);
	});

	test('pulls toward a planet, hardest at its edge and not at all at its middle or far away', () => {
		const world = [planet(100)];
		const at = (x) => -pulled(world, { x }).vx;
		assert.ok(at(100) > at(150) && at(150) > at(250) && at(250) > 0);
		assert.ok(at(100) > at(50) && at(50) > 0);
		close(at(0), 0);
		close(at(300), 0);
		close(pulled(world, { x: 150 }).vy, 0);
	});

	test('bigger planets pull harder, stars harder still, and pulls from both sides cancel out', () => {
		assert.ok(pulled([planet(400)], { x: 400 }).vx < pulled([planet(100)], { x: 100 }).vx);
		assert.ok(pulled([star], { x: 400 }).vx < pulled([planet(400)], { x: 400 }).vx);
		close(pulled([planet(100, { x: -150 }), planet(100, { x: 150 })], {}).vx, 0);
	});

	test('moons, stations and wormholes do not pull, black holes and neutron stars do', () => {
		const phenomenon = (id) => ({ kind: 'phenomenon', phenomenon: id, radius: 25, x: 0, y: 0 });
		const still = [
			planet(60),
			planet(275, { kind: 'station' }),
			phenomenon('wormhole'),
			phenomenon('pinwheel')
		];
		for (const object of still) assert.equal(pulled([object], { x: 70 }).vx, 0);
		for (const id of ['black-hole', 'microquasar', 'neutron-star'])
			assert.ok(pulled([phenomenon(id)], { x: 200 }).vx < 0);
	});

	test('never takes more than its share of a ship’s acceleration, anywhere', () => {
		const { acceleration } = SHIPS.spearhead.stats;
		for (const { objects } of SYSTEMS)
			for (const { x, y, radius } of objects) {
				const s = pulled(objects, { x: x + radius, y }, acceleration, GRAVITY.max);
				const most = acceleration * MOST_PULL * GRAVITY.max;
				assert.ok(Math.hypot(s.vx, s.vy) <= most + 1e-9);
			}
	});

	test('a pass at speed bends a little, and a ship at rest at the edge can fly away', () => {
		const { acceleration, maxSpeed } = SHIPS.shuttle.stats;
		const passing = ship({ x: -1200, y: 500, vx: 400 });
		while (passing.x < 1200) {
			pullShip(passing, [star], 1, acceleration, 1 / 60);
			fly(passing, acceleration, maxSpeed, 1 / 60);
		}
		const bend = Math.atan2(-passing.vy, passing.vx);
		assert.ok(bend > 0.04 && bend < 0.2, `bent by ${bend}`);
		const leaving = ship({ y: -400, thrust: true });
		for (let i = 0; i < 60 * 6; i++) {
			pullShip(leaving, [star], GRAVITY.max, acceleration, 1 / 60);
			fly(leaving, acceleration, maxSpeed, 1 / 60);
		}
		assert.ok(leaving.y < -1200);
	});
});

describe('Distortion', () => {
	const place = (phenomenon, radius) => [{ kind: 'phenomenon', phenomenon, radius, x: 0, y: 0 }];

	test('grows toward the middle of a black hole or neutron star, and nothing else has any', () => {
		for (const objects of [place('black-hole', 575), place('neutron-star', 125)]) {
			const at = (x) => distortionNear({ x, y: 0 }, objects);
			assert.equal(at(1200), 0);
			assert.ok(at(800) > 0 && at(400) > at(800) && at(0) > at(400) && at(0) <= 1);
		}
		const hole = (radius, x) => distortionNear({ x, y: 0 }, place('black-hole', radius));
		close(hole(1200, 1200), hole(550, 550));
		assert.equal(hole(550, 770), 0);
		assert.equal(distortionNear({ x: 0, y: 0 }, [planet(400), star, ...place('comet', 14)]), 0);
	});

	test('comes and goes with an anomaly', () => {
		const at = (age, x = 0) => distortionOf('fold', { x, y: 0 }, { x: 0, y: 0 }, age);
		assert.equal(at(0), 0);
		assert.equal(at(1), 0);
		assert.ok(at(0.5) > at(0.1) && at(0.1) > 0);
		assert.equal(at(0.5, 2000), 0);
	});
});
