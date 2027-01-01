import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { close, data, logic, page, ship } from './game.mjs';

const { collide } = await page('collisions.ts');
const { breakRock, movePiece } = await page('rockPieces.ts');
const { ROCK_BREAKUP } = await data('asteroids');
const { WEAPONS, rangeOf } = await data('weapons');
const { weaponSettings, readWeaponSettings, tuneWeapon } = await data('weaponTuning');
const { newTurret, turretWeapon, readDefenses } = await data('defenses');
const { DefenseTurrets } = await page('defenseTurrets.ts');
const { Shots } = await page('shots.ts');
const { NpcCombat } = await page('npcCombat.ts');
const { NpcPilot } = await page('npcPilot.ts');
const { SHIP_ARMS } = await data('shipArms');
const { SHIPS } = await data('ships');
const { sightBetween } = await data('sizeClasses');
const { shortestTurn } = await logic('flight');
const { isBreaking, isDerelict, recover, takeHit } = await logic('combat');
const { ENERGY, sharesEnergy } = await logic('energy');
const { Condition } = await page('shipCondition.ts');
const { Magazine } = await page('npcWeapons.ts');
const { RangeTrial } = await page('rangeTrial.ts');
const { heatEffects, heatShare, warm, warmByFiring } = await logic('heat');
const { canCarry, effectsOf, guardOf, minesBesideGuns, OUTFITS, weaponsOn } = await data('outfits');
const { isMiningShip } = await data('shipCareers');
const { newShip } = await data('pilotSave');

describe('The range at the outfitter', () => {
	const DT = 1 / 60;
	const slot = (id) => ({ index: 0, mount: 'gun', at: [0, 0, 0], weapon: WEAPONS[id] });
	const plain = (shipClass) => ({ shipClass, stats: {}, mounts: [], outfits: [] });

	/** Holds the trigger down by hand, with only the game's own functions. */
	function byHand(id, seconds) {
		const mounted = slot(id);
		const [ship, target] = [plain('light-freighter'), plain('miner')];
		const [own, foe] = [new Condition(ship), new Condition(target)];
		const magazine = new Magazine([mounted], SHIPS[ship.shipClass].stats.length, [], true);
		magazine.watch({ readyOf: () => 1 }, [mounted], 0);
		let [reload, down] = [0, null];
		for (let t = 0; t < seconds; t += DT) {
			reload = Math.max(0, reload - DT);
			const fires = !reload && magazine.loaded(mounted);
			if (fires) reload = mounted.weapon.reload * heatEffects(own.heat).reload;
			const { power } = heatEffects(own.heat);
			magazine.watch({ readyOf: () => 1 - reload / mounted.weapon.reload }, [mounted], DT, power);
			warmByFiring(own.heat, magazine.drawn);
			own.step(DT, ship);
			foe.step(DT, target);
			if (fires) foe.hit(mounted.weapon, 1, target, 2);
			if (foe.shield <= 0) down ??= t;
		}
		return { heat: heatShare(own.heat), charge: magazine.charge, down };
	}

	function onRange(id, seconds) {
		const mounted = slot(id);
		const trial = new RangeTrial('light-freighter', mounted, 'miner');
		let [reload, down] = [0, null];
		for (let t = 0; t < seconds; t += DT) {
			reload = Math.max(0, reload - DT);
			const fires = !reload && trial.loaded(mounted);
			if (fires) reload = mounted.weapon.reload * trial.reloadScale;
			trial.step({ readyOf: () => 1 - reload / mounted.weapon.reload }, DT, false);
			if (fires) trial.hit(mounted.weapon, 1, 2);
			if (trial.foe.shield <= 0) down ??= t;
		}
		return { heat: heatShare(trial.own.heat), charge: trial.magazine.charge, down };
	}

	test('heat, power and the time a shield lasts are what they are in a fight', () => {
		for (const id of ['heavy-laser', 'autocannon']) {
			const seconds = id === 'autocannon' ? 8 : 4;
			const wanted = byHand(id, seconds);
			assert.ok(wanted.down !== null, id);
			assert.deepEqual(onRange(id, seconds), wanted, id);
		}
		assert.ok(byHand('heavy-laser', 2).heat > 0);
	});
	test('a ship that overheats fires slower and gets no power back until it has cooled', () => {
		const mounted = slot('heavy-laser');
		const trial = new RangeTrial('light-freighter', mounted, 'miner');
		const { heat } = trial.own;
		warm(heat, heat.room);
		assert.equal(trial.reloadScale, heatEffects(heat).reload);
		assert.ok(trial.reloadScale > 2);
		assert.equal(trial.ownMeters.find(({ label }) => label === 'Heat').text, 'Too hot');
		const { cooling, room } = heat;
		let seconds = 0;
		for (; trial.own.heat.over; seconds += DT) trial.step({ readyOf: () => 1 }, DT, true);
		close(seconds, (room * 0.3) / cooling, 0.05);
	});
	test('a finished target stays a moment, and then it starts over', () => {
		const trial = new RangeTrial('light-freighter', slot('heavy-laser'), 'handcart');
		while (!trial.foe.derelict) trial.hit(WEAPONS['heavy-laser'], 1, 2);
		assert.equal(trial.firing, false);
		assert.equal(trial.state, 'Disabled');
		let seconds = 0;
		while (!trial.step({ readyOf: () => 1 }, DT, true)) seconds += DT;
		close(seconds, 1.5, 0.05);
		assert.deepEqual(
			trial.foeMeters.map(({ share }) => share),
			[1, 1]
		);
	});
	test('starting over leaves nothing of the last fight, and holds fire for a moment', () => {
		const seen = ({ ownMeters, foeMeters }) =>
			[...ownMeters, ...foeMeters].map(({ label, share }) => [label, share]);
		for (const id of ['heavy-laser', 'missile']) {
			const mounted = slot(id);
			const trial = new RangeTrial('light-freighter', mounted, 'miner');
			const fresh = seen(trial);
			assert.ok(fresh.every(([label, share]) => share === (label === 'Heat' ? 0 : 1)));
			warm(trial.own.heat, trial.own.heat.room);
			trial.own.ailments.scrambled = { left: 9, level: 1 };
			for (const ready of [1, 0, 1, 0]) trial.step({ readyOf: () => ready }, DT, false);
			trial.hit(WEAPONS[id], 1, 2);
			assert.notDeepEqual(seen(trial), fresh);
			trial.reset();
			assert.deepEqual(seen(trial), fresh);
			assert.deepEqual(trial.own.ailments, {});
			assert.equal(trial.firing, false);
			for (let t = 0; t < 1; t += DT) trial.step({ readyOf: () => 1 }, DT, false);
			assert.equal(trial.firing, true);
			assert.deepEqual(seen(trial), fresh);
		}
	});
	test('fighters show their energy, and launchers their rounds', () => {
		const labels = (ship, id) =>
			new RangeTrial(ship, slot(id), null).ownMeters.map(({ label }) => label);
		assert.deepEqual(labels('fighter', 'laser'), ['Energy', 'Heat']);
		assert.deepEqual(labels('light-freighter', 'laser'), ['Power', 'Heat']);
		assert.deepEqual(labels('light-freighter', 'missile'), ['Heat', 'Ammo']);
	});
});

describe('Fighter energy', () => {
	const gun = Object.values(WEAPONS).find(
		(weapon) => weapon.guidance === 'bolt' && weapon.type === 'energy' && !weapon.auto && !weapon.turret
	);
	const fly = (shipClass) => new Condition(newShip(shipClass));
	const mounted = { index: 0, weapon: gun, mount: 'gun' };
	const readyOf = (ready) => ({ readyOf: () => ready });
	const most = { shield: 1000, health: 100, shieldRecharge: 20, healthRepair: 0 };
	const armed = (condition) =>
		new Magazine([mounted], 40, [], true, condition);

	test('only fighters share one bar', () => {
		assert.equal(sharesEnergy(SHIPS.fighter), true);
		assert.equal(sharesEnergy(SHIPS.picket), true);
		assert.equal(sharesEnergy(SHIPS.corvette), false);
		assert.equal(fly('fighter').rest, 0);
		assert.equal(fly('corvette').rest, undefined);
	});
	test('shots come off the shield, and it refills only after a rest', () => {
		const fighter = fly('fighter');
		const magazine = armed(fighter);
		const full = fighter.shield;
		assert.equal(magazine.capacity, 0);
		magazine.watch(readyOf(1), [mounted], 0);
		magazine.watch(readyOf(0), [mounted], 0);
		const spent = fighter.shield;
		assert.ok(spent < full);
		recover(fighter, most, 0.1);
		assert.equal(fighter.shield, spent);
		recover(fighter, most, ENERGY.rest);
		recover(fighter, most, 0.1);
		assert.ok(fighter.shield > spent);
	});
	test('an empty bar holds the guns, and disabling a ship gives half back', () => {
		const fighter = fly('fighter');
		const magazine = armed(fighter);
		const full = fighter.shield;
		fighter.shield = 0;
		assert.equal(magazine.loaded(mounted), false);
		fighter.rewardKill();
		close(fighter.shield, full * ENERGY.kill);
		assert.equal(magazine.loaded(mounted), true);
	});
	test('the afterburner is built in and burns energy, not fuel', () => {
		const fighter = fly('fighter');
		const { fuel, shield } = fighter;
		assert.equal(fighter.burnAfterburner(1), true);
		assert.equal(fighter.fuel, fuel);
		assert.ok(fighter.shield < shield);
		fighter.shield = 0;
		assert.equal(fighter.canBoost, false);
		assert.equal(effectsOf(newShip('fighter')).afterburner, true);
		assert.equal(canCarry('fighter', OUTFITS.afterburner), false);
		assert.equal(canCarry('corvette', OUTFITS.afterburner), true);
	});
});

describe('Collisions and debris', () => {
	const body = (x, vx, mass = 1) => ({ x, y: 0, vx, vy: 5, mass, radius: 10 });
	test('no impulse at a tangent, or while separating after overlap', () => {
		const a = body(0, -10),
			b = body(20, 10);
		assert.equal(collide(a, b), null);
		b.x = 18;
		assert.equal(collide(a, b), 0);
		assert.deepEqual([a.vx, b.vx, b.x - a.x], [-10, 10, 20]);
	});
	test('impact conserves momentum, damps closing speed and moves the light body farther', () => {
		const a = body(0, 30),
			b = body(15, -10, 4);
		assert.equal(collide(a, b), 40);
		close(a.vx + 4 * b.vx, -10);
		close(b.vx - a.vx, 22);
		assert.deepEqual([a.vy, b.vy], [5, 5]);
		close(b.x - a.x, 20);
		assert.ok(-a.x > b.x - 15);
	});
	test('identical centers separate without an undefined collision normal', () => {
		const a = body(0, 0),
			b = body(0, 0);
		assert.equal(collide(a, b), 0);
		close(Math.hypot(a.x - b.x, a.y - b.y), 20);
	});
	test('breakup preserves the configured volume fraction and small fragments expire', () => {
		const rock = { x: 0, y: 0, radius: 5, color: [1, 1, 1] };
		const fragments = breakRock(rock, () => 0);
		assert.ok(
			fragments.length >= ROCK_BREAKUP.pieces[0] && fragments.length <= ROCK_BREAKUP.pieces[1]
		);
		close(
			fragments.reduce((total, p) => total + p.radius ** 3, 0),
			rock.radius ** 3 * ROCK_BREAKUP.volume
		);
		for (const p of fragments) {
			assert.ok(p.x * p.vx + p.y * p.vy > 0);
			assert.equal(movePiece(p, ROCK_BREAKUP.crumbleSeconds[1] + 1), false);
			assert.equal(p.radius, 0);
		}
	});
});

describe('How close other ships come', () => {
	test('fighters get their guns on a Dreadnought between passes', () => {
		const gunRange = rangeOf(WEAPONS['pulse-laser']);
		const size = SHIPS.dreadnought.stats.length;
		const target = { x: 0, y: 0, vx: 0, vy: 0, size };
		let lined = 0;
		let steps = 0;
		for (let run = 0; run < 8; run++) {
			const pilot = new NpcPilot('fighter', 'dogfight', { guns: 4, gunRange });
			const fighter = ship({ shipClass: 'fighter', x: 2000 });
			for (let i = 0; i < 60 * 30; i++) {
				pilot.fight(fighter, target, 1 / 30, i / 30);
				pilot.move(fighter, 1 / 30);
				const away = Math.hypot(fighter.x, fighter.y);
				const off = shortestTurn(fighter.angle, Math.atan2(-fighter.x, fighter.y));
				if (away - size / 2 < gunRange * 0.85 && Math.abs(off) < 0.2) lined++;
				steps++;
			}
		}
		assert.ok(lined / steps > 0.08, `${lined / steps}`);
	});
});

describe('Disabling torpedoes', () => {
	const target = (shield, health) => ({
		shield,
		health,
		hull: 300,
		stalled: 0,
		breach: 0,
		parts: { engines: 1, steering: 1, weapons: 1, generator: 1, internals: 1 },
		ailments: {},
		burning: { left: 0, rate: 0 },
		heat: { now: 0, over: false, base: 100, room: 100, cooling: 1, resist: 0 },
		mass: 100
	});
	test('take a ship’s power but never break it up, however many hit', () => {
		for (const [shield, health] of [
			[0, 5],
			[200, 300]
		]) {
			const spared = target(shield, health);
			for (let i = 0; i < 20; i++) takeHit(spared, WEAPONS['disabling-torpedo'], 3);
			assert.ok(isDerelict(spared));
			assert.equal(spared.breach, 0);
			assert.equal(isBreaking(spared), false);
			takeHit(spared, WEAPONS.torpedo);
			assert.equal(isBreaking(spared), true);
		}
	});
});
describe('Weapon tuning and station defenses', () => {
	test('every weapon round trips through the editor, dropping unknown fields', () => {
		for (const weapon of Object.values(WEAPONS)) {
			const settings = weaponSettings(weapon);
			assert.deepEqual(readWeaponSettings(weapon, { ...settings, typo: 5 }), settings, weapon.id);
			assert.equal(readWeaponSettings(weapon, { ...settings, reload: 0 }), null, weapon.id);
		}
	});
	test('missile controls validate nested fields and update the existing weapon in place', () => {
		const missile = structuredClone(WEAPONS.missile);
		const settings = weaponSettings(missile);
		for (const bad of [
			{ 'smoke.color': [0, 1] },
			{ 'seeker.ships': 'yes' },
			{ 'damage.hull': undefined },
			{ homing: 13 }
		]) {
			assert.equal(readWeaponSettings(missile, { ...settings, ...bad }), null);
		}
		const damage = missile.damage;
		tuneWeapon(missile, { 'damage.hull': 101, 'seeker.rocks': false });
		assert.equal(damage.hull, 101);
		assert.equal(missile.seeker.rocks, false);
	});
	test('range accounts for acceleration before and after reaching cruise speed', () => {
		const rocket = { ...WEAPONS.rocket, speed: 100, acceleration: 50 };
		close(rangeOf({ ...rocket, life: 1 }), 25);
		close(rangeOf({ ...rocket, life: 3 }), 200);
		assert.equal(rangeOf(WEAPONS.bomb), WEAPONS.bomb.blast);
	});
	test('turret speed changes flight time independently of range and damage', () => {
		const base = WEAPONS['laser-turret'];
		const turret = { ...newTurret({ radius: 100 }, 0), speed: 2, range: 1.5, damage: 3 };
		const gun = turretWeapon(turret);
		close(gun.speed, base.speed * 2);
		close(rangeOf(gun), rangeOf(base) * 1.5);
		close(gun.damage.hull, base.damage.hull * 3);
		assert.deepEqual(readDefenses([turret]), [turret]);
		assert.equal(readDefenses([{ ...turret, weapon: 'obsolete' }]), null);
		assert.equal(readDefenses(Array(25).fill(turret)), null);
	});
	test('broken defenses stay silent while a working turret fires at an aligned rock', () => {
		const station = { id: 'test', kind: 'station', x: 0, y: 0, radius: 80 };
		const gun = { ...newTurret(station, 0), angle: 0 };
		station.defenses = [gun, { ...gun, broken: true }];
		const defenses = new DefenseTurrets();
		const placed = defenses.placed({ objects: [station] });
		assert.equal(placed.length, 2);
		defenses.step(
			placed,
			0.02,
			{ nearest: () => ({ x: 0, y: -200 }), strike: () => null },
			{ muzzle: () => [0, 0] }
		);
		assert.deepEqual(
			placed.map((t) => defenses.shown(t).recoil),
			[1, 0]
		);
	});
});

// Stub the renderer's spatial queries, keeping actual firing, movement and damage.
function battle(id, overrides = {}) {
	const shots = new Shots();
	const weapon = { ...WEAPONS[id], spread: 0, ...overrides };
	const gun = { index: 0, mount: 'gun', weapon };
	const damage = [];
	const rocks = {
		strike: () => null,
		within: () => [],
		damage: (rock, amount, push) => {
			damage.push({ rock, amount, push });
			return true;
		}
	};
	const fire = (dt = 1 / 60) => shots.fire(ship(), [gun], true, dt, rocks, () => [0, 0]);
	const step = (dt, find = () => null) => shots.step(dt, rocks, find);
	return { shots, rocks, fire, step, damage, weapon };
}

/** A turret among some rocks, with every shot it fires counted. */
function turretBattle(id, seen, mounted = {}, clearsRocks = true) {
	const shots = new Shots();
	shots.clearsRocks = clearsRocks;
	const weapon = { ...WEAPONS[id], spread: 0 };
	const gun = { index: 0, mount: 'turret', at: [0, 0, 0], weapon, ...mounted };
	const rocks = {
		nearest: () => seen[0] ?? null,
		within: () => [...seen],
		strike: () => null
	};
	const state = ship();
	/** Runs for a while, and returns when it first fired and the most it turned in a frame. */
	const run = (seconds, dt = 1 / 60) => {
		let [fired, fastest] = [null, 0];
		for (let t = 0; t < seconds; t += dt) {
			const [aim, recoil] = [shots.aimOf(0), shots.recoilOf(0)];
			shots.fire(state, [gun], true, dt, rocks, () => [0, 0]);
			fastest = Math.max(fastest, Math.abs(shots.aimOf(0) - aim) / dt);
			if (fired === null && shots.recoilOf(0) > recoil) fired = t;
		}
		return { fired, fastest };
	};
	return { shots, run, weapon, seen };
}

describe('Turret handling', () => {
	const at = (angle, distance = 300, radius = 15) => ({
		x: Math.sin(angle) * distance,
		y: -Math.cos(angle) * distance,
		radius
	});
	test('point defense snaps onto a target that a naval battery takes seconds to reach', () => {
		const quick = turretBattle('point-defense', [at(1.5)]).run(1);
		const slow = turretBattle('naval-gun', [at(1.5)]).run(10);
		assert.ok(quick.fired < 0.4, String(quick.fired));
		assert.ok(slow.fired > 3 && slow.fired < 8, String(slow.fired));
	});
	test('a heavy turret gains speed, keeps to its limit and stops without swinging past', () => {
		const { shots, run, weapon } = turretBattle('naval-gun', [at(1.5)]);
		assert.ok(run(0.2).fastest <= weapon.turret.gain * 0.2 + 0.01);
		let most = 0;
		for (let i = 0; i < 60; i++) {
			assert.ok(run(0.2).fastest <= weapon.turret.turn + 1e-6);
			most = Math.max(most, shots.aimOf(0));
		}
		close(shots.aimOf(0), 1.5, 1e-3);
		assert.ok(most < 1.51, String(most));
	});
	test('a limited arc is never left, and targets outside it are not fired at', () => {
		const { shots, run, seen } = turretBattle('naval-gun', [at(3)], { mount: 'heavy', arc: 2.2 });
		assert.equal(run(12).fired, null);
		close(shots.aimOf(0), 0, 1e-3);
		seen[0] = at(2.1);
		run(12);
		close(shots.aimOf(0), 2.1, 1e-3);
		seen[0] = at(-2.1);
		// The short way would be through the ship.
		run(3);
		assert.ok(shots.aimOf(0) < 2.1 && shots.aimOf(0) > 0);
		run(14);
		close(shots.aimOf(0), -2.1, 1e-3);
	});
	test('point defense goes for small rocks first, and a battery stays on the largest', () => {
		const [large, small] = [at(-1, 200, 60), at(1, 350, 10)];
		const quick = turretBattle('point-defense', [large, small]);
		quick.run(1);
		close(quick.shots.aimOf(0), 1, 1e-3);
		const slow = turretBattle('naval-gun', [small, large]);
		slow.run(8);
		close(slow.shots.aimOf(0), -1, 1e-3);
		slow.seen.push(at(0.5, 300, 90));
		slow.run(4);
		close(slow.shots.aimOf(0), -1, 1e-3);
		slow.seen.splice(slow.seen.indexOf(large), 1);
		slow.run(8);
		close(slow.shots.aimOf(0), 0.5, 1e-3);
	});
	test('turrets leave rocks alone and go for ships, and mining turrets do the opposite', () => {
		const foe = { id: 'foe', ...at(-1, 400), size: 60 };
		for (const id of ['laser-turret', 'naval-gun', 'point-defense']) {
			const { shots, run } = turretBattle(id, [at(1, 100)], {}, false);
			assert.equal(run(10).fired, null, id);
			shots.ships = [{ ...foe, hostile: true }];
			assert.notEqual(run(10).fired, null, id);
			close(shots.aimOf(0), -1, 1e-2);
		}
		const { shots, run } = turretBattle('mining-turret', [at(1, 100)], {}, false);
		shots.ships = [{ ...foe, hostile: true }];
		assert.notEqual(run(10).fired, null);
		close(shots.aimOf(0), 1, 1e-2);
	});
	test('only heavy mounts take a naval battery, and Evensong comes with all of its own', async () => {
		const { hardpointsOf, readFit, stockFit } = await data('outfits');
		const fit = stockFit('evensong');
		const heavy = hardpointsOf('evensong').flatMap(({ mount }, i) =>
			mount === 'heavy' ? [i] : []
		);
		assert.equal(heavy.length, 3);
		for (const i of heavy) assert.equal(fit.mounts[i], 'naval-battery');
		assert.ok(readFit('evensong', fit));
		for (const [i, outfit] of [
			[heavy[0], 'laser-turret'],
			[heavy[0] - 1, 'naval-battery']
		])
			assert.equal(readFit('evensong', { ...fit, mounts: fit.mounts.with(i, outfit) }), null);
		const swapped = fit.mounts.with(heavy[0] - 1, 'point-defense');
		assert.ok(readFit('evensong', { ...fit, mounts: swapped }));
	});
	test('the Breakwater comes with its own artillery, for players and traffic alike', async () => {
		const { hardpointsOf, readFit, stockFit } = await data('outfits');
		const { npcFit } = await data('loadouts');
		const points = hardpointsOf('breakwater');
		const heavy = points.flatMap(({ mount }, i) => (mount === 'heavy' ? [i] : []));
		const count = (kind) => points.filter(({ mount }) => mount === kind).length;
		assert.equal(heavy.length, 4);
		assert.ok(count('turret') > 10 * count('gun'));
		for (const fit of [stockFit('breakwater'), npcFit('breakwater', () => 0.5)]) {
			for (const i of heavy) assert.equal(fit.mounts[i], 'artillery-battery');
			assert.ok(readFit('breakwater', fit));
		}
		assert.ok(stockFit('evensong').mounts.includes('naval-battery'));
	});
});

describe('Ships of very different sizes', () => {
	const range = rangeOf(WEAPONS['laser-turret']) * 0.9;
	const mounted = { index: 0, mount: 'turret', weapon: { ...WEAPONS['laser-turret'], spread: 0 } };
	const rocks = { within: () => [], strike: () => null };
	/** Whether a turret on one ship fires at another whose edge is at a share of its range. */
	function fires(from, at, share, seen = {}, shots = new Shots()) {
		const size = SHIPS[at].stats.length;
		const y = -(range * share + size / 2);
		shots.ships = [{ id: 'foe', x: 0, y, size, shipClass: at, hostile: true, ...seen }];
		for (let i = 0; i < 60; i++)
			shots.fire(ship({ shipClass: from }), [mounted], true, 1 / 60, rocks, () => [0, 0]);
		return shots.lit;
	}

	test('make each other out from less far away, the same both ways', () => {
		const from = (one, other) => sightBetween(SHIPS[one], SHIPS[other]);
		assert.equal(from('fighter', 'fighter'), 1);
		assert.equal(from('fighter', 'corvette'), 1);
		assert.equal(from('fighter', 'dreadnought'), 0.7);
		assert.equal(from('spearhead', 'fighter'), 0.6);
		assert.equal(from('fighter', 'spearhead'), 0.6);
	});
	test('keep turrets quiet until they are closer', () => {
		for (const [one, other] of [
			['dreadnought', 'fighter'],
			['fighter', 'dreadnought']
		]) {
			assert.equal(fires(one, other, 0.8), false);
			assert.equal(fires(one, other, 0.6), true);
		}
		assert.equal(fires('dreadnought', 'anvil', 0.95), true);
	});
	test('give themselves away for a while by firing', () => {
		assert.equal(fires('dreadnought', 'fighter', 0.8, { lit: true }), true);
		const shots = new Shots();
		fires('fighter', 'fighter', 0.5, {}, shots);
		shots.dim(4);
		assert.equal(shots.lit, true);
		shots.dim(2);
		assert.equal(shots.lit, false);
	});
});

describe('Big cargo ships', () => {
	const cargo = Object.keys(SHIP_ARMS).filter((id) => SHIP_ARMS[id].clearing);
	const near = (x, y, radius = 60) => ({ x, y, radius });
	/** A trader minding its own business next to `rocks`, with the player `away` pixels from it. */
	function beside(shipClass, rocks, away = 600, moving = {}) {
		const seen = [...rocks];
		const field = {
			broken: [],
			within: (x, y, range) =>
				seen.filter((rock) => Math.hypot(rock.x - x, rock.y - y) - rock.radius < range),
			strike(x0, y0, x1, y1) {
				const angle = Math.atan2(y1 - y0, x1 - x0);
				const off = (rock) => Math.abs(shortestTurn(angle, Math.atan2(rock.y - y0, rock.x - x0)));
				const [rock] = [...seen].sort((a, b) => off(a) - off(b));
				return rock && { rock, at: rock };
			},
			damage(rock) {
				this.broken.push(rock);
				seen.splice(seen.indexOf(rock), 1);
				return true;
			}
		};
		const combat = new NpcCombat();
		combat.leader = { ship: ship({ x: away }), target: null };
		const state = ship({ shipClass, ...moving });
		combat.shown('trader-1', shipClass);
		const foe = { ...combat.leader.ship, id: 'me', size: 50, shield: 1, covers: () => true };
		const hits = [];
		for (let i = 0; i < 300; i++)
			hits.push(
				...combat.step(1 / 60, [['trader-1', state]], foe, [], field, { muzzle: () => [0, 0] })
			);
		return { combat, field, hits };
	}

	test('slow ships with many turrets have a class A tractor turret, also when nobody is playing them', async () => {
		const { hardpointsOf, stockFit } = await data('outfits');
		const { npcFit } = await data('loadouts');
		for (const { id, stats, faction } of Object.values(SHIPS)) {
			const turrets = hardpointsOf(id).filter(({ mount }) => mount === 'turret').length;
			const has = (fit) => fit.mounts.flatMap((o, i) => (o === 'tractor-turret' ? [i] : []));
			const stock = has(stockFit(id));
			if (stats.turnRate < 0.7 && turrets >= 8) assert.ok(stock.length, id);
			if (['caravan', 'heavy-freighter', 'tanker'].includes(id)) assert.equal(stock.length, 1, id);
			const mines = isMiningShip(id);
			const flown = faction === 'pirates' && !mines ? [] : stock;
			assert.deepEqual(has(npcFit(id, () => 0.5)), flown, id);
			assert.deepEqual(has(npcFit(id, () => 0.5, undefined, 'tethers')), mines ? stock : [], id);
		}
	});
	test('most warships and some patrol ships have a class B tractor turret, but only while nobody is playing them', async () => {
		const { OUTFITS, readFit, stockFit } = await data('outfits');
		const { fitRandom, holdsShips, npcFit, SHIP_HOLDERS } = await data('loadouts');
		const has = ({ mounts }) => mounts.includes('tractor-turret-b');
		const { battle, patrol } = SHIP_HOLDERS;
		for (const { id } of Object.values(SHIPS)) {
			assert.ok(!has(stockFit(id)), id);
			const fits = Array.from({ length: 300 }, (_, i) => npcFit(id, fitRandom(`trader-${i}`)));
			const share = fits.filter(has).length / fits.length;
			assert.ok(Math.abs(share - holdsShips(id)) < 0.12, `${id} ${share}`);
			for (const fit of fits.filter(has).slice(0, 5)) {
				assert.ok(readFit(id, fit), id);
				const weapons = fit.mounts.map((outfit) => outfit && WEAPONS[OUTFITS[outfit].weapon]);
				assert.ok(
					weapons.some((weapon) => weapon && !weapon.tractor),
					id
				);
			}
		}
		for (const id of ['spearhead', 'dreadnought', 'battlecruiser', 'destroyer', 'jawbone'])
			assert.equal(holdsShips(id), battle, id);
		for (const id of ['corvette', 'chandler', 'lancet']) {
			assert.equal(holdsShips(id), patrol, id);
			assert.equal(holdsShips(id, 'pirates'), 0, id);
		}
		for (const id of ['bulk-hauler', 'miner', 'liner', 'fighter', 'shuttle', 'heavy-fighter'])
			assert.equal(holdsShips(id), 0, id);
	});
	test('have a turret for rocks and keep something to fight with', async () => {
		const { clearingTurret, hardpointsOf, OUTFITS, readFit, stockFit } = await data('outfits');
		const { fitRandom, npcFit } = await data('loadouts');
		assert.equal(cargo.length, 11);
		for (const id of cargo) {
			const { index } = clearingTurret(id);
			assert.equal(hardpointsOf(id)[index].mount, 'turret', id);
			const flown = Array.from({ length: 20 }, (_, i) => npcFit(id, fitRandom(`trader-${i}`)));
			for (const fit of [stockFit(id), ...flown]) {
				assert.ok(readFit(id, fit), id);
				const weapons = fit.mounts.map((outfit) => outfit && WEAPONS[OUTFITS[outfit].weapon]);
				assert.equal(weapons[index].turret.targets, 'rocks', id);
				assert.equal(weapons.filter((weapon) => weapon?.turret?.targets === 'rocks').length, 1);
				assert.ok(weapons.some((weapon) => weapon?.turret && weapon.turret.targets !== 'rocks'));
			}
		}
	});
	test('clear the rocks around them, and nobody else gets hit or angry', () => {
		for (const id of cargo) {
			const { combat, field, hits } = beside(id, [near(150, -100, 80), near(-200, 80, 80)]);
			assert.equal(field.broken.length, 2, id);
			assert.ok(hits.every(({ ship: struck }) => !struck));
			assert.equal(combat.isHostile('trader-1'), false);
		}
	});
	test('leave rocks alone that are out of sight or too small to matter', () => {
		assert.equal(beside('tanker', [near(150, -100)], 4000).field.broken.length, 0);
		for (const [id, radius, count] of [
			['tanker', 20, 0],
			['tanker', 40, 1],
			['longhaul', 40, 0],
			['longhaul', 60, 1]
		])
			assert.equal(beside(id, [near(150, -100, radius)]).field.broken.length, count, id);
	});
	test('clear what is in the way first, by where the ship moves or else where it points', () => {
		const [behind, side, ahead] = [near(0, 200, 90), near(-220, 0, 90), near(300, 0)];
		const first = (moving) => beside('tanker', [behind, side, ahead], 600, moving).field.broken[0];
		assert.equal(first({ vx: 80, vy: 0 }), ahead);
		assert.equal(first({ vx: 0, vy: 80 }), behind);
		assert.equal(first({ angle: -Math.PI / 2 }), side);
	});
	test('a mining turret that is not clearing the way still takes the largest rock', () => {
		const shots = new Shots();
		const [small, large] = [near(0, -150, 10), near(200, 100, 60)];
		const rocks = { within: () => [small, large], strike: () => null };
		const mounted = { index: 0, mount: 'turret', weapon: WEAPONS['mining-turret'] };
		const aims = (clearing) => {
			shots.clear();
			Object.assign(shots, { clearing });
			for (let i = 0; i < 120; i++)
				shots.fire(ship({ shipClass: 'tanker' }), [mounted], true, 1 / 60, rocks, () => [0, 0]);
			return shots.aimOf(0);
		};
		close(aims(null), Math.atan2(200, -100), 0.1);
		close(aims({ index: 0, smallest: 5 }), 0, 0.1);
	});
});

describe('Weapons in flight', () => {
	const rock = { x: 0, y: -55, radius: 10 };
	const strike = () => ({ rock, at: { x: 0, y: -45 } });
	test('a held trigger respects reload, and each bolt damages the rock once', () => {
		const { rocks, fire, step, damage, weapon } = battle('laser', { speed: 1000, reload: 0.25 });
		rocks.strike = strike;
		fire();
		fire(0.1);
		const hits = step(0.05);
		assert.equal(hits.length, 1);
		assert.ok(hits[0].broke);
		assert.equal(damage[0].amount, weapon.damage.hull);
		assert.deepEqual(step(0.05), []);
		fire(0.16);
		assert.equal(step(0.05).length, 1);
		assert.equal(damage.length, 2);
	});
	test('a bolt hits a ship along its path but cannot hit through a nearer rock', () => {
		for (const before of [true, false]) {
			const { shots, rocks, fire, step, damage } = battle('laser', { speed: 1000 });
			rocks.strike = strike;
			shots.ships = [{ id: 'other', x: 0, y: -40, size: 40 }];
			fire();
			const [hit] = step(0.1, (_, y) => (y <= (before ? -20 : -60) ? 'other' : null));
			assert.equal(hit.ship, before ? 'other' : null);
			assert.equal(hit.rock, before ? null : rock);
			assert.equal(damage.length, before ? 0 : 1);
		}
	});
	test('beams damage immediately, queue a single hit and clear on system change', () => {
		const { rocks, fire, step, shots, damage } = battle('particle-beam');
		rocks.strike = strike;
		fire();
		assert.equal(damage.length, 1);
		assert.equal(step(0.01).length, 1);
		assert.deepEqual(step(0.01), []);
		fire(30);
		assert.equal(damage.length, 2);
		shots.clear();
		assert.deepEqual(step(0.01), []);
	});
	test('mining tools reach past the pilot’s escorts, and any other ship blocks them', () => {
		for (const [id, ally, blocked] of [
			['mining-laser', true, false],
			['heavy-mining-laser', true, false],
			['mining-laser', false, true],
			['particle-beam', true, true]
		]) {
			const { shots, rocks, fire, step, damage } = battle(id);
			rocks.strike = strike;
			shots.ships = [{ id: 'other', x: 0, y: -25, size: 20, ally }];
			shots.finder = (_, y) => (y <= -15 && y >= -35 ? 'other' : null);
			fire();
			const hits = step(0.01);
			assert.equal(hits.length, 1, id);
			assert.equal(hits[0].ship, blocked ? 'other' : null, id);
			assert.equal(damage.length, blocked ? 0 : 1, id);
		}
	});
	test('in mining mode, turrets and fixed lasers only work on rocks no other ship is in front of', () => {
		const near = { id: 1, x: 0, y: -120, radius: 15 };
		const far = { id: 2, x: 200, y: 0, radius: 15 };
		const mounted = [
			{ index: 0, mount: 'gun', at: [0, 0, 0], weapon: WEAPONS['mining-laser'] },
			{ index: 1, mount: 'turret', at: [0, 0, 0], weapon: WEAPONS['mining-turret'] }
		];
		const work = (mining, ally, modes = []) => {
			const shots = new Shots();
			Object.assign(shots, { mining, modes });
			shots.ships = [{ id: 'other', x: 0, y: -60, size: 20, ally }];
			shots.finder = (x, y) => (Math.hypot(x, y + 60) < 12 ? 'other' : null);
			const rocks = {
				nearest: () => near,
				within: () => [near, far],
				strike: (_, __, x) => (Math.abs(x) < 1 ? { rock: near, at: near, distance: 105 } : null),
				damage: () => true
			};
			const trigger = { guns: !!mining, secondaries: false };
			const told = new Set();
			for (let i = 0; i < 240; i++) {
				shots.fire(ship(), mounted, trigger, 1 / 60, rocks, () => [0, 0]);
				for (const index of shots.takeFired()) told.add(index);
			}
			return { fired: [...told].sort(), aim: shots.aimOf(1) };
		};
		const past = work(true, true);
		assert.deepEqual(past.fired, [0, 1]);
		close(past.aim, 0, 0.05);
		const around = work(true, false);
		assert.deepEqual(around.fired, [1]);
		close(around.aim, Math.PI / 2, 0.05);
		assert.deepEqual(work(false, true, ['auto', 'auto']).fired, []);
	});
	test('with guns next to them, mining tools only run in mining mode, and turrets on Auto by themselves', () => {
		const fits = (shipClass, ...mounts) => minesBesideGuns({ shipClass, mounts });
		assert.ok(fits('light-freighter', 'laser', 'mining-turret', null));
		assert.ok(!fits('light-freighter', 'laser', 'laser-turret', null));
		assert.ok(!fits('light-freighter', 'mining-laser', 'mining-turret', null));
		assert.ok(!fits('light-freighter', null, 'mining-turret', 'tractor-turret'));
		assert.ok(!minesBesideGuns(newShip('miner')));
		const near = { id: 1, x: 0, y: -120, radius: 15 };
		const mounted = [
			{ index: 0, mount: 'gun', at: [0, 0, 0], weapon: WEAPONS.laser },
			{ index: 1, mount: 'turret', at: [0, 0, 0], weapon: WEAPONS['mining-turret'] }
		];
		const fired = (firing, mining, mode) => {
			const shots = new Shots();
			Object.assign(shots, { mining: mining || null, modes: ['manual', mode] });
			const rocks = {
				nearest: () => near,
				within: () => [near],
				strike: () => null,
				damage: () => true
			};
			const guns = ({ weapon }) => (weapon.shot === 'mining' ? mining : firing);
			for (let i = 0; i < 120; i++)
				shots.fire(ship(), mounted, { guns, secondaries: false }, 1 / 60, rocks, () => [0, 0]);
			return [...new Set(shots.takeFired())].sort();
		};
		assert.deepEqual(fired(true, false, 'manual'), [0]);
		assert.deepEqual(fired(false, true, 'manual'), [1]);
		assert.deepEqual(fired(true, true, 'manual'), [0, 1]);
		assert.deepEqual(fired(false, false, 'auto'), [1]);
		assert.deepEqual(fired(false, true, 'hold'), []);
	});
	test('the turret built into mining ships fires at whoever is after them, and never at anyone else', () => {
		for (const { id } of Object.values(SHIPS)) assert.equal(!!guardOf(id), isMiningShip(id), id);
		const weapons = weaponsOn(newShip('miner'));
		const guard = weapons.at(-1);
		assert.ok(guard.guard);
		const fired = (changes, mining) => {
			const shots = new Shots();
			Object.assign(shots, { mining, locked: 'other', modes: weapons.map(() => 'hold') });
			shots.ships = [{ id: 'other', x: 0, y: -200, size: 20, ...changes }];
			const rocks = { nearest: () => null, within: () => [], strike: () => null };
			const trigger = { guns: true, secondaries: false };
			for (let i = 0; i < 120; i++)
				shots.fire(ship(), weapons, trigger, 1 / 60, rocks, () => [0, 0]);
			return shots.takeFired();
		};
		for (const mining of [true, false]) {
			assert.deepEqual(fired({}, mining), []);
			assert.deepEqual(fired({ ally: true }, mining), []);
			const shots = fired({ hostile: true }, mining);
			assert.ok(shots.length > 5 && shots.every((index) => index === guard.index));
		}
		const shots = new Shots();
		shots.ships = [
			{ id: 'between', x: 0, y: -100, size: 20 },
			{ id: 'after', x: 0, y: -300, size: 20, hostile: true }
		];
		shots.finder = (x, y) =>
			shots.ships.find((one) => Math.hypot(x - one.x, y - one.y) < 15)?.id ?? null;
		const rocks = { nearest: () => null, within: () => [], strike: () => null };
		const struck = new Set();
		for (let i = 0; i < 120; i++) {
			shots.fire(ship(), weapons, false, 1 / 60, rocks, () => [0, 0]);
			for (const hit of shots.step(1 / 60, rocks)) struck.add(hit.ship);
		}
		assert.deepEqual([...struck], ['after']);
	});
	test('only a pilot’s own escorts and craft count as theirs, not ships that help out', () => {
		const combat = new NpcCombat();
		combat.me = 'one';
		const add = (id, changes) => Object.assign(combat.fighter(id, 'courier'), changes);
		add('hired', { friendly: true, wingmate: 'a' });
		add('craft', { friendly: true, carrier: 'one' });
		add('helper', { friendly: true, helping: true });
		add('trader', {});
		add('theirs', { remote: { friend: true, by: 'two' } });
		const of = (player) =>
			['hired', 'craft', 'helper', 'trader', 'theirs'].filter((id) => combat.fliesFor(id, player));
		assert.deepEqual(of('one'), ['hired', 'craft']);
		assert.deepEqual(of('two'), ['theirs']);
	});
	test('a bomb waits to arm and damage falls off across the blast', () => {
		const { rocks, fire, step, damage } = battle('bomb', { blast: 100, life: 5 });
		rocks.within = () => [{ ...rock, y: -15 }, rock];
		fire();
		assert.deepEqual(step(0.5), []);
		assert.equal(step(0.2).length, 2);
		assert.ok(damage[0].amount > damage[1].amount && damage[1].amount > 0);
		assert.deepEqual(step(1), []);
	});
	test('missiles go for a locked ship that is big enough, and for a rock only when clearing them', () => {
		for (const [size, clearsRocks, side] of [
			[5, true, -1],
			[5, false, 0],
			[50, true, 1],
			[50, false, 1]
		]) {
			const { shots, rocks, fire, step } = battle('missile', {
				seeker: { smallest: 10, rocks: true, ships: true, view: 1 },
				homing: 2
			});
			shots.ships = [{ id: 'target', x: 50, y: -100, size }];
			shots.locked = 'target';
			shots.clearsRocks = clearsRocks;
			rocks.within = () => [{ ...rock, x: -20 }];
			rocks.has = () => true;
			let endX;
			rocks.strike = (_x, _y, x) => {
				endX = x;
				return null;
			};
			fire();
			step(0.05);
			assert.equal(Math.sign(endX), side);
		}
	});
});
