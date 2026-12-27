import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data, page, ship } from './game.mjs';

const { NpcCombat } = await page('npcCombat.ts');
const { Magazine } = await page('npcWeapons.ts');
const { Shots } = await page('shots.ts');
const { SHIPS } = await data('ships');
const { WEAPONS } = await data('weapons');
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
