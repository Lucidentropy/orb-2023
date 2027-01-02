import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { close, data, logic, page, ship } from './game.mjs';

const {
	batteriesOf,
	bears,
	BROADSIDE,
	coneOf,
	inCone,
	leadSpot,
	MOST_PLOTS,
	Plotting,
	secondsTo,
	secondsToFire,
	volleyOf
} = await logic('fleetCommand');
const { commandKitOf } = await data('commandKits');
const { NpcCaptain } = await page('npcCaptain.ts');
const { armamentOf, NpcPilot } = await page('npcPilot.ts');
const { placeReadouts } = await page('gridReadouts.ts');
const { readFight } = await logic('sharedFights');
const { takeHit, wholeParts } = await logic('combat');
const { CommandGrid } = await page('commandGrid.svelte.ts');
const { NpcCombat } = await page('npcCombat.ts');
const { Shots } = await page('shots.ts');
const { OtherShots } = await page('otherShots.ts');
const { Zoom } = await page('zoom.ts');
const { incomingFrom, threatens } = await page('incomingShells.ts');
const { weaponsOn } = await data('outfits');
const { NEW_PILOT, newShip, readPilot } = await data('pilotSave');
const { SHIPS } = await data('ships');
const { WEAPONS } = await data('weapons');

const DT = 1 / 30;
const rocks = { strike: () => null, hit: () => null, within: () => [], nearest: () => null };
const renderer = { covers: (_, x, y) => Math.hypot(x, y) < 40, muzzle: () => [0, 0] };
const weapons = weaponsOn(newShip('breakwater'));
const { length } = SHIPS.breakwater.stats;
const batteriesFor = (me, ready = () => 1, loaded = () => true) =>
	batteriesOf(me, length, weapons, ready, loaded);
const carrier = (changes = {}) => ship({ shipClass: 'breakwater', ...changes });
const held = { guns: false, secondaries: () => false, allows: () => true, loaded: () => true };

const seenShip = (id, x, y, more = {}) => ({
	id,
	x,
	y,
	vx: 0,
	vy: 0,
	size: 100,
	shipClass: 'corvette',
	hostile: true,
	shielded: false,
	lit: true,
	...more
});

/** Fires whatever `shots` has to, until `seconds` are up, and returns the hits. */
function fight(shots, me, seconds) {
	const hits = [];
	for (let i = 0; i < seconds / DT; i++) {
		shots.fire(me, weapons, held, DT, rocks, () => [0, 0]);
		hits.push(...shots.step(DT, rocks));
	}
	return hits;
}

describe('Command grid', () => {
	test('only the Breakwater has one', () => {
		assert.ok(commandKitOf('breakwater'));
		for (const id of ['shuttle', 'miner', 'cruiser', 'dreadnought'])
			assert.equal(commandKitOf(id), undefined);
	});
	test('a battery bears to its own side, as far as it reaches, and turns with the ship', () => {
		const all = batteriesFor(carrier());
		assert.equal(all.length, 4);
		const on = (spot, me = carrier()) => batteriesFor(me).filter((one) => bears(one, spot)).length;
		assert.equal(on({ x: 3000, y: 0 }), 2);
		assert.equal(on({ x: -3000, y: 0 }), 2);
		assert.equal(on({ x: 0, y: -3000 }), 0);
		assert.equal(on({ x: 9000, y: 0 }), 0);
		assert.equal(on({ x: 100, y: 0 }), 0);
		assert.equal(on({ x: 0, y: -3000 }, carrier({ angle: Math.PI / 2 })), 2);
		assert.equal(on({ x: 3000, y: 0 }, carrier({ angle: Math.PI / 2 })), 0);
	});
	test('spots wait for a battery that bears, oldest first, and the oldest goes when there are too many', () => {
		const plotting = new Plotting();
		const all = batteriesFor(carrier());
		assert.equal(plotting.add({ x: 0, y: -3000 }, all), false);
		for (let i = 0; i <= MOST_PLOTS; i++) assert.ok(plotting.add({ x: 2000 + i, y: 0 }, all));
		assert.equal(plotting.plots.length, MOST_PLOTS);
		assert.equal(plotting.plots[0].x, 2001);
		plotting.assign(all);
		const given = plotting.plots.map(({ battery }) => battery);
		assert.ok(given[0] !== null && given[1] !== null && given[0] !== given[1]);
		assert.deepEqual(given.slice(2), [null, null]);
		plotting.fired(given[0]);
		plotting.assign(all);
		assert.equal(plotting.plots[1].battery, given[0]);
		plotting.assign(batteriesFor(carrier({ angle: Math.PI / 2 })));
		assert.ok(plotting.plots.every(({ battery }) => battery === null));
		assert.equal(
			plotting.add(
				{ x: 2000, y: 0 },
				batteriesFor(carrier(), undefined, () => false)
			),
			false
		);
	});
	test('the time to land counts the speed a shell takes from its ship', () => {
		const from = { x: 0, y: 0 };
		close(secondsTo(from, { x: 1400, y: 0 }, { vx: 0, vy: 0 }, 1400), 1);
		close(secondsTo(from, { x: 1500, y: 0 }, { vx: 100, vy: 0 }, 1400), 1);
		close(secondsTo(from, { x: 1300, y: 0 }, { vx: -100, vy: 0 }, 1400), 1);
	});
	test('the wait for a salvo is how long its battery really takes to turn there', () => {
		const me = carrier();
		const spot = { x: 2500, y: -1700 };
		const [battery] = batteriesFor(me).filter((one) => bears(one, spot));
		const shots = new Shots();
		shots.finder = () => null;
		shots.plots[battery.index] = spot;
		let seconds = 0;
		for (; shots.plots[battery.index] && seconds < 20; seconds += DT)
			shots.fire(me, weapons, held, DT, rocks, () => [0, 0]);
		close(seconds, secondsToFire(battery, spot), 0.5);
		assert.ok(seconds > 2);
	});
	test('a spot goes to the battery that can fire at it soonest, and a busy one reloads first', () => {
		const [one, two] = batteriesFor(carrier()).filter((some) => bears(some, { x: 3000, y: 0 }));
		const plotting = new Plotting();
		const turned = [{ ...one, aim: one.middle + 0.7 }, two];
		plotting.add({ x: 3000, y: 0 }, turned);
		plotting.assign(turned);
		assert.equal(plotting.plots[0].battery, two.index);
		const next = plotting.soonest({ x: 3000, y: 0 }, [two]);
		assert.ok(next.seconds >= two.reload);
	});
	for (const [name, me] of [
		['standing still', carrier()],
		['under way', carrier({ vx: 40, vy: -110 })]
	])
		test(`a salvo lands on its spot and hits what’s there with its full damage, ${name}`, () => {
			const shots = new Shots();
			shots.owner = 'me';
			const spot = { x: 2800, y: 300 };
			const between = seenShip('between', 1500, 160, { hostile: false });
			shots.ships = [seenShip('foe', spot.x, spot.y), between];
			shots.finder = (x, y) =>
				shots.ships.find((one) => Math.hypot(one.x - x, one.y - y) < 50)?.id ?? null;
			const [{ index }] = batteriesFor(me).filter((one) => bears(one, spot));
			shots.plots[index] = spot;
			const hits = [];
			for (let i = 0; i < 8 / DT; i++) {
				shots.fire(me, weapons, held, DT, rocks, () => [0, 0]);
				me.x += me.vx * DT;
				me.y += me.vy * DT;
				hits.push(...shots.step(DT, rocks));
			}
			assert.equal(shots.plots[index] ?? null, null);
			assert.deepEqual(shots.takePlotted(), [[index, spot.x, spot.y]]);
			const struck = hits.filter(({ ship: id }) => id === 'foe');
			assert.equal(struck.length, WEAPONS.artillery.salvo.count);
			assert.ok(struck.every(({ weapon, share }) => weapon.id === 'artillery' && share > 0.5));
			assert.ok(!hits.some(({ ship: id }) => id === 'between'));
		});
	test('another player sees the salvo go to the same spot', (t) => {
		let now = 100_000;
		t.mock.method(performance, 'now', () => now);
		const spot = { x: 2800, y: 300 };
		const me = carrier();
		const [{ index }] = batteriesFor(me).filter((one) => bears(one, spot));
		const report = {
			list: 1,
			moves: [],
			shots: [],
			own: [index],
			plotted: [[index, spot.x, spot.y]],
			aim: null,
			out: false
		};
		const read = readFight(JSON.parse(JSON.stringify(report)));
		assert.deepEqual(read.plotted, report.plotted);
		const bad = { ...report, plotted: [[index, 'x', 0], [-1, 0, 0], 'no', null] };
		assert.equal(readFight(JSON.parse(JSON.stringify(bad))).plotted, undefined);
		const others = new OtherShots();
		const step = () =>
			others.step(
				DT,
				[['them', me]],
				() => [],
				() => () => null,
				rocks,
				renderer
			);
		others.fit('them', 'breakwater', newShip('breakwater'));
		others.heard('them', read);
		for (let i = 0; i < 1 / DT; i++) {
			now += DT * 1000;
			step();
		}
		const flying = others.shotsOf('them').plotted();
		assert.ok(flying.length);
		assert.deepEqual([flying[0].to.x, flying[0].to.y], [spot.x, spot.y]);
	});
	test('the other turrets fire by themselves, but never at a neutral ship', () => {
		const shots = new Shots();
		const grid = new CommandGrid({ shots });
		shots.modes = grid.modes([], weapons);
		const artillery = batteriesFor(carrier()).map(({ index }) => index);
		assert.ok(artillery.every((index) => shots.modes[index] === 'hold'));
		const off = weapons.find(({ mount }) => mount === 'turret').index;
		const own = [];
		own[off] = 'hold';
		assert.equal(grid.modes(own, weapons)[off], 'hold');
		shots.owner = 'me';
		shots.finder = () => null;
		shots.ships = [seenShip('neutral', 700, 0, { hostile: false })];
		shots.locked = 'neutral';
		fight(shots, carrier(), 2);
		assert.equal(shots.takeFired().length, 0);
		shots.ships = [seenShip('foe', 700, 0)];
		fight(shots, carrier(), 2);
		const fired = shots.takeFired();
		assert.ok(fired.length);
		assert.ok(!fired.some((index) => artillery.includes(index)));
	});
	test('the ship turns to where it was told and stops there', () => {
		const grid = new CommandGrid({ shots: new Shots() });
		grid.facing = 1;
		let angle = 0;
		for (let i = 0; i < 200; i++) angle += grid.turn(angle, 0.02);
		close(angle, 1, 0.005);
		assert.equal(grid.facing, null);
	});
	test('the view pulls back past the wheel’s limit and comes back to where it was', () => {
		const zoom = new Zoom(false);
		zoom.step(DT, length);
		const before = zoom.now;
		for (let i = 0; i < 60; i++) zoom.pullBack(0.08, DT);
		close(zoom.now, 0.08, 1e-6);
		for (let i = 0; i < 60; i++) zoom.pullBack(null, DT);
		close(zoom.now, before, 1e-6);
	});
});

describe('Broadside', () => {
	/** Fires at a ship off one side for some seconds, and returns what it takes from a shield and a hull. */
	function damage(seconds, broadside, { x = 450, hostile = true, size = 340 } = {}) {
		const shots = new Shots();
		shots.owner = 'me';
		shots.modes = new CommandGrid({ shots }).modes([], weapons);
		shots.ships = [seenShip('foe', x, 0, { size, hostile, shielded: true })];
		shots.finder = (px, py) => (Math.abs(px - x) < 50 && Math.abs(py) < size / 2 ? 'foe' : null);
		const me = carrier();
		// Turrets that were waiting for it have turned to it already.
		fight(shots, me, 3);
		shots.takeFired();
		if (broadside) shots.startBroadside(broadside);
		const hits = fight(shots, me, seconds);
		const sum = (kind) =>
			hits
				.filter(({ ship: id }) => id === 'foe')
				.reduce((all, { weapon, share = 1 }) => all + weapon.damage[kind] * share, 0);
		return { shield: sum('shield'), hull: sum('hull'), fired: shots.takeFired() };
	}

	test('a broadside does far more than steady fire, and a Cruiser still lives through it', () => {
		const steady = damage(BROADSIDE.lasts, null);
		const heavy = damage(BROADSIDE.lasts, 1);
		assert.ok(heavy.shield > steady.shield * 1.6, `${heavy.shield} against ${steady.shield}`);
		const { shield, health } = SHIPS.cruiser.specs;
		const through = Math.max(0, 1 - shield / heavy.shield) * heavy.hull;
		assert.ok(through < health * 0.8, `${through} of ${health}`);
	});
	test('only the turrets on its side join in, and only at hostile ships', () => {
		const right = weapons.filter((one) => volleyOf(one, 1)).map(({ index }) => index);
		const left = weapons.filter((one) => volleyOf(one, -1)).map(({ index }) => index);
		assert.ok(right.length > 10);
		assert.equal(right.length, left.length);
		assert.ok(!right.some((index) => left.includes(index)));
		const calm = damage(BROADSIDE.lasts, 1, { hostile: false });
		assert.equal(calm.shield + calm.hull, 0);
	});
	test('its turrets really bear on all of the cone', () => {
		const { most } = coneOf(weapons, 1);
		const me = carrier();
		for (const off of [-BROADSIDE.arc * 0.98, 0, BROADSIDE.arc * 0.98]) {
			const angle = Math.PI / 2 + off;
			const at = { x: Math.sin(angle) * most * 0.8, y: -Math.cos(angle) * most * 0.8 };
			assert.ok(inCone(me, 1, most, at));
			assert.ok(!inCone(me, -1, most, at));
			const shots = new Shots();
			Object.assign(shots, { ships: [seenShip('foe', at.x, at.y)], finder: () => null });
			shots.modes = weapons.map(() => 'hold');
			for (const one of weapons) if (volleyOf(one, 1)) shots.modes[one.index] = 'manual';
			fight(shots, me, 1);
			shots.startBroadside(1);
			fight(shots, me, BROADSIDE.lasts + 1);
			const fired = new Set(shots.takeFired()).size;
			const all = weapons.filter((one) => volleyOf(one, 1)).length;
			assert.ok(fired >= all * 0.6, `${fired} of ${all} at ${off}`);
		}
	});
	test('others are told which side it went off', () => {
		const report = { list: 1, moves: [], shots: [], own: [], aim: null, out: false };
		const sent = { ...report, broadside: -1, broadsides: [[2, 1]], plots: [[2, 51, 10, 20]] };
		const read = readFight(JSON.parse(JSON.stringify(sent)));
		assert.equal(read.broadside, -1);
		assert.deepEqual(read.broadsides, [[2, 1]]);
		assert.deepEqual(read.plots, [[2, 51, 10, 20]]);
		const bad = readFight({
			...report,
			broadside: 5,
			broadsides: [[1, 0]],
			plots: [[1, 'x', 0, 0]]
		});
		assert.equal(bad.broadside ?? bad.broadsides ?? bad.plots, undefined);
	});
});

describe('A captain nobody is playing', () => {
	const loaded = () => true;
	const foe = (x, y, more = {}) => ({ ...seenShip('foe', x, y, more), covers: () => false });
	const step = (captain, shots, enemies, others = [], shield = 1) =>
		captain.step(DT, carrier(), weapons, shots, loaded, enemies, others, shield);

	test('plots artillery ahead of a moving ship, so turning away dodges it', () => {
		const shots = new Shots();
		const target = foe(2800, 0, { vy: -150 });
		step(new NpcCaptain(), shots, [target]);
		const plotted = shots.plots.filter(Boolean);
		assert.equal(plotted.length, 1);
		const used = shots.plots.findIndex(Boolean);
		const battery = { ...batteriesFor(carrier()).find(({ index }) => index === used), aim: 0 };
		const exact = leadSpot(battery, target, carrier());
		assert.ok(exact.y < -250, `${exact.y}`);
		assert.ok(Math.hypot(plotted[0].x - exact.x, plotted[0].y - exact.y) < 250);
	});
	test('holds its artillery when someone it isn’t fighting is at the spot', () => {
		const shots = new Shots();
		step(new NpcCaptain(), shots, [foe(2800, 0)], [seenShip('trader', 2800, 60, { size: 600 })]);
		assert.equal(shots.plots.filter(Boolean).length, 0);
	});
	test('fires a broadside at a large ship or several, then waits as long as a player', () => {
		const goes = (enemies, seconds = DT) => {
			const [captain, shots] = [new NpcCaptain(), new Shots()];
			let count = 0;
			for (let i = 0; i < seconds / DT; i++) {
				step(captain, shots, enemies);
				if (shots.takeBroadside()) count++;
			}
			return count;
		};
		assert.equal(goes([foe(400, 0, { size: 60 })]), 0);
		assert.equal(goes([foe(400, 0, { size: 340 })]), 1);
		assert.equal(goes([0, 50, 100].map((y) => foe(400, y, { size: 60 }))), 1);
		assert.equal(goes([foe(0, -450, { size: 340 })]), 0);
		assert.equal(goes([foe(400, 0, { size: 340 })], BROADSIDE.recharge + 1), 2);
	});
	test('spends most of its way to a target with a side to it, and other ships don’t', () => {
		const sideOn = (shipClass) => {
			const pilot = new NpcPilot(shipClass, 'circle', armamentOf(weaponsOn(newShip(shipClass))));
			const flown = ship({ shipClass });
			const target = { x: 0, y: -4500, vx: 0, vy: 0, size: 340 };
			let [side, steps] = [0, 0];
			for (; steps < 40 / DT; steps++) {
				pilot.fight(flown, target, DT, steps * DT);
				pilot.move(flown, DT);
				const aim = Math.atan2(target.x - flown.x, flown.y - target.y);
				if (Math.abs(Math.sin(aim - flown.angle)) > 0.75) side++;
			}
			return side / steps;
		};
		assert.ok(sideOn('breakwater') > 0.5, `${sideOn('breakwater')}`);
		assert.ok(sideOn('dreadnought') < 0.5, `${sideOn('dreadnought')}`);
	});
	test('stands still to fire its artillery, then closes in for a while', () => {
		const [captain, shots] = [new NpcCaptain(), new Shots()];
		const stood = [];
		for (let i = 0; i < 45 / DT; i++) {
			step(captain, shots, [foe(4000, 0)]);
			stood.push(captain.stands);
		}
		const share = stood.filter(Boolean).length / stood.length;
		assert.ok(share > 0.5 && share < 0.6, `${share}`);
		const pilot = new NpcPilot('breakwater', 'circle', armamentOf(weapons));
		pilot.stands = true;
		const flown = carrier({ vx: 0, vy: -125 });
		for (let i = 0; i < 20 / DT; i++) {
			pilot.fight(flown, { x: 0, y: -4000, vx: 0, vy: 0, size: 340 }, DT, i * DT);
			pilot.move(flown, DT);
		}
		assert.ok(Math.hypot(flown.vx, flown.vy) < 1);
		assert.ok(Math.abs(Math.sin(flown.angle)) > 0.95);
	});
	test('has to get two salvos onto a Cruiser to bring it down, and one onto a Corvette', () => {
		const salvos = (id) => {
			const { shield, health } = SHIPS[id].specs;
			const target = {
				shield,
				health,
				hull: health,
				stalled: 0,
				breach: 0,
				parts: wholeParts(),
				ailments: {},
				burning: { left: 0, rate: 0 },
				heat: { level: 0, resist: 0, capacity: 1000 },
				mass: 1000
			};
			let shells = 0;
			while (target.health > 0) (shells++, takeHit(target, WEAPONS.artillery));
			return shells / WEAPONS.artillery.salvo.count;
		};
		assert.ok(salvos('cruiser') > 1 && salvos('cruiser') <= 2);
		assert.ok(salvos('corvette') <= 1);
		assert.ok(salvos('breakwater') > 4);
	});
	test('a salvo on its way shows as one circle around where it comes down, until it has', () => {
		const me = carrier();
		const shots = new Shots();
		const [{ index }] = batteriesFor(me).filter(({ middle }) => middle > 0);
		shots.plots[index] = { x: 3000, y: 0 };
		let [seen, hits] = [0, []];
		for (let i = 0; i < 12 / DT && !hits.length; i++) {
			shots.fire(me, weapons, held, DT, rocks, () => [0, 0]);
			const landings = shots.landings();
			const circles = incomingFrom(landings);
			if (landings.length === WEAPONS.artillery.salvo.count) {
				seen++;
				assert.equal(circles.length, 1);
				const [{ x, y, radius }] = circles;
				assert.ok(Math.hypot(x - 3000, y) < 100);
				for (const one of landings)
					assert.ok(Math.hypot(one.x - x, one.y - y) + WEAPONS.artillery.blast <= radius + 0.01);
			}
			hits = shots.step(DT, rocks);
		}
		assert.ok(seen);
		fight(shots, me, 1);
		assert.deepEqual(shots.landings(), []);
		const shell = { x: 0, y: 0, blast: 120, left: 2, flight: 3 };
		assert.equal(incomingFrom([shell, { ...shell, x: 400 }]).length, 2);
		assert.equal(incomingFrom([shell, { ...shell, left: 0.5 }]).length, 2);
		const [circle] = incomingFrom([shell]);
		assert.ok(threatens(circle, { x: 0, y: 600, vx: 0, vy: -300 }, 50));
		assert.ok(!threatens(circle, { x: 0, y: 600, vx: 0, vy: 300 }, 50));
	});
	test('a player watching someone else’s fight sees the same circles', (t) => {
		let now = 1000;
		t.mock.method(performance, 'now', () => now);
		t.mock.method(Math, 'random', () => 0.5);
		const [host, watcher] = ['ann', 'bob'].map((id) => Object.assign(new NpcCombat(), { me: id }));
		const foeOf = (id, x, y) => ({
			...ship({ shipClass: 'cruiser', x, y }),
			id,
			name: id,
			size: 340,
			shield: 1,
			shielded: true,
			covers: () => false
		});
		const [ann, bob] = [foeOf('ann', 0, 0), foeOf('bob', -900, 900)];
		const at = carrier({ x: 0, y: -4000 });
		host.provoke('raider', at, [['raider', at]]);
		watcher.players = new Map([['ann', ann]]);
		let [list, told, seen] = [0, null, null];
		for (let i = 0; i < 40 / DT && !seen; i++) {
			now += DT * 1000;
			const here = [...host.fighters].map(([id, { flown }]) => [id, flown ?? at]);
			host.step(DT, here, ann, [], rocks, renderer);
			const report = host.report();
			const key = JSON.stringify(report.ships);
			if (key !== told) watcher.watch('ann', ++list, report.ships);
			told = key;
			const shown = watcher.heard('ann', { list, own: [], aim: null, ...report });
			watcher.step(
				DT,
				shown.map(({ id, ...state }) => [id, state]),
				bob,
				[],
				rocks,
				renderer
			);
			const [circle] = incomingFrom(watcher.landings());
			if (circle?.share > 0.5) seen = circle;
		}
		assert.ok(seen);
		assert.ok(Math.hypot(seen.x - ann.x, seen.y - ann.y) < 400);
	});
	test('only artillery fired at a player warns, not that of friends or of others’ feuds', () => {
		const combat = new NpcCombat();
		const shell = { x: 0, y: 0, blast: 120, left: 2, flight: 3 };
		const warned = (changes) => {
			combat.fighters.set('one', {
				shots: { landings: () => [shell] },
				friendly: false,
				spares: false,
				remote: null,
				foes: new Set(),
				...changes
			});
			return combat.landings().length;
		};
		combat.players = new Map([['bob', {}]]);
		assert.equal(warned({}), 1);
		assert.equal(warned({ friendly: true }), 0);
		assert.equal(warned({ spares: true }), 0);
		assert.equal(warned({ spares: true, foes: new Set(['bob']), remote: { by: 'bob' } }), 1);
		assert.equal(warned({ foes: new Set(['bob']), remote: { by: 'bob', friend: true } }), 0);
	});
	test('keeps its craft close while it’s hurt or has someone close by', () => {
		const captain = new NpcCaptain();
		step(captain, new Shots(), [foe(3000, 0)]);
		assert.equal(captain.guarded, false);
		step(captain, new Shots(), [foe(3000, 0)], [], 0.2);
		assert.equal(captain.guarded, true);
	});
});

describe('Ships saved with fixed guns', () => {
	const SECONDARIES = {
		breakwater: 4,
		crucible: 0,
		anvil: 0,
		dreadnought: 0,
		spearhead: 0
	};
	for (const [id, lost] of Object.entries(SECONDARIES))
		test(`${SHIPS[id].name}: the guns go into storage, and everything else stays where it was`, () => {
			const now = newShip(id);
			const launcher = newShip('dreadnought').mounts.at(-1);
			const old = {
				...now,
				mounts: [
					'heavy-laser',
					'heavy-laser',
					...now.mounts.slice(2),
					...Array(lost).fill(launcher)
				]
			};
			assert.ok(launcher);
			const { save, removed } = readPilot({ ...NEW_PILOT, ship: old, hangar: [] });
			assert.deepEqual(save.ship.mounts.slice(2), now.mounts.slice(2));
			assert.deepEqual(save.ship.mounts.slice(0, 2), [null, null]);
			assert.deepEqual(
				removed.map((spare) => spare.id).sort(),
				['heavy-laser', 'heavy-laser', ...Array(lost).fill(launcher)].sort()
			);
			const kept = JSON.stringify(save.storage).split('"heavy-laser"').length - 1;
			assert.equal(kept, 2);
		});
});

describe('Readouts on the grid', () => {
	test('say the most about the target and hostile ships, and never overlap', () => {
		const info = { name: 'Some Captain', kind: 'Corvette', shield: 1, hull: 1, doing: 'Running' };
		const ships = Array.from({ length: 60 }, (_, i) => ({
			...seenShip(`s${i}`, 200 + (i % 10) * 70, 150 + Math.floor(i / 10) * 60),
			angle: 0,
			side: i % 3 ? 'other' : 'hostile',
			distance: i,
			info
		}));
		const all = placeReadouts(
			ships,
			{ target: 's40', under: null },
			{ width: 1200, height: 800 },
			({ x, y }) => [x, y],
			(text) => text.length * 7
		);
		assert.ok(all.length > 5);
		assert.equal(all[0].ship.id, 's40');
		assert.equal(all[0].level, 'full');
		for (const [i, one] of all.entries())
			for (const other of all.slice(i + 1))
				assert.ok(
					one.x + one.width <= other.x ||
						other.x + other.width <= one.x ||
						one.y + one.height <= other.y ||
						other.y + other.height <= one.y
				);
	});
});

describe('Orders from the command grid', () => {
	const flown = (combat) =>
		combat
			.locals()
			.map(([id]) => [id, combat.fighters.get(id).flown])
			.filter(([, state]) => state);
	const mates = [0, 1].map((i) => ({
		id: `mate${i}`,
		name: `Mate ${i}`,
		shipClass: 'corvette',
		faction: null
	}));
	function scene() {
		const combat = new NpcCombat();
		const me = carrier();
		const foe = {
			...me,
			id: 'me',
			name: 'Me',
			size: length,
			shield: 1,
			shielded: true,
			covers: () => false
		};
		const run = (seconds, each) => {
			for (let i = 0; i < seconds / DT; i++) {
				combat.carry({ id: 'me', ship: me, name: 'Me', target: null });
				combat.follow(mates, { ship: me, target: null }, 'space');
				combat.step(DT, flown(combat), foe, [], rocks, renderer);
				each?.();
			}
		};
		run(1);
		return { combat, run, me };
	}
	const craftOf = (combat, guard) =>
		[...combat.fighters.values()].filter((one) => one.carrier === 'me' && one.guard === guard);

	test('drones launch and wait around the spot they’re told to guard, and the guards stay', () => {
		const { combat, run, me } = scene();
		const spot = { x: 2500, y: 500 };
		assert.ok(combat.sendCraft(spot));
		run(40);
		const sent = craftOf(combat, false);
		assert.ok(sent.length);
		for (const { flown } of sent)
			assert.ok(Math.hypot(flown.x - spot.x, flown.y - spot.y) < 900, `${flown.x}, ${flown.y}`);
		for (const { flown } of craftOf(combat, true))
			assert.ok(Math.hypot(flown.x - me.x, flown.y - me.y) < 1500);
		assert.deepEqual(combat.tasks().craft, spot);
		combat.recall();
		assert.equal(combat.tasks().craft, null);
	});
	test('escorts guard a spot until they get another order', () => {
		const { combat, run } = scene();
		const spot = { x: -2000, y: -1500 };
		assert.ok(combat.guardSpot(spot));
		run(45);
		const at = [...combat.fighters.values()].filter(({ wingmate }) => wingmate);
		assert.equal(at.length, 2);
		for (const { flown } of at)
			assert.ok(Math.hypot(flown.x - spot.x, flown.y - spot.y) < 700, `${flown.x}, ${flown.y}`);
		assert.deepEqual(combat.tasks().escorts, spot);
		combat.order = 'form';
		assert.equal(combat.tasks().escorts, null);
	});
});
