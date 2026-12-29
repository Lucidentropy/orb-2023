import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { close, data, logic, page } from './game.mjs';

const { SYSTEMS, findSystem, pathBetween } = await data('systems/index');
const { generateSystem } = await data('systems/generate');
const {
	moveObjects,
	motionOf,
	readOrbit,
	setOrbit,
	withSpeed,
	letGo,
	restingPlace,
	orbitDistance,
	orbitThrough,
	placeAt,
	sweptAreas
} = await data('orbits');
const { isCloud } = await data('phenomena');
const { savedProps } = await data('objectTuning');
const { ORBIT_GROWTH, PLANET_SIZE, STAR_SIZE, SYSTEM_EDGE, SYSTEM_RADIUS } = await data('space');
const { systemRadius } = await data('systemEdge');
const { newObjectEntry, withAdded, takenFrom, putBack, takeOut, newObjectId } =
	await data('addedObjects');
const { scatterAsteroids, generateAsteroid } = await page('asteroids.ts');
const { ASTEROID_CLASSES, ASTEROID_CLEARANCE } = await data('asteroids');
const { SHIPS } = await data('ships');
const { RING_STYLES, fillRings, restyleRings, ringStyleOf } = await data('ringLooks');
const { PLANET_LOOKS } = await data('planets');
const { readPlanetLook } = await data('lookTuning');
const { randomLook } = await logic('randomLook');
const { seededRandom } = await logic('random');
const { randomPlanet } = await page('menuPlanet.ts');
const { buildShipMesh, SHIP_FLOATS, DETAIL_LEVELS } = await page('modelMesh.ts');
const { STATIONS, placeStation, startingStationLook } = await data('stations');
const { buildStationMesh, meshReach, STATION_LAYOUT, STATION_PIXELS } =
	await page('stationMesh.ts');
const { isNoticed, RELIC_NOTICED, relicOf, RELICS } = await data('relics');
const { objectLine } = await data('spaceObjects');
const { codexSections } = await data('codex');
const { WHALE, WHALE_WINDOW, visitIn, whaleIn, whaleAt } = await data('whale');
const { ANOMALIES, ANOMALY_HOURS, rollAnomaly, anomalyNear } = await data('anomalies');

describe('System map and generation', () => {
	test('relics only show up from close by, and never in what players can look up', () => {
		for (const id of Object.keys(RELICS)) {
			const relic = placeStation(id, { id: `test-${id}`, name: RELICS[id].name, x: 5000, y: 0 });
			assert.equal(relicOf(relic), RELICS[id]);
			assert.ok(!relic.landable && RELICS[id].asks.length);
			assert.ok(!isNoticed(relic, { x: 5000 - RELIC_NOTICED - 1, y: 0 }));
			assert.ok(isNoticed(relic, { x: 5000 - RELIC_NOTICED + 1, y: 0 }));
			assert.ok(!objectLine(false).slots.some((slot) => slot.id === id));
			assert.ok(objectLine(false, true).slots.some((slot) => slot.id === id));
			const home = findSystem('home');
			home.objects.push(relic);
			try {
				const named = (admin) =>
					JSON.stringify(codexSections({ admin, dates: null, explored: ['home'] })).includes(
						relic.name
					);
				assert.ok(!named(false) && named(true), id);
			} finally {
				home.objects.pop();
			}
		}
		assert.ok(isNoticed(findSystem('home').objects[0], { x: 1e6, y: 0 }));
	});

	test('system IDs and local object IDs are unique, and links, gates and orbit parents resolve', () => {
		assert.equal(new Set(SYSTEMS.map((s) => s.id)).size, SYSTEMS.length);
		for (const system of SYSTEMS) {
			const objects = new Map(system.objects.map((o) => [o.id, o]));
			assert.equal(objects.size, system.objects.length, system.id);
			for (const id of system.links) assert.ok(findSystem(id), system.id + ' -> ' + id);
			for (const object of objects.values()) {
				const key = system.id + '/' + object.id;
				const { gateway } = object;
				if (gateway)
					assert.ok(
						findSystem(gateway.system)?.objects.some((o) => o.id === gateway.object),
						key
					);
				const seen = new Set();
				let parent = object;
				while (parent.orbit?.parent) {
					assert.ok(!seen.has(parent), 'orbit cycle at ' + key);
					seen.add(parent);
					parent = objects.get(parent.orbit.parent);
					assert.ok(parent, 'missing parent of ' + key);
				}
			}
		}
	});
	test('routing takes the fewest ordinary jumps and distinguishes no travel from unreachable', () => {
		const home = findSystem('home');
		const sol = findSystem('sol');
		assert.deepEqual(pathBetween(home, home), []);
		assert.deepEqual(
			pathBetween(home, sol).map((s) => s.id),
			['ember', 'marigold', 'sol']
		);
		assert.equal(pathBetween({ links: [] }, sol), null);
	});
	test('what orbits a planet is further out when planets are bigger, and files keep their own numbers', () => {
		const { objects } = structuredClone(findSystem('home'));
		const [planet, port] = ['orb-prime', 'orb-station'].map((id) =>
			objects.find((o) => o.id === id)
		);
		const growth = 1 + (PLANET_SIZE - 1) * ORBIT_GROWTH;
		assert.equal(savedProps(planet).radius * PLANET_SIZE, planet.radius);
		assert.equal(orbitDistance(port.orbit, planet), port.orbit.distance * growth);
		moveObjects(objects, 1700000000000);
		const again = orbitThrough(port.orbit, objects, port, 1700000000000);
		assert.ok(Math.abs(again.distance - port.orbit.distance) <= 1);
	});
	test('systems reach farther around bigger stars, farthest without one, and always past what is in them', () => {
		const around = (radius) => {
			const system = structuredClone(findSystem('ashfall'));
			system.objects = system.objects.filter(({ id }) => id === 'ashfall-star');
			system.objects[0].radius = radius * STAR_SIZE;
			system.objects[0].surface.companion = 0;
			return systemRadius(system);
		};
		close(around(SYSTEM_EDGE.usualStar), SYSTEM_RADIUS);
		assert.ok(around(250) < around(400) && around(400) < around(460));
		assert.equal(around(80), SYSTEM_EDGE.least);
		const starless = { ...findSystem('ashfall'), objects: [] };
		assert.equal(systemRadius(starless), SYSTEM_EDGE.starless);
		assert.equal(systemRadius({ ...starless, radius: 4000 }), 4000);
		assert.equal(systemRadius(null), SYSTEM_RADIUS);
		for (const system of SYSTEMS)
			for (const { x, y, radius } of sweptAreas(system.objects))
				assert.ok(Math.hypot(x, y) + radius < systemRadius(system), system.id);
	});
	test('planets, moons and stations never pass over what they don’t go around', () => {
		for (const system of SYSTEMS) {
			const solid = system.objects.filter((o) => !isCloud(o) && o.phenomenon !== 'comet');
			for (let turn = 0; turn < 40; turn++) {
				const at = solid.map((o) => placeAt(o, system.objects, turn * 7919_000_003));
				solid.forEach((one, i) =>
					solid.slice(i + 1).forEach((other, j) => {
						if (one.orbit?.parent === other.id || other.orbit?.parent === one.id) return;
						const [a, b] = [at[i], at[i + 1 + j]];
						const between = Math.hypot(a.x - b.x, a.y - b.y);
						assert.ok(between > one.radius + other.radius, `${one.id} and ${other.id}`);
					})
				);
			}
		}
	});
	test('planets keep well apart from each other and from their star', () => {
		for (const { name, objects } of SYSTEMS) {
			const worlds = objects.filter((o) => o.kind === 'planet' && o.orbit);
			const planets = worlds.filter((o) => !worlds.some(({ id }) => id === o.orbit.parent));
			const star = objects.find((o) => o.surface?.type === 'star' && !o.orbit);
			const edges = planets
				.map(({ radius, orbit: { distance } }) => [distance - radius, distance + radius])
				.toSorted(([one], [other]) => one - other);
			edges.forEach(([inner], i) => {
				if (i) assert.ok(inner - edges[i - 1][1] >= 800, name);
				else if (star) assert.ok(inner - star.radius >= 850, name);
			});
		}
	});
	test('small stations go around moons in some systems, one to a moon and smaller than it', () => {
		const taken = SYSTEMS.flatMap(({ objects }) => {
			const parentOf = ({ orbit }) => objects.find(({ id }) => id === orbit?.parent);
			return objects.flatMap((station) => {
				const moon = parentOf(station);
				const planet = moon && parentOf(moon);
				if (station.kind !== 'station' || planet?.kind !== 'planet') return [];
				if (planet.surface.type === 'star') return [];
				assert.ok(station.radius < moon.radius, station.id);
				return [moon.id];
			});
		});
		assert.ok(taken.length >= 10 && taken.length < SYSTEMS.length / 4, `${taken.length}`);
		assert.equal(new Set(taken).size, taken.length);
	});
	test('seeded systems reproduce object layouts and apply saved changes without rerolling neighbors', () => {
		const recipe = {
			id: 'test',
			name: 'Test',
			map: { x: 0, y: 0 },
			links: [],
			seed: 71,
			planets: [3, 3],
			stations: [1, 1],
			asteroids: 'few'
		};
		const original = generateSystem(recipe, {});
		assert.deepEqual(generateSystem(recipe, {}), original);
		const station = original.objects.find((o) => o.kind === 'station');
		const edited = generateSystem(recipe, { [station.id]: { name: 'Rebuilt' } });
		assert.equal(edited.objects.find((o) => o.id === station.id).name, 'Rebuilt');
		assert.deepEqual(
			edited.objects.filter((o) => o.id !== station.id),
			original.objects.filter((o) => o !== station)
		);
	});
});

describe('Planet rings', () => {
	const ringed = (rings) => ({ ...PLANET_LOOKS.ringedGiant, rings });
	test('every style can be saved, and is recognized whatever its seed and direction', () => {
		for (const [id, { look }] of Object.entries(RING_STYLES)) {
			assert.deepEqual(readPlanetLook(ringed(look))?.rings, look, id);
			const turned = { ...RING_STYLES.banded.look, seed: 9, tilt: 0.5, angle: -0.5 };
			const rings = restyleRings(turned, id);
			assert.deepEqual([rings.seed, rings.tilt, rings.angle], [9, 0.5, -0.5], id);
			assert.equal(ringStyleOf(rings), id);
			assert.equal(ringStyleOf({ ...rings, opacity: 0.123 }), null, id);
		}
	});
	test('rings saved without the newer settings stay plain bands', () => {
		const { look } = RING_STYLES.banded;
		const { seed, inner, outer, gap, gapWidth, ringlets, opacity, tilt, angle } = look;
		const { primary, secondary } = look.colors;
		const old = { seed, inner, outer, gap, gapWidth, ringlets, opacity, tilt, angle };
		assert.deepEqual(fillRings({ ...old, colors: { primary, secondary } }), look);
	});
	test('title screen planets come with every feature of rings, thin and wide, within reach', () => {
		const found = [];
		for (let seed = 0; seed < 1500; seed++) {
			const { rings } = randomPlanet(seededRandom(seed));
			if (!rings) continue;
			assert.ok(rings.inner >= 1.1 && rings.inner < rings.outer && rings.outer < 1.481);
			found.push(rings);
		}
		const extras = ['softness', 'gaps', 'accents', 'clumps', 'waves', 'rocks', 'sparkle', 'glow'];
		for (const key of extras) assert.ok(found.filter((rings) => rings[key] > 0.2).length > 10, key);
		const widths = found.map(({ inner, outer }) => outer - inner);
		assert.ok(Math.min(...widths) < 0.08 && Math.max(...widths) > 0.35);
		assert.ok(found.some(({ contrast }) => contrast < 0.2));
		assert.ok(found.some(({ contrast }) => contrast > 0.9));
	});
	test('random rings are allowed, and never change what is made after them', () => {
		for (let seed = 1; seed <= 200; seed++) {
			let draws = 0;
			const from = seededRandom(seed);
			const count = () => (draws++, from());
			const look = randomLook(PLANET_LOOKS.ringedGiant, count);
			const withRings = draws;
			assert.ok(readPlanetLook(look), 'seed ' + seed);
			draws = 0;
			randomLook(ringed(null), count);
			assert.equal(withRings - draws, 23);
		}
	});
});

const orbit = { parent: null, distance: 1000, speed: 0.1, angle: 0, start: 0, tilt: 0 };
function family() {
	const planet = { id: 'planet', x: 20, y: 50, orbit: { ...orbit } };
	const moon = {
		id: 'moon',
		x: 1,
		y: 2,
		orbit: { ...orbit, parent: 'planet', distance: 100, speed: -0.05 }
	};
	const satellite = { id: 'sat', x: 0, y: 0, orbit: { ...orbit, parent: 'moon', distance: 10 } };
	return { planet, moon, satellite, objects: [satellite, moon, planet] };
}

describe('Orbits and system editing', () => {
	test('children inherit parent motion even when loaded first, independent of frame history', () => {
		const { objects, moon, satellite } = family();
		moveObjects(objects, 0);
		close(moon.x, 1100);
		close(motionOf(moon).vy, 95);
		close(satellite.x, 1110);
		close(motionOf(satellite).vy, 96);
		moveObjects(objects, 1700000000000);
		moveObjects(objects, 0);
		close(moon.x, 1100);
		close(motionOf(moon).vy, 95);
	});
	test('invalid parent chains and out-of-range values differ from explicitly removing an orbit', () => {
		const { objects, planet, moon } = family();
		for (const parent of ['missing', 'planet', 'moon', 'sat']) {
			assert.equal(readOrbit({ ...orbit, parent }, planet, objects), undefined, parent);
		}
		assert.equal(readOrbit({ ...orbit, speed: 1 }, planet, objects), undefined);
		assert.equal(readOrbit(null, planet, objects), null);
		assert.deepEqual(readOrbit(moon.orbit, moon, objects), moon.orbit);
	});
	test('changing direction keeps the current position and disabling orbit restores the original one', () => {
		const { planet, objects } = family();
		const time = 123456;
		moveObjects(objects, time);
		const { x, y } = planet;
		setOrbit(planet, withSpeed(planet.orbit, -0.04, time));
		moveObjects(objects, time);
		close(planet.x, x, 0.01);
		close(planet.y, y, 0.01);
		assert.deepEqual(restingPlace(planet), { x: 20, y: 50 });
		setOrbit(planet, null);
		assert.deepEqual([planet.x, planet.y], [20, 50]);
		assert.deepEqual(motionOf(planet), { vx: 0, vy: 0, depth: 0 });
	});
	test('removing an orbiting parent preserves the child position and leaves grandchildren attached', () => {
		const { objects, planet, moon, satellite } = family();
		moveObjects(objects, 0);
		assert.deepEqual(letGo(planet, objects, 0), [moon]);
		assert.equal(moon.orbit.parent, null);
		assert.equal(satellite.orbit.parent, moon.id);
		moveObjects([moon, satellite], 0);
		close(moon.x, 1100);
		close(satellite.x, 1110);
	});
	test('added objects survive save, removal and restoration without ID collisions or dangling parents', () => {
		const entry = newObjectEntry({ kind: 'planet', style: 'earthlike' }, 'New World', 22.7, -1.2);
		const id = newObjectId('home', entry.name, []);
		const objects = withAdded(
			{ [id]: { ...entry, orbit: { ...orbit, parent: 'gone' } }, removed: [id] },
			[]
		);
		assert.equal(objects.length, 0);
		const [world] = takenFrom(objects);
		putBack(world, objects);
		assert.deepEqual([world.kind, world.x, world.y, world.orbit.parent], ['planet', 23, -1, null]);
		assert.equal(takenFrom(objects).length, 0);
		assert.notEqual(newObjectId('home', 'New World!', objects), id);
		takeOut(world, objects);
		assert.deepEqual(takenFrom(objects), [world]);
		assert.equal(objects.length, 0);
	});
});

describe('Procedural geometry', () => {
	test('seeded asteroid belts respect their boundaries, object clearance and each other', () => {
		const field = {
			seed: 18,
			counts: { large: 2, medium: 5, small: 20 },
			belt: [500, 1600],
			materials: { stone: 1 }
		};
		const port = { x: 700, y: 50, radius: 400 };
		const rocks = scatterAsteroids(field, [port]);
		assert.equal(rocks.length, 27);
		assert.deepEqual(scatterAsteroids(field, [port]), rocks);
		for (const [i, rock] of rocks.entries()) {
			const { x, y, radius } = rock;
			const r = Math.hypot(x, y);
			assert.ok(r - radius >= 500 && r + radius <= 1600);
			assert.ok(Math.hypot(x - port.x, y - port.y) >= radius + port.radius + ASTEROID_CLEARANCE);
			for (const other of rocks.slice(0, i))
				assert.ok(Math.hypot(x - other.x, y - other.y) >= radius + other.radius);
		}
		assert.deepEqual(scatterAsteroids(field, [{ x: 0, y: 0, radius: 2000 }]), []);
	});
	test('each asteroid size builds finite vertices and complete, in-bounds triangles', () => {
		for (const [size, type] of Object.entries(ASTEROID_CLASSES)) {
			const { vertices, indices } = generateAsteroid(12, type);
			assert.ok(
				vertices.length > 0 && vertices.length % 7 === 0 && vertices.every(Number.isFinite),
				size
			);
			assert.ok(indices.length > 0 && indices.length % 3 === 0, size);
			assert.ok(
				indices.every((index) => index < vertices.length / 7),
				size
			);
		}
	});
	test('all ship models produce complete finite triangles at every detail level', () => {
		for (const { id, model, look } of Object.values(SHIPS)) {
			const shape = model.build(look.details);
			for (const level of DETAIL_LEVELS) {
				const mesh = buildShipMesh(shape, look.colors, level);
				assert.ok(mesh.length > 0 && mesh.length % (3 * SHIP_FLOATS) === 0, id);
				assert.ok(mesh.every(Number.isFinite), id + ' detail ' + level.round);
			}
		}
	});
	test('stations far away keep their shape with a fraction of the triangles', async () => {
		const floats = 3 * STATION_LAYOUT.reduce((sum, size) => sum + size, 0);
		const counted = {};
		for (const [id, { model }] of Object.entries(STATIONS)) {
			const parts = { detail: model.detail, parts: model.parts(startingStationLook(id).counts) };
			const levels = [];
			for (const pixels of STATION_PIXELS) {
				const meshes = [false, true].map((spins) =>
					buildStationMesh(parts, spins, async () => {}, pixels)
				);
				const [fixed, spinning] = await Promise.all(meshes);
				for (const mesh of [fixed, spinning]) {
					assert.equal(mesh.length % floats, 0, id);
					assert.ok(mesh.every(Number.isFinite), id);
				}
				levels.push({
					triangles: (fixed.length + spinning.length) / floats,
					reach: Math.max(meshReach(fixed), meshReach(spinning))
				});
			}
			const [near, , far] = levels;
			assert.ok(far.triangles < near.triangles, id);
			assert.ok(Math.abs(far.reach - near.reach) < 0.02, `${id} ${near.reach} ${far.reach}`);
			counted[id] = far.triangles;
		}
		const most = Math.max(...Object.values(counted));
		assert.ok(most < 35_000, JSON.stringify(counted));
	});
	test('Spearhead faces wind outward for back-face culling, including mirrored engines', () => {
		const { model, look } = SHIPS.spearhead;
		const stride = SHIP_FLOATS;
		for (let engine = 0; engine <= model.details.engine.max; engine++) {
			const shape = model.build({ ...look.details, engine });
			for (const level of DETAIL_LEVELS) {
				const mesh = buildShipMesh(shape, look.colors, level);
				for (let i = 0; i < mesh.length; i += 3 * stride) {
					// The cross product of the edges must point along the vertex normal.
					// A triangle at the pole of a sphere can collapse to a line.
					const j = i + stride;
					const k = j + stride;
					const ax = mesh[j] - mesh[i];
					const ay = mesh[j + 1] - mesh[i + 1];
					const az = mesh[j + 2] - mesh[i + 2];
					const bx = mesh[k] - mesh[i];
					const by = mesh[k + 1] - mesh[i + 1];
					const bz = mesh[k + 2] - mesh[i + 2];
					const dot =
						(ay * bz - az * by) * mesh[i + 3] +
						(az * bx - ax * bz) * mesh[i + 4] +
						(ax * by - ay * bx) * mesh[i + 5];
					assert.ok(dot >= -1e-10, `engine ${engine}, detail ${level.round}, offset ${i}`);
				}
			}
		}
	});
});

describe('Anomalies', () => {
	test('one happens about as often as it should, and never one with its own schedule', () => {
		const random = seededRandom(7);
		const seen = {};
		const [hours, dt] = [20_000, 60];
		for (let t = 0; t < hours * 3600; t += dt) {
			const id = rollAnomaly(random, dt);
			if (id) seen[id] = (seen[id] ?? 0) + 1;
		}
		const total = Object.values(seen).reduce((a, b) => a + b, 0);
		assert.ok(Math.abs(total / (hours / ANOMALY_HOURS) - 1) < 0.1, `${total}`);
		for (const [id, { scheduled }] of Object.entries(ANOMALIES))
			assert.equal(!!seen[id], !scheduled, id);
	});
	test('it starts near the ship and lasts as long as its kind does', () => {
		const random = seededRandom(3);
		for (const [id, { scheduled, seconds, away }] of Object.entries(ANOMALIES)) {
			const started = anomalyNear(random, id, 'one', { x: 100, y: -50 });
			if (scheduled) assert.equal(started, null);
			else {
				const far = Math.hypot(started.x - 100, started.y + 50);
				assert.ok(far >= away[0] - 1e-6 && far <= away[1] + 1e-6);
				assert.ok(started.seconds >= seconds[0] && started.seconds <= seconds[1]);
			}
		}
	});
});

describe('The whale', () => {
	const windows = Array.from({ length: 300 }, (_, i) => 2_900_000 + i);
	test('it comes up once in each window, in a real system, and is gone before the next', () => {
		const systems = new Set();
		for (const window of windows) {
			const visit = visitIn(window);
			systems.add(visit.system);
			assert.ok(findSystem(visit.system), visit.system);
			assert.ok(visit.start >= window * WHALE_WINDOW);
			assert.ok(visit.start + visit.seconds * 1000 <= (window + 1) * WHALE_WINDOW);
			assert.deepEqual(whaleIn(visit.system, visit.start + 1000), visit);
			assert.equal(whaleIn(visit.system, visit.start - 1), null);
			assert.equal(whaleIn(visit.system, visit.start + visit.seconds * 1000), null);
			assert.equal(whaleIn('nowhere', visit.start + 1000), null);
		}
		assert.ok(systems.size > SYSTEMS.length * 0.65, 'it gets around');
	});
	test('it swims smoothly, stays within reach, and starts and ends outside our space', () => {
		for (const window of windows.slice(0, 40)) {
			const visit = visitIn(window);
			let before = null;
			for (let t = 0; t < visit.seconds; t += 0.25) {
				const pose = whaleAt(visit, visit.start + t * 1000);
				assert.ok(Object.values(pose).every(Number.isFinite));
				assert.ok(Math.hypot(pose.x, pose.y) < 3200);
				if (before) {
					const moved = Math.hypot(pose.x - before.x, pose.y - before.y);
					assert.ok(moved > 0 && moved < WHALE.speed * 0.25 * 1.6, `${moved} px`);
					assert.ok(Math.abs(pose.depth - before.depth) < 0.05);
					assert.ok(Math.abs(pose.roll - before.roll) < 0.1);
				}
				before = pose;
			}
			assert.ok(whaleAt(visit, visit.start).depth >= 0.75);
			assert.ok(before.depth < -0.9);
			const swimming = whaleAt(visit, visit.start + 60_000);
			assert.ok(Math.abs(swimming.depth) < 0.05 && swimming.lean === 0);
		}
	});
});
