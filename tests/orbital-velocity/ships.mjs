import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { close, data, page } from './game.mjs';

const { newShip, NEW_PILOT, readPilotSave, statsOf } = await data('pilotSave');
const shipData = await data('ships');
const { SHIPS } = shipData;
const { FLEETS } = await data('traffic');
const { readShipTuning } = await data('shipTuning');
const { readOptions, DEFAULT_OPTIONS, PRESETS } = await data('options');
const {
	effectsOf,
	spaceUsed,
	jumpDistanceOf,
	massOf,
	hardpointsOf,
	weaponsOn,
	readFit,
	OUTFITS,
	AFTERBURNER,
	BASE_FUEL,
	JUMP_FUEL,
	fuelCapacityOf,
	toughnessOf
} = await data('outfits');
const { Condition, Afterburner } = await page('shipCondition.ts');
const { atRest, buildShipMesh, DETAIL_LEVELS, SHIP_FLOATS } = await page('modelMesh.ts');

function checkMeshes(ids, checkDesign) {
	for (const id of ids) {
		checkDesign(SHIPS[id]);
		const { model, look, specs } = SHIPS[id];
		const shape = atRest(model.build(look.details));
		assert.ok(shape.engines.length > 0, id);
		for (const kind of ['guns', 'turrets']) {
			assert.ok(shape.hardpoints[kind].length >= specs[kind], id);
		}
		let previous = Infinity;
		for (const detail of DETAIL_LEVELS) {
			const mesh = buildShipMesh(shape, look.colors, detail);
			assert.ok(mesh.length > 0 && mesh.every(Number.isFinite), id);
			assert.equal(mesh.length % (3 * SHIP_FLOATS), 0, id);
			assert.ok(mesh.length < previous, id);
			previous = mesh.length;
		}
	}
}

test('Sund ships have working drives, weapon seats and finite triangles at every detail level', () => {
	checkMeshes([
		'lighter', 'sounding', 'waybill', 'lancet', 'breakwater', 'moth',
		'nacre', 'petrel', 'mantle', 'caliper', 'puffin'
	], ({ maker, id }) => assert.equal(maker, 'sund', id));
});

test('Catalog ships are on sale, with drives, weapon seats and three detail levels', () => {
	checkMeshes([
		'dinghy', 'jitney', 'handcart', 'doorstop', 'azimuth', 'zenith', 'picket', 'sledge', 'bailiff',
		'transit', 'sextant', 'chandler', 'warden', 'drover', 'mortar', 'caravan', 'crucible', 'nutcracker',
		'truncheon', 'bellwether'
	], ({ special, id }) => assert.notEqual(special, true, id));
});

test('Faceted homages have complete special flight models at all three distances', () => {
	checkMeshes([
		'double-lift', 'crossjack', 'turnstone', 'brass-tacks',
		'snowline', 'lockbox', 'offcut', 'quill'
	], ({ special, id }) => assert.equal(special, true, id));
});

test('Special ships retain their paint and simplify with rotating hardware included', () => {
	checkMeshes([
		'reprieve', 'sun-streak', 'last-watch', 'skylark',
		'long-exposure', 'cleft', 'driftwood', 'dawn-wheel',
		'night-dial', 'rock-auger', 'switchback', 'afterlight', 'red-kite',
		'iron-squall', 'piggyback', 'blue-sound', 'rose-arc'
	], ({ special, flags, id, model, look }) => {
		assert.equal(special, true, id);
		assert.equal(flags.allowRandomPalette, false, id);
		assert.equal(flags.takesLivery, false, id);
		if (id === 'long-exposure' || id === 'dawn-wheel' || id === 'rock-auger') {
			const { spinning } = model.build(look.details);
			assert.ok(spinning.parts.length && spinning.speed > 0, id);
		}
	});
});

test('Late Show stays special with four faceted halls and one receiver', () => {
	checkMeshes(['late-show'], ({special,model,look}) => {
		assert.equal(special,true);
		const {parts}=model.build(look.details);
		const shells=parts.filter(p=>'high' in p && p.mirror && !p.closeUp && p.color==='plating' && [5,6].includes(p.high.length));
		assert.equal(shells.filter(p=>p.high.length===5).length,24);
		assert.equal(shells.filter(p=>p.high.length===6).length,40);
		assert.equal(parts.filter(p=>'skin' in p && !p.mirror && p.color==='trim' && !p.closeUp).length,1);
	});
});

test('Vintage homages stay special and simplify at each viewing distance', () => {
	checkMeshes([
		'hall-pass', 'long-weekend', 'far-shore', 'paperweight', 'long-way-home',
		'allotment', 'lost-property', 'high-water', 'hazard-pay'
	], ({ special, id }) => assert.equal(special, true, id));
});

test('Jawbone escorts are special, a third of its length or less, and fly in its fleet', () => {
	const { escortsOf } = shipData;
	const ids = ['knucklebone', 'wishbone', 'hambone'];
	assert.deepEqual(escortsOf('jawbone').map(({ id }) => id), ids);
	checkMeshes(ids, ({ special, faction, stats, id }) => {
		assert.equal(special, true, id);
		assert.equal(faction, 'pirates', id);
		assert.ok(stats.length <= SHIPS.jawbone.stats.length / 3, id);
		assert.ok(stats.length >= SHIPS.jawbone.stats.length / 4.2, id);
	});
	const fleet = FLEETS.find(({ lead }) => lead === 'jawbone');
	assert.deepEqual(fleet.escorts.map(({ ship }) => ship), ids);
	const count = (at) => fleet.escorts.reduce((sum, { count }) => sum + count[at], 0);
	assert.deepEqual([count(0), count(1)], [2, 4]);
	for (const { escortOf, special, id } of Object.values(SHIPS))
		if (escortOf) assert.ok(special && SHIPS[escortOf], id);
});

describe('Saved pilots and options', () => {
	test('empty or retired data restores the starting pilot', () => {
		for (const raw of [
			null,
			42,
			{},
			{ system: 'retired', landed: 'old-port', ship: { shipClass: 'obsolete' } }
		]) {
			assert.deepEqual(readPilotSave(raw), NEW_PILOT);
		}
	});
	test('a valid dock, custom stats, equipment and fuel survive a JSON round trip', () => {
		const save = {
			system: 'home',
			landed: 'orb-station',
			ship: { ...newShip('shuttle'), stats: { maxSpeed: 590 }, outfits: ['fuel-tank'], fuel: 455 }
		};
		assert.deepEqual(readPilotSave(JSON.parse(JSON.stringify(save))), save);
	});
	test('a dock in another system or a gateway is cleared without losing the pilot', () => {
		for (const landed of ['sol-mercury', 'orb-gate', 'removed']) {
			const save = readPilotSave({ system: 'home', landed, ship: newShip('scout') });
			assert.equal(save.landed, null);
			assert.equal(save.ship.shipClass, 'scout');
		}
	});
	test('invalid loadout falls back to stock while valid personal stats survive', () => {
		const raw = {
			shipClass: 'scout',
			mounts: ['laser'],
			outfits: ['missing'],
			stats: { maxSpeed: 333, acceleration: NaN, turnRate: -1, length: 99 }
		};
		assert.deepEqual(readPilotSave({ ship: raw }).ship, {
			...newShip('scout'),
			stats: { maxSpeed: 333 }
		});
	});
	test('fuel is bounded after fitting, and non-finite fuel is discarded', () => {
		const fit = { ...newShip('scout'), outfits: ['fuel-tank'] };
		const read = (fuel) => readPilotSave({ ship: { ...fit, fuel } }).ship.fuel;
		assert.equal(read(1e6), BASE_FUEL + OUTFITS['fuel-tank'].effects.fuel);
		assert.equal(read(-1), 0);
		assert.equal(read(Infinity), undefined);
	});
	test('each graphics preset loads intact with missing preferences filled in', () => {
		for (const { quality } of PRESETS)
			assert.deepEqual(readOptions(quality), { ...DEFAULT_OPTIONS, ...quality });
	});
	test('bad options fall back individually and legacy keys do not persist', () => {
		assert.deepEqual(
			readOptions({
				resolution: 10,
				frameLimit: 59,
				hudSize: 1.4,
				metrics: 'true',
				autoLoad: true,
				reducedMotion: false,
				obsolete: 1
			}),
			{ ...DEFAULT_OPTIONS, hudSize: 1.4, autoLoad: true, reducedMotion: false }
		);
		assert.deepEqual(readOptions(null), DEFAULT_OPTIONS);
	});
});

describe('Shipyard and equipment', () => {
	test('every ship has valid tuning and a legal stock fit with working weapon slots', () => {
		for (const [id, design] of Object.entries(SHIPS)) {
			assert.equal(design.id, id);
			assert.ok(readShipTuning(id, design), id);
			const ship = newShip(id);
			const points = hardpointsOf(id);
			assert.equal(ship.mounts.length, points.length, id);
			assert.ok(spaceUsed(ship) <= design.specs.upgradeSpace, id);
			assert.deepEqual(readFit(id, ship), { mounts: ship.mounts, outfits: [] }, id);
			const weapons = weaponsOn(ship);
			assert.equal(weapons.length, ship.mounts.filter(Boolean).length, id);
			for (const { index, mount, weapon, at } of weapons) {
				const outfit = OUTFITS[ship.mounts[index]];
				assert.equal(mount, outfit.mount, id);
				assert.equal(weapon.id, outfit.weapon, id);
				assert.ok(at.every(Number.isFinite), id);
			}
		}
	});
	test('tuning rejects a bad numeric value, malformed color or non-boolean flag', () => {
		const { stats, look, flags } = SHIPS.shuttle;
		for (const change of [
			{ stats: { ...stats, turnRate: Infinity } },
			{ look: { ...look, colors: { ...look.colors, hull: [1, 2] } } },
			{ flags: { ...flags, hasRetroThrusters: 1 } }
		]) {
			assert.equal(readShipTuning('shuttle', { ...SHIPS.shuttle, ...change }), null);
		}
	});
	test('short mount lists are padded, extra slots and wrong equipment types are refused', () => {
		assert.deepEqual(readFit('scout', { mounts: ['laser'], outfits: [] }), {
			mounts: ['laser', null],
			outfits: []
		});
		for (const mounts of [['laser', 'laser'], ['laser-turret'], ['fuel-tank'], ['unknown']]) {
			assert.equal(readFit('shuttle', { mounts, outfits: [] }), null, JSON.stringify(mounts));
		}
		for (const outfits of [['laser'], ['engine-tune', 'engine-tune'], ['nonexistent']]) {
			assert.equal(readFit('shuttle', { mounts: [], outfits }), null, JSON.stringify(outfits));
		}
	});
	test('the last ton is usable, but installed guns count against capacity', () => {
		const fit = { mounts: [], outfits: ['hull-plating'] };
		assert.equal(spaceUsed(fit), SHIPS.shuttle.specs.upgradeSpace);
		assert.ok(readFit('shuttle', fit));
		assert.equal(readFit('shuttle', { ...fit, mounts: ['laser'] }), null);
	});
	test('retro thrusters respect hull support and cannot duplicate built-in engines', () => {
		const kit = { mounts: [], outfits: ['retro-thrusters'] };
		assert.equal(readFit('courier', kit), null);
		assert.ok(readFit('miner', kit));
		assert.equal(readFit('liner', kit), null);
		assert.equal(effectsOf(newShip('liner')).retroThrusters, true);
	});
	test('inertia dampeners fit any ship without them and only work once fitted', () => {
		const kit = { mounts: [], outfits: ['inertia-dampeners'] };
		assert.ok(readFit('courier', kit));
		assert.equal(effectsOf(newShip('courier')).inertiaDampeners, false);
		assert.equal(effectsOf({ ...newShip('courier'), ...kit }).inertiaDampeners, true);
	});
	test('engine bonuses add before multiplying personal stats, leaving the class untouched', () => {
		const base = { ...SHIPS.miner.stats };
		const ship = {
			...newShip('miner'),
			stats: { maxSpeed: 500 },
			outfits: ['overdrive', 'engine-tune']
		};
		const boosted = statsOf(ship);
		close(boosted.maxSpeed, 665);
		close(boosted.acceleration, base.acceleration * 1.28);
		close(boosted.turnRate, base.turnRate * 1.05);
		assert.deepEqual(SHIPS.miner.stats, base);
	});
	test('mass damper adds physical weight but reduces the distance needed to jump', () => {
		const base = newShip('miner');
		const damped = { ...base, outfits: ['mass-damper'] };
		assert.ok(massOf(damped) > massOf(base));
		assert.ok(jumpDistanceOf(damped) < jumpDistanceOf(base));
	});
});

describe('Ship condition', () => {
	test('minor bumps are harmless, then shields absorb damage before hull, with one hull point protected', () => {
		const s = new Condition(newShip('shuttle'));
		const { shield, health } = s;
		s.bump(50);
		assert.deepEqual([s.shield, s.health], [shield, health]);
		s.bump(150);
		assert.deepEqual([s.shield, s.health], [shield - 4, health]);
		s.bump(50 + shield / 0.04);
		assert.deepEqual([s.shield, s.health], [0, health - 4]);
		s.bump(1e9);
		assert.equal(s.health, 1);
	});
	test('drones, shields and scoop replenish over time up to the fitted limits', () => {
		const ship = {
			...newShip('corvette'),
			outfits: ['repair-drones', 'shield-booster', 'fuel-scoop'],
			fuel: 0
		};
		const c = new Condition(ship);
		const max = toughnessOf(ship);
		c.bump(1e9);
		c.step(2, ship);
		close(c.health, 1 + 2 * max.healthRepair);
		close(c.shield, 2 * max.shieldRecharge);
		close(c.fuel, 0.5);
		c.step(1e6, ship);
		assert.deepEqual([c.health, c.shield, c.fuel], [max.health, max.shield, fuelCapacityOf(ship)]);
	});
	test('jumps cannot underflow an empty tank and removing a tank clamps excess fuel', () => {
		const base = newShip('scout');
		const c = new Condition({ ...base, fuel: 0 });
		c.burnJump();
		assert.equal(c.fuel, 0);
		c.refuel({ ...base, outfits: ['fuel-tank'] });
		assert.ok(c.fuel > BASE_FUEL);
		c.step(0, base);
		assert.equal(c.fuel, BASE_FUEL);
		c.burnJump();
		assert.equal(c.fuel, BASE_FUEL - JUMP_FUEL);
	});
	test('afterburner cannot restart partially charged or burn past empty', () => {
		const boost = new Afterburner();
		boost.light();
		boost.step(AFTERBURNER.seconds / 2);
		boost.stop();
		boost.light();
		assert.equal(boost.burning, false);
		close(boost.charge, 0.5);
		boost.step(AFTERBURNER.recharge);
		boost.light();
		assert.equal(boost.burning, true);
		boost.step(AFTERBURNER.seconds + 1);
		assert.equal(boost.charge, 0);
		assert.equal(boost.burning, false);
	});
});
