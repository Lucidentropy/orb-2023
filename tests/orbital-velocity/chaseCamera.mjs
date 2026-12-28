import assert from 'node:assert/strict';
import { test } from 'node:test';
import { close, page, ship } from './game.mjs';

const { ChaseCamera, sceneryHeight } = await page('chaseCamera.ts');
const { stopAtPlanet } = await page('chaseCollision.ts');
const { HyperspaceRenderer } = await page('hyperspace.ts');

test('the jump camera swings behind the ship while keeping its nose lined up with the portal', () => {
	const [w, h] = [1280, 720];
	for (const bearing of [0, Math.PI / 2, Math.PI - 0.001, Math.PI, (7 * Math.PI) / 6]) {
		let portal;
		const renderer = new HyperspaceRenderer({
			scale: 1,
			gl: {
				useProgram() {},
				uniform1f() {},
				uniform2f(uniform, x, y) {
					if (uniform === 'focus') portal = [w / 2 + (x * h) / 2, h / 2 - (y * h) / 2];
				},
				uniform3fv() {},
				drawArrays() {}
			},
			startPicture() {},
			paint() {}
		});
		renderer.program = {};
		renderer.at.uFocus = 'focus';
		const own = ship({ angle: bearing });
		const system = { sky: {} };
		const jump = { bearing, from: system, to: system, opening: { outer: 0, inner: 0 } };
		let previous = bearing;
		for (let frame = 1; frame < 180; frame++) {
			jump.opening.outer = Math.min(1, (frame / 90) ** 1.5);
			jump.opening.inner = Math.max(0, (frame - 90) / 90);
			const { x, y, view } = renderer.draw(jump, 1 / 60, w, h, own, [625, 350], 1);
			const noseX = Math.sin(view.heading);
			const noseY = -Math.cos(view.heading) * Math.cos(view.tilt);
			const [dx, dy] = [portal[0] - x, portal[1] - y];
			close(dx * noseY - dy * noseX, 0);
			assert.ok(dx * noseX + dy * noseY > 0);
			const projected = Math.atan2(noseX, -noseY);
			assert.ok(Math.cos(projected - previous) > Math.cos(0.09));
			if (frame === 90) assert.ok(-noseY > 0 && Math.abs(noseX) < 0.06);
			previous = projected;
		}
	}
});

test('only scenery rocks project to stable heights above and below the flight plane', () => {
	const camera = new ChaseCamera({ x: 0, y: 0, angle: 0 }, 100, 1280, 720, 1);
	const rock = { x: 0, y: -1800, radius: 20, phase: 2 };
	const level = camera.project(rock);
	assert.equal(sceneryHeight(rock), 0);
	assert.equal(sceneryHeight({ ...rock, depth: 1 }), 0);
	const high = sceneryHeight({ ...rock, depth: 1.18 });
	const low = sceneryHeight({ ...rock, depth: 0.82 });
	assert.equal(high, sceneryHeight({ ...rock, depth: 1.18 }));
	assert.ok(high < sceneryHeight({ ...rock, depth: 1.18, phase: 4 }));
	assert.ok(camera.project(rock, high).y < level.y);
	assert.ok(camera.project(rock, low).y > level.y);
});

test('planet size follows range and does not grow just because the planet is off-center', () => {
	const camera = new ChaseCamera({ x: 0, y: 0, angle: 0 }, 100, 1280, 720, 1);
	const planet = { kind: 'planet', radius: 100 };
	const straight = camera.project({ ...planet, x: 0, y: -375 });
	const offAxis = camera.project({ ...planet, x: 300, y: -275 });
	assert.equal(straight.scale, offAxis.scale);
	assert.ok(camera.project({ ...planet, x: 0, y: -675 }).scale < straight.scale);
	assert.ok(camera.clarity(4000) < camera.clarity(400));
	assert.ok(camera.clarity(100000) > 0.5);
});

test('a fast ship cannot cross a planet and can slide or back away without damage', () => {
	const planet = { kind: 'planet', x: 0, y: 0, radius: 100 };
	const s = ship({ x: 200, y: 20, vx: 400, vy: 40 });
	stopAtPlanet(s, { x: -200, y: -20 }, [planet], () => 15);
	assert.ok(Math.abs(Math.hypot(s.x, s.y) - 115) < 1e-8);
	assert.ok(Math.hypot(s.vx, s.vy) < 1e-8);

	Object.assign(s, { x: -100, y: 10, vx: 15, vy: 10 });
	stopAtPlanet(s, { x: -115, y: 0 }, [planet], () => 15);
	assert.ok(Math.abs(s.x + 115) < 1e-8);
	assert.equal(s.y, 10);
	assert.equal(s.vx, 0);
	assert.equal(s.vy, 10);

	Object.assign(s, { x: -130, y: 10, vx: -15 });
	stopAtPlanet(s, { x: -115, y: 10 }, [planet], () => 15);
	assert.equal(s.x, -130);
	assert.equal(s.vx, -15);
});

test('chase camera follows the heading and maps clicks back to the flight plane', () => {
	for (const angle of [0, Math.PI / 3, Math.PI, -Math.PI / 2]) {
		const ship = { x: 1100, y: -300, angle };
		const camera = new ChaseCamera(ship, 100, 1280, 720, 1);
		const point = {
			x: ship.x + Math.sin(angle) * 300 + Math.cos(angle) * 70,
			y: ship.y - Math.cos(angle) * 300 + Math.sin(angle) * 70
		};
		const own = camera.project(ship);
		assert.equal(camera.shipView(ship, 1 / own.depth).heading, 0);
		assert.ok(
			Math.abs(camera.shipView({ ...ship, angle: angle + Math.PI / 2 }, 0).heading - Math.PI / 2) <
				1e-8
		);
		const ahead = camera.project(point);
		assert.ok(Math.abs(own.x - 640) < 1e-8);
		assert.ok(ahead.x > own.x && ahead.y < own.y && ahead.scale < own.scale);
		const picked = camera.unproject(ahead.x, ahead.y);
		assert.ok(Math.hypot(picked.x - point.x, picked.y - point.y) < 1e-8);
	}
});

test('clicks go to what is drawn closest, within its reach at that size', () => {
	const camera = new ChaseCamera({ x: 0, y: 0, angle: 0 }, 100, 1280, 720, 1);
	const near = { x: 0, y: -200 };
	const far = { x: 300, y: -3000 };
	const all = [{ x: 0, y: 500 }, near, far];
	for (const thing of [near, far]) {
		const { x, y } = camera.project(thing);
		assert.equal(
			camera.nearest(all, x, y + 9, () => 10),
			thing
		);
		assert.equal(
			camera.nearest(all, x, y + 11, () => 10),
			null
		);
	}
	const { x, y, scale } = camera.project(near);
	assert.equal(
		camera.nearest(all, x + 19 * scale, y, (at) => 20 * at),
		near
	);
});

test('a star lights the sky where it is, and fades out behind the camera without jumping', () => {
	const star = { x: 0, y: -4000 };
	const seen = (angle) => {
		const camera = new ChaseCamera({ x: 0, y: 0, angle }, 100, 1280, 720, 1);
		const { x, y, reach } = camera.glow(star, 1000);
		return { x, y, fall: 1 / (1 + (Math.hypot(x - 640, y - 360) / reach) ** 2) ** 2 };
	};
	const ahead = new ChaseCamera({ x: 0, y: 0, angle: 0 }, 100, 1280, 720, 1).project(star);
	assert.ok(Math.hypot(seen(0).x - ahead.x, seen(0).y - ahead.y) < 1e-6);
	assert.ok(seen(0.2).x < 640 && seen(-0.2).x > 640);
	assert.ok(seen(0).fall > seen(1).fall && seen(1).fall > seen(2).fall);
	for (const angle of [Math.PI - 0.01, Math.PI, Math.PI + 0.01]) assert.ok(seen(angle).fall < 1e-6);
});

test('the camera sees opposite faces when it approaches a planet from opposite directions', () => {
	const planet = { x: 0, y: 0 };
	const south = new ChaseCamera({ x: 0, y: 1500, angle: 0 }, 100, 1280, 720, 1);
	const north = new ChaseCamera({ x: 0, y: -1500, angle: Math.PI }, 100, 1280, 720, 1);
	assert.ok(south.face(planet)(0, 1, 0)[2] < -0.99);
	assert.ok(north.face(planet)(0, 1, 0)[2] > 0.99);
});

test('projectile segments clip at the near plane and keep the visible endpoint', () => {
	const camera = new ChaseCamera({ x: 0, y: 0, angle: 0 }, 100, 1280, 720, 1);
	const behind = { x: 0, y: 200 };
	const ahead = { x: 20, y: -150 };
	assert.equal(camera.segment(behind, { x: 30, y: 300 }), null);
	const segment = camera.segment(behind, ahead);
	assert.ok(segment);
	const [clipped, visible] = segment;
	assert.ok(clipped.scale > visible.scale);
	assert.deepEqual(visible, camera.project(ahead));
	assert.deepEqual(camera.segment(ahead, behind), [visible, clipped]);
});
