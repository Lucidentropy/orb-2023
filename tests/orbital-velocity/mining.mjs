import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data, page, server } from './game.mjs';

const { ASTEROID_CLASSES, ASTEROID_LAYERS, ROCK_KINDS } = await data('asteroids');
const { ASTEROID_SETUPS, readRocks, rocksFrom, setupOf } = await data('asteroidSetups');
const { CARGO_GROUPS } = await data('cargoGroups');
const { GOODS, marketOf, TRADE_GOODS } = await data('goods');
const { LODE_COLORS, lodeOf, MINERS } = await data('mining');
const { factionOf } = await data('regions');
const { SYSTEMS } = await data('systems/index');
const { asteroidSteps, scatterAsteroids } = await page('asteroids.ts');
const { breakRock } = await page('rockPieces.ts');
const { Crates } = await page('crates.ts');
const { Markets } = await server('ovMarkets');

const ports = SYSTEMS.flatMap((system) => system.objects.map((port) => ({ system, port })));
const field = (changes) => ({
	seed: 3,
	counts: { huge: 2, large: 20, medium: 60, small: 80 },
	materials: { stone: 1 },
	...changes
});
const at = (rocks, depth) => rocks.filter((rock) => rock.depth === depth).length;

describe('Asteroid fields', () => {
	test('each layer has its own number of rocks', () => {
		const [back, level, front] = ASTEROID_LAYERS.map(({ depth }) => depth);
		const bare = scatterAsteroids(field({ layers: { back: 0, level: 1, front: 0 } }), []);
		assert.deepEqual([at(bare, back), at(bare, front)], [0, 0]);
		assert.ok(at(bare, level) > 0);
		const thick = scatterAsteroids(field({ layers: { back: 3, level: 1, front: 3 } }), []);
		const usual = scatterAsteroids(field(), []);
		assert.ok(at(thick, back) > at(usual, back) * 2);
		assert.ok(at(thick, front) > at(usual, front) * 2);
		assert.equal(
			scatterAsteroids(field({ layers: { back: 0, level: 0, front: 0 } }), []).length,
			0
		);
	});
	test('rocks are rare close to stars and planets, but none go missing', () => {
		const thin = { x: 1500, y: 0, radius: 600, world: true };
		const near = (rocks) =>
			rocks.filter((rock) => Math.hypot(rock.x - thin.x, rock.y) - rock.radius < 1300).length;
		const many = field({ counts: { huge: 2, large: 40, medium: 250, small: 600 } });
		const usual = scatterAsteroids(many, [{ ...thin, world: false }]);
		const thinned = scatterAsteroids(many, [thin]);
		assert.ok(near(thinned) < near(usual) / 2);
		assert.equal(thinned.length, usual.length);
		assert.deepEqual(scatterAsteroids(many, [thin]), thinned);
		const belt = { ...many, belt: [500, 3000] };
		assert.deepEqual(
			scatterAsteroids(belt, [thin]),
			scatterAsteroids(belt, [{ ...thin, world: false }])
		);
	});
	test('every setup can be saved, and is known again whatever its numbers', () => {
		for (const id of Object.keys(ASTEROID_SETUPS)) {
			assert.deepEqual(
				readRocks(JSON.parse(JSON.stringify(rocksFrom(id, 'many')))),
				rocksFrom(id, 'many')
			);
			assert.equal(setupOf(rocksFrom(id, 'few')), id);
		}
		assert.equal(
			readRocks({ ...rocksFrom('icy', 'some'), layers: { back: 9, level: 1, front: 1 } }),
			null
		);
		assert.equal(readRocks({ ...rocksFrom('icy', 'some'), materials: { cheese: 1 } }), null);
	});
	test('rocks come in the styles of their material, and some are mixed', () => {
		const rocks = scatterAsteroids(field({ materials: { stone: 1, crystal: 1 } }), []);
		const styles = Object.values(ASTEROID_CLASSES).flatMap((type) => type.styles);
		for (const { shape, material } of rocks)
			assert.ok(ROCK_KINDS[material].styles.includes(styles[shape]));
		const mixed = rocks.filter((rock) => rock.mixed);
		assert.ok(mixed.length > 10 && mixed.length < rocks.length / 2);
		assert.ok(mixed.every(({ mixed, material, vein }) => vein && mixed !== material));
	});
	test('every style builds a whole mesh', () => {
		for (const style of new Set(ASTEROID_CLASSES.large.styles)) {
			const steps = asteroidSteps(5, { ...ASTEROID_CLASSES.large, detail: 2 }, style);
			let step = steps.next();
			while (!step.done) step = steps.next();
			const { vertices, veins } = step.value;
			assert.equal(vertices.length, veins.length * 7);
			assert.ok([...vertices, ...veins].every(Number.isFinite));
		}
	});
	test('a mixed rock breaks into both of its materials', () => {
		const rock = {
			x: 0,
			y: 0,
			radius: 100,
			phase: 1,
			color: [0.2, 0.2, 0.2],
			material: 'stone',
			mixed: 'copper',
			vein: [0, 0.2, 0]
		};
		const seen = new Set(
			Array.from({ length: 30 }, () => breakRock(rock, () => 0)).flatMap((pieces) =>
				pieces.map(({ material, mixed }) => `${material}:${mixed ?? ''}`)
			)
		);
		assert.deepEqual([...seen].sort(), ['copper:', 'stone:', 'stone:copper']);
	});
});

describe('What comes out of rocks', () => {
	test('a rock always holds the same, and big ones hold more', () => {
		const tonsIn = (radius) => {
			let tons = 0;
			for (let phase = 0; phase < 400; phase++) {
				const rock = { phase, radius, material: 'metal' };
				assert.deepEqual(lodeOf(rock), lodeOf(rock));
				tons += lodeOf(rock)?.tons ?? 0;
			}
			return tons;
		};
		assert.equal(tonsIn(10), 0);
		assert.ok(tonsIn(100) > tonsIn(30) * 2);
	});
	test('lumps are only pulled in by a scoop, and only with room for them', () => {
		const run = (pull, room) => {
			const crates = new Crates();
			crates.drop({ x: 300, y: 0, radius: 40 }, 'copper', 5);
			const me = { x: 0, y: 0, vx: 0, vy: 0, reach: 30, pull };
			let tons = 0;
			for (let i = 0; i < 60 * 8; i++)
				for (const one of crates.step(1 / 60, me, true, () => room).taken) tons += one.tons;
			return tons;
		};
		assert.equal(run(400, 100), 5);
		assert.equal(run(0, 100), 0);
		assert.equal(run(400, 0), 0);
	});
	test('every mineral has a color, a buyer and a place in the minerals hold', () => {
		const minerals = Object.values(GOODS).filter((good) => good.mined);
		const aging = Object.values(GOODS).filter(({ turns, made }) => turns || made);
		const known = minerals.length + aging.length + TRADE_GOODS.length;
		assert.equal(known, Object.keys(GOODS).length);
		for (const { id } of minerals) {
			assert.ok(LODE_COLORS[id]);
			assert.ok(CARGO_GROUPS.minerals.goods.includes(id));
			assert.ok(ports.some(({ port }) => marketOf(port)[id]));
		}
	});
	test('the miners’ faction pays the high price for every mineral', () => {
		const theirs = ports.filter(
			({ system, port }) => factionOf(system) === MINERS.faction && marketOf(port).copper
		);
		assert.ok(theirs.length);
		for (const { port } of theirs)
			for (const { id, mined } of Object.values(GOODS))
				if (mined) assert.equal(marketOf(port)[id], 'high');
		const [{ port }] = theirs;
		const sold = new Markets(true).trade(port, 'platinum', -10);
		assert.ok(sold > GOODS.platinum.base * 12);
	});
});
