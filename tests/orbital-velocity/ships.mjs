import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { close, data, page } from './game.mjs';

const { newPilot, newShip, NEW_PILOT, readPilot, readPilotSave, startingShipOf, statsOf } =
	await data('pilotSave');
const { FIRST_JOB } = await data('intro');
const { boardAt, cantTake, landWith, MISSIONS, portsOf, systemsOf, taken } = await data('missions');
const { regionOf } = await data('regions');
const { barOffersAt } = await data('missionEncounters');
const { SIZE_CLASSES, sizeClassOf } = await data('sizeClasses');
const { findSystem, pathBetween, SYSTEMS } = await data('systems/index');
const { searchOffersAt } = await data('searches');
const { outfitClass, readClasses } = await data('systemClasses');
const { cantBuyOutfit, cantBuyShip, LICENSES, sellsOutfit, sellsShip, shipPrice } =
	await data('prices');
const shipData = await data('ships');
const { SHIPS } = shipData;
const { classOdds, DEFAULT_TRAFFIC, FLEETS, wildShare, WORKBOATS } = await data('traffic');
const { careerShips, CAREERS } = await data('careers');
const { SHIP_PATHS } = await data('shipPaths');
const { SHIP_KINDS } = await data('shipKinds');
const { readShipTuning } = await data('shipTuning');
const { readOptions, DEFAULT_OPTIONS, PRESETS } = await data('options');
const {
	canCarry,
	effectsOf,
	spaceUsed,
	jumpDistanceOf,
	massOf,
	hardpointsOf,
	weaponsOn,
	readFit,
	OUTFITS,
	AFTERBURNER,
	JUMP_FUEL,
	fuelCapacityOf,
	toughnessOf
} = await data('outfits');
const { gearOf } = await data('plunder');
const { storedAt } = await data('spares');
const { cantFit } = await page('outfitting.ts');
const { contrabandIn, npcScanner } = await data('scanners');
const { TargetScan } = await page('targetScan.ts');
const { Condition } = await page('shipCondition.ts');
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

test('Suggested paths start in the first ship and go up in price through ships that are for sale', () => {
	for (const { id, ships } of SHIP_PATHS) {
		const classes = ships.map(([ship]) => ship);
		assert.equal(classes[0], shipData.STARTING_SHIP, id);
		for (const [at, ship] of classes.entries()) {
			assert.ok(!SHIPS[ship].special && !SHIPS[ship].notSold, `${id}: ${ship}`);
			if (at) assert.ok(shipPrice(ship) > shipPrice(classes[at - 1]), `${id}: ${ship}`);
		}
	}
});

test('Every ship suits a path, and those on a path are listed under it', () => {
	for (const id of Object.keys(SHIPS)) assert.ok(SHIP_KINDS[id]?.length, id);
	for (const { id, ships } of SHIP_PATHS)
		for (const [ship] of ships) assert.ok(SHIP_KINDS[ship].includes(id), `${id}: ${ship}`);
});

test('Every ship has a place on its model for each gun and turret it can carry', () => {
	for (const { id, model, look, specs } of Object.values(SHIPS)) {
		const { hardpoints } = atRest(model.build(look.details));
		for (const kind of ['guns', 'turrets'])
			assert.ok(hardpoints[kind].length >= specs[kind], `${id}: ${specs[kind]} ${kind}`);
	}
});

test('Ten port workboats have unarmed animated A/B hulls at every detail level', () => {
	const ids = Object.keys(SHIPS).filter((id) => SHIPS[id].portWorkboat);
	assert.equal(ids.length, 10);
	const odds = new Map(classOdds(DEFAULT_TRAFFIC, 1).map(([ship, weight]) => [ship.id, weight]));
	checkMeshes(ids, (ship) => {
		const { id, model, look, specs } = ship;
		assert.ok(ship.npcOnly && ship.notSold, id);
		assert.ok(['A', 'B'].includes(sizeClassOf(ship).letter), id);
		assert.deepEqual([specs.guns, specs.turrets, specs.secondaries], [0, 0, 0], id);
		const { parts, hardpoints, spinning, turning } = model.build(look.details);
		assert.deepEqual(hardpoints, { guns: [], turrets: [] }, id);
		if (ship.crew > 0) {
			assert.ok(parts.filter((part) => part.color === 'glass' && part.clear).length >= 6, id);
		}
		assert.ok(spinning || turning || parts.some(({ light }) => light === 'blink' || light === 'blips'), id);
		assert.ok(WORKBOATS[id] > 0, id);
		assert.equal(odds.get(id), 0, id);
	});
});

test('Sund ships have working drives, weapon seats and finite triangles at every detail level', () => {
	checkMeshes([
		'lighter', 'sounding', 'waybill', 'lancet', 'breakwater', 'moth',
		'nacre', 'petrel', 'mantle', 'caliper', 'puffin', 'parallax'
	], ({ maker, id }) => assert.equal(maker, 'sund', id));
});

test('Catalog ships are on sale, with drives, weapon seats and three detail levels', () => {
	checkMeshes([
		'dinghy', 'onesie', 'jitney', 'handcart', 'doorstop', 'azimuth', 'zenith', 'picket', 'sledge',
		'transit', 'sextant', 'chandler', 'warden', 'drover', 'mortar', 'caravan', 'crucible', 'nutcracker',
		'truncheon', 'bellwether', 'anvil', 'magpie', 'grizzly', 'wolverine', 'overburden', 'excursion', 'belvedere', 'perennial', 'hinterland', 'vise'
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
		'freelancer', 'night-dial', 'rock-auger', 'switchback', 'afterlight', 'red-kite',
		'iron-squall', 'piggyback', 'blue-sound', 'rose-arc', 'cinnabar'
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
	assert.deepEqual(fleet.escorts.map(({ ship }) => ship), ['knucklebone', 'hambone']);
	const count = (at) => fleet.escorts.reduce((sum, { count }) => sum + count[at], 0);
	assert.deepEqual([count(0), count(1)], [2, 2]);
	for (const { escortOf, special, id } of Object.values(SHIPS))
		if (escortOf) assert.ok(special && SHIPS[escortOf], id);
});

test('every ship with a career has a tier, and the best one in each is tier 6, except for nomads', () => {
	for (const { career, careerTier, launchedBy, id } of Object.values(SHIPS))
		if (career && !launchedBy) assert.ok(careerTier >= 1 && careerTier <= 6, id);
	for (const { id, ...career } of CAREERS)
		assert.equal(careerShips({ id, ...career }).at(-1).careerTier, id === 'nomad' ? 2 : 6, id);
});

test('higher tiers are rarer in traffic, more so where the ports have less tech', () => {
	for (const tech of [1, 3, 7])
		for (let careerTier = 2; careerTier <= 6; careerTier++)
			assert.ok(wildShare({ careerTier }, tech) < wildShare({ careerTier: careerTier - 1 }, tech));
	assert.equal(wildShare({}, 1), 1);
	const shareOfTop = (tech) =>
		classOdds(DEFAULT_TRAFFIC, tech)
			.filter(([{ careerTier }]) => careerTier >= 4)
			.reduce((sum, [, share]) => sum + share, 0);
	assert.ok(shareOfTop(1) < shareOfTop(4) && shareOfTop(4) < shareOfTop(6));
	const all = classOdds(DEFAULT_TRAFFIC, 3).reduce((sum, [, share]) => sum + share, 0);
	assert.ok(Math.abs(all - 1) < 1e-9);
});

describe('Saved pilots and options', () => {
	test('empty or retired data restores the starting pilot', () => {
		for (const raw of [null, 42]) assert.deepEqual(readPilotSave(raw), NEW_PILOT);
		for (const raw of [
			{},
			{ system: 'retired', landed: 'old-port', ship: { shipClass: 'obsolete' } }
		]) {
			assert.deepEqual(readPilotSave(raw), {
				...NEW_PILOT,
				landed: null,
				standing: {},
				stamps: { 'star:yellow': 0 },
				goldStamps: {},
				log: [{ day: 1, what: 'begin' }],
				introduced: true
			});
		}
	});
	test('new pilots start in any of the starting ships, and always the same one for a player', () => {
		const counts = {};
		for (let i = 0; i < 2000; i++) {
			const ship = startingShipOf(`player-${i}`);
			assert.equal(startingShipOf(`player-${i}`), ship);
			counts[ship] = (counts[ship] ?? 0) + 1;
		}
		assert.deepEqual(Object.keys(counts).sort(), [...shipData.STARTING_SHIPS].sort());
		for (const count of Object.values(counts)) assert.ok(count > 400 && count < 600, `${count}`);
		for (const id of shipData.STARTING_SHIPS) {
			const pilot = newPilot(id);
			assert.deepEqual([pilot.ship.shipClass, pilot.log[0].ship], [id, id]);
			assert.deepEqual(readPilotSave(JSON.parse(JSON.stringify(pilot))), pilot);
		}
	});
	test('the first job fits a new pilot’s ship and pays on landing at Orb Prime', () => {
		for (const id of shipData.STARTING_SHIPS) assert.equal(cantTake(newPilot(id), FIRST_JOB), null);
		const mission = taken(FIRST_JOB, 1);
		const save = readPilotSave(JSON.parse(JSON.stringify({ ...NEW_PILOT, missions: [mission] })));
		assert.deepEqual(save.missions, [mission]);
		assert.equal(landWith(mission, FIRST_JOB.to, save).done, true);
	});
	test('new pilots start docked and are introduced once, and older saves never are', () => {
		assert.equal(readPilotSave(null).introduced, false);
		assert.equal(readPilotSave(JSON.parse(JSON.stringify(NEW_PILOT))).landed, 'orb-station');
		assert.equal(readPilotSave({ ...NEW_PILOT, introduced: false }).introduced, false);
		assert.equal(readPilotSave({ ...NEW_PILOT, introduced: true }).introduced, true);
		assert.equal(readPilotSave({ system: 'home', credits: 5 }).introduced, true);
	});
	test('a valid dock, custom stats, equipment and fuel survive a JSON round trip', () => {
		const save = {
			...NEW_PILOT,
			introduced: true,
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
	test('what’s valid in a loadout and in personal stats survives the rest', () => {
		const raw = {
			shipClass: 'scout',
			mounts: ['laser'],
			outfits: ['missing'],
			stats: { maxSpeed: 333, acceleration: NaN, turnRate: -1, length: 99 }
		};
		assert.deepEqual(readPilotSave({ ship: raw }).ship, {
			...newShip('scout'),
			mounts: ['laser', null, null],
			stats: { maxSpeed: 333 }
		});
		const none = { shipClass: 'scout', mounts: 'laser' };
		assert.deepEqual(readPilotSave({ ship: none }).ship, newShip('scout'));
	});
	test('fuel is bounded after fitting, and non-finite fuel is discarded', () => {
		const fit = { ...newShip('scout'), outfits: ['fuel-tank'] };
		const read = (fuel) => readPilotSave({ ship: { ...fit, fuel } }).ship.fuel;
		assert.equal(read(1e6), SHIPS.scout.specs.fuel * 100 + OUTFITS['fuel-tank'].effects.fuel);
		assert.equal(read(-1), 0);
		assert.equal(read(Infinity), undefined);
	});
	test('each graphics preset loads intact with missing preferences filled in', () => {
		for (const { quality } of PRESETS)
			assert.deepEqual(readOptions(quality), { ...DEFAULT_OPTIONS, ...quality });
	});
	test('options saved on a preset take what that preset has gained since', () => {
		const older = (quality) =>
			Object.fromEntries(
				Object.entries(quality).filter(([key]) => key !== 'planetDetail' && key !== 'shadows')
			);
		for (const { quality } of PRESETS)
			assert.deepEqual(readOptions(older(quality)), { ...DEFAULT_OPTIONS, ...quality });
		const custom = older({ ...PRESETS[0].quality, fog: 50 });
		assert.deepEqual(readOptions(custom), { ...DEFAULT_OPTIONS, ...custom });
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
	test('the bar crowd starts as loud as the music saved before it had its own volume', () => {
		assert.equal(readOptions({ music: 10 }).crowd, 10);
		assert.equal(readOptions({ music: 10, crowd: 80 }).crowd, 80);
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
			const weapons = weaponsOn(ship).filter(({ guard }) => !guard);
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
			mounts: ['laser', null, null],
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
	test('cloaks only fit some classes, and one on another ship goes into storage at its price', () => {
		const allowed = ['freelancer', 'fighter-pilot', 'patrol-captain', 'commander', 'fleet-captain'];
		const cloaks = ['cloaking-device', 'shroud'];
		for (const { id, career } of Object.values(SHIPS))
			for (const cloak of cloaks)
				assert.equal(canCarry(id, OUTFITS[cloak]), allowed.includes(career), id);
		const ship = { ...newShip('belvedere'), outfits: ['shield-booster', ...cloaks] };
		assert.match(cantFit(newShip('belvedere'), { id: 'shroud' }, -1), /only fits Freelancer/);
		const at = { system: NEW_PILOT.system, port: NEW_PILOT.landed };
		const deals = { 'cloaking-device': [150_000] };
		const { save, removed } = readPilot({
			...NEW_PILOT,
			ship,
			hangar: [{ id: 'ship-1', ship, ...at }],
			deals
		});
		const loose = removed.map(({ id }) => id).sort();
		assert.deepEqual(loose, ['cloaking-device', 'cloaking-device', 'shroud', 'shroud']);
		assert.deepEqual(storedAt(save.storage, at.port), removed);
		for (const kept of [save.ship, save.hangar[0].ship]) {
			assert.deepEqual(kept.outfits, ['shield-booster']);
			assert.deepEqual(kept.mounts, ship.mounts);
		}
		assert.deepEqual([save.deals, save.credits], [deals, NEW_PILOT.credits]);
		const kept = { ...NEW_PILOT, ship: { ...newShip('destroyer'), outfits: ['cloaking-device'] } };
		assert.deepEqual(readPilot(kept).removed, []);
	});
	test('mining ships only take tools, and guns saved on one go into storage at their price', () => {
		const miners = Object.keys(SHIPS).filter((id) => SHIPS[id].career === 'miner');
		assert.deepEqual(miners.sort(), ['grizzly', 'magpie', 'miner', 'overburden', 'wolverine']);
		const tools = [
			'mining-laser',
			'salvage-arm',
			'tractor-turret',
			'repair-turret',
			'breaching-charges'
		];
		const guns = ['laser', 'autocannon', 'point-defense', 'laser-turret', 'mine-layer'];
		for (const id of miners) {
			for (const tool of tools) assert.ok(canCarry(id, OUTFITS[tool]), `${id} ${tool}`);
			for (const gun of guns) assert.ok(!canCarry(id, OUTFITS[gun]), `${id} ${gun}`);
			const stock = newShip(id);
			assert.ok(readFit(id, stock), id);
			assert.equal(weaponsOn(stock).filter(({ guard }) => guard).length, 1, id);
			assert.equal(weaponsOn(stock).at(-1).index, hardpointsOf(id).length, id);
		}
		assert.ok(canCarry('light-freighter', OUTFITS.laser));
		assert.match(cantFit(newShip('miner'), { id: 'laser' }, 0), /only take tools/);
		const mounts = hardpointsOf('miner').map(({ mount }, i) =>
			mount === 'turret' ? 'laser-turret' : newShip('miner').mounts[i]
		);
		const turrets = mounts.filter((outfit) => outfit === 'laser-turret').length;
		const ship = { ...newShip('miner'), mounts };
		const at = { system: NEW_PILOT.system, port: NEW_PILOT.landed };
		const hangar = [{ id: 'ship-1', ship, ...at }];
		const deals = { 'laser-turret': [1234] };
		const { save, removed } = readPilot({ ...NEW_PILOT, ship, hangar, deals });
		assert.deepEqual(
			removed.map(({ id }) => id),
			Array(turrets * 2).fill('laser-turret')
		);
		assert.deepEqual(storedAt(save.storage, at.port), removed);
		for (const kept of [save.ship, save.hangar[0].ship])
			assert.deepEqual(
				kept.mounts,
				mounts.map((outfit) => (outfit === 'laser-turret' ? null : outfit))
			);
		assert.deepEqual([save.deals, save.credits], [deals, NEW_PILOT.credits]);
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
			fuel: JUMP_FUEL
		};
		const c = new Condition(ship);
		const max = toughnessOf(ship);
		c.bump(1e9);
		c.step(2, ship);
		close(c.health, 1 + 2 * max.healthRepair);
		close(c.shield, 2 * max.shieldRecharge);
		close(c.fuel, JUMP_FUEL + 0.5);
		c.step(1e6, ship);
		assert.deepEqual([c.health, c.shield, c.fuel], [max.health, max.shield, fuelCapacityOf(ship)]);
	});
	test('jumps cannot underflow an empty tank and removing a tank clamps excess fuel', () => {
		const base = newShip('scout');
		const c = new Condition({ ...base, fuel: 0 });
		c.burnJump();
		assert.equal(c.fuel, 0);
		c.refuel({ ...base, outfits: ['fuel-tank'] });
		const full = SHIPS.scout.specs.fuel * 100;
		assert.ok(c.fuel > full);
		c.step(0, base);
		assert.equal(c.fuel, full);
		c.burnJump();
		assert.equal(c.fuel, full - JUMP_FUEL);
	});
	test('a full ship makes as many jumps as its class says, and one more on each 100 of extra fuel', () => {
		for (const id of ['shuttle', 'pathfinder']) {
			const jumps = (fit) => {
				const c = new Condition(fit);
				let made = 0;
				for (; c.canJump; made++) c.burnJump();
				return made;
			};
			const { fuel } = SHIPS[id].specs;
			assert.equal(jumps(newShip(id)), fuel);
			const tank = { ...newShip(id), outfits: ['fuel-tank'] };
			assert.equal(jumps(tank), fuel + OUTFITS['fuel-tank'].effects.fuel / 100);
		}
		assert.notEqual(SHIPS.shuttle.specs.fuel, SHIPS.pathfinder.specs.fuel);
		for (const { id, special, specs } of Object.values(SHIPS))
			if (!special) assert.ok(specs.fuel >= 2, id);
	});
	test('an empty tank gathers enough for one jump and no more', () => {
		const ship = { ...newShip('scout'), fuel: 0 };
		const c = new Condition(ship);
		assert.equal(c.canJump, false);
		for (let i = 0; i < 1000; i++) c.step(1, ship);
		assert.equal(c.canJump, true);
		assert.equal(c.fuel, JUMP_FUEL);
	});
	test('a nomad’s tanks fill up by themselves', () => {
		const ship = { ...newShip('shuttle'), fuel: JUMP_FUEL };
		const c = new Condition(ship);
		c.step(50, ship);
		close(c.fuel, JUMP_FUEL * 2);
		c.step(1e6, ship);
		assert.equal(c.fuel, fuelCapacityOf(ship));
	});
	test('the afterburner burns the fuel jumps use, and stops at an empty tank', () => {
		const c = new Condition({ ...newShip('scout'), fuel: AFTERBURNER.fuel * 2 });
		assert.equal(c.burnAfterburner(1), true);
		close(c.fuel, AFTERBURNER.fuel);
		assert.equal(c.burnAfterburner(5), false);
		assert.equal(c.fuel, 0);
	});
});

describe('Classes a system deals in', () => {
	const licenses = Object.keys(LICENSES);
	const ports = SYSTEMS.flatMap((system) => portsOf(system).map((port) => ({ system, port })));
	/** Runs a check with every system limited to these classes, and puts them back. */
	function limited(classes, check) {
		const before = SYSTEMS.map((system) => system.classes);
		for (const system of SYSTEMS) system.classes = classes;
		try {
			check();
		} finally {
			SYSTEMS.forEach((system, i) => (system.classes = before[i]));
		}
	}

	test('ports only sell the classes that are on, and always what has no class', () => {
		limited({ ships: ['small'], outfits: ['small', 'light', 'medium'], missions: ['small'] }, () => {
			let [ships, classless] = [0, 0];
			for (const { system, port } of ports) {
				for (const ship of Object.values(SHIPS)) {
					if (sellsShip(port, ship, 1)) ships++;
					if (sizeClassOf(ship).id === 'small') continue;
					assert.equal(sellsShip(port, ship, 1), false);
					assert.ok(cantBuyShip(port, ship, licenses, 1));
				}
				for (const outfit of Object.values(OUTFITS)) {
					const sizeClass = outfitClass(outfit);
					if (!sizeClass && sellsOutfit(port, outfit, 1)) classless++;
					if (!['heavy', 'capital', 'supercapital'].includes(sizeClass)) continue;
					assert.equal(sellsOutfit(port, outfit, 1), false);
					assert.ok(cantBuyOutfit(port, outfit, licenses, 1));
				}
				for (const { sizeClass } of boardAt(system, port, 0))
					assert.ok(!sizeClass || sizeClass === 'small');
			}
			assert.ok(ships && classless);
		});
	});
	test('no port sells the Dinghy, and the Onesie is for sale', () => {
		for (const { port } of ports) {
			assert.equal(sellsShip(port, SHIPS.dinghy, 1), false);
			assert.ok(cantBuyShip(port, SHIPS.dinghy, licenses, 1));
		}
		assert.ok(ports.some(({ port }) => sellsShip(port, SHIPS.onesie, 1)));
	});
	test('no port sells the contraband scanner, but a ship can carry one', () => {
		const scanner = OUTFITS['contraband-scanner'];
		for (const { port } of ports) {
			assert.equal(sellsOutfit(port, scanner, 1), false);
			assert.equal(cantBuyOutfit(port, scanner, licenses, 1), 'Not for sale');
		}
		assert.ok(ports.some(({ port }) => sellsOutfit(port, OUTFITS['cargo-scanner'], 1)));
		const ship = newShip('corvette');
		const fit = readFit('corvette', { mounts: ship.mounts, outfits: [scanner.id] });
		assert.ok(effectsOf(fit).scanContraband);
		for (let i = 0; i < 500; i++)
			assert.ok(gearOf(`npc-${i}`, 'corvette', 'blue').every(({ id }) => id !== scanner.id));
	});
	test('patrols carry contraband scanners, and pirates cargo scanners', () => {
		const ids = Array.from({ length: 200 }, (_, i) => `npc-${i}`);
		const on = (shipClass, faction) => new Set(ids.map((id) => npcScanner(id, shipClass, faction)));
		assert.deepEqual(on('corvette', 'blue'), new Set([null, 'contraband-scanner']));
		assert.deepEqual(on('corvette', 'pirates'), new Set([null, 'cargo-scanner']));
		assert.deepEqual(on('corvette', null), new Set([null]));
		const arms = { good: 'arms', tons: 4 };
		assert.equal(contrabandIn(arms, 'blue'), arms);
		assert.equal(contrabandIn(arms, null), arms);
		assert.equal(contrabandIn({ good: 'food', tons: 4 }, 'blue'), null);
		assert.equal(contrabandIn(null, 'blue'), null);
	});
	test('a contraband scan takes a few seconds close by, and is remembered', () => {
		const scan = new TargetScan();
		assert.equal(scan.step(3, 'a', 100), false);
		assert.equal(scan.progress('a'), 0.75);
		scan.step(0.1, 'a', 1000);
		assert.equal(scan.progress('a'), 0);
		scan.step(3, 'a', 100);
		assert.equal(scan.step(1, 'a', 100), true);
		assert.equal(scan.step(1, 'a', 100), false);
		scan.step(1, 'b', 100);
		assert.equal(scan.progress('a'), 1);
		assert.equal(scan.progress('b'), 0.25);
	});
	test('scanners and maps have no class, and weapons all do', () => {
		for (const id of ['mass-scanner', 'faction-scanner', 'area-map', 'survey-probes'])
			assert.equal(outfitClass(OUTFITS[id]), null);
		for (const outfit of Object.values(OUTFITS)) if (outfit.weapon) assert.ok(outfitClass(outfit));
	});
	test('saved classes are read in order and refused if any are unknown', () => {
		assert.deepEqual(readClasses({ ships: ['light', 'small'], outfits: [], missions: [] }), {
			ships: ['small', 'light'],
			outfits: [],
			missions: []
		});
		assert.equal(readClasses({ ships: ['huge'], outfits: [], missions: [] }), null);
		assert.equal(readClasses({ ships: ['small'] }), null);
	});
});

describe('Mission classes', () => {
	const rank = (id) => SIZE_CLASSES.findIndex((sizeClass) => sizeClass.id === id);
	const ports = SYSTEMS.flatMap((system) => portsOf(system).map((port) => ({ system, port })));
	const offers = ports.flatMap(({ system, port }, i) =>
		[0, 1, 2].flatMap((time) => boardAt(system, port, (time + i * 7) * MISSIONS.boardMs))
	);
	const save = (shipClass) => ({
		ship: newShip(shipClass),
		cargo: {},
		missions: [],
		spares: [],
		escorts: []
	});
	const smallest = Object.values(SHIPS)
		.filter(({ flags }) => !flags.stationary)
		.sort((a, b) => a.stats.length - b.stats.length);

	test('nothing on the boards and in the bars of the starting region leads into or through pirate space', () => {
		const start = regionOf('home');
		const through = (from, to) =>
			(pathBetween(findSystem(from), findSystem(to)) ?? []).map(({ id }) => id);
		for (const { system, port } of ports.filter(({ system }) => regionOf(system.id) === start)) {
			const pilot = { ...NEW_PILOT, bits: [] };
			for (let time = 0; time < 12; time++) {
				const now = time * MISSIONS.boardMs;
				for (const offer of [
					...boardAt(system, port, now),
					...searchOffersAt(system, port, now),
					...barOffersAt(system, port, now, pilot)
				]) {
					const trail = offer.search?.trail.map((stop) => stop.system) ?? [];
					const route = [system.id, ...trail].flatMap((from, i) => through(from, trail[i] ?? from));
					const trips = systemsOf(offer).flatMap((to) => [
						to,
						...through(system.id, to),
						...through(to, system.id)
					]);
					assert.ok(![...route, ...trips].some((id) => regionOf(id)?.hostile), offer.title);
				}
			}
		}
	});
	test('boards have work for every class, and a stock ship of that class can do it', () => {
		for (const { id } of SIZE_CLASSES) {
			const own = offers.filter(({ sizeClass }) => sizeClass === id);
			assert.ok(own.length, id);
			const ships = smallest.filter((ship) => sizeClassOf(ship).id === id);
			for (const offer of own)
				assert.ok(
					ships.some((ship) => cantTake(save(ship.id), offer) === null),
					`${id}: ${offer.title}`
				);
		}
	});
	test('a ship is only refused work for a class above its own', () => {
		for (const { id } of SIZE_CLASSES) {
			const ship = smallest.find((ship) => sizeClassOf(ship).id === id);
			for (const offer of offers) {
				const refused = /^Needs a size/.test(cantTake(save(ship.id), offer) ?? '');
				assert.equal(refused, !!offer.sizeClass && rank(offer.sizeClass) > rank(id));
			}
		}
	});
	test('work for supercapitals pays only in credits', () => {
		const top = offers.filter(({ sizeClass }) => sizeClass === 'supercapital');
		assert.ok(top.every(({ favor, pay }) => favor === null && pay > 0));
	});
	test('people in bars never offer work for a bigger class than the ship', () => {
		for (const shipClass of ['shuttle', 'corvette', 'cruiser']) {
			const own = rank(sizeClassOf(SHIPS[shipClass]).id);
			for (const { system, port } of ports)
				for (const { sizeClass } of barOffersAt(system, port, 0, { ...NEW_PILOT, ...save(shipClass) }))
					assert.ok(!sizeClass || rank(sizeClass) === own);
		}
	});
	test('a mission keeps its class in the save, and one saved without it is for any ship', () => {
		const offer = offers.find(({ sizeClass }) => sizeClass === 'light');
		const read = (mission) =>
			readPilotSave(JSON.parse(JSON.stringify({ ...NEW_PILOT, missions: [mission] }))).missions[0];
		const mission = taken(offer, 1);
		assert.equal(read(mission).sizeClass, 'light');
		assert.equal(read({ ...mission, sizeClass: undefined }).sizeClass, null);
	});
});
