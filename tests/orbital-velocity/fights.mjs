import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data, logic, page, ship } from './game.mjs';

const { NpcCombat } = await page('npcCombat.ts');
const { Magazine, WeaponSense } = await page('npcWeapons.ts');
const { Shots } = await page('shots.ts');
const { SHIPS } = await data('ships');
const { WEAPONS } = await data('weapons');
const { hardpointsOf, weaponsOn } = await data('outfits');
const formations = await data('formations');
const { escortShipId } = await data('hiredEscorts');
const { fly } = await logic('flight');
const { layOut } = await logic('formation');
const { Grip, HOLD, holdBack } = await logic('tractor');
const { SYSTEM_RADIUS } = await data('space');

const renderer = { covers: () => false, muzzle: () => [0, 0] };
const rocks = { strike: () => null, hit: () => null, within: () => [] };
const player = { id: 'one', name: 'One', ship: ship({ shipClass: 'dreadnought' }), target: null };
const foe = {
	...player.ship,
	id: player.id,
	name: player.name,
	size: SHIPS.dreadnought.stats.length,
	shield: 1,
	shielded: true,
	covers: () => false
};
const squad = {
	id: 'test',
	callsign: 'Test',
	leader: { ship: 'corvette', name: 'Leader' },
	wings: [{ ship: 'fighter', count: [1, 1] }]
};
const flown = (combat) =>
	combat
		.locals()
		.map(([id]) => [id, combat.fighters.get(id).flown])
		.filter(([, state]) => state);
function run(combat, seconds, target = foe) {
	for (let i = 0; i < seconds * 30; i++)
		combat.step(1 / 30, flown(combat), target, [], rocks, renderer);
}

describe('A class B tractor beam on a ship nobody is playing', () => {
	const warship = (shipClass) => {
		const combat = new NpcCombat();
		const leader = { ship: shipClass, name: 'Leader' };
		const [[id]] = combat.hunt({ ...squad, leader, wings: [] }, player.ship, 500);
		const fighter = combat.fighters.get(id);
		const index = hardpointsOf(shipClass).findIndex(({ mount }) => mount === 'turret');
		const mounts = hardpointsOf(shipClass).map((_, i) => (i === index ? 'tractor-turret-b' : null));
		fighter.weapons = weaponsOn({ shipClass, mounts, outfits: [] });
		fighter.sense = new WeaponSense(fighter.weapons, SHIPS[shipClass].stats.length);
		return { combat, fighter };
	};
	function held(by, shipClass, seconds = 21) {
		const { combat, fighter } = warship(by);
		const size = SHIPS[shipClass].stats.length;
		const mark = { ...foe, x: 0, y: 0, vx: 0, vy: 0, shipClass, size };
		mark.covers = (x, y) => Math.hypot(x, y) < size / 2;
		let beats = 0;
		for (let i = 0; i < seconds * 30; i++) {
			Object.assign(fighter.flown, { x: 500, y: 0, vx: 0, vy: 0 });
			const hits = combat.step(1 / 30, flown(combat), mark, [], rocks, renderer);
			if (hits.some(({ weapon, ship }) => weapon.pullsShips && ship === mark.id)) beats++;
		}
		return beats;
	}

	test('holds smaller ships for a few seconds at a time, and leaves bigger ones alone', () => {
		const beats = held('battlecruiser', 'fighter');
		assert.ok(beats > 60 && beats < 21 * 10 * 0.75, `${beats}`);
		assert.equal(held('battlecruiser', 'dreadnought', 8), 0);
		assert.equal(held('corvette', 'destroyer', 8), 0);
	});
	test('only one ship at a time has a grip, and then nobody does for a while', () => {
		const grip = new Grip();
		let [longest, on, total] = [0, 0, 0];
		for (let i = 0; i < 1200; i++) {
			for (const by of ['a', 'b', 'c']) grip.take(by, i / 30);
			on = grip.holder(i / 30) ? on + 1 : 0;
			if (on) total++;
			longest = Math.max(longest, on);
		}
		assert.ok(longest <= HOLD.lasts * 30 + 1, `${longest}`);
		assert.ok(total / 1200 < 0.65, `${total}`);
	});
	test('a small ship that flies straight away gets out of reach, even if it’s held all the while', (t) => {
		const { reach } = WEAPONS['tractor-turret-b'];
		for (const shipClass of ['shuttle', 'scout', 'fighter', 'courier', 'corvette']) {
			const { stats } = SHIPS[shipClass];
			const drive = 1 - HOLD.slow.strength;
			const [free, caught] = [false, true].map((isHeld) => {
				const me = ship({ shipClass, x: 0, y: -300, vx: 0, vy: 0, angle: 0, thrust: true });
				const holder = ship({ shipClass: 'battlecruiser', x: 0, y: 0, vx: 0, vy: 0 });
				for (let i = 0; i < 60 * 30; i++) {
					const left = isHeld ? drive : 1;
					fly(me, stats.acceleration * left, stats.maxSpeed * left, 1 / 60);
					if (isHeld) holdBack(me, holder, 1 / 60);
					if (-me.y > reach) return i / 60;
				}
				return Infinity;
			});
			t.diagnostic(`${shipClass}: ${free.toFixed(1)} s free, ${caught.toFixed(1)} s held`);
			assert.ok(caught > free * 1.2 && caught < 10, `${shipClass} ${free} ${caught}`);
		}
	});
	test('pulls a hostile ship no harder with four beams on it than with one', () => {
		const speeds = [1, 4].map((beams) => {
			const { combat, fighter } = warship('corvette');
			const holder = ship({ shipClass: 'cruiser', x: 2000, y: 0, vx: 0, vy: 0 });
			const holders = Array.from({ length: beams }, (_, i) => [`holder-${i}`, holder]);
			const { flown: state } = fighter;
			Object.assign(state, { x: 1000, y: 0, vx: 0, vy: 0 });
			Object.assign(fighter, { pilot: null });
			for (let i = 0; i < 30; i++) {
				for (const [by] of holders)
					combat.splashed(fighter.id, state, WEAPONS['tractor-turret-b'], 1, by);
				combat.step(1 / 30, [...flown(combat), ...holders], null, [], rocks, renderer);
			}
			assert.ok(fighter.ailments.slow.level <= HOLD.slow.strength);
			return state.vx;
		});
		assert.ok(speeds[0] > 50, `${speeds}`);
		assert.ok(Math.abs(speeds[0] - speeds[1]) < 1, `${speeds}`);
	});
});

describe('The edge of the system', () => {
	const outOf = ({ x, y }) => Math.hypot(x, y);

	test('stops ships that lose their power there', () => {
		const combat = new NpcCombat();
		const [[id]] = combat.hunt(squad, player.ship, 3000);
		const fighter = combat.fighters.get(id);
		Object.assign(fighter.flown, { x: SYSTEM_RADIUS - 5, y: 0, vx: 440, vy: 0 });
		Object.assign(fighter, { mood: 'derelict', pilot: null });
		run(combat, 5);
		assert.ok(outOf(fighter.flown) <= SYSTEM_RADIUS + 0.01, String(outOf(fighter.flown)));
	});

	test('turns ships back in that run from someone or keep their distance', () => {
		const inner = { ...foe, x: 0, y: 2500 - SYSTEM_RADIUS };
		for (const kind of ['corvette', 'scout', 'destroyer'])
			for (const tactic of ['run', 'standoff', 'joust']) {
				const combat = new NpcCombat();
				const [[id]] = combat.hunt(
					{ ...squad, leader: { ship: kind, name: 'Leader' }, wings: [] },
					{ ...player.ship, x: inner.x, y: inner.y },
					1000
				);
				const { flown: state, pilot } = combat.fighters.get(id);
				Object.assign(state, { x: 0, y: 1000 - SYSTEM_RADIUS, vx: 0, vy: 0 });
				Object.assign(pilot, { tactic });
				let [pinned, steps] = [0, 0];
				for (let i = 0; i < 60 * 30; i++) {
					state.thrust = false;
					if (tactic === 'run') pilot.flee(state, inner, 1 / 30, i / 30);
					else pilot.fight(state, inner, 1 / 30, i / 30);
					pilot.move(state, 1 / 30);
					assert.ok(outOf(state) <= SYSTEM_RADIUS + 0.01);
					if (i > 300 && ++steps && outOf(state) > SYSTEM_RADIUS - 5) pinned++;
				}
				assert.ok(pinned / steps < 0.05, `${kind} ${tactic}: ${pinned / steps}`);
			}
	});
});

describe('Ships that burn', () => {
	test('go down when the fire takes the last of the hull, and only once', () => {
		const combat = new NpcCombat();
		const [[id]] = combat.hunt(squad, player.ship, 3000);
		const fighter = combat.fighters.get(id);
		Object.assign(fighter, { shield: 0, health: 1, burning: { left: 3, rate: 5 } });
		combat.drain();
		run(combat, 2);
		assert.equal(combat.downOf(id), 'derelict');
		assert.equal(combat.isHostile(id), false);
		const downs = combat.drain().filter((event) => event.kind === 'disabled');
		assert.deepEqual(downs, [{ kind: 'disabled', id }]);
	});
});

describe('Ships a mission or siege counts', () => {
	const quests = (combat) =>
		combat
			.drain()
			.filter(({ kind }) => kind === 'quest')
			.map(({ what }) => what);
	const captured = (combat, id) => {
		const fighter = combat.fighters.get(id);
		Object.assign(fighter, { shield: 0, health: 0 });
		combat.sink(fighter, fighter.flown);
		assert.ok(combat.capturable(id));
		combat.claim(id);
		const mate = { id: `mate-${id}`, shipClass: fighter.shipClass, name: 'Prize', look: id };
		combat.follow([mate], { ship: player.ship, target: null }, 'space');
	};

	test('are done once the last one is captured, as when it’s destroyed', () => {
		const combat = new NpcCombat();
		const [[leader], [wing]] = combat.hunt(squad, player.ship, 3000, 60, { quest: 'ships:a' });
		combat.destroyed(wing);
		assert.deepEqual(quests(combat), []);
		captured(combat, leader);
		assert.deepEqual(quests(combat), ['leader', 'cleared']);
		combat.destroyed(leader);
		assert.deepEqual(quests(combat), []);
	});
});

describe('While the player is out of sight', () => {
	test('hostile ships go for the escorts, and leave with nobody to fight', () => {
		const combat = new NpcCombat();
		const mate = { id: 'mate', shipClass: 'corvette', name: 'Mate', look: 'mate' };
		const leader = { ship: player.ship, target: null };
		combat.follow([mate], leader, 'space');
		const [[id]] = combat.hunt(squad, player.ship, 1500);
		run(combat, 1, null);
		const escort = combat.locals().find(([one]) => combat.isEscort(one))[0];
		assert.equal(combat.fighters.get(id).mark, escort);
		combat.follow([], leader, 'space');
		combat.fighters.delete(escort);
		const marked = combat.markFor(
			combat.fighters.get(id),
			combat.fighters.get(id).flown,
			null,
			[],
			renderer
		);
		assert.equal(marked, null);
	});
});

test('A lost escort stays away until it’s off the roster, and comes back whole', () => {
	const combat = new NpcCombat();
	const mate = { id: 'mate', shipClass: 'corvette', name: 'Mate', look: 'mate' };
	const follow = (roster) => combat.follow(roster, { ship: player.ship, target: null }, 'space');
	const id = escortShipId(mate);
	const flies = () => combat.fighters.get(id).mood !== 'gone';
	follow([mate]);
	combat.fighters.get(id).health /= 2;
	combat.wear();
	combat.destroyed(id);
	follow([mate]);
	assert.equal(flies(), false);
	follow([]);
	follow([mate]);
	assert.equal(flies(), true);
	assert.equal(combat.fighters.get(id).health, combat.fighters.get(id).hull);
});

describe('The player’s own fighters', () => {
	const launch = () => {
		const combat = new NpcCombat();
		combat.carry(player);
		assert.equal(combat.deploy(), 'launched');
		for (let i = 0; i < 30 * 12; i++) {
			combat.carry(player);
			combat.step(1 / 30, flown(combat), foe, [], rocks, renderer);
		}
		assert.ok(combat.craftNow().out > 1);
		combat.drain();
		return combat;
	};
	const docks = (combat, seconds = 40) => {
		for (let i = 0; i < 30 * seconds; i++) {
			combat.carry(null);
			combat.step(1 / 30, flown(combat), null, [], rocks, renderer);
		}
		const jumped = combat.drain().filter(({ kind }) => kind === 'jumped');
		assert.deepEqual(jumped, []);
		assert.equal(combat.craftNow(), null);
		assert.deepEqual(flown(combat), []);
	};

	test('dock when the player cloaks, and aren’t sent out meanwhile', () => {
		const combat = launch();
		combat.carry(null);
		assert.equal(combat.craftNow().doing, 'docking');
		assert.equal(combat.deploy(), null);
		docks(combat);
	});
	test('dock when the player lands', () => {
		const combat = launch();
		player.ship.landed = 'port';
		docks(combat);
		player.ship.landed = null;
	});
	test('come back out if the player shows up again', () => {
		const combat = launch();
		combat.carry(null);
		combat.carry(player);
		assert.equal(combat.deploy(), 'launched');
	});
	test('are gone once the player flies another ship', () => {
		for (const shipClass of ['caravan', 'shuttle']) {
			const combat = launch();
			combat.carry({ ...player, ship: ship({ shipClass }) });
			assert.deepEqual(flown(combat), []);
			assert.equal(combat.craftNow()?.out ?? 0, 0);
		}
	});
});

describe('Lefty the Dingo’s fighters', () => {
	const launched = (pilot) => {
		const combat = new NpcCombat();
		const jawbone = { ship: 'jawbone', faction: 'pirates', count: 1, stance: 'attack' };
		combat.spawn({ ...jawbone, arrival: 'spawn', distance: 600, pilot }, player.ship);
		const [[carrier]] = combat.locals();
		const wing = () =>
			[...combat.fighters.values()].filter((one) => one.carrier === carrier && one.mood !== 'gone');
		run(combat, 8);
		return { combat, carrier, wing };
	};
	const WRATH = ['Lefty’s Wrath 1', 'Lefty’s Wrath 2', 'Lefty’s Wrath 3'];
	const names = (wing) => wing.map(({ info }) => info.name).sort();

	test('are three Wishbones with names, on Lefty’s side', () => {
		const { combat, wing } = launched('lefty-the-dingo');
		assert.deepEqual(names(wing()), WRATH);
		for (const { id, shipClass, info, friendly, mood, wingmate, armament } of wing()) {
			assert.equal(shipClass, 'wishbone');
			assert.equal(info.faction, 'pirates');
			assert.ok(!info.pilot && !friendly && !wingmate);
			assert.equal(mood, 'fighting');
			assert.ok(armament.reach > 0);
			assert.equal(combat.isHostile(id), true);
		}
	});
	test('take the number of one that was lost', () => {
		const { combat, wing } = launched('lefty-the-dingo');
		const lost = wing().find(({ info }) => info.name === WRATH[1]);
		combat.destroyed(lost.id);
		run(combat, 5);
		assert.ok(!wing().includes(lost));
		assert.deepEqual(names(wing()), WRATH);
	});
	test('only come from Lefty’s ship', () => {
		const { wing } = launched();
		assert.equal(wing().length, 3);
		for (const { shipClass, info } of wing()) {
			assert.notEqual(shipClass, 'wishbone');
			assert.match(info.name, / fighter \d+$/);
		}
	});
});

describe('Rounds', () => {
	test('one that’s still being loaded isn’t used up again by landing', () => {
		const weapons = [{ index: 0, mount: 'secondary', weapon: WEAPONS.missile, at: [0, 0] }];
		const shots = new Shots();
		shots.reload[0] = WEAPONS.missile.reload / 2;
		const magazine = new Magazine(weapons, 100, [4]);
		assert.deepEqual(magazine.watch(shots, weapons, 0.01), []);
		assert.equal(magazine.roundsOf(0).left, 4);
		shots.reload[0] = 0;
		magazine.watch(shots, weapons, 0.01);
		shots.reload[0] = WEAPONS.missile.reload;
		assert.deepEqual(magazine.watch(shots, weapons, 0.01), [0]);
		assert.equal(magazine.roundsOf(0).left, 3);
	});
});

describe('Escorts in a fight', () => {
	const leader = ship({ shipClass: 'corvette' });
	const own = { ...foe, id: 'me', name: 'Me', x: leader.x, y: leader.y, size: 120 };
	/** An escort of each class around a leader that stands still, and hostile ships that stay where they're put. */
	const brawl = (discipline, classes, ...hostiles) => {
		const combat = new NpcCombat();
		combat.discipline = discipline;
		const mates = classes.map((shipClass, i) => ({ id: `m${i}`, shipClass, name: 'M' }));
		const pinned = hostiles.map((at) => {
			const [[id]] = combat.hunt({ ...squad, wings: [] }, leader, 3000);
			return [id, at];
		});
		const step = (seconds, each = () => {}) => {
			for (let i = 0; i < seconds * 30; i++) {
				for (const [id, at] of pinned)
					Object.assign(combat.fighters.get(id).flown, { ...at, vx: 0, vy: 0 });
				combat.follow(mates, { ship: leader, target: null }, 'space');
				combat.step(1 / 30, flown(combat), own, [], rocks, renderer);
				each();
			}
		};
		const mate = (i) => combat.fighters.get(escortShipId(mates[i]));
		const far = (i) => Math.hypot(mate(i).flown.x - leader.x, mate(i).flown.y - leader.y);
		return { combat, step, mate, far, ids: pinned.map(([id]) => id) };
	};

	test('go as far from the leader as their discipline says', () => {
		const furthest = (discipline, away) => {
			const { step, far } = brawl(discipline, ['fighter'], { x: 0, y: -away });
			let most = 0;
			step(20, () => (most = Math.max(most, far(0))));
			return most;
		};
		assert.ok(furthest(1, 800) < 250);
		assert.ok(furthest(0.85, 800) > 350);
		assert.ok(furthest(0.85, 1800) < 250);
		assert.ok(furthest(0.4, 1800) > 1000);
		assert.ok(furthest(0.4, 2800) < 500);
	});

	test('strict ones still shoot at what comes in range', () => {
		const { step, mate, ids } = brawl(1, ['fighter'], { x: 0, y: -700 });
		let fired = 0;
		step(15, () => (fired += mate(0).shots.busy ? 1 : 0));
		assert.equal(mate(0).target, ids[0]);
		assert.ok(fired > 0);
	});

	test('haulers and unarmed ones keep behind the leader', () => {
		const { step, mate, far } = brawl(0.4, ['handcart', 'shuttle'], { x: 0, y: -900 });
		step(0.1);
		mate(1).armament = { ...mate(1).armament, guns: 0, turrets: 0, launchers: 0 };
		step(20);
		for (const i of [0, 1]) {
			assert.ok(far(i) < 350, `${i}: ${far(i)}`);
			assert.ok(mate(i).flown.y > leader.y, `${i}: ${mate(i).flown.y}`);
		}
	});

	test('hurt ones pull back until their shield is up again', () => {
		const { combat, step, mate, far } = brawl(0.4, ['fighter'], { x: 0, y: -1500 });
		step(8);
		assert.ok(far(0) > 400, String(far(0)));
		combat.drain();
		const one = mate(0);
		const weaken = () => Object.assign(one, { shield: 0, health: one.hull * 0.3 });
		step(12, weaken);
		assert.ok(one.hurt);
		assert.ok(far(0) < 350, String(far(0)));
		const { shield } = SHIPS.fighter.specs;
		one.shield = shield;
		step(0.1);
		assert.equal(one.hurt, false);
		const said = combat.drain().filter(({ kind, id }) => kind === 'said' && id === one.id);
		assert.ok(said.length);
	});

	test('go for a ship that hit the leader before a closer one', () => {
		const { combat, step, mate, ids } = brawl(
			0.4,
			['fighter'],
			{ x: 0, y: -300 },
			{ x: 0, y: 2000 }
		);
		const hitBy = (n) => () =>
			ids.forEach((id, i) => {
				combat.fighters.get(id).hitPlayer = i === n ? combat.time : -Infinity;
			});
		step(1, hitBy(null));
		assert.equal(mate(0).target, ids[0]);
		step(1, hitBy(1));
		assert.equal(mate(0).target, ids[1]);
	});
});

describe('Formations', () => {
	const { FORMATIONS } = formations;
	const lengths = [30, 60, 45, 120, 30, 45];

	test('have a place for every ship, clear of the leader and of each other', () => {
		for (const { id } of FORMATIONS)
			for (let count = 1; count <= lengths.length; count++) {
				const ships = lengths.slice(0, count);
				const places = layOut(id, 80, ships);
				assert.equal(places.length, count, id);
				places.forEach(({ right, behind }, i) => {
					assert.ok(Math.hypot(right, behind) > (80 + ships[i]) / 2, `${id} ${i}`);
					for (const [j, other] of places.slice(0, i).entries()) {
						const apart = Math.hypot(right - other.right, behind - other.behind);
						assert.ok(apart > (ships[i] + ships[j]) / 2, `${id} ${i} ${j}`);
					}
				});
			}
	});

	const flight = (formation, discipline) => {
		const combat = new NpcCombat();
		Object.assign(combat, { formation, discipline });
		const leader = ship({ shipClass: 'shuttle', vy: -60 });
		const mates = [0, 1, 2, 3].map((i) => ({ id: `m${i}`, shipClass: 'fighter', name: 'M' }));
		const spots = layOut(
			formation,
			SHIPS.shuttle.stats.length,
			mates.map(() => SHIPS.fighter.stats.length)
		);
		let worst = 0;
		const [warmUp, end] = [20 * 30, 60 * 30];
		for (let i = 0; i < end; i++) {
			// Comes about halfway through the warm-up, so they have to swing around with the leader.
			if (i === warmUp / 2) Object.assign(leader, { angle: Math.PI / 2, vx: 60, vy: 0 });
			leader.x += leader.vx / 30;
			leader.y += leader.vy / 30;
			combat.follow(mates, { ship: leader, target: null }, 'space');
			combat.step(1 / 30, flown(combat), null, [], rocks, renderer);
			if (i < warmUp) continue;
			mates.forEach((mate, n) => {
				const { x, y } = combat.fighters.get(escortShipId(mate)).flown;
				const { right, behind } = spots[n];
				worst = Math.max(worst, Math.hypot(x - leader.x + behind, y - leader.y - right));
			});
		}
		return worst;
	};

	test('are kept by strict escorts and not by loose ones, also after a turn', () => {
		for (const { id } of FORMATIONS.filter(({ id }) => id !== 'none')) {
			const strict = flight(id, 1);
			assert.ok(strict < 40, `${id}: ${strict}`);
			const loose = flight(id, 0.4);
			assert.ok(loose > strict && loose > 40, `${id}: ${loose}`);
		}
	});

	test('faster escorts follow a leader through a long turn without swinging back and forth', () => {
		const combat = new NpcCombat();
		const { acceleration, maxSpeed } = SHIPS.shuttle.stats;
		const leader = ship({ shipClass: 'shuttle' });
		const mates = ['a', 'b', 'c'].map((id) => ({ id, shipClass: 'fighter', name: 'M' }));
		const escorts = () => mates.map((mate) => combat.fighters.get(escortShipId(mate)).flown);
		let swung = 0;
		for (let i = 0; i < 12 * 30; i++) {
			if (i > 90) leader.angle += 0.5 / 30;
			leader.thrust = i > 30;
			fly(leader, acceleration, maxSpeed, 1 / 30);
			combat.follow(mates, { ship: leader, target: null }, 'space');
			const before = escorts().map(({ angle }) => angle);
			combat.step(1 / 30, flown(combat), null, [], rocks, renderer);
			escorts().forEach(({ angle }, n) => (swung += Math.abs(angle - before[n])));
		}
		const each = swung / mates.length;
		assert.ok(each < leader.angle * 1.5, `${each} for a turn of ${leader.angle}`);
	});

	test('without one, escorts stay near the leader and never touch, closer the stricter', () => {
		const { stats } = SHIPS.shuttle;
		const { length } = SHIPS.fighter.stats;
		const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
		const roam = (discipline) => {
			const combat = new NpcCombat();
			Object.assign(combat, { formation: 'none', discipline });
			const leader = ship({ shipClass: 'shuttle', y: 3000, vy: -60 });
			const mates = ['a', 'b', 'c', 'd'].map((id) => ({ id, shipClass: 'fighter', name: 'M' }));
			const [warmUp, end] = [10 * 30, 40 * 30];
			let furthest = 0;
			for (let i = 0; i < end; i++) {
				leader.thrust = i < 15;
				if (i === 15 * 30) leader.angle = 2;
				fly(leader, stats.acceleration, stats.maxSpeed, 1 / 30);
				combat.follow(mates, { ship: leader, target: null }, 'space');
				combat.step(1 / 30, flown(combat), null, [], rocks, renderer);
				if (i < warmUp) continue;
				const at = mates.map((mate) => combat.fighters.get(escortShipId(mate)).flown);
				furthest += Math.max(...at.map((one) => far(one, leader))) / (end - warmUp);
				const touch = (one, n) => at.slice(0, n).some((other) => far(one, other) < length);
				assert.ok(!at.some(touch), String(discipline));
			}
			assert.ok(furthest < combat.roam + length, `${discipline}: ${furthest}`);
			return combat.roam;
		};
		assert.ok(roam(1) < roam(0.85) && roam(0.85) < roam(0.4));
	});

	test('turn with a leader that stands still: strict at once, steady after a while, loose never', () => {
		const lead = SHIPS.shuttle.stats.length;
		const mates = ['a', 'b'].map((id) => ({ id, shipClass: 'fighter', name: 'M' }));
		const [{ right: side }] = layOut('line', lead, [SHIPS.fighter.stats.length]);
		/** How far the first escort is from the leader's left at some moments, and how close it came. */
		const turned = (discipline) => {
			const combat = new NpcCombat();
			Object.assign(combat, { formation: 'line', discipline });
			const leader = ship({ shipClass: 'shuttle' });
			const off = [];
			let closest = Infinity;
			for (let i = 0; i <= 25 * 30; i++) {
				if (i >= 30 && i < 60) leader.angle += Math.PI / 2 / 30;
				combat.follow(mates, { ship: leader, target: null }, 'space');
				combat.step(1 / 30, flown(combat), null, [], rocks, renderer);
				const { x, y } = combat.fighters.get(escortShipId(mates[0])).flown;
				closest = Math.min(closest, Math.hypot(x, y));
				if (i === 4 * 30 || i === 25 * 30) off.push(Math.hypot(x, y - side));
			}
			return { off, closest, heading: combat.heading };
		};
		const strict = turned(1);
		assert.ok(
			strict.off.every((far) => far < 25),
			String(strict.off)
		);
		assert.ok(strict.closest > Math.abs(side) / 2, String(strict.closest));
		const steady = turned(0.85);
		assert.ok(steady.off[0] > strict.off[0] && steady.off[1] < 60, String(steady.off));
		assert.ok(Math.abs(steady.heading - Math.PI / 2) < 0.05);
		assert.equal(turned(0.4).heading, 0);
	});
});
