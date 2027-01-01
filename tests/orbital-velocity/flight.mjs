import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { close, data, logic, page, ship } from './game.mjs';

const {
	fly,
	brake,
	coast,
	driftWith,
	keepInSystem,
	approach,
	shortestTurn,
	distanceTo,
	landingSpot
} = await logic('flight');
const { Autopilot, lead } = await logic('autopilot');
const { Jump, clearPlace, distanceToJumpRange } = await logic('jump');
const { Follow, wayOutOf } = await logic('follow');
const { inLeap, leapOf, legsOf } = await logic('leaps');
const { MatchSpeed } = await logic('matchSpeed');
const { moveObjects, motionOf } = await data('orbits');
const { occluderOf, wayOut } = await logic('occlusion');
const { clicksThrough, closestLandable, isOccluded, objectAt, OCCLUDED, targetHint } =
	await page('targeting.ts');
const { Zoom } = await page('zoom.ts');
const { EdgeGrid } = await page('edgeGrid.ts');
const { contactLook } = await page('radar.ts');
const { dragMap, markAt, placeOnMap, WHOLE_SYSTEM, zoomMap } = await page('localMap.ts');
const { SHIPS } = await data('ships');
const { SYSTEM_RADIUS } = await data('space');
const { landingRoom, sizeClassOf } = await data('sizeClasses');
const {
	bearingTo,
	findSystem,
	pathBetween,
	STARTING_SYSTEM: HOME_SYSTEM,
	SYSTEMS
} = await data('systems/index');
const { placePhenomenon } = await data('phenomena');
const stats = { acceleration: 200, maxSpeed: 400, length: 34, turnRate: 3 };
const clear = () => null;

describe('Flight and docking', () => {
	test('steering across north takes the short turn even after multiple rotations', () => {
		close(shortestTurn(6 * Math.PI - 0.1, 0.1), 0.2);
		close(shortestTurn(0.1, -4 * Math.PI - 0.1), -0.2);
	});

	test('thrust accelerates north at angle zero and updates position in seconds', () => {
		const s = ship({ thrust: true, vx: 5 });
		fly(s, 100, 200, 0.5);
		assert.deepEqual([s.x, s.y, s.vx, s.vy], [2.5, -25, 5, -50]);
	});

	test('reverse thrust moves through a stop and backwards without turning the ship', () => {
		const s = ship({ angle: Math.PI / 2, vx: 30 });
		fly(s, 100, 60, 0.3, true);
		close(s.vx, 0);
		fly(s, 100, 60, 1, true);
		close(s.vx, -60);
		close(s.vy, 0);
		close(s.x, -60);
		assert.equal(s.angle, Math.PI / 2);
	});

	test('a ship without power slows to a stop within two screens, even a fast one', () => {
		for (const speed of [120, 440, 900, 1600]) {
			const s = ship({ vx: speed });
			for (let i = 0; i < 60 * 9; i++) coast(s, 1 / 60);
			assert.deepEqual([s.vx, s.vy, s.y], [0, 0, 0]);
			assert.ok(s.x > 0 && s.x < 2300, `${speed}: ${s.x}`);
		}
	});

	test('a ship alongside a drifting one keeps its place beside it until both have stopped', () => {
		const wreck = ship({ vx: 80, vy: -30 });
		const own = ship({ x: 60, y: 20, vx: 10 });
		const beside = { x: own.x - wreck.x, y: own.y - wreck.y };
		for (let i = 0; i < 60 * 9; i++) {
			driftWith(own, wreck, beside, 1 / 60);
			coast(wreck, 1 / 60);
			assert.ok(Math.hypot(own.x - wreck.x - 60, own.y - wreck.y - 20) < 0.1);
		}
		assert.ok(wreck.x > 50);
		assert.equal(Math.hypot(own.vx, own.vy), 0);
	});

	test('the edge of the system stops a ship going out, but not one going along it or back in', () => {
		const out = ship({ x: SYSTEM_RADIUS + 50, vx: 100, vy: 30 });
		keepInSystem(out, SYSTEM_RADIUS);
		assert.deepEqual([out.x, out.y, out.vx, out.vy], [SYSTEM_RADIUS, 0, 0, 30]);
		const back = ship({ x: SYSTEM_RADIUS + 50, vx: -100 });
		keepInSystem(back, SYSTEM_RADIUS);
		assert.deepEqual([back.x, back.vx], [SYSTEM_RADIUS, -100]);
		const inside = ship({ x: SYSTEM_RADIUS - 1, vx: 100 });
		keepInSystem(inside, SYSTEM_RADIUS);
		assert.deepEqual([inside.x, inside.vx], [SYSTEM_RADIUS - 1, 100]);
	});

	test('the net at the edge shows for ships that touch it, and fades once they leave', () => {
		const net = new EdgeGrid(null);
		const at = (x, more) => ship({ x, ...more });
		net.follow('inside', at(SYSTEM_RADIUS - 50));
		net.follow('jumping', at(SYSTEM_RADIUS + 50, { jumping: true }));
		net.follow('touching', at(SYSTEM_RADIUS));
		assert.deepEqual([...net.shown.keys()], ['touching']);
		const strongest = [];
		for (let i = 0; i < 90; i++) {
			net.step(1 / 30);
			net.follow('touching', at(SYSTEM_RADIUS));
			strongest.push(net.shown.get('touching'));
		}
		assert.ok(Math.max(...strongest) > strongest.at(-1) && strongest.at(-1) > 0);
		net.step(0.5);
		assert.ok(net.shown.get('touching') < strongest.at(-1));
		net.step(1);
		assert.equal(net.shown.size, 0);
	});

	test('speed is capped on the vector, preserving overspeed from an earlier boost', () => {
		const s = ship({ thrust: true, vx: 80, vy: -60 });
		fly(s, 100, 100, 1);
		close(Math.hypot(s.vx, s.vy), 100);
		close(s.vy / s.vx, -2);
		const boosted = ship({ vy: -180, thrust: true });
		fly(boosted, 50, 100, 1);
		assert.equal(boosted.vy, -180);
		boosted.thrust = false;
		fly(boosted, 50, 100, 1);
		assert.equal(boosted.y, -360);
	});

	test('braking preserves direction, stops without reversing and then disengages', () => {
		const s = ship({ vx: 30, vy: 40 });
		assert.equal(brake(s, 50, 0.5), true);
		assert.deepEqual([s.vx, s.vy], [15, 20]);
		brake(s, 50, 2);
		assert.equal(Math.hypot(s.vx, s.vy), 0);
		assert.equal(brake(s, 50, 1), false);
	});

	test('landing reach starts at the rim and includes the large ship shuttle allowance', () => {
		const port = { x: 0, y: 0, radius: 100 };
		assert.equal(distanceTo(port, ship()), 0);
		assert.equal(approach(port, ship({ x: 140, vx: 100 })), 'ready');
		assert.equal(approach(port, ship({ x: 140, vx: 100.1 })), 'fast');
		assert.equal(approach(port, ship({ x: 155 })), 'far');
		assert.equal(approach(port, ship({ x: 155 }), 15), 'ready');
	});

	test('landing and autopilot measure speed relative to an orbiting port', () => {
		const port = {
			kind: 'station',
			radius: 40,
			x: 0,
			y: 0,
			id: 'port',
			orbit: { parent: null, distance: 1500, angle: 0, start: 0, tilt: 0, speed: 0.1 }
		};
		moveObjects([port], 0);
		const s = ship({ x: 1500 });
		assert.equal(approach(port, s), 'fast');
		s.vy = 152;
		assert.equal(approach(port, s), 'ready');
		assert.ok(new Autopilot(port, true).steer(s, stats, 1 / 60, clear));
		close(s.vy, 150);
		close(s.vx, motionOf(port).vx);
	});

	test('the autopilot sets a ship down on the side of a planet it comes from', () => {
		const planet = { kind: 'planet', radius: 300, x: 0, y: 0, id: 'planet' };
		const room = landingRoom(SHIPS.shuttle, planet);
		for (const angle of [0, 2, 4]) {
			const s = ship({ x: Math.sin(angle) * 2000, y: -Math.cos(angle) * 2000 });
			const pilot = new Autopilot(planet, true, room);
			let seconds = 0;
			while (!pilot.steer(s, stats, 1 / 60, clear)) {
				fly(s, stats.acceleration, stats.maxSpeed, 1 / 60);
				assert.ok((seconds += 1 / 60) < 60);
			}
			const out = Math.hypot(s.x, s.y);
			assert.ok(out > 200 && out < 300, `${out} from the middle`);
			assert.ok((s.x * Math.sin(angle) - s.y * Math.cos(angle)) / out > 0.99);
		}
		assert.equal(landingRoom(SHIPS.shuttle, { ...planet, gateway: {} }), 0);
		const beside = landingSpot(planet, { x: 330, y: 0 }, room);
		close(beside.x, room);
		close(landingSpot(planet, { x: 0, y: 50 }, room).y, 50);
	});

	test('nearest destination uses edge distance, skips scenery and includes gateways', () => {
		const scenery = { x: 0, y: 0, radius: 5 };
		const planet = { x: 140, y: 0, radius: 120, landable: true };
		const gate = { x: 60, y: 0, radius: 20, gateway: { system: 'sol' } };
		assert.equal(closestLandable([scenery], ship()), null);
		assert.equal(closestLandable([scenery, gate, planet], ship()), planet);
		assert.equal(closestLandable([scenery, gate], ship()), gate);
	});

	test('targeting picks the top object without swallowing clicks through a remnant', () => {
		const planet = { x: 0, y: 0, radius: 200 };
		const cloud = { kind: 'phenomenon', phenomenon: 'remnant', x: 0, y: 0, radius: 1500 };
		assert.equal(objectAt([planet, cloud], 1, 1), cloud);
		assert.equal(objectAt([planet, cloud], 150, 0), planet);
		assert.equal(objectAt([planet, cloud], 400, 0), null);
	});

	test('a click reaches a station behind a ship, at once or the second time', () => {
		const station = { x: 0, y: 0, radius: 150 };
		assert.equal(clicksThrough(1000, station, null), true);
		assert.equal(clicksThrough(1000, station, 'object'), false);
		assert.equal(clicksThrough(50, station, null), false);
		assert.equal(clicksThrough(50, station, 'ship'), true);
	});

	test('the view goes by size without jumps, and every ship gets the same room to zoom', () => {
		const onesie = SHIPS.onesie.stats.length;
		const zoomOf = (length, deltaY) => {
			const zoom = new Zoom();
			zoom.wheel({ deltaY, deltaMode: 0 });
			for (let i = 0; i < 300; i++) zoom.step(1 / 30, length);
			return zoom.now;
		};
		const lengths = Object.values(SHIPS)
			.map(({ stats }) => stats.length)
			.toSorted((a, b) => a - b);
		assert.ok(Math.abs(zoomOf(SHIPS.shuttle.stats.length, 0) - 2.45) < 0.01);
		assert.ok(Math.abs(zoomOf(onesie, 0) * onesie - 153) < 1);
		assert.ok(lengths[1] >= 15, 'only the Onesie starts right up close');
		for (const [i, length] of lengths.entries()) {
			const start = zoomOf(length, 0);
			assert.ok(Math.abs(zoomOf(length, 5000) * 1.6 - start) < 0.02 * start);
			assert.ok(Math.abs(zoomOf(length, -5000) / 2.25 - start) < 0.02 * start);
			if (!i || lengths[i - 1] === onesie) continue;
			const before = zoomOf(lengths[i - 1], 0);
			assert.ok(start <= before, 'a bigger ship is seen from farther away');
			assert.ok(start * length >= before * lengths[i - 1], 'and still looks bigger');
		}
	});

	test('a jump starts a smooth close-up and restores the pilot’s chosen zoom', () => {
		const zoom = new Zoom(true);
		const length = 40;
		const dt = 1 / 60;
		zoom.hold(1.5);
		for (let frame = 0; frame < 180; frame++) zoom.step(dt, length);
		close(zoom.now, 1.5);
		zoom.frameShip(dt, length, 120);
		assert.ok(zoom.now > 1.5 && zoom.now < 3);
		for (let frame = 0; frame < 180; frame++) zoom.frameShip(dt, length, 120);
		close(zoom.now, 3);
		close(zoom.flight, 1.5);
		zoom.frameShip(dt, length);
		assert.ok(zoom.now > 1.5 && zoom.now < 3);
		for (let frame = 0; frame < 180; frame++) zoom.frameShip(dt, length);
		close(zoom.now, 1.5);
		zoom.frameShip(dt, length, 50);
		close(zoom.now, 1.5);
	});
});

describe('Ports behind something', () => {
	const surface = { type: 'star' };
	const planet = { id: 'planet', kind: 'planet', surface, x: 100, y: 0, radius: 600 };
	const station = (changes = {}) => ({
		id: 'station',
		kind: 'station',
		landable: true,
		x: 0,
		y: 0,
		radius: 75,
		orbit: { parent: 'planet', distance: 800, speed: 0.02, start: 0, tilt: 1.2, angle: 0 },
		...changes
	});
	/** Seconds for the station to turn this far around the planet. */
	const at = (turned) => (turned / 0.02) * 1000;
	const behind = at(Math.PI * 1.5);

	test('a port is hidden behind a planet and in the open in front of it or beside it', () => {
		const port = station();
		const objects = [planet, port];
		moveObjects(objects, behind);
		assert.equal(occluderOf(port, objects), planet);
		assert.equal(occluderOf(planet, objects), null);
		for (const turned of [0, Math.PI / 2, Math.PI]) {
			moveObjects(objects, at(turned));
			assert.equal(occluderOf(port, objects), null);
		}
	});

	test('stations, small moons and what lies flat with a port don’t hide it', () => {
		const port = station();
		for (const front of [
			{ ...planet, kind: 'station' },
			{ ...planet, radius: 40 },
			{ ...planet, kind: 'phenomenon', phenomenon: 'remnant' }
		]) {
			moveObjects([front, port], behind);
			assert.equal(occluderOf(port, [front, port]), null);
		}
		const still = { ...station({ orbit: null }), x: 100 };
		assert.equal(occluderOf(still, [planet, still]), null);
	});

	test('the hint says so within reach, whatever the speed, but never for a gateway', () => {
		const port = station();
		const objects = [planet, port];
		moveObjects(objects, behind);
		const { x, y } = port;
		assert.equal(targetHint(port, ship({ x, y }), objects), OCCLUDED);
		assert.equal(targetHint(port, ship({ x, y, vx: 300 }), objects), OCCLUDED);
		assert.match(targetHint(port, ship({ x: x + 900, y }), objects), /away$/);
		assert.equal(isOccluded({ ...port, gateway: { system: 'sol' } }, objects), false);
		moveObjects(objects, 0);
		const over = ship({ x: port.x, y: port.y });
		assert.match(targetHint(port, over, objects), /^Ready|^Slow/);
		assert.match(targetHint(port, over, objects, 0, true), /^Ask to dock at/);
	});

	test('the way out is where the port comes back into view', () => {
		const port = station();
		const objects = [planet, port];
		moveObjects(objects, behind);
		const way = wayOut(port, planet, objects, behind);
		let time = behind;
		while (occluderOf(port, objects)) moveObjects(objects, (time += 1000));
		close(way.x, (port.x - planet.x) / Math.hypot(port.x - planet.x, port.y - planet.y), 0.01);
		assert.ok(way.x > 0);
		const stuck = station({ orbit: { ...station().orbit, speed: 0, start: Math.PI * 1.5 } });
		moveObjects([planet, stuck], 0);
		assert.equal(occluderOf(stuck, [planet, stuck]), planet);
		assert.equal(wayOut(stuck, planet, [planet, stuck], 0), null);
	});
});

describe('Leading a ship with the mouse', () => {
	for (const inertialess of [false, true])
		test(`turns, cancels sideways drift and keeps going${inertialess ? ' without inertia' : ''}`, () => {
			const s = ship({ vx: inertialess ? 0 : -300 });
			for (let i = 0; i < 600; i++) {
				const to = { x: s.x + 200, y: s.y };
				s.thrust = lead(s, stats, to, 1 / 60, inertialess);
				fly(s, stats.acceleration, stats.maxSpeed, 1 / 60);
			}
			assert.ok(s.thrust);
			assert.ok(s.vx > stats.maxSpeed * 0.98);
			assert.ok(Math.abs(s.vy) < stats.maxSpeed * 0.05);
			assert.ok(Math.abs(shortestTurn(s.angle, Math.PI / 2)) < 0.05);
		});

	test('leaves the ship alone while the pointer is on it', () => {
		const s = ship({ angle: 1 });
		assert.equal(lead(s, stats, { x: s.x + 5, y: s.y }, 1 / 60), false);
		assert.equal(s.angle, 1);
	});
});

describe('Autopilot', () => {
	for (const retros of [false, true]) {
		test(
			'turns, flies and stops at a waypoint ' + (retros ? 'using retros' : 'by flipping'),
			() => {
				const s = ship({ angle: Math.PI });
				const target = { x: 900, y: -1200 };
				const pilot = new Autopilot(target);
				let usedRetros = false;
				for (let frame = 0; frame < 60 * 30; frame++) {
					if (pilot.steer(s, stats, 1 / 60, clear, retros)) {
						assert.ok(Math.hypot(target.x - s.x, target.y - s.y) < 20);
						assert.equal(Math.hypot(s.vx, s.vy), 0);
						assert.equal(s.thrust || s.retro, false);
						assert.equal(usedRetros, retros);
						return;
					}
					usedRetros ||= s.retro;
					fly(s, stats.acceleration, stats.maxSpeed, 1 / 60);
				}
				assert.fail('Did not arrive in 30 simulated seconds');
			}
		);
	}
	for (const retros of [false, true])
		test(`stops only once, however far it goes, ${retros ? 'using retros' : 'by flipping'}`, () => {
			const { stats: azimuth } = SHIPS.azimuth;
			for (const distance of [300, 800, 3000, 12000]) {
				const s = ship();
				const pilot = new Autopilot({ x: distance, y: 0 });
				let stops = 0;
				let moving = false;
				for (let frame = 0; frame < 60 * 60; frame++) {
					if (pilot.steer(s, azimuth, 1 / 60, clear, retros)) break;
					fly(s, azimuth.acceleration, azimuth.maxSpeed, 1 / 60);
					const moves = Math.hypot(s.vx, s.vy) > 20;
					if (moving && !moves) stops++;
					moving = moves;
				}
				assert.ok(Math.abs(s.x - distance) < 23, `${distance}: ended at ${s.x}`);
				assert.equal(Math.hypot(s.vx, s.vy), 0);
				assert.equal(stops, 1, `${distance}: stopped ${stops} times`);
			}
		});
	test('goes to a spot on a place that moves, and stays with it', () => {
		const orbit = { parent: null, distance: 1500, speed: 0.01, start: 0, tilt: 0, angle: 0 };
		const planet = { kind: 'planet', x: 0, y: 0, radius: 300, orbit };
		const s = ship();
		const pilot = new Autopilot(planet, false, 0, { x: 200, y: -100 });
		for (let frame = 0; frame < 60 * 60; frame++) {
			moveObjects([planet], (frame * 1000) / 60);
			if (pilot.steer(s, stats, 1 / 60, clear)) {
				const { x, y } = pilot.spot;
				assert.deepEqual([x, y], [planet.x + 200, planet.y - 100]);
				assert.ok(Math.hypot(x - s.x, y - s.y) < 23);
				const { vx, vy } = motionOf(planet);
				assert.deepEqual([s.vx, s.vy], [vx, vy]);
				return;
			}
			fly(s, stats.acceleration, stats.maxSpeed, 1 / 60);
		}
		assert.fail('Did not arrive in 60 simulated seconds');
	});
	test('steers away from a rock just right of the flight path before burning', () => {
		const s = ship();
		const pilot = new Autopilot({ x: 0, y: -900 });
		pilot.steer(s, stats, 1 / 60, () => ({ x: 5, y: -90, radius: 50 }));
		assert.ok(s.angle < 0 && Math.abs(s.angle) <= stats.turnRate / 60);
		assert.equal(s.thrust, false);
	});
});

const west = { map: { x: 0, y: 0 }, objects: [] };
const east = { map: { x: 10, y: 0 }, objects: [] };

function advance(jump, phase) {
	for (let i = 0; i < 1200 && jump.phase !== phase; i++) jump.step(1 / 60, stats);
	assert.equal(jump.phase, phase);
}

describe('Hyperspace', () => {
	const hole = (x, y) =>
		placePhenomenon(`hole-${x}`, { x, y, radius: 20, look: { phenomenon: 'black-hole' } });

	test('distance remaining is radial and never negative', () => {
		const middle = { objects: [hole(0, 0)] };
		assert.equal(distanceToJumpRange(middle, ship({ x: 300, y: 400 }), 700), 200);
		assert.equal(distanceToJumpRange(middle, ship({ x: -800 }), 700), 0);
	});

	test('every star keeps ships from jumping, and an empty system never does', () => {
		const two = { objects: [hole(0, 0), hole(2000, 0)] };
		assert.equal(distanceToJumpRange(two, ship({ x: 1500 }), 700), 200);
		assert.equal(distanceToJumpRange(two, ship({ x: 1000 }), 700), 0);
		const aside = { objects: [hole(2000, 0)] };
		assert.equal(distanceToJumpRange(aside, ship(), 700), 0);
		assert.equal(distanceToJumpRange({ objects: [] }, ship(), 700), 0);
		assert.equal(distanceToJumpRange({ objects: [] }, ship({ x: 300 }), 700), 0);
	});

	test('planets keep ships from jumping too, but only from much closer than stars', () => {
		const planet = { kind: 'planet', x: 0, y: 0, radius: 100, surface: { type: 'terran' } };
		const system = { objects: [planet] };
		close(distanceToJumpRange(system, ship(), 700), 330);
		assert.equal(distanceToJumpRange(system, ship({ x: 331 }), 700), 0);
		close(clearPlace(system, { x: 0, y: 0 }, Math.PI / 2, 700, 50).x, 380);
	});

	test('only the biggest ships keep others from jumping, wherever they are', () => {
		const empty = { objects: [] };
		const huge = Object.values(SHIPS).find((one) => sizeClassOf(one).letter === 'F');
		const heavy = [ship({ shipClass: huge.id, x: 5000 })];
		const reach = (huge.stats.length / 2) * 1.2 + 700 * 0.3;
		close(distanceToJumpRange(empty, ship({ x: 5000 }), 700, heavy), reach);
		assert.equal(distanceToJumpRange(empty, ship({ x: 5001 + reach }), 700, heavy), 0);
		close(clearPlace(empty, { x: 5000, y: 0 }, Math.PI / 2, 700, 50, heavy).x, 5050 + reach);
		assert.equal(distanceToJumpRange(empty, ship(), 700, [ship()]), 0);
		assert.equal(distanceToJumpRange(empty, ship({ x: 5000 }), 700), 0);
	});

	test('the way out goes past every star that is too close to it', () => {
		const from = { x: 0, y: 0 };
		const east = Math.PI / 2;
		const out = (...objects) => clearPlace({ objects }, from, east, 700).x;
		close(out(hole(0, 0)), 700);
		close(out(hole(0, 0), hole(1000, 0)), 1700);
		close(out(hole(1000, 0), hole(0, 0)), 1700);
		close(out(hole(0, 0), hole(2000, 0)), 700);
		close(out(hole(0, 0), hole(500, 900)), 700);
	});
	test('charging can be cancelled after the engines have stopped', () => {
		const s = ship({ vx: 120, vy: 80, boost: true, retro: true });
		const jump = new Jump(west, east, s, { jumpDistance: 1000 });
		assert.ok(s.jumping && !s.boost && !s.retro);
		advance(jump, 'charge');
		assert.equal(Math.hypot(s.vx, s.vy), 0);
		jump.step(0.4, stats);
		assert.ok(jump.charge > 0 && jump.charge < 1);
		assert.ok(jump.cancel());
		assert.ok(!s.jumping && !s.thrust);
	});

	test('a jump waits for the next system to load after the ship has stopped', () => {
		let loaded = false;
		const s = ship({ x: 1250, vx: -200 });
		const jump = new Jump(west, east, s, { jumpDistance: 1000, ready: () => loaded });
		advance(jump, 'charge');
		const { x } = s;
		for (let i = 0; i < 600; i++) jump.step(1 / 60, stats);
		assert.ok(jump.waiting && jump.charge === 0 && s.x === x && s.jumping);
		loaded = true;
		advance(jump, 'launch');
	});

	test('plotting overlaps a cold load and a fast drive still gets a minimum tunnel sequence', () => {
		const dt = 1 / 60;
		let loaded = true;
		const start = () =>
			new Jump(west, east, ship({ angle: Math.PI / 2 }), {
				jumpDistance: 1000,
				running: true,
				time: 0.5,
				plotSeconds: 1.25,
				minimumTunnel: 2.75,
				ready: () => loaded
			});
		const warm = start();
		for (let frame = 0; frame < 60; frame++) warm.step(dt, stats);
		assert.ok(warm.waiting);
		close(warm.plotProgress, 0.8);
		assert.equal(warm.charge, 0);
		for (let frame = 0; frame < 20; frame++) warm.step(dt, stats);
		assert.ok(warm.charge > 0);
		const cold = start();
		loaded = false;
		for (let frame = 0; frame < 120; frame++) cold.step(dt, stats);
		assert.ok(cold.waiting);
		assert.equal(cold.plotProgress, 1);
		assert.equal(cold.charge, 0);
		loaded = true;
		cold.step(dt, stats);
		assert.ok(cold.charge > 0);
		advance(cold, 'tunnel');
		for (let frame = 0; frame < 164; frame++) cold.step(dt, stats);
		assert.equal(cold.phase, 'tunnel');
		cold.step(dt, stats);
		if (cold.phase === 'tunnel') cold.step(dt, stats);
		assert.equal(cold.phase, 'arrive');
	});

	test('launch commits the jump and reduced motion reaches the same inbound trajectory', () => {
		const results = [false, true].map((calm) => {
			const s = ship({ x: 2000 });
			const jump = new Jump(west, east, s, { jumpDistance: 1800, calm });
			advance(jump, 'launch');
			assert.equal(jump.charge, 1);
			assert.equal(jump.cancel(), false);
			jump.step(0.5, stats);
			assert.equal(jump.rush.x === 0, calm);
			advance(jump, 'tunnel');
			advance(jump, 'arrive');
			advance(jump, 'done');
			assert.ok(!s.jumping && !s.thrust);
			assert.ok(s.x < -1800 && s.vx > 0 && s.vx < stats.maxSpeed);
			close(s.y, 0);
			return s;
		});
		assert.deepEqual(results[0], results[1]);
	});

	test('retro thrusters stop a ship for a jump without turning it away first', () => {
		const flights = [false, true].map((straight) => {
			const s = ship({ x: 2000, vx: 200, angle: Math.PI / 2 });
			const jump = new Jump(west, east, s, { jumpDistance: 1800, straight });
			let furthest = 0;
			let retro = false;
			for (let i = 0; i < 1200 && jump.phase !== 'charge'; i++) {
				jump.step(1 / 60, stats);
				furthest = Math.max(furthest, Math.abs(shortestTurn(Math.PI / 2, s.angle)));
				retro ||= s.retro;
				assert.ok(!(s.retro && s.thrust));
			}
			assert.equal(jump.phase, 'charge');
			assert.equal(Math.hypot(s.vx, s.vy), 0);
			return { furthest, retro };
		});
		assert.ok(flights[0].furthest > 3 && !flights[0].retro);
		close(flights[1].furthest, 0);
		assert.ok(flights[1].retro);
	});

	test('larger ships charge longer, and engines glow without thrust until the ship arrives', () => {
		const seconds = ['shuttle', 'cruiser', 'dreadnought', 'spearhead'].map((shipClass) => {
			const s = ship({ x: 3000, shipClass });
			const jump = new Jump(west, east, s, { jumpDistance: 1800 });
			advance(jump, 'charge');
			let steps = 0;
			for (; jump.phase === 'charge'; steps++) jump.step(1 / 60, stats);
			for (; jump.phase !== 'done'; jump.step(1 / 60, stats)) assert.ok(s.enginesLit && !s.thrust);
			assert.ok(!s.enginesLit && !s.jumping);
			return steps / 60;
		});
		assert.deepEqual(
			seconds,
			seconds.toSorted((one, other) => one - other)
		);
		assert.ok(seconds[2] > seconds[0] * 2);
	});

	test('a jump to the same system comes back out where the ship left, facing the same way', () => {
		const s = ship({ x: 300, y: -40, angle: 1.2 });
		const jump = new Jump(west, west, s, { jumpDistance: 1800 });
		advance(jump, 'tunnel');
		assert.ok(Math.hypot(s.x - 300, s.y + 40) > 1000);
		advance(jump, 'done');
		close(s.x, 300);
		close(s.y, -40);
		close(s.angle, 1.2);
	});

	test('gateway bypasses charging, shrinks on entry and clears the exit rim', () => {
		const entry = { x: 0, y: 0, radius: 100 };
		const exit = { x: -300, y: 200, radius: 120 };
		const s = ship({ x: 100 });
		const jump = Jump.through(west, east, s, { entry, exit, calm: false });
		assert.equal(jump.phase, 'enter');
		assert.equal(jump.cancel(), false);
		jump.step(0.5, stats);
		assert.ok(jump.scale > 0 && jump.scale < 1);
		advance(jump, 'tunnel');
		close(s.x, entry.x);
		advance(jump, 'done');
		assert.ok(s.x < exit.x - exit.radius && s.vx < 0);
		close(s.y, exit.y);
		assert.equal(jump.scale, 1);
		assert.equal(s.jumping, false);
	});
});

describe('Matching speed with a place', () => {
	const own = { ...SHIPS.shuttle.stats };
	const orbiting = () => [
		{ id: 'sun', x: 0, y: 0, radius: 300 },
		{
			id: 'port',
			x: 0,
			y: 0,
			radius: 100,
			orbit: { parent: 'sun', distance: 2000, start: 0, speed: 0.03, tilt: 0, angle: 0 }
		}
	];
	const beside = (me, port) => [me.x - port.x, me.y - port.y];

	function settle() {
		const objects = orbiting();
		const [, port] = objects;
		moveObjects(objects, 0);
		const me = ship({ x: port.x + 260, y: port.y, vx: 150, vy: -90 });
		const pilot = new MatchSpeed(port);
		let now = 0;
		const run = (seconds) => {
			for (let i = 0; i < seconds * 60; i++) {
				now += 1000 / 60;
				moveObjects(objects, now);
				assert.equal(pilot.steer(me, own, 1 / 60), false);
				fly(me, own.acceleration, own.maxSpeed, 1 / 60);
			}
		};
		run(15);
		return { me, port, pilot, run, wait: (ms) => (now += ms) };
	}

	test('it slows down next to a moving port and then holds its exact place', () => {
		const { me, port, run } = settle();
		const [x, y] = beside(me, port);
		const { x: before } = port;
		run(60);
		assert.ok(Math.abs(port.x - before) > 100);
		close(me.x - port.x, x, 0.01);
		close(me.y - port.y, y, 0.01);
		close(me.vx, motionOf(port).vx, 0.01);
		assert.equal(me.thrust, false);
	});

	test('it is still there after the game stood still while the port moved on', () => {
		const { me, port, run, wait } = settle();
		const [x, y] = beside(me, port);
		wait(60_000);
		run(1);
		close(me.x - port.x, x, 0.01);
		close(me.y - port.y, y, 0.01);
	});

	test('a ship that gets knocked away settles again where it ends up', () => {
		const { me, port, run } = settle();
		const [x] = beside(me, port);
		Object.assign(me, { x: me.x + 5, vx: me.vx + 80 });
		run(15);
		const [after, y] = beside(me, port);
		assert.ok(after > x + 5);
		run(10);
		close(me.x - port.x, after, 0.01);
		close(me.y - port.y, y, 0.01);
	});
});

describe('Following another ship', () => {
	const own = { ...SHIPS.shuttle.stats };
	const away = (one, other) => Math.hypot(one.x - other.x, one.y - other.y);
	const chase = (follow, leader, me, seconds, others = [], rocks = clear) => {
		for (let i = 0; i < seconds * 60; i++) {
			fly(leader, 100, 150, 1 / 60);
			follow.watch(leader, HOME_SYSTEM);
			follow.steer(me, own, leader, others, 1 / 60, rocks);
			fly(me, own.acceleration, own.maxSpeed, 1 / 60);
		}
	};
	const links = SYSTEMS.flatMap((from) => from.links.map((id) => [from, findSystem(id)]));

	test('it closes in on a moving ship and stays right behind it at the same speed', () => {
		const leader = ship({ shipClass: 'fighter', vx: 90, angle: Math.PI / 2 });
		const me = ship({ x: -1500, y: 900 });
		const follow = new Follow('one', 'One', leader);
		chase(follow, leader, me, 45);
		assert.ok(away(me, leader) < 200, `${away(me, leader)}`);
		assert.ok(me.x < leader.x);
		close(me.vx, leader.vx, 5);
		close(me.vy, leader.vy, 5);
	});

	test('it never flies faster than the ship can', () => {
		const leader = ship({ shipClass: 'fighter', vx: own.maxSpeed * 1.5, angle: Math.PI / 2 });
		const me = ship();
		const follow = new Follow('one', 'One', leader);
		for (let i = 0; i < 60; i++) {
			chase(follow, leader, me, 0.5);
			assert.ok(Math.hypot(me.vx, me.vy) <= own.maxSpeed + 0.01);
		}
	});

	test('two ships after the same one end up in different places', () => {
		const leader = ship({ shipClass: 'fighter' });
		const pair = [ship({ x: -600, y: 500 }), ship({ x: -620, y: 560 })];
		const follows = pair.map(() => new Follow('one', 'One', leader));
		for (let i = 0; i < 40 * 60; i++)
			pair.forEach((me, n) => {
				follows[n].watch(leader, HOME_SYSTEM);
				follows[n].steer(me, own, leader, [pair[1 - n]], 1 / 60, clear);
				fly(me, own.acceleration, own.maxSpeed, 1 / 60);
			});
		assert.ok(away(...pair) > own.length, `${away(...pair)}`);
	});

	test('it goes around a rock on the way', () => {
		const rock = { x: -700, y: 0, radius: 80 };
		const inTheWay = (x, y, dx, dy, length, room) => {
			const along = (rock.x - x) * dx + (rock.y - y) * dy;
			const beside = Math.abs((rock.x - x) * dy - (rock.y - y) * dx);
			return along > 0 && along < length + rock.radius && beside < rock.radius + room ? rock : null;
		};
		const leader = ship({ shipClass: 'fighter' });
		const me = ship({ x: -1500 });
		const follow = new Follow('one', 'One', leader);
		let closest = Infinity;
		for (let i = 0; i < 40 * 60; i++) {
			chase(follow, leader, me, 1 / 60, [], inTheWay);
			closest = Math.min(closest, away(me, rock));
		}
		assert.ok(closest > rock.radius + own.length / 2, `${closest}`);
		assert.ok(away(me, leader) < 200);
	});

	test('where a jumping ship is going shows from the way it points, for every link there is', () => {
		for (const [from, to] of links) {
			const angle = (bearingTo(from, to) + Math.PI * 2) % (Math.PI * 2);
			const charging = ship({ jumping: true, enginesLit: true, angle });
			assert.equal(wayOutOf(from, charging)?.to.id, to.id, `${from.id} to ${to.id}`);
			assert.equal(wayOutOf(from, { ...charging, enginesLit: false }), null);
			assert.equal(wayOutOf(from, { ...charging, jumping: false }), null);
		}
	});

	test('ships come out of a jump clear of planets and stars', () => {
		const [from, to] = links[0];
		const [middle] = findSystem('ashfall').objects;
		const star = { ...middle, radius: 1300 };
		const late = ship();
		const arrival = Jump.arriving(from, { ...to, objects: [star] }, late, 900);
		while (arrival.phase !== 'done') arrival.step(1 / 60, own);
		assert.ok(Math.hypot(late.x, late.y) > star.radius + 100);
	});

	test('a real jump is noticed before the ship is gone, and a ship arriving is not', () => {
		const [from, to] = links[0];
		const leader = ship({ x: 6000, y: 0, vx: 50 });
		const follow = new Follow('one', 'One', leader);
		follow.watch(leader, from);
		const jump = new Jump(from, to, leader, { jumpDistance: 900 });
		while (jump.phase !== 'tunnel' && !follow.wayOut) {
			jump.step(1 / 60, own);
			follow.watch(leader, from);
		}
		assert.equal(follow.wayOut?.to.id, to.id);
		assert.ok(jump.preparing);

		follow.arrived();
		assert.equal(follow.wayOut, null);
		assert.equal(follow.lose(5), false);
		const late = ship();
		const arrival = Jump.arriving(from, to, late, 900);
		while (arrival.phase !== 'done') {
			follow.watch(late, to);
			assert.equal(follow.wayOut, null);
			arrival.step(1 / 60, own);
		}
		follow.watch(late, to);
		assert.equal(follow.here, true);
		assert.equal(follow.lose(5), true);
	});

	test('a ship going into a gateway is followed through it', () => {
		const [system, gate] = SYSTEMS.flatMap((one) =>
			one.objects
				.filter((object) => object.gateway && !object.adrift)
				.map((object) => [one, object])
		)[0];
		const leader = ship({ jumping: true, thrust: true, x: gate.x, y: gate.y });
		const way = wayOutOf(system, leader);
		assert.equal(way.gate, gate);
		assert.equal(way.to.id, gate.gateway.system);
	});

	test('a ship is waited for longer after a jump than when it goes out of sight', () => {
		const follow = new Follow('trader-1', 'Trader', ship());
		assert.equal(follow.lose(2), true);
		follow.arrived();
		assert.equal(follow.lose(5), false);
		assert.equal(follow.lose(10), true);
	});
});

describe('Jumps across several systems', () => {
	const route = SYSTEMS.map((to) => pathBetween(HOME_SYSTEM, to)).find(
		(path) => path?.length === 5
	);
	const ends = (leap, stopsIn, path = route) =>
		legsOf(HOME_SYSTEM, path, leap, stopsIn).map((end) => path.indexOf(end));

	test('freelancers go two systems at a time, the Azimuth three and other ships one', () => {
		for (const ship of Object.values(SHIPS))
			assert.equal(
				leapOf(ship),
				ship.id === 'azimuth' ? 3 : ship.career === 'freelancer' ? 2 : 1,
				ship.id
			);
	});

	test('a course splits into jumps, and the last one may be shorter', () => {
		assert.deepEqual(ends(1), [0, 1, 2, 3, 4]);
		assert.deepEqual(ends(2), [1, 3, 4]);
		assert.deepEqual(ends(3), [2, 4]);
		assert.deepEqual(legsOf(HOME_SYSTEM, [], 3), []);
	});

	test('no jump goes past a system the ship has to stop in', () => {
		assert.deepEqual(
			ends(3, (system) => system === route[0]),
			[0, 3, 4]
		);
		assert.deepEqual(
			ends(2, (system) => system === route[2]),
			[1, 2, 4]
		);
	});

	test('a course that goes there and back never ends a jump where it started', () => {
		const back = [route[0], HOME_SYSTEM];
		assert.deepEqual(legsOf(HOME_SYSTEM, back, 2), back);
		assert.deepEqual(legsOf(HOME_SYSTEM, back, 3), back);
	});

	test('only systems close enough along the lanes are in reach', () => {
		assert.ok(inLeap(HOME_SYSTEM, route[1], 2));
		assert.ok(!inLeap(HOME_SYSTEM, route[1], 1));
		assert.ok(!inLeap(HOME_SYSTEM, route[2], 2));
		assert.ok(inLeap(HOME_SYSTEM, route[2], 3));
	});
});

test('a threat analyzer colors ships by whether they are friends, before who they fly for', () => {
	const palette = {
		low: 'red',
		gain: 'green',
		highlight: 'blue',
		disabled: 'gray',
		radarShip: 'plain',
		radarPlayer: 'teal'
	};
	const colorOf = (contact, scans) =>
		contactLook({ ship: { shipClass: 'shuttle' }, ...contact }, scans, palette).color;
	const both = { scanFaction: true, scanThreats: true };
	assert.equal(colorOf({ faction: 'gold', friend: true }, both), 'green');
	assert.equal(colorOf({ faction: 'gold' }, both), 'blue');
	assert.equal(colorOf({ faction: 'gold', friend: true, disabled: true }, both), 'gray');
	assert.equal(colorOf({ faction: 'gold', friend: true, hostile: true }, both), 'red');
	assert.equal(colorOf({ known: 'player' }, both), 'teal');
	assert.equal(colorOf({ friend: true }, {}), 'plain');
});

describe('The local map', () => {
	const [size, radius] = [700, 7500];

	test('zooming keeps what is under the pointer where it is', () => {
		const from = [120, -80];
		const before = placeOnMap(from, size, radius);
		const camera = zoomMap(WHOLE_SYSTEM, from, size, radius, 3);
		const after = placeOnMap(from, size, radius, camera);
		assert.equal(camera.zoom, 3);
		close(after.x, before.x);
		close(after.y, before.y);
	});

	test('zooming all the way out shows the whole system again', () => {
		const close = zoomMap(WHOLE_SYSTEM, [300, 300], size, radius, 5);
		assert.deepEqual(zoomMap(close, [-200, 50], size, radius, 0.01), WHOLE_SYSTEM);
		assert.ok(zoomMap(close, [0, 0], size, radius, 1000).zoom < 100);
	});

	test('dragging moves the map with the pointer, but not out of the system', () => {
		const camera = zoomMap(WHOLE_SYSTEM, [0, 0], size, radius, 4);
		const before = placeOnMap([10, 20], size, radius, camera);
		const after = placeOnMap([60, -10], size, radius, dragMap(camera, [50, -30], size, radius));
		close(after.x, before.x);
		close(after.y, before.y);
		const far = dragMap(camera, [1e5, 0], size, radius);
		assert.ok(far.x > -radius && far.x < 0);
		assert.deepEqual(dragMap(WHOLE_SYSTEM, [80, 80], size, radius), WHOLE_SYSTEM);
	});

	test('a click on a name finds what it belongs to, not what is near it', () => {
		const name = { left: 48, top: -8, right: 120, bottom: 8 };
		const planet = { key: 'planet', x: 0, y: 0, half: 40, place: true, targeted: true, name };
		const ship = { key: 'ship', x: 100, y: 10, half: 0, place: false, targeted: false };
		assert.equal(markAt([planet, ship], [100, 0], 12).key, 'planet');
		assert.equal(markAt([planet, ship], [100, 7], 12).key, 'ship');
	});

	test('a click finds the ship before the planet behind it, and then the planet', () => {
		const planet = { key: 'planet', x: 0, y: 0, half: 40, place: true, targeted: false };
		const ship = { key: 'ship', x: 20, y: 0, half: 0, place: false, targeted: false };
		assert.equal(markAt([planet, ship], [18, 0], 12).key, 'ship');
		const targeted = { ...ship, targeted: true };
		assert.equal(markAt([planet, targeted], [18, 0], 12).key, 'planet');
		assert.equal(markAt([planet, ship], [-30, 0], 12).key, 'planet');
		assert.equal(markAt([planet, ship], [200, 0], 12), undefined);
	});
});
