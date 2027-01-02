import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { data, page } from './game.mjs';

const { generateShip } = await data('shipCreator/index');
const { CHOICES, planShip, readShipSettings, rerollShip, shipQuery } =
	await data('shipCreator/settings');
const { SHIP_METERS } = await data('shipMeters');
const { SHIPS } = await data('ships');
const { buildShipMesh, SHIP_FLOATS } = await page('modelMesh.ts');
const { orbitBy, VIEWS } = await page('ship-creator/orbit.ts');

test('A shared ship link reproduces geometry and paint, including overrides', () => {
	const design = {
		seed: 'Dry dock / 7',
		overrides: { hull: 'fork', wings: 'none', drives: 4, turrets: 0, livery: 'ivory' }
	};
	const reopened = readShipSettings(shipQuery(design));
	assert.deepEqual(reopened, design);
	const first = generateShip(design);
	const second = generateShip(reopened);
	assert.deepEqual(first.shape, second.shape);
	assert.deepEqual(first.look, second.look);
	assert.deepEqual(first.markings, second.markings);
	assert.notDeepEqual(first.shape, generateShip({ ...design, seed: 'Dry dock / 8' }).shape);
	assert.equal(readShipSettings(new URLSearchParams('v=999&seed=old')), null);
});

test('Ship settings use the catalog size and turret limits, even for hand-edited links', () => {
	const small = planShip(
		readShipSettings(new URLSearchParams('meters=-80&turrets=99&drives=0&mount=pylons&hull=alien'))
	);
	assert.equal(small.meters, SHIP_METERS.shuttle);
	assert.equal(small.turrets, SHIPS.gunboat.specs.turrets);
	assert.equal(small.drives, 1);
	assert.equal(small.mount, 'bank');
	assert.ok(Object.hasOwn(CHOICES.hull, small.hull));
	const large = generateShip(readShipSettings(new URLSearchParams('meters=9999&turrets=9999')));
	assert.equal(large.plan.meters, SHIP_METERS.spearhead);
	assert.equal(large.shape.hardpoints.turrets.length, SHIPS.spearhead.specs.turrets);
});

test('Propulsion changes leave the seeded airframe and paint intact', () => {
	const base = { seed: 'Fitting 6', overrides: { wings: 'delta', drives: 1, nozzle: 'bells' } };
	const one = generateShip(base);
	const two = generateShip({
		...base,
		overrides: { ...base.overrides, drives: 4, nozzle: 'slots' }
	});
	assert.equal(one.plan.hull, two.plan.hull);
	assert.equal(one.plan.wings, two.plan.wings);
	assert.deepEqual(one.look, two.look);
	assert.deepEqual(one.shape.hardpoints, two.shape.hardpoints);
	assert.equal(one.shape.engines.length, 1);
	assert.equal(two.shape.engines.length, 8);
});

test('Earlier design links reproduce their original geometry and paint', () => {
	const cases = [
		['v=1&seed=wayfarer', '2b56971e346f9b7bc9fdefb5009c5e4ddcdf369bf2064c9b36be63cf2a0ee9c3'],
		['v=2&seed=wayfarer', '1e47017bcfb28caa43fa2fa6437be2c6545c45791553e358cedf2321d9301cd5'],
		['v=3&seed=wayfarer', '47986417e1673a9efd03ef65ff0b6698027fdc7c0427aef69a1fc2d1dc0b5bfe'],
		['v=4&seed=1ta8nia', '8df7b2f2185a66e721403b54cf3a45badca3289d0d62e6eb0b7517c23c5a7510'],
		[
			'v=4&seed=Pitch&hull=wedge&role=combat&wings=crank&meters=550&engine=shrouded&mount=stacked&drives=5&nozzle=blade&roll-color=ochre',
			'56b00d67cbd3cc8dc329687ad72d6f6fa7c3a14e8f323d0c1d7290479b201487'
		],
		[
			'v=3&seed=Avocet&hull=catamaran&role=survey&meters=150&detail=88&kit=sensor&wings=none&livery=ivory&deck=stepped&drives=4&mount=shoulders&roll-color=brass',
			'2590b0aa1074a0ae3c74e250f73506e76167311e05b8e1da4260bdb3ae016733'
		],
		[
			'v=1&seed=Shaft&hull=fork&role=freight&meters=250&drives=4&mount=pylons&nozzle=bells&wings=outrigger',
			'4369990d5dea86de8b676b0bbe83674aba38cb52cc691f8e3123f37df3f24dc0'
		],
		['v=5&seed=wayfarer', 'fdd281b550201b54819ccd0a31eb1601e4abe63f4e05f495d58882178f9ec9e9'],
		['v=5&seed=1ta8nia', '6c0bdcd8280fd74cc7befcd260b95ad4868ebbb8d35798b6504edb4fb971da32'],
		[
			'v=5&seed=Avocet&hull=catamaran&role=freight&meters=350&drives=5&mount=shoulders&cladding=service&finish=blankets&wings=gull',
			'4e69e920678fe8e896e020cf94922c75df616dd79dc9f92f2ab22eeb20888914'
		],
		[
			'v=5&seed=Shaft&hull=booms&role=survey&meters=12&rounding=0&drives=3&mount=pylons&cladding=belts&cockpit=split',
			'4faa53289cf2d79147dafa2cbaccbbeb309be92ac6f5c0f0b513176b5b12ffb9'
		]
	];
	for (const [query, expected] of cases) {
		const settings = readShipSettings(new URLSearchParams(query));
		const { shape, look, markings } = generateShip(settings);
		assert.equal(shipQuery(settings).get('v'), new URLSearchParams(query).get('v'));
		assert.equal(
			createHash('sha256').update(JSON.stringify({ shape, look, markings })).digest('hex'),
			expected
		);
	}
});

test('Older designs never get parts that only newer versions have', () => {
	const query = 'seed=Old+keel&hull=spine&role=mining&wings=panels&cockpit=tower&kit=rig';
	const now = readShipSettings(new URLSearchParams(`v=6&${query}`));
	assert.equal(planShip(now).hull, 'spine');
	assert.equal(planShip(now).role, 'mining');
	const old = planShip(readShipSettings(new URLSearchParams(`v=5&${query}`)));
	assert.deepEqual(old, planShip({ seed: 'Old keel', version: '5', overrides: {} }));
});

test('Hull rounding and taper change the shell and retain its fittings', () => {
	const base = {
		seed: 'Fairing jig',
		overrides: { hull: 'clipper', meters: 135, wings: 'stub', drives: 5, rounding: 0 }
	};
	const straight = generateShip(base);
	const form = { ...base, overrides: { ...base.overrides, rounding: 100, rake: 65, waist: 42 } };
	const formed = generateShip(readShipSettings(shipQuery(form)));
	assert.ok('low' in straight.shape.parts[0]);
	assert.ok('skin' in formed.shape.parts[0]);
	assert.notDeepEqual(formed.shape.parts, straight.shape.parts);
	assert.equal(formed.shape.engines.length, straight.shape.engines.length);
	assert.equal(formed.shape.hardpoints.turrets.length, straight.shape.hardpoints.turrets.length);
	const mesh = buildShipMesh(formed.shape, formed.look.colors);
	assert.ok(mesh.length && mesh.every(Number.isFinite));
});

test('Surface finish and sheen are independent from modeled cladding', () => {
	const base = { seed: 'Finish coupons', overrides: { finish: 'lacquer', cladding: 'skin' } };
	const smooth = generateShip(base);
	const textured = generateShip({
		...base,
		overrides: { ...base.overrides, finish: 'blankets', grain: 85, sheen: 22, seams: 91 }
	});
	assert.deepEqual(smooth.shape, textured.shape);
	assert.notEqual(smooth.look.finish, textured.look.finish);
	assert.equal(textured.look.texture, 0.85);
	assert.equal(textured.look.panelLines, 0.91);
	assert.ok(textured.look.shine < 0.6);
	const belted = generateShip({ ...base, overrides: { ...base.overrides, cladding: 'belts' } });
	assert.notDeepEqual(belted.shape.parts, smooth.shape.parts);
	assert.deepEqual(belted.look, smooth.look);
});

test('Part families change their own geometry and survive a saved design', () => {
	const base = {
		seed: '1ta8nia',
		overrides: {
			wings: 'none',
			cockpit: 'bridge',
			engine: 'faired',
			intakes: 'none',
			nozzle: 'iris',
			drives: 4
		}
	};
	const original = generateShip(base);
	for (const [key, value] of [
		['wings', 'crank'],
		['cockpit', 'cab'],
		['engine', 'exposed'],
		['intakes', 'split']
	]) {
		const settings = { ...base, overrides: { ...base.overrides, [key]: value } };
		const restored = generateShip(readShipSettings(shipQuery(settings)));
		assert.equal(restored.plan[key], value);
		assert.notDeepEqual(restored.shape.parts, original.shape.parts, key);
		assert.deepEqual(restored.shape.engines, original.shape.engines, key);
		assert.deepEqual(restored.shape.hardpoints, original.shape.hardpoints, key);
	}
});

test('New exhausts keep their exit count in stacked stern mounts', () => {
	for (const [nozzle, exits] of [
		['iris', 1],
		['blade', 2],
		['gimbal', 2]
	]) {
		const { shape } = generateShip({
			seed: '1ta8nia',
			overrides: { meters: 420, drives: 5, mount: 'stacked', nozzle }
		});
		assert.equal(shape.engines.length, 5 * exits);
		assert.equal(new Set(shape.engines.map(({ at }) => at[2])).size, 2);
		assert.ok(shape.engines.every(({ at }) => at[1] < -0.8));
	}
});

test('Capital warships have multiple seeded compact wing plans', () => {
	const picks = Array.from(
		{ length: 30 },
		(_, i) => planShip({ seed: `Yard ${i}`, overrides: { role: 'combat', meters: 1000 } }).wings
	);
	assert.ok(new Set(picks).size >= 3);
	assert.ok(picks.every((pick) => ['stub', 'taper', 'none', 'shoulder'].includes(pick)));
});

test('Section rolls retain other overrides and round-trip through the design link', () => {
	const original = {
		seed: 'Line 7',
		overrides: {
			hull: 'catamaran',
			meters: 350,
			role: 'freight',
			drives: 5,
			nozzle: 'slots',
			livery: 'moss',
			kit: 'utility',
			detail: 95,
			beam: 114
		}
	};
	const rolled = rerollShip(original, 'drives', 'another drive');
	assert.deepEqual(readShipSettings(shipQuery(rolled)), rolled);
	assert.equal(rolled.overrides.drives, undefined);
	assert.equal(rolled.overrides.nozzle, undefined);
	assert.equal(rolled.overrides.detail, original.overrides.detail);
	const one = planShip(original);
	const two = planShip(rolled);
	for (const key of [
		'hull',
		'meters',
		'role',
		'beam',
		'kit',
		'deck',
		'livery',
		'wear',
		'turrets'
	]) {
		assert.equal(one[key], two[key], key);
	}
	assert.equal(two.seeds.drives, 'another drive');
	const next = rerollShip(rolled, 'color', 'seafoam');
	assert.equal(planShip(next).seeds.drives, two.seeds.drives);
	assert.equal(planShip(next).seeds.color, 'seafoam');
	assert.equal(planShip(next).detail, two.detail);
});

test('Detail layers add mesh geometry while keeping the hull and drive plan', () => {
	const base = { seed: 'Workshop', overrides: { hull: 'cabover', meters: 350, kit: 'radiators' } };
	const quiet = generateShip({ ...base, overrides: { ...base.overrides, detail: 0 } });
	const detailed = generateShip({ ...base, overrides: { ...base.overrides, detail: 100 } });
	assert.ok(detailed.shape.parts.length > quiet.shape.parts.length + 30);
	assert.deepEqual(detailed.shape.engines, quiet.shape.engines);
	assert.deepEqual(detailed.shape.hardpoints, quiet.shape.hardpoints);
});

test('Hull proportion overrides reproduce the selected shape without changing its fittings', () => {
	const base = { seed: 'Narrow Yard', overrides: { hull: 'booms', wings: 'swept', drives: 4 } };
	const original = generateShip(base);
	const wider = generateShip(
		readShipSettings(
			shipQuery({
				...base,
				overrides: { ...base.overrides, beam: 130, depth: 75, span: 125 }
			})
		)
	);
	assert.equal(wider.plan.beam, 130);
	assert.equal(wider.plan.depth, 75);
	assert.equal(wider.plan.span, 125);
	assert.equal(wider.shape.engines.length, original.shape.engines.length);
	assert.notDeepEqual(wider.shape.parts, original.shape.parts);
});

test('Orbit drag changes azimuth horizontally and reveals the belly when dragged up', () => {
	const sideways = orbitBy(VIEWS.Orbit, 125, 0, 500);
	assert.equal(sideways.elevation, VIEWS.Orbit.elevation);
	assert.ok(Math.abs(sideways.azimuth - VIEWS.Orbit.azimuth) > 1);
	const below = orbitBy(sideways, 0, -500, 500);
	assert.equal(below.azimuth, sideways.azimuth);
	assert.equal(below.elevation, -Math.PI / 2);
	assert.ok(orbitBy(below, 0, 30, 500).elevation > below.elevation);
});

test('All hulls and OV size classes build finite meshes and mirrored propulsion', () => {
	const hulls = Object.keys(CHOICES.hull);
	const placements = Object.keys(CHOICES.mount);
	const nozzles = Object.keys(CHOICES.nozzle);
	const wings = Object.keys(CHOICES.wings);
	const roles = Object.keys(CHOICES.role);
	for (const [i, hull] of hulls.entries()) {
		for (const [j, meters] of [9, 30, 70, 250, 600, 1600].entries()) {
			const tag = `${hull} / ${meters} m`;
			const { shape, look, plan } = generateShip({
				seed: tag,
				overrides: {
					hull,
					meters,
					turrets: 32,
					drives: j + 1,
					mount: placements[(i + j) % placements.length],
					nozzle: nozzles[(i + j) % nozzles.length],
					wings: wings[(i + j) % wings.length],
					role: roles[(i + j) % roles.length]
				}
			});
			const mesh = buildShipMesh(shape, look.colors);
			assert.ok(mesh.length > 0 && mesh.every(Number.isFinite), tag);
			assert.equal(mesh.length % (3 * SHIP_FLOATS), 0, tag);
			assert.equal(shape.hardpoints.turrets.length, plan.turrets, tag);
			assert.equal(new Set(shape.hardpoints.turrets.map(String)).size, plan.turrets, tag);
			for (const {
				at: [x, y, z],
				radius
			} of shape.engines) {
				assert.ok(
					shape.engines.some(
						({ at, radius: r }) =>
							Math.abs(at[0] + x) < 1e-9 && at[1] === y && at[2] === z && r === radius
					),
					tag
				);
			}
		}
	}
});
