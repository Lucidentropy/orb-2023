import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { close, data, logic, page, server, ship, storage } from './game.mjs';

const { starKind, starColor, sunshineAt, scoopRate } = await data('stars');
const { changeSpares, readSpareChange, readStorage, stacked, storedAt } = await data('spares');
const { gearOf } = await data('plunder');
const { cargoSpaceOf, spaceTaken } = await data('missions');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { hardpointsOf, JUMP_FUEL, OUTFITS, spareMass } = await data('outfits');
const { FACTIONS } = await data('factions');
const { CAREERS } = await data('careers');
const { SHIPS } = await data('ships');
const { findSystem, pathBetween, SYSTEMS } = await data('systems/index');
const languages = await data('languages');
const { turnAt } = await data('barLife');
const { AILMENTS } = await data('ailments');
const { afflict, ailing, mend, recover, takeHit, wholeParts, WRECK_RESERVE } =
	await logic('combat');
const { coldHeat, flushHeat, heatEffects, heatSpecs, warm } = await logic('heat');
const { ActiveEffects } = await page('activeEffects.ts');
const { Condition } = await page('shipCondition.ts');
const { DamageLog } = await page('damageLog.ts');
const { launchPod, POD, stepPod } = await page('escapePod.ts');
const { nearestFriendly, OwnDeath, placeToReturnTo, portToReturnTo, putBeside } =
	await page('ownDeath.ts');
const { isFriendlyPort, isHostileAt } = await data('law');
const { factionOf, regionOf } = await data('regions');
const { POD_INTERNALS, WRECKED_INTERNALS } = await data('shipLoss');
const { Wrecks } = await page('wrecks.ts');
const { breakupSeconds } = await data('salvage');
const { effectsOf } = await data('outfits');
const { orbitalVelocity } = await server('orbitalVelocity');

const hectorVisits = await page('hectorVisits.ts');
const { HECTOR_CALL, HECTOR_CHASE, HECTOR_FOLLOW, HECTOR_WAIT } = await data('hector');
const { NpcCombat } = await page('npcCombat.ts');
const { SPECIAL_PILOTS } = await data('specialPilots');
const { WEAPONS } = await data('weapons');
const { readSpawnCommands } = await data('spawning');

const pilot = { id: 'one', name: 'One', connected: true, guest: false, rights: [] };
const outfitters = SYSTEMS.flatMap((system) =>
	system.objects
		.filter(({ outfitter, landable }) => outfitter && landable)
		.map(({ id }) => ({ system: system.id, port: id }))
);
const [here, there] = outfitters;

/** A ship with a gun hardpoint and a big hold. */
const freighter = Object.values(SHIPS)
	.filter(({ specs, special }) => !special && specs.guns && specs.cargo >= 60)
	.sort((a, b) => a.specs.cargo - b.specs.cargo)[0].id;
const gunAt = hardpointsOf(freighter).findIndex(({ mount }) => mount === 'gun');
const saveWith = (changes = {}) => ({
	...structuredClone(NEW_PILOT),
	introduced: true,
	system: here.system,
	landed: here.port,
	ship: { ...newShip(freighter), mounts: hardpointsOf(freighter).map(() => null), outfits: [] },
	...changes
});

async function join(save) {
	storage.reset();
	storage.pilots.set(pilot.id, saveWith(save));
	const sent = [];
	const room = orbitalVelocity.createRoom({
		send: (_, message) => sent.push(message),
		sendAll() {}
	});
	room.join(pilot);
	await setImmediate();
	const tell = (message) => room.message(pilot, message);
	tell({ type: 'ship', system: here.system, ...ship({ shipClass: freighter, landed: here.port }) });
	return {
		tell,
		last: (type) => sent.findLast((message) => message.type === type),
		saved() {
			room.leave(pilot);
			return readPilotSave(storage.pilots.get(pilot.id));
		}
	};
}

describe('Stars', () => {
	const stars = SYSTEMS.flatMap(({ objects }) => objects.filter(starColor));
	test('every system’s stars have a kind, a color and light that fades with distance', () => {
		assert.ok(stars.length);
		for (const star of stars) {
			assert.ok(starKind(star));
			assert.ok(starColor(star).every((part) => part >= 0 && part <= 1));
			const at = (radii) => sunshineAt([star], star.x + star.radius * radii, star.y);
			assert.ok(at(1) > at(3) && at(3) >= at(40));
		}
	});
	test('places that aren’t stars have none of it', () => {
		const port = SYSTEMS[0].objects.find(({ landable }) => landable);
		assert.equal(starKind(port), null);
		assert.equal(sunshineAt([port], port.x, port.y), 0);
	});
	test('a scoop fills faster close to one, and works as before far away', () => {
		const own = { ...newShip('shuttle'), outfits: ['fuel-scoop'] };
		const filled = (sunshine) => {
			const condition = new Condition(own);
			condition.fuel = JUMP_FUEL;
			condition.step(1, own, sunshine);
			return condition.fuel - JUMP_FUEL;
		};
		close(filled(0), OUTFITS['fuel-scoop'].effects.fuelRegen);
		close(filled(1), filled(0) * scoopRate(1));
		assert.ok(scoopRate(1) > 5);
	});
});

describe('Spare equipment', () => {
	const spare = { id: 'autocannon', edition: 'tuned' };

	test('goes off the ship, into storage and back on, with its edition', () => {
		const start = saveWith();
		start.ship.mounts[gunAt] = spare.id;
		start.ship.editions = start.ship.mounts.map((_, i) => (i === gunAt ? 'tuned' : null));
		const off = changeSpares(start, { do: 'stow', id: spare.id, index: gunAt, to: 'port' }, here);
		assert.equal(off.ship.mounts[gunAt], null);
		assert.deepEqual(storedAt(off.storage, here.port), [spare]);
		assert.equal(off.credits, start.credits);
		const on = changeSpares(off, { do: 'fit', spare, from: 'port', index: gunAt }, here);
		assert.equal(on.ship.mounts[gunAt], spare.id);
		assert.equal(on.ship.editions[gunAt], 'tuned');
		assert.deepEqual(on.storage, []);
	});
	test('what it replaces is stored, and it can’t be fitted twice', () => {
		const start = saveWith({ spares: [spare] });
		start.ship.mounts[gunAt] = 'laser';
		const change = { do: 'fit', spare, from: 'hold', index: gunAt };
		const on = changeSpares(start, change, here);
		assert.deepEqual(storedAt(on.storage, here.port), [{ id: 'laser' }]);
		assert.deepEqual(on.spares, []);
		assert.equal(typeof changeSpares(on, change, here), 'string');
	});
	test('takes up room in the hold, and is refused when there isn’t any', () => {
		const start = saveWith({ storage: [{ ...here, spares: [spare] }] });
		const move = { do: 'move', spare, from: 'port' };
		assert.equal(spaceTaken(changeSpares(start, move, here)), spareMass(spare));
		const full = { ...start, cargo: { water: cargoSpaceOf(start) } };
		assert.match(changeSpares(full, move, here), /more space/);
	});
	test('is only there at the port that has it', () => {
		const start = saveWith({ storage: [{ ...there, spares: [spare] }] });
		assert.equal(typeof changeSpares(start, { do: 'sell', spare, from: 'port' }, here), 'string');
		const sold = changeSpares(start, { do: 'sell', spare, from: 'port' }, there);
		assert.ok(sold.credits > start.credits);
	});
	test('storage at a port that has gone waits at home, and unknown equipment is dropped', () => {
		const home = { system: 'home', port: 'orb-station' };
		const read = readStorage(
			[{ system: 'gone', port: 'gone', spares: [spare, { id: 'retired-gun' }] }],
			home
		);
		assert.deepEqual(read, [{ ...home, spares: [spare] }]);
		assert.equal(stacked([spare, spare, { id: 'autocannon' }]).length, 2);
	});
	test('changes that make no sense aren’t read', () => {
		assert.equal(readSpareChange({ do: 'fit', spare: { id: 'nothing' }, from: 'hold' }), null);
		assert.equal(readSpareChange({ do: 'stow', id: 'autocannon', to: 'port' }), null);
		assert.equal(readSpareChange({ do: 'stow', id: 'fuel-scoop', index: 0, to: 'port' }), null);
	});
	test('the server moves it, sends the ship back and saves it', async () => {
		const { tell, last, saved } = await join({ spares: [spare] });
		tell({ type: 'spares', do: 'fit', spare, from: 'hold', index: gunAt });
		assert.equal(last('yours').ship.mounts[gunAt], spare.id);
		assert.equal(last('yours').swap, 1);
		tell({ type: 'spares', do: 'fit', spare, from: 'hold', index: gunAt });
		assert.ok(last('refused'));
		const save = saved();
		assert.equal(save.ship.mounts[gunAt], spare.id);
		assert.deepEqual(save.spares, []);
	});
});

describe('Equipment on boarded ships', () => {
	test('follows from the ship, and is all something that can come off', () => {
		let found = 0;
		for (const { id } of Object.values(SHIPS).filter(({ special }) => !special))
			for (const number of [1, 2, 3]) {
				const gear = gearOf(`npc-${number}`, id, 'blue');
				assert.deepEqual(gear, gearOf(`npc-${number}`, id, 'blue'));
				found += gear.length;
				for (const one of gear) assert.notEqual(OUTFITS[one.id].mount, 'heavy');
			}
		assert.ok(found > 20);
	});
	test('each piece comes along once', async () => {
		const { tell, last, saved } = await join({});
		const shipClass = 'corvette';
		const number = Array.from({ length: 50 }, (_, i) => `npc-${i}`).find((id) => {
			const [first] = gearOf(id, shipClass, 'pirates');
			return first && spareMass(first) < 30;
		});
		const take = {
			type: 'plunder',
			ship: number,
			shipClass,
			faction: 'pirates',
			take: 'gear',
			piece: 0
		};
		tell(take);
		assert.equal(last('plundered').piece, 0);
		await new Promise((done) => setTimeout(done, 350));
		tell(take);
		assert.match(last('refused').text, /nothing more/);
		assert.deepEqual(saved().spares, [gearOf(number, shipClass, 'pirates')[0]]);
	});
});

describe('Effects of hits', () => {
	const target = (changes = {}) => ({
		shield: 0,
		health: 1000,
		stalled: 0,
		hull: 1000,
		breach: 0,
		parts: wholeParts(),
		ailments: {},
		burning: { left: 0, rate: 0 },
		mass: 50,
		heat: coldHeat(heatSpecs({ shield: 0, health: 1000 })),
		...changes
	});
	const most = { shield: 0, health: 1000, shieldRecharge: 0, healthRepair: 0 };
	const hits = (kind) => ({
		damage: { shield: 10, hull: 0 },
		type: 'kinetic',
		effect: { kind, seconds: 5 }
	});

	test('acid and leaks only get to a bare hull', () => {
		for (const kind of ['corrode', 'leak']) {
			const shielded = target({ shield: 100 });
			takeHit(shielded, hits(kind));
			assert.deepEqual(shielded.ailments, {});
			const bare = target();
			takeHit(bare, hits(kind));
			assert.equal(bare.ailments[kind].left, 5);
		}
	});
	test('acid eats the hull until it wears off or is washed off, and spares derelicts', () => {
		const hurt = target();
		afflict(hurt, { kind: 'corrode', seconds: 5 });
		recover(hurt, most, 1);
		assert.ok(hurt.health < 1000 && hurt.health > 980);
		mend(hurt, most, { shield: 0, hull: 1 });
		assert.equal(ailing(hurt).corroding, 0);
		const wreck = target({ health: 0 });
		afflict(wreck, { kind: 'corrode', seconds: 5 });
		recover(wreck, most, 1);
		assert.equal(wreck.breach, 0);
	});
	test('a disrupted shield loses more to the next hit', () => {
		const shielded = target({ shield: 100 });
		takeHit(shielded, hits('disrupt'));
		close(shielded.shield, 90);
		takeHit(shielded, hits('disrupt'));
		close(shielded.shield, 75);
	});
	test('lasers heat a ship, half as much through its shield, and slugs do not', () => {
		const laser = { damage: { shield: 10, hull: 10 }, type: 'energy' };
		const [bare, shielded, shot] = [target(), target({ shield: 100 }), target()];
		takeHit(bare, laser);
		takeHit(shielded, laser);
		takeHit(shot, { ...laser, type: 'kinetic' });
		assert.ok(bare.heat.now > 0);
		close(shielded.heat.now, bare.heat.now / 2);
		assert.equal(shot.heat.now, 0);
	});
	test('an overheated ship gets no power until it has cooled well down', () => {
		const { heat } = target();
		warm(heat, heat.room * 2);
		assert.ok(heat.over && heatEffects(heat).power === 0);
		flushHeat(heat, 0.25);
		assert.ok(heat.over);
		flushHeat(heat, 0.25);
		assert.ok(!heat.over && heatEffects(heat).power === 1);
	});
	test('icons count down from the time each effect started with', () => {
		const active = new ActiveEffects();
		const own = target();
		afflict(own, { kind: 'emp', seconds: 4 });
		const show = () =>
			active.now({ shipClass: 'shuttle', ship: own, sunshine: 0, truces: [['blue', 30]] });
		assert.deepEqual(
			show().map(({ id }) => id),
			['emp', 'truce:blue']
		);
		recover(own, most, 1);
		const [emp] = show();
		close(emp.left, 3);
		close(emp.full, 4);
		assert.ok(AILMENTS.emp.name && emp.name === AILMENTS.emp.name);
	});
	test('the bonuses of the ship’s class have icons that never run out', () => {
		const active = new ActiveEffects();
		for (const { id, career } of Object.values(SHIPS)) {
			const { passives = [] } = CAREERS.find((one) => one.id === career) ?? {};
			const shown = active.now({ shipClass: id, ship: target(), sunshine: 0, truces: [] });
			assert.deepEqual(
				shown.map(({ name, left, good }) => [name, left, good]),
				passives.map(({ name }) => [name, null, true])
			);
			for (const { about } of shown) assert.doesNotMatch(about, /undefined|NaN/);
		}
	});
});

describe('Losing the ship', () => {
	const raider = { name: 'Raider', detail: 'Zenith' };
	test('the log adds up damage by attacker and weapon, and names the last to hurt the hull', () => {
		const log = new DamageLog();
		log.hit(raider, 'Laser', 30, 0);
		log.hit(raider, 'Laser', 10, 25);
		log.accident('Asteroids', 5, 0);
		log.hit({ name: 'Other', detail: '' }, 'Cannon', 8, 0);
		const report = log.report(0);
		assert.deepEqual([report.shield, report.hull], [53, 25]);
		assert.deepEqual(
			report.entries.map(({ name }) => name),
			['Raider', 'Other', 'Asteroids']
		);
		assert.deepEqual([report.killer.name, report.killer.weapon], ['Raider', 'Laser']);
		log.clear();
		assert.deepEqual(log.report(0), {
			killer: null,
			shield: 0,
			hull: 0,
			overkill: 0,
			entries: [],
			dealt: 0,
			ships: []
		});
	});
	test('the other ships that did damage are listed, the worst first, without the killer', () => {
		const log = new DamageLog();
		const flying = (shipClass) => ({ name: 'Raider', detail: '', shipClass });
		log.hit(flying('scout'), 'Laser', 5, 0, 'a');
		log.hit(flying('shuttle'), 'Laser', 20, 0, 'b');
		log.hit(flying('shuttle'), 'Laser', 0, 9, 'c');
		const first = log.report(0);
		assert.equal(first.dealt, 9);
		assert.deepEqual(first.ships, [
			{ shipClass: 'shuttle', damage: 20 },
			{ shipClass: 'scout', damage: 5 }
		]);
		log.accident('Asteroids', 0, 5);
		const second = log.report(0);
		assert.equal(second.dealt, 0);
		assert.deepEqual(second.ships, [
			{ shipClass: 'shuttle', damage: 20 },
			{ shipClass: 'shuttle', damage: 9 },
			{ shipClass: 'scout', damage: 5 }
		]);
	});
	test('overkill is what a hit does past breaking the ship up, and what lands after it', () => {
		const own = newShip('shuttle');
		const condition = new Condition(own);
		condition.shield = 0;
		const enough = condition.hull * (1 + WRECK_RESERVE);
		const [some] = Object.values(WEAPONS);
		const weapon = (hull) => ({ ...some, damage: { shield: 0, hull } });
		condition.hit(weapon(enough / 2), 1, own);
		assert.equal(condition.overkill, 0);
		condition.hit(weapon(enough / 2 + 25), 1, own);
		close(condition.overkill, 25, 1e-6);
		condition.hit(weapon(10), 1, own);
		close(condition.overkill, 35, 1e-6);
	});
	test('a fire is put down to whoever hit the ship last, and mending counts for nothing', () => {
		const log = new DamageLog();
		log.hit(raider, 'Napalm', 0, 1);
		log.lingering('Fire', 0.1);
		assert.equal(log.report(0).killer.weapon, 'Napalm');
		log.lingering('Fire', 5.9);
		log.lingering('Fire', -4);
		const { killer, hull } = log.report(0);
		assert.deepEqual([killer.name, killer.weapon, hull], ['Raider', 'Fire', 7]);
	});
	test('a destroyed ship breaks up, and is whole again but for its internals', () => {
		const own = newShip('shuttle');
		const condition = new Condition(own);
		condition.destroy();
		assert.ok(condition.derelict && condition.breaking);
		condition.restore(own, 0.7);
		assert.ok(!condition.derelict && !condition.breaking);
		assert.deepEqual([condition.parts.internals, condition.parts.engines], [0.7, 1]);
	});
	test('the pod flies straight, the way the ship was going, and coasts to a stop', () => {
		const from = ship({ x: 10, y: 20, vx: 60, vy: 80, angle: 1 });
		const pod = launchPod(from);
		let farthest = 0;
		for (let age = 0; age < 20; age += 0.05) {
			stepPod(pod, age, 0.05);
			const [dx, dy] = [pod.x - from.x, pod.y - from.y];
			close(dx * 80 - dy * 60, 0, 1e-3);
			const far = Math.hypot(dx, dy);
			assert.ok(far >= farthest);
			farthest = far;
		}
		assert.ok(farthest > POD.kick * POD.seconds);
		assert.equal(Math.hypot(pod.vx, pod.vy), 0);
		const still = launchPod(ship({ vx: 0, vy: 0, angle: Math.PI / 2 }));
		assert.ok(still.vx > 0 && Math.abs(still.vy) < 1e-9);
	});
	/** Plays a death through as the game does, frame by frame, until the pilot can respawn. */
	const playOut = (own, hasPod) => {
		const death = new OwnDeath(own, hasPod);
		const blastAt = breakupSeconds(SHIPS[own.shipClass].stats.length);
		let time = 0;
		while (!death.ready && time < 60) {
			time += 1 / 60;
			if (time >= blastAt) death.blast();
			death.step(1 / 60);
			if (time < blastAt) assert.ok(!death.gone && !death.ready);
		}
		return { death, time, blastAt };
	};
	test('ejecting: the pod leaves at once, gets clear of the wreck, and only then can the pilot respawn', () => {
		for (const shipClass of ['shuttle', 'destroyer']) {
			const own = ship({ shipClass, x: 500, y: -300, vx: 0, vy: 0, angle: 0.6 });
			assert.ok(new OwnDeath(own, true).pod);
			const { death, time, blastAt } = playOut(own, true);
			assert.ok(death.ready && death.gone);
			assert.ok(time > POD.seconds - 0.1 && time > blastAt && time < 12);
			assert.equal(death.pod.shipClass, 'dinghy');
			const far = Math.hypot(death.pod.x - own.x, death.pod.y - own.y);
			assert.ok(far > SHIPS[shipClass].stats.length);
		}
	});
	test('a lost ship goes up once, however long the pilot takes to respawn', () => {
		const renderer = {
			wreck() {},
			covers: () => true,
			piecesOf: () => [{ x: 5, y: 0, radius: 10 }]
		};
		const effects = { burst() {} };
		for (let round = 0; round < 40; round++) {
			const wrecks = new Wrecks(renderer);
			const own = ship();
			const blasts = (seconds) => {
				let count = 0;
				for (let time = 0; time < seconds; time += 1 / 20) {
					wrecks.show('me', own, 0, 'wrecked');
					count += wrecks.step(1 / 20, effects).length;
				}
				return count;
			};
			assert.equal(blasts(40), 1);
			wrecks.forget('me');
			assert.equal(blasts(40), 1);
			wrecks.step(1 / 20, effects);
			wrecks.step(1 / 20, effects);
			assert.deepEqual(wrecks.ids(), []);
		}
	});
	test('a pod makes for the closest port, and without one it is the last port landed at', () => {
		const [closest, last] = [{ port: 'closest' }, { port: 'last' }];
		assert.equal(placeToReturnTo(true, closest, last), closest);
		assert.equal(placeToReturnTo(false, closest, last), last);
		assert.equal(placeToReturnTo(true, null, last), last);
		assert.equal(placeToReturnTo(false, closest, null), closest);
		assert.equal(placeToReturnTo(true, null, null), null);
	});
	test('without a pod the wait is only for the blast, and the ship comes back worse', () => {
		const own = ship({ vx: 0, vy: 0 });
		const [plain, ejected] = [playOut(own, false), playOut(own, true)];
		assert.equal(plain.death.pod, null);
		assert.ok(plain.time > plain.blastAt && plain.time < ejected.time);
		assert.deepEqual(
			[plain.death.internals, ejected.death.internals],
			[WRECKED_INTERNALS, POD_INTERNALS]
		);
		assert.ok(POD_INTERNALS > WRECKED_INTERNALS);
	});
	test('a death from an earlier visit is over at once, with the pod where it stopped', () => {
		const own = ship({ x: 700, y: -200, vx: 90 });
		for (const hasPod of [false, true]) {
			const death = OwnDeath.over(own, hasPod);
			assert.ok(death.gone && death.ready);
			assert.equal(!!death.pod, hasPod);
			for (let time = 0; time < 3; time += 0.1) death.step(0.1);
			if (death.pod) assert.deepEqual([death.pod.x, death.pod.y], [700, -200]);
		}
	});
	test('a blast that never comes does not leave the pilot waiting', () => {
		const death = new OwnDeath(ship(), false);
		for (let time = 0; time < 15; time += 0.1) death.step(0.1);
		assert.ok(death.ready);
	});
	test('the ship comes back just off the closest port that takes the pilot in', () => {
		const port = (id, x, more) => ({ id, name: id, x, y: 0, radius: 100, landable: true, ...more });
		const objects = [
			port('gate', 100, { gateway: { system: 'sol', object: 'gate' } }),
			port('closed', 500),
			port('open', 2000),
			port('far', -9000)
		];
		const { pod } = playOut(ship({ vx: 0, vy: 0 }), true).death;
		const back = portToReturnTo(objects, pod, ({ id }) => id !== 'closed');
		assert.equal(back.id, 'open');
		assert.equal(
			portToReturnTo(objects, pod, () => false),
			null
		);
		const own = ship({ x: 0, y: 0, vx: 300, vy: 0 });
		putBeside(own, back);
		const off = Math.hypot(own.x - back.x, own.y - back.y);
		assert.ok(own.x < back.x && off > back.radius && off < back.radius + 200);
		assert.deepEqual([own.vx, own.vy], [0, 0]);
	});
	describe('the nearest friendly port', () => {
		const open = () => false;
		const from = SYSTEMS.find(
			(system) =>
				factionOf(system) &&
				factionOf(system) !== 'pirates' &&
				nearestFriendly(system, ship(), NEW_PILOT, open)?.jumps === 0
		);
		const hated = { ...NEW_PILOT, standing: { ...NEW_PILOT.standing, [factionOf(from)]: -1000 } };

		test('is the closest one in the system the ship was lost in, if that has any', () => {
			const { system, port, jumps } = nearestFriendly(from, ship(), NEW_PILOT, open);
			assert.deepEqual([system, jumps], [from, 0]);
			const friendly = (object) => isFriendlyPort(object, from, NEW_PILOT);
			assert.equal(port, portToReturnTo(from.objects, ship(), friendly));
		});
		test('is the fewest jumps away otherwise, and never with anyone hostile', () => {
			const { system, port, jumps } = nearestFriendly(from, ship(), hated, open);
			assert.ok(jumps > 0);
			assert.equal(pathBetween(from, system).length, jumps);
			assert.ok(!isHostileAt(hated.standing, port, system) && !regionOf(system.id)?.hostile);
			for (const other of SYSTEMS) {
				const away = pathBetween(from, other)?.length ?? Infinity;
				if (away >= jumps) continue;
				assert.ok(!other.objects.some((object) => isFriendlyPort(object, other, hated)), other.id);
			}
		});
		test('is somewhere else while the system is under quarantine', () => {
			const place = nearestFriendly(from, ship(), NEW_PILOT, (system) => system === from);
			assert.notEqual(place.port, nearestFriendly(from, ship(), NEW_PILOT, open).port);
		});
		test('is never in the Gutter, or one that takes a license to land at', () => {
			for (const system of SYSTEMS.filter(({ id }) => regionOf(id)?.hostile))
				for (const object of system.objects)
					assert.ok(!isFriendlyPort(object, system, NEW_PILOT), object.id);
		});
		test('is nowhere when everyone is hostile and nobody else has a port', () => {
			const standing = Object.fromEntries(Object.keys(FACTIONS).map((id) => [id, -1000]));
			const alone = { ...findSystem(from.id), links: [] };
			assert.equal(nearestFriendly(alone, ship(), { ...NEW_PILOT, standing }, open), null);
		});
	});
	test('only a ship fitted with a pod has one', () => {
		const own = newShip('shuttle');
		assert.equal(effectsOf(own).escapePod, false);
		assert.equal(effectsOf({ ...own, outfits: ['escape-pod'] }).escapePod, true);
	});
});

describe('Languages', () => {
	const { heardText, voiceOf, speakingOdds, afterLesson, LANGUAGES, LEARNING, SPEECH } = languages;
	const line = 'Good day, Captain. We have no quarrel with you, so keep your distance.';

	test('every faction has one, and most of its ships speak Common', () => {
		for (const id of Object.keys(FACTIONS)) {
			assert.ok(LANGUAGES[SPEECH[id].language], id);
			const voices = Array.from({ length: 400 }, (_, i) => voiceOf(`npc-${i}`, id));
			assert.ok(voices.filter(({ common }) => common === 'fluent').length > 200, id);
			assert.ok(
				voices.some(({ common }) => common !== 'fluent'),
				id
			);
		}
		assert.equal(voiceOf('npc-1', null), null);
	});
	test('knowing more of a language makes more of it clear, and all of it everything', () => {
		const voice = { language: 'relay', common: 'none' };
		const kept = (skill) => {
			const said = heardText(line, voice, skill).split(' ');
			return line.split(' ').filter((word, i) => word === said[i]).length;
		};
		assert.ok(kept(0) < 3);
		assert.ok(kept(50) > kept(0));
		assert.equal(heardText(line, voice, 100), line);
		assert.equal(heardText(line, { ...voice, common: 'fluent' }, 0), line);
		assert.equal(heardText(line, voice, 0), heardText(line, voice, 0));
	});
	test('names stay as they are', () => {
		const voice = { language: 'relay', common: 'none' };
		const said = heardText(
			'Hold still, Guest6389. Lucid is at Orb Station, and I’m not.',
			voice,
			0
		);
		assert.match(said, /Guest6389/);
		assert.match(said, /Orb Station/);
		assert.doesNotMatch(said, /I’m/);
	});
	test('overheard talk hides names and numbers too, until the pilot knows the language', () => {
		const text = 'Fill your hold at Orb Station for 1,250 cr a ton.';
		const said = (skill) => {
			const parts = languages.overheard(text, 'gutter', skill);
			return parts.map((part) => part.text).join('');
		};
		assert.doesNotMatch(said(0), /Orb|Station|\d|hold/);
		assert.equal(said(0), said(0));
		assert.notEqual(said(50), said(0));
		assert.equal(said(100), text);
	});
	test('coming across a language lists it without teaching any, and never loses skill', async () => {
		const { tell, saved } = await join({ languages: { relay: 60 } });
		tell({ type: 'met', language: 'gutter' });
		tell({ type: 'met', language: 'relay' });
		tell({ type: 'met', language: 'toString' });
		assert.deepEqual(saved().languages, { relay: 60, gutter: 0 });
		assert.deepEqual(readPilotSave(saved()).languages, { relay: 60, gutter: 0 });
	});
	test('what a pilot hears in the bar can be written down once, and thrown away', async () => {
		const { tell, saved, last } = await join({});
		const turn = turnAt(Date.now());
		tell({ type: 'note', turn, line: 4 });
		tell({ type: 'note', turn, line: 4, text: 'Free ships at home' });
		const [note, ...more] = last('pilot').notes;
		assert.equal(more.length, 0);
		assert.equal(note.kind, 'run');
		tell({ type: 'note', turn, line: 9 });
		assert.match(last('refused').text, /Nobody remembers/);
		tell({ type: 'note', pin: note.id, on: true });
		assert.equal(last('pilot').notes[0].pinned, true);
		tell({ type: 'note', pin: note.id, on: false });
		assert.ok(!last('pilot').notes[0].pinned);
		tell({ type: 'note', forget: note.id });
		assert.deepEqual(last('pilot').notes, []);
		tell({ type: 'note', turn, line: 4 });
		assert.deepEqual(saved().notes, [note]);
	});
	test('the server remembers which talk a pilot has heard, and saves it', async () => {
		const { tell, saved, last } = await join({});
		const turn = turnAt(Date.now());
		tell({ type: 'heard', turn: 'all' });
		tell({ type: 'heard', turn: turn - 100 });
		tell({ type: 'heard', turn });
		tell({ type: 'heard', turn: turn - 1 });
		assert.deepEqual(last('pilot').talk, [{ port: saved().landed, turn }]);
		assert.deepEqual(readPilotSave(saved()).talk, last('pilot').talk);
	});
	test('a crew with some Common translates notes in its language once, and each one teaches', async () => {
		const written = (id, language) => ({
			id,
			kind: 'event',
			text: 'Blockade at Quillon.',
			language,
			translated: false,
			systems: ['quillon'],
			where: 'Orb Station, Home',
			day: 1
		});
		const { tell, last, saved } = await join({
			notes: [written('a', 'relay'), written('b', 'relay'), written('c', 'gutter')]
		});
		const crew = (common) =>
			Array.from({ length: 200 }, (_, at) => `npc-${at}`).find(
				(id) => (languages.voiceOf(id, 'rose').common === 'none') === !common
			);
		const pause = () => new Promise((done) => setTimeout(done, 850));
		tell({ type: 'translate', ship: crew(false), faction: 'rose' });
		assert.match(last('refused').text, /Common/);
		await pause();
		tell({ type: 'translate', ship: crew(true), faction: 'rose' });
		const skill = afterLesson(afterLesson(0));
		assert.deepEqual([last('taught').notes, last('taught').skill], [2, skill]);
		await pause();
		tell({ type: 'translate', ship: crew(true), faction: 'rose' });
		assert.match(last('refused').text, /no notes/);
		const after = saved();
		assert.deepEqual(after.languages, { relay: skill });
		assert.deepEqual(
			after.notes.map(({ translated }) => translated),
			[true, true, false]
		);
	});
	test('lessons add up to the whole language, and talking takes some of it', () => {
		let skill = 0;
		let lessons = 0;
		while (skill < LEARNING.most && lessons < 200) {
			const next = afterLesson(skill);
			assert.ok(next > skill);
			skill = next;
			lessons++;
		}
		assert.ok(lessons > 20 && lessons < 100, `${lessons} lessons`);
		assert.equal(speakingOdds(0), 0);
		assert.ok(speakingOdds(LEARNING.speaks) < speakingOdds(50));
		assert.ok(speakingOdds(100) < 1);
	});
	test('each ship teaches once, and the pilot keeps what they learned', async () => {
		const { tell, last, saved } = await join({});
		const lesson = { type: 'lesson', ship: 'npc-5', faction: 'rose' };
		tell(lesson);
		assert.equal(last('taught').skill, afterLesson(0));
		await new Promise((done) => setTimeout(done, 850));
		tell(lesson);
		assert.match(last('refused').text, /taught you/);
		assert.deepEqual(saved().languages, { relay: afterLesson(0) });
	});
	test('speaking is a roll that can earn standing, and takes some skill first', async (t) => {
		const speak = { type: 'speak', ship: 'npc-5', faction: 'rose' };
		const mute = await join({});
		mute.tell(speak);
		assert.ok(mute.last('refused'));
		t.mock.method(Math, 'random', () => 0);
		const { tell, last, saved } = await join({ languages: { relay: 60 }, standing: {} });
		tell(speak);
		assert.equal(last('spoke').worked, true);
		const save = saved();
		assert.equal(save.standing.rose, LEARNING.favor);
		assert.equal(save.languages.relay, 61);
	});
});

describe('Cap’n Hector', () => {
	const { HectorVisits } = hectorVisits;
	const quiet = { free: true, distance: null, talking: false };
	const summoned = () => {
		const visits = new HectorVisits();
		visits.summon();
		assert.equal(visits.step(0.1, quiet), 'arrive');
		return visits;
	};
	test('waits for a quiet moment, calls once she is close, and leaves after talking', () => {
		const visits = new HectorVisits();
		visits.summon();
		assert.equal(visits.step(0.1, { ...quiet, free: false }), null);
		assert.equal(visits.step(0.1, quiet), 'arrive');
		assert.equal(visits.step(0.1, { ...quiet, distance: 1500 }), null);
		assert.equal(visits.step(0.1, { ...quiet, distance: 300 }), 'call');
		visits.answered();
		assert.equal(visits.step(0.1, { ...quiet, distance: 300, talking: true }), null);
		assert.equal(visits.step(0.1, { ...quiet, distance: 300 }), 'answered');
	});
	test('gives up on a pilot who doesn’t answer or can’t be caught', () => {
		const ignored = summoned();
		ignored.step(0.1, { ...quiet, distance: 300 });
		assert.equal(ignored.step(HECTOR_CALL, { ...quiet, distance: 300 }), 'ignored');
		assert.equal(summoned().step(HECTOR_CHASE, { ...quiet, distance: 5000 }), 'lost');
	});
	test('follows a pilot who gets away once, then stays away for hours', () => {
		const visits = summoned();
		visits.leftSystem();
		assert.equal(visits.step(1, quiet), null);
		assert.equal(visits.step(HECTOR_FOLLOW[1], quiet), 'arrive');
		visits.leftSystem();
		assert.equal(visits.step(HECTOR_WAIT.again[0] * 3600 - 1, quiet), null);
		assert.equal(visits.step(HECTOR_WAIT.again[1] * 3600, quiet), 'arrive');
	});
	test('counts the wait across page loads', (t) => {
		const kept = new Map();
		const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
		Object.defineProperty(globalThis, 'localStorage', {
			configurable: true,
			value: {
				getItem: (key) => kept.get(key) ?? null,
				setItem: (key, text) => kept.set(key, text)
			}
		});
		t.after(() => {
			if (before) Object.defineProperty(globalThis, 'localStorage', before);
			else delete globalThis.localStorage;
		});
		const hour = 3600;
		const [soonest, latest] = HECTOR_WAIT.first;
		for (let i = 0; i < soonest * 2 - 1; i++)
			assert.equal(new HectorVisits().step(hour / 2, quiet), null);
		assert.equal(new HectorVisits().step((latest - soonest + 0.5) * hour, quiet), 'arrive');
		assert.equal(new HectorVisits().step(HECTOR_WAIT.again[0] * hour - 1, quiet), null);
	});
	test('never comes back once the pilot has registered', () => {
		const visits = new HectorVisits();
		visits.register();
		for (let i = 0; i < 100; i++) assert.equal(visits.step(1000, quiet), null);
	});
	test('every named pilot can be spawned in the Sandbox, alone and in their own ship', () => {
		for (const { id, name, ship: shipClass } of SPECIAL_PILOTS) {
			const [command] = readSpawnCommands([{ do: 'spawn', pilot: id, count: 9, ship: 'fighter' }]);
			assert.deepEqual([command.ship, command.count, command.stance], [shipClass, 1, 'idle']);
			const combat = new NpcCombat();
			combat.spawn({ ...command, arrival: 'spawn' }, ship());
			assert.deepEqual(
				combat.locals().map(([, info]) => [info.name, info.pilot]),
				[[name, id]]
			);
		}
		assert.match(readSpawnCommands([{ do: 'spawn', pilot: 'nobody' }]), /No pilot "nobody"/);
		const [plain] = readSpawnCommands([{ do: 'spawn', count: 3 }]);
		assert.deepEqual([plain.ship, plain.count, plain.pilot], ['fighter', 3, undefined]);
	});
	test('counts the days of the trial from 1', () => {
		const visits = new HectorVisits();
		assert.equal(visits.day(), 1);
		assert.equal(visits.day(Date.now() + 30 * 24 * 3600_000), 31);
	});
	test('flies up to the player, and nothing hurts or angers her', () => {
		const combat = new NpcCombat();
		const pilot = SPECIAL_PILOTS.find(({ id }) => id === 'capn-hector');
		const id = combat.visit(pilot, ship(), 1500, ['Squawk!']);
		const foe = {
			...ship(),
			id: 'one',
			name: 'One',
			size: 40,
			shield: 1,
			shielded: true,
			covers: () => false
		};
		const where = () => combat.roster().find((one) => one.id === id);
		for (let i = 0; i < 60 * 20; i++) combat.step(1 / 60, [], foe, [], [], null);
		assert.ok(Math.hypot(where().x, where().y) < 400, 'she is beside the player');
		const state = ship({ shipClass: pilot.ship });
		for (let i = 0; i < 50; i++) combat.struck(id, state, WEAPONS.missile, 1, []);
		assert.deepEqual([where().shield, where().hull, where().side], [1, 1, 'neutral']);
		assert.equal(combat.provoke(id, state, []), false);
		combat.dismiss(id);
		for (let i = 0; i < 60 * 4; i++) combat.step(1 / 60, [], foe, [], [], null);
		assert.equal(where(), undefined);
	});
});
