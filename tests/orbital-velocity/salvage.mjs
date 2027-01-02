import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { close, data, logic, page, server, ship, storage } from './game.mjs';

const {
	canTow,
	careOf,
	cutRate,
	drawIn,
	DRAWS,
	hulkMass,
	hulkName,
	leavesHulk,
	missingPieces,
	oldWreckClass,
	ownWorth,
	SALVAGE,
	SALVAGE_TOOLS,
	salvageIn,
	WRECKAGE,
	wreckageOf
} = await data('salvage');
const { GOODS, marketOf } = await data('goods');
const { massOf, OUTFITS, weaponsOn } = await data('outfits');
const { NEW_PILOT, newShip } = await data('pilotSave');
const { portsOf, roomFor } = await data('missions');
const { SHIPS } = await data('ships');
const { findSystem, pathBetween, STARTING_SYSTEM, SYSTEMS } = await data('systems/index');
const { WEAPONS } = await data('weapons');
const { Hulks: ServerHulks, WRECKS_FIRST } = await server('ovHulks');
const { FEAST, Salvagers, SALVAGERS, LURKING } = await server('ovSalvagers');
const { Traffic } = await server('orbitalVelocityTraffic');
const { orbitalVelocity } = await server('orbitalVelocity');
const { Hulks } = await page('hulks.ts');
const { NpcCombat } = await page('npcCombat.ts');
const { armReach, nearer, poseArm, restingArm, stepArm } = await page('robotArms.ts');
const { ARM_GROUPS, MOUNTED_ARM } = await data('robotArm');

const { driftOn } = await logic('drift');

const T0 = 1e12;
const broken = (changes = {}) => ({
	from: 'hunter-1-0',
	name: 'Old Tom',
	shipClass: 'corvette',
	faction: null,
	...{ x: 1000, y: 0, vx: 0, vy: 0, angle: 0 },
	in: 4,
	...changes
});

describe('What a wreck is worth', () => {
	test('bigger ships have more in them, but less for their size', () => {
		const [small, big] = ['fighter', 'bulk-hauler'].map((id) => SHIPS[id]);
		assert.ok(salvageIn(big.id) > salvageIn(small.id));
		assert.ok(salvageIn(big.id) / big.specs.mass < salvageIn(small.id) / small.specs.mass);
	});
	test('losing a ship on purpose costs more than its wreck brings in', () => {
		for (const id of ['shuttle', 'fighter', 'corvette', 'overburden'])
			for (const fee of [0, 500, 20_000, 400_000])
				assert.ok(ownWorth(id, fee) * salvageIn(id) * GOODS.scrap.base <= fee * SALVAGE.ownShare + 1);
	});
	test('craft off a carrier leave nothing', () => {
		const craft = Object.values(SHIPS).find(({ escortOf }) => escortOf);
		assert.equal(leavesHulk(craft.id), false);
		assert.equal(leavesHulk('corvette'), true);
	});
	test('it loses the same pieces for everyone, and more as it’s cut up', () => {
		const whole = missingPieces('a', 50, 1);
		assert.deepEqual(whole, missingPieces('a', 50, 1));
		const half = missingPieces('a', 50, 0.5);
		assert.ok(half.size > whole.size && [...whole].every((i) => half.has(i)));
		assert.ok(missingPieces('a', 50, 0).size < 50);
	});
	test('a ship can tow one much bigger than itself, within limits', () => {
		const own = 100;
		const [fits, not] = [799, 801].map((mass) => mass / SHIPS['bulk-hauler'].specs.mass);
		if (fits > 0.1) assert.ok(canTow(own, { shipClass: 'bulk-hauler', left: fits }));
		assert.ok(!canTow(own, { shipClass: 'bulk-hauler', left: Math.max(not, 0.1) + 1 }));
		assert.ok(hulkMass({ shipClass: 'corvette', left: 0.5 }) < SHIPS.corvette.specs.mass);
	});
	test('names read well in a sentence', () => {
		assert.equal(hulkName({ name: 'Old Tom', shipClass: 'corvette' }), 'the wreck of Old Tom');
		assert.equal(hulkName({ name: '', shipClass: 'overburden' }), 'the wreck of an Overburden');
	});
});

describe('Salvage tools', () => {
	test('there are three, and only the arm is careful', () => {
		assert.deepEqual(
			SALVAGE_TOOLS.map(({ id }) => id).toSorted(),
			['salvage-arm', 'salvage-cutter', 'salvage-turret']
		);
		const care = (id) => careOf([WEAPONS[OUTFITS[id].weapon]]);
		assert.ok(care('salvage-arm') > care('salvage-cutter'));
		assert.equal(careOf([]), 0);
	});
	test('pieces reach the ship that cuts them off before its tractor beam may go for them', () => {
		const hulks = new ServerHulks();
		const { id } = hulks.add('home', broken(), T0);
		const to = { x: 1000 - WEAPONS['salvage-cutter'].reach - SHIPS.corvette.stats.length, y: 0 };
		const { crates } = hulks.cut('home', id, 1e6, 0, to, T0 + 10_000);
		assert.ok(crates.length);
		for (const crate of crates) {
			const { x, y } = driftOn(crate, SALVAGE.drifts);
			assert.ok(Math.hypot(x - to.x, y - to.y) < SHIPS.magpie.stats.length / 2);
		}
	});
	test('cutters draw a wreck in, harder from far off, and stop once it is close', () => {
		const pull = (gap, hulk = 100) => {
			const wreck = { x: 0, y: -gap, vx: 0, vy: 0 };
			drawIn(wreck, { x: 0, y: 0 }, gap, 0.5, { own: 400, hulk });
			return wreck.vy;
		};
		assert.ok(pull(400) > pull(200) && pull(200) > pull(80) && pull(80) > 0);
		assert.equal(pull(DRAWS.near), 0);
		assert.ok(pull(400, 4000) < pull(400) && pull(400, 1e6) > 0);
		const wreck = { x: 0, y: -400, vx: 0, vy: 0 };
		for (let i = 0; i < 600; i++) {
			drawIn(wreck, { x: 0, y: 0 }, -wreck.y, 0.1, { own: 400, hulk: 100 });
			Object.assign(wreck, driftOn(wreck, 0.1));
		}
		assert.ok(-wreck.y < WEAPONS['salvage-arm'].reach && -wreck.y > 20, String(-wreck.y));
	});
	test('the Vulture holds five times as much scrap, which no port sells', () => {
		const pilot = { ...NEW_PILOT, ship: newShip('magpie'), cargo: {}, missions: [], spares: [], escorts: [] };
		const { cargo } = SHIPS.magpie.specs;
		assert.equal(roomFor(pilot, 'scrap'), cargo * 5);
		assert.equal(roomFor(pilot, 'machinery'), cargo);
		assert.ok(GOODS.scrap.mined);
	});
	test('the Vulture comes with a tractor turret for crates', () => {
		assert.equal(newShip('magpie').mounts.filter((id) => id === 'tractor-turret').length, 1);
	});
	test('the Vulture comes with them', () => {
		const tools = weaponsOn(newShip('magpie')).filter(({ weapon }) => weapon.salvage);
		assert.ok(tools.length >= 3, String(tools.length));
		assert.ok(cutRate(tools.map(({ weapon }) => weapon)) > 5);
	});
	test('taking a wreck apart takes a while but not all day', () => {
		const rate = cutRate(
			weaponsOn(newShip('magpie'))
				.map(({ weapon }) => weapon)
				.filter(({ salvage }) => salvage)
		);
		const seconds = salvageIn('corvette') / rate;
		assert.ok(seconds > 5 && seconds < 180, String(seconds));
	});
});

describe('Old wrecks', () => {
	const found = SYSTEMS.map((system) => [system, wreckageOf(system)]).filter(([, count]) => count);
	test('are only far from where pilots start, and in plenty of systems', () => {
		assert.ok(found.length > 8 && found.length < SYSTEMS.length / 2, String(found.length));
		for (const [system, count] of found) {
			assert.ok(count <= 4);
			const jumps = (pathBetween(STARTING_SYSTEM, system)?.length ?? Infinity) - 1;
			assert.ok(jumps >= WRECKAGE.jumps, `${system.id}: ${jumps}`);
		}
		assert.equal(wreckageOf(STARTING_SYSTEM), 0);
	});
	test('are of ordinary ships, and lie clear of planets', () => {
		for (let i = 0; i < 200; i++) assert.ok(!SHIPS[oldWreckClass()].special);
		const [system, count] = found[0];
		const hulks = new ServerHulks();
		hulks.stock(system.id, count, system.objects, 8000, T0);
		const list = hulks.in(system.id, T0);
		assert.equal(list.length, count);
		assert.ok(list.every(({ old, left }) => old && left >= 0.45 && left <= 1));
		hulks.stock(system.id, count, system.objects, 8000, T0 + 60_000);
		assert.equal(hulks.in(system.id, T0).length, count);
	});
});

describe('Wrecks in a system', () => {
	test('last a while but not forever, longer while someone works on them', () => {
		const hulks = new ServerHulks();
		const { id } = hulks.add('home', broken(), T0);
		const end = T0 + (4 + SALVAGE.life) * 1000;
		assert.equal(hulks.expire(end - 1).size, 0);
		hulks.cut('home', id, 1, 0, { x: 0, y: 0 }, end - 1);
		assert.equal(hulks.expire(end + 1).size, 0);
		assert.deepEqual(hulks.expire(end + SALVAGE.worked * 1000).get('home'), [id]);
		assert.deepEqual(hulks.in('home'), []);
	});
	test('there are only so many, and the oldest go first', () => {
		const hulks = new ServerHulks();
		const ids = Array.from(
			{ length: SALVAGE.most + 3 },
			(_, i) => hulks.add('home', broken({ from: `ship-${i}` }), T0 + i * 1000).id
		);
		assert.deepEqual(hulks.expire(T0 + 60_000).get('home').toSorted(), ids.slice(0, 3).toSorted());
	});
	test('can’t be touched until the ship is done exploding', () => {
		const hulks = new ServerHulks();
		const { id } = hulks.add('home', broken(), T0);
		assert.equal(hulks.cut('home', id, 5, 1, { x: 0, y: 0 }, T0 + 1000), null);
		assert.equal(hulks.hook('home', id, 'me', T0 + 1000), null);
	});
	test('cutting one up gives about what was in it, and then it’s gone', () => {
		const hulks = new ServerHulks();
		const { id } = hulks.add('home', broken(), T0);
		let [tons, gear] = [0, 0];
		for (let i = 0; hulks.find('home', id, T0); i++) {
			assert.ok(i < 1000);
			const { crates } = hulks.cut('home', id, 2, 1, { x: 900, y: 0 }, T0 + 10_000);
			for (const crate of crates)
				if (crate.spare) gear++;
				else tons += crate.tons;
		}
		const all = salvageIn('corvette');
		assert.ok(Math.abs(tons - all) <= all * 0.05 + 2, `${tons} of ${all}`);
		assert.ok(gear >= 0);
	});
	test('a pilot’s own wreck gives only a part, and no equipment', () => {
		const hulks = new ServerHulks();
		const { id } = hulks.add('home', broken({ worth: 0.2 }), T0);
		const { crates } = hulks.cut('home', id, 1e6, 1, { x: 900, y: 0 }, T0 + 10_000);
		const tons = crates.reduce((sum, crate) => sum + crate.tons, 0);
		assert.ok(crates.every(({ spare, salvaged }) => !spare && salvaged));
		assert.ok(Math.abs(tons - salvageIn('corvette') * 0.2) <= 3, String(tons));
	});
	test('one at a time goes on a tow line, through a jump, and off it again', () => {
		const hulks = new ServerHulks();
		const [a, b] = ['a', 'b'].map((from) => hulks.add('home', broken({ from }), T0).id);
		const later = T0 + 10_000;
		assert.equal(hulks.hook('home', a, 'me', later).tow, 'me');
		assert.equal(hulks.hook('home', b, 'me', later), null);
		assert.equal(hulks.hook('home', a, 'you', later), null);
		assert.equal(hulks.lift('home', 'me'), a);
		assert.equal(hulks.find('home', a, later), null);
		const at = { x: 5, y: 6, vx: 0, vy: 0, angle: 1 };
		assert.equal(hulks.lower('ashfall', 'me', at, later).x, 5);
		assert.equal(hulks.expire(later + 1e9).get('ashfall'), undefined);
		assert.equal(hulks.unhook('ashfall', a, later).tow, undefined);
	});
});

describe('Salvage ships nobody is playing', () => {
	const system = SYSTEMS.find(
		(one) => one.traffic && portsOf(one).some((port) => marketOf(port).scrap)
	);
	const run = (count, tows, { fights = [], rivals = false, each } = {}) => {
		const told = [];
		const hulks = new ServerHulks();
		const salvagers = new Salvagers(hulks, {
			tell: (_, list, gone = []) => told.push({ list, gone })
		});
		const traffic = new Traffic(system, T0);
		for (let i = 0; i < count; i++)
			hulks.add(
				system.id,
				broken({ from: `s-${i}`, shipClass: 'fighter', x: 1500 + i * 400, y: 900 }),
				T0
			);
		const random = Math.random;
		const seen = new Set();
		const chance = SALVAGERS.chance;
		SALVAGERS.chance = 1;
		if (tows !== undefined) SALVAGERS.tows = tows;
		let now = T0;
		try {
			for (; now < T0 + 11 * 60_000; now += 100) {
				traffic.step(now, 0.1);
				salvagers.step(system, traffic, { busy: new Set(), fights, rivals }, now);
				each?.({ traffic, hulks, salvagers, now });
				for (const { id, behaviorClass } of traffic.traders)
					if (behaviorClass === 'salvager') seen.add(id);
			}
		} finally {
			Math.random = random;
			SALVAGERS.tows = 0.35;
			SALVAGERS.chance = chance;
		}
		return { hulks, told, seen, left: hulks.in(system.id, now) };
	};
	test('turn up in a running game', (t) => {
		t.mock.timers.enable({ apis: ['Date'], now: T0 });
		const place = findSystem('ashfall');
		const sent = [];
		const room = orbitalVelocity.createRoom({
			players: new Map(),
			send: (_, message) => sent.push(message),
			sendAll: (_, message) => sent.push(message)
		});
		const one = { id: 'one', name: 'one', connected: true, guest: true, rights: [] };
		room.join(one);
		const worked = () =>
			sent.some(({ type, hulks }) => type === 'hulks' && hulks.some(({ by, tow }) => by || tow));
		return setImmediate().then(() => {
			const here = () =>
				room.message(one, { type: 'ship', system: place.id, ...ship({ x: 0, y: 3000 }) });
			here();
			for (let i = 0; i < 4; i++) {
				const { from, in: _, ...lost } = broken({ shipClass: 'fighter' });
				room.message(one, { type: 'breakup', ...lost, ship: `hunter-${i}-0` });
			}
			for (let i = 0; i < 3000 && !worked(); i++) {
				t.mock.timers.tick(100);
				if (i % 20 === 0) here();
				room.tick();
			}
			assert.ok(worked());
		});
	});
	test('leave one or two wrecks alone', () => {
		assert.equal(run(SALVAGERS.from - 1).seen.size, 0);
	});
	test('come to a battlefield and cut it up', () => {
		const { seen, left, told } = run(5, 0);
		assert.ok(seen.size >= 1 && seen.size <= SALVAGERS.most, String(seen.size));
		assert.ok(told.some(({ list }) => list.some(({ by }) => by)));
		assert.ok(left.length < 5, String(left.length));
	});
	test('mostly stay away from a pilot with salvage tools', () => {
		assert.ok(SALVAGERS.chance > 0.75 && SALVAGERS.rivals.chance < 0.5);
		const { chance } = SALVAGERS.rivals;
		SALVAGERS.rivals.chance = 0;
		try {
			assert.equal(run(5, 0, { rivals: true }).seen.size, 0);
		} finally {
			SALVAGERS.rivals.chance = chance;
		}
	});
	test('wait around a fight, close by but out of it, and leave the wrecks in it alone', () => {
		const fights = [
			{ x: 1900, y: 900 },
			{ x: 2500, y: 900 }
		];
		const away = [];
		const { told, left } = run(5, 0, {
			fights,
			each: ({ traffic, now }) => {
				if (now < T0 + 5 * 60_000) return;
				for (const { ship, behaviorClass } of traffic.traders)
					if (behaviorClass === 'salvager')
						away.push(Math.min(...fights.map(({ x, y }) => Math.hypot(ship.x - x, ship.y - y))));
			}
		});
		assert.ok(away.length);
		assert.ok(Math.min(...away) > LURKING.shy * 0.5, String(Math.min(...away)));
		assert.ok(Math.max(...away) < 3000, String(Math.max(...away)));
		assert.ok(!told.some(({ list }) => list.some(({ by }) => by)));
		assert.equal(left.length, 5);
	});
	test('wander off and jump out once there are no wrecks left, even with a fight still on', () => {
		for (const fights of [[], [{ x: 2300, y: 900 }]]) {
			let cleared = 0;
			const last = new Map();
			const ways = new Set();
			run(5, 0, {
				fights,
				each: ({ traffic, hulks, now }) => {
					const here = traffic.traders.filter(({ behaviorClass }) => behaviorClass === 'salvager');
					if (!cleared && here.length > 1 && here.every(({ ship }) => !ship.jumping)) {
						cleared = now;
						hulks.clear(system.id);
					}
					if (!cleared) return;
					for (const { id, plan } of here) {
						last.set(id, now - cleared);
						ways.add(plan.kind);
					}
				}
			});
			assert.ok(cleared && last.size > 1);
			assert.ok(Math.min(...last.values()) > 5000, String([...last.values()]));
			assert.ok(Math.max(...last.values()) < 4 * 60_000, String([...last.values()]));
			assert.ok(ways.has('patrol') && ways.has('jump') && !ways.has('dock'), [...ways].join());
		}
	});
	test('all go for the wreck of a pilot who just lost their ship, and take nothing off it', () => {
		let own = null;
		let crew = 0;
		let most = 0;
		const { told } = run(5, 0, {
			each: ({ traffic, hulks, salvagers, now }) => {
				const here = traffic.traders.filter(({ behaviorClass }) => behaviorClass === 'salvager');
				if (!own && here.length > 1 && here.every(({ ship }) => !ship.jumping)) {
					own = hulks.add(system.id, broken({ from: 'ann', x: 0, y: 3000 }), now);
					own.at = now;
					crew = traffic.salvagersNear(own, FEAST.reach).length;
					salvagers.feast(system.id, own, 'ann', traffic, now);
				}
				if (!own || now > own.at + 170_000) return;
				const wreck = hulks.find(system.id, own.id, now);
				assert.equal(wreck.left, 1);
				most = Math.max(most, wreck.by?.length ?? 0);
				if (now >= own.at + 169_000) salvagers.feastOver('ann');
			}
		});
		assert.ok(crew > 1);
		assert.equal(most, crew);
		assert.ok(told.some(({ list }) => list.some(({ id, by }) => id === own.id && !by)));
	});
	test('or tow it away', () => {
		const { left, told } = run(3, 1);
		assert.ok(told.some(({ list }) => list.some(({ tow }) => tow)));
		assert.ok(left.length < 3, String(left.length));
	});
	test('keep off wrecks that players just made or worked on', () => {
		const hulks = new ServerHulks();
		const { id } = hulks.add('home', broken(), T0);
		const ready = T0 + 4000 + WRECKS_FIRST.new;
		assert.equal(hulks.unclaimed('home', ready - 1).length, 0);
		assert.equal(hulks.unclaimed('home', ready).length, 1);
		hulks.cut('home', id, 1, 0, { x: 0, y: 0 }, ready);
		assert.equal(hulks.unclaimed('home', ready + 1000).length, 0);
	});
});

describe('Salvaging in a game', () => {
	const ann = { id: 'ann', name: 'ann', connected: true, guest: false, rights: [] };
	const bob = { ...ann, id: 'bob', name: 'bob' };
	const port = portsOf(STARTING_SYSTEM).find((one) => marketOf(one).scrap);
	async function fly(t) {
		t.mock.timers.enable({ apis: ['Date'], now: T0 });
		storage.reset();
		for (const { id } of [ann, bob])
			storage.pilots.set(id, {
				...structuredClone(NEW_PILOT),
				introduced: true,
				ship: newShip('magpie')
			});
		const sent = [];
		const room = orbitalVelocity.createRoom({
			players: new Map(),
			send: (id, message) => sent.push({ id, message }),
			sendAll: (ids, message) => ids.forEach((id) => sent.push({ id, message }))
		});
		for (const player of [ann, bob]) room.join(player);
		await setImmediate();
		const move = (player, changes = {}) =>
			room.message(player, {
				type: 'ship',
				system: 'home',
				...ship({ shipClass: 'magpie', x: 900, y: 0, ...changes })
			});
		for (const player of [ann, bob]) move(player);
		const got = (id, type) =>
			sent.filter((one) => one.id === id && one.message.type === type).map((one) => one.message);
		const lost = broken();
		delete lost.from;
		delete lost.in;
		room.message(ann, { type: 'breakup', ...lost, ship: 'hunter-1-0' });
		const hulk = got('bob', 'hulks').at(-1).hulks[0];
		t.mock.timers.tick(10_000);
		return { room, move, got, hulk };
	}

	test('a destroyed ship leaves a wreck that everyone there sees', async (t) => {
		const { got, hulk } = await fly(t);
		assert.equal(hulk.shipClass, 'corvette');
		assert.equal(hulk.from, 'hunter-1-0');
		assert.equal(got('ann', 'hulks').at(-1).hulks[0].id, hulk.id);
	});
	test('nobody cuts faster than their tools can', async (t) => {
		const { room, got, hulk } = await fly(t);
		room.message(ann, { type: 'salvage', hulk: hulk.id, cut: 1e6 });
		const { left } = got('bob', 'hulks').at(-1).hulks[0];
		const rate = cutRate(
			weaponsOn(newShip('magpie'))
				.map(({ weapon }) => weapon)
				.filter(({ salvage }) => salvage)
		);
		assert.ok(left < 1);
		assert.ok((1 - left) * salvageIn('corvette') <= rate * 1.5 * 1.3 + 0.01);
		room.message(ann, { type: 'salvage', hulk: hulk.id, cut: 1e6 });
		close(got('bob', 'hulks').at(-1).hulks[0].left, left);
	});
	test('cutting from across the system does nothing', async (t) => {
		const { room, move, got, hulk } = await fly(t);
		move(ann, { x: -9000 });
		const before = got('bob', 'hulks').length;
		room.message(ann, { type: 'salvage', hulk: hulk.id, cut: 1 });
		assert.equal(got('bob', 'hulks').length, before);
	});
	test('one that’s towed in is paid for', async (t) => {
		const { room, move, got, hulk } = await fly(t);
		assert.ok(canTow(massOf(newShip('magpie')), hulk));
		room.message(ann, { type: 'salvage', hulk: hulk.id, hook: true });
		assert.equal(got('bob', 'hulks').at(-1).hulks[0].tow, 'ann');
		room.message(bob, { type: 'salvage', hulk: hulk.id, cut: 1 });
		assert.equal(got('bob', 'hulks').at(-1).hulks[0].left, 1);
		const before = got('ann', 'pilot').at(-1)?.credits ?? NEW_PILOT.credits;
		for (let i = 0; i < 40; i++) t.mock.timers.tick(1000);
		move(ann, { x: port.x, y: port.y, landed: port.id });
		const after = got('ann', 'pilot').at(-1).credits;
		const gone = got('bob', 'hulks').at(-1);
		const sold = after - before;
		assert.match(got('ann', 'missions').at(-1).notes[0], /^Sold the wreck of Old Tom/);
		assert.deepEqual(gone.gone, [hulk.id]);
		const whole = salvageIn('corvette') * GOODS.scrap.base;
		assert.ok(sold > whole * 0.3 && sold < whole, String(sold));
	});
	test('one behind a pilot who leaves the game stays where it was', async (t) => {
		const { room, got, hulk } = await fly(t);
		room.message(ann, { type: 'salvage', hulk: hulk.id, hook: true });
		room.leave(ann);
		const [last] = got('bob', 'hulks').at(-1).hulks;
		assert.equal(last.id, hulk.id);
		assert.equal(last.tow, undefined);
	});
});

describe('Wrecks on screen', () => {
	const hulk = {
		id: 'h',
		from: 'x',
		shipClass: 'corvette',
		faction: null,
		name: '',
		...{ x: 0, y: 0, vx: 10, vy: 0, angle: 0, spin: 0.1, left: 1, age: 0 }
	};
	test('a ship blown up the moment it’s there still has a place to leave one', () => {
		const combat = new NpcCombat();
		const near = ship({});
		const spawn = { ship: 'corvette', faction: null, count: 1, stance: 'idle', arrival: 'spawn' };
		combat.spawn({ ...spawn, distance: 300, bearing: 90 }, near);
		combat.kill('all', near);
		const { id } = combat.drain().find(({ kind }) => kind === 'breaks');
		assert.ok(combat.stateOf(id).x > 300);
	});
	test('a towed one swings around behind its ship, bow first', () => {
		const hulks = new Hulks({ piecesOf: () => [], wreck() {} });
		hulks.receive([{ ...hulk, x: 0, y: -300, vx: 0, tow: 'me' }], [], true);
		const leader = ship({ shipClass: 'magpie', vy: -150 });
		for (let i = 0; i < 600; i++) {
			leader.y += leader.vy / 60;
			hulks.step(1 / 60, wrecks, { burst() {}, add() {} }, () => leader);
		}
		const towed = hulks.withId('h').ship;
		assert.ok(towed.y > leader.y + 100, String(towed.y - leader.y));
		assert.ok(Math.abs(towed.x - leader.x) < 20 && Math.cos(towed.angle) > 0.95);
	});
	/** Where a place that's part of one group of an arm at rest is now. */
	const moved = ({ moves }, group, at) => {
		const { pivot, drift, tumble: t } = moves[group];
		const [x, y, z] = at.map((one, i) => one - pivot[i]);
		return [0, 1, 2].map((i) => t[i] * x + t[i + 3] * y + t[i + 6] * z + pivot[i] + drift[i]);
	};
	const apart = (a, b) => Math.hypot(...a.map((one, i) => one - b[i]));
	const armsOf = (ship) =>
		SHIPS[ship].model.build({ ...Object.fromEntries(Object.entries(SHIPS[ship].model.details).map(([id, { start }]) => [id, start])) }).arms;
	const magpieArms = () => armsOf('magpie');
	test('robot arms at rest are where the model has them', () => {
		for (const arm of [...magpieArms(), ...armsOf('wolverine'), MOUNTED_ARM]) {
			const pose = poseArm(arm, restingArm(arm));
			assert.ok(apart(pose.tip, arm.joints[3]) < 1e-6);
			for (const group of ARM_GROUPS) assert.ok(apart(moved(pose, group, arm.joints[2]), arm.joints[2]) < 1e-6);
		}
	});
	test('robot arms stay in one piece and get their claw to the wreck', () => {
		magpieArms().forEach((arm, index) => {
			const [shoulder, elbow, wrist] = arm.joints;
			const state = restingArm(arm);
			const at = nearer(arm, [Math.sign(shoulder[0]) * 0.9, 1.1, 0], 0.3);
			let closest = Infinity;
			for (let i = 0; i < 600; i++) {
				stepArm(state, arm, at, index, i / 60, 1 / 60);
				const pose = poseArm(arm, state);
				assert.ok(apart(moved(pose, 'upperRam', elbow), moved(pose, 'fore', elbow)) < 1e-6);
				assert.ok(apart(moved(pose, 'foreRam', wrist), moved(pose, 'hand', wrist)) < 1e-6);
				assert.ok(Object.values(pose.moves).every(({ tumble }) => tumble.every(Number.isFinite)));
				if (state.biting) closest = Math.min(closest, apart(pose.tip, at));
				assert.ok(apart(pose.tip, shoulder) <= armReach(arm) * 1.3);
			}
			if (index < 2) assert.ok(closest < 0.2, `${index}: ${closest}`);
		});
	});
	test('torch arms point at the wreck and stop short of it', () => {
		const torches = magpieArms().filter(({ torch }) => torch);
		assert.equal(torches.length, 2);
		torches.forEach((arm, index) => {
			const state = restingArm(arm);
			const at = [0, 2, 0];
			for (let i = 0; i < 300; i++) {
				stepArm(state, arm, at, index, i / 60, 1 / 60);
				assert.ok(!state.holding && !state.biting && !state.burning);
			}
			const { tip } = poseArm(arm, state);
			assert.ok(tip[1] > arm.joints[3][1] + 0.1 && tip[1] < at[1] - 0.2, `${tip}`);
		});
	});
	test('arms come out when the gear is turned on, and fold back exactly when it is off', () => {
		[...magpieArms(), ...armsOf('wolverine')].forEach((arm, index) => {
			const state = restingArm(arm);
			const run = (on) => {
				for (let i = 0; i < 600; i++) stepArm(state, arm, null, index, i / 60, 1 / 60, false, on);
				return poseArm(arm, state).tip;
			};
			assert.ok(apart(run(true), arm.joints[3]) > 0.03, `${index}`);
			assert.ok(state.work > 0.9 && !state.burning && !state.holding);
			assert.ok(apart(run(false), arm.joints[3]) < 1e-6);
			assert.equal(state.work, 0);
		});
	});
	const wrecks = { isBreaking: () => false, lastPlace: () => null };
	test('new ones are reported once, and gone ones go away', () => {
		const hulks = new Hulks({ piecesOf: () => [], wreck() {} });
		const show = () => hulks.step(0.01, wrecks, { burst() {}, add() {} }, () => undefined);
		assert.equal(hulks.receive([hulk], [], true).length, 1);
		assert.equal(hulks.receive([{ ...hulk, left: 0.5 }], [], false).length, 0);
		show();
		assert.equal(hulks.withId('h').info.left, 0.5);
		assert.equal(hulks.nearest({ x: 50, y: 0 }, 5000)?.id, 'h');
		hulks.receive([], ['h'], false);
		assert.equal(hulks.nearest({ x: 0, y: 0 }, 5000), null);
		hulks.receive([hulk], [], true);
		hulks.receive([], [], true);
		assert.equal(hulks.nearest({ x: 0, y: 0 }, 5000), null);
	});
});
