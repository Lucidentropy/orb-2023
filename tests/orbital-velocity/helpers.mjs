import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data, page, ship } from './game.mjs';

const { AID, GUARDIAN, GUARDIANS, LOST, willingness } = await data('helpers');
const { SHIPS } = await data('ships');
const { Helpers } = await page('helpers.ts');
const { NpcCombat } = await page('npcCombat.ts');

const fine = {
	free: true,
	cloaked: false,
	foes: [],
	attacked: false,
	shield: 1,
	hull: 1,
	dry: false,
	adrift: false,
	standing: {},
	around: [],
	distance: null,
	talking: false
};
const near = (id, behaviorClass, faction = 'white', distance = 900) => ({
	id,
	behaviorClass,
	faction,
	distance
});
const luck = (t, value) => t.mock.method(Math, 'random', () => value);
function wait(helpers, seconds, plight) {
	for (let i = 0; i < seconds * 10; i++) {
		const cue = helpers.step(0.1, { ...fine, ...plight });
		if (cue) return cue;
	}
	return null;
}

describe('who helps', () => {
	const chance = (behaviorClass, how, standing = {}, faction = 'white') =>
		willingness({ behaviorClass, faction }, how, standing);
	test('only ships that would, and whose faction likes the pilot', () => {
		assert.equal(chance('patrol', 'defend'), AID.chance);
		assert.ok(chance('patrol', 'defend', { white: 20 }) > AID.chance);
		assert.equal(chance('patrol', 'defend', { white: 90 }), 1);
		assert.equal(chance('patrol', 'defend', { white: -1 }), 0);
		assert.equal(chance('merchant', 'defend'), 0);
		assert.equal(chance('merchant', 'supply'), AID.chance);
		assert.equal(chance('smuggler', 'supply'), 0);
		assert.equal(chance('raider', 'defend', {}, 'pirates'), 0);
		assert.ok(chance('raider', 'defend', { pirates: 20 }, 'pirates') > 0);
	});
	test('warships join once the shield is down, but not against their own', (t) => {
		luck(t, 0.5);
		const around = [near('a', 'patrol'), near('b', 'patrol', 'gold'), near('c', 'merchant')];
		const helpers = new Helpers();
		const plight = { foes: ['gold'], around };
		assert.equal(wait(helpers, 5, plight), null);
		assert.deepEqual(wait(helpers, 5, { ...plight, shield: 0 }), { do: 'defend', ids: ['a'] });
		assert.equal(wait(helpers, 60, { ...plight, shield: 0 }), null);
	});
	test('each ship makes up its mind once a fight', (t) => {
		let roll = 0.99;
		t.mock.method(Math, 'random', () => roll);
		const helpers = new Helpers();
		const plight = { foes: ['pirates'], shield: 0, around: [near('a', 'patrol')] };
		assert.equal(wait(helpers, 1, plight), null);
		roll = 0;
		assert.equal(wait(helpers, 60, plight), null);
	});
});

describe('bringing supplies', () => {
	const around = [near('far', 'merchant', 'white', 2000), near('close', 'hauler')];
	test('the closest ship comes over, helps, and goes', (t) => {
		luck(t, 0.1);
		const helpers = new Helpers();
		assert.deepEqual(wait(helpers, 1, { dry: true, around }), {
			do: 'supply',
			id: 'close',
			what: 'fuel'
		});
		assert.equal(wait(helpers, 10, { dry: true, around, distance: 900 }), null);
		assert.deepEqual(wait(helpers, 1, { dry: true, around, distance: 200 }), {
			do: 'give',
			id: 'close'
		});
		assert.deepEqual(wait(helpers, 10, { around, distance: 200 }), {
			do: 'leave',
			id: 'close',
			why: 'done'
		});
		assert.equal(wait(helpers, AID.again - 20, { dry: true, around }), null);
	});
	test('turns back if the pilot is fine again, can’t be caught or gets into a fight', (t) => {
		luck(t, 0.1);
		const how = (plight) => {
			const helpers = new Helpers();
			assert.equal(wait(helpers, 1, { shield: 0, around }).what, 'shield');
			return wait(helpers, AID.tries + 1, { shield: 0, distance: 900, ...plight }).why;
		};
		assert.equal(how({ shield: 1 }), 'sorted');
		assert.equal(how({}), 'away');
		assert.equal(how({ foes: ['pirates'] }), 'fight');
		assert.equal(how({ cloaked: true }), 'hidden');
	});
	test('leaves cloaked pilots alone, and their shield while it comes back', (t) => {
		luck(t, 0.1);
		const helpers = new Helpers();
		const low = { shield: 0, around };
		assert.equal(wait(helpers, 60, { ...low, dry: true, adrift: true, cloaked: true }), null);
		assert.equal(wait(helpers, 10, low), null);
		assert.equal(wait(helpers, 1, { around }), null);
		assert.equal(wait(helpers, 1, low).what, 'shield');
	});
	test('still comes after a cloak for fuel, or a shield lost in a fight', (t) => {
		luck(t, 0.1);
		const low = { shield: 0, around };
		const dry = new Helpers();
		wait(dry, 1, { cloaked: true });
		assert.equal(wait(dry, 1, { ...low, dry: true }).what, 'fuel');
		const beaten = new Helpers();
		wait(beaten, 1, { cloaked: true });
		wait(beaten, 1, { shield: 0, foes: ['pirates'] });
		assert.equal(wait(beaten, 1, low).what, 'shield');
	});
});

describe('patrols for the lost', () => {
	test('one comes to a pilot far from everything, asks, and waits for an answer', () => {
		const helpers = new Helpers();
		assert.equal(wait(helpers, LOST.after - 1, { adrift: true }), null);
		wait(helpers, 1, {});
		assert.equal(wait(helpers, LOST.after - 1, { adrift: true }), null);
		assert.deepEqual(wait(helpers, 5, { adrift: true }), { do: 'patrol' });
		helpers.comes('boat', 'patrol');
		assert.deepEqual(wait(helpers, 5, { distance: 300 }), { do: 'call', id: 'boat' });
		helpers.answered();
		assert.equal(wait(helpers, 100, { distance: 300, talking: true }), null);
		assert.equal(wait(helpers, 1, { distance: 300 }).why, 'done');
		assert.equal(wait(helpers, LOST.again - 200, { adrift: true }), null);
	});
	test('it fights beside the pilot if someone attacks them', () => {
		const helpers = new Helpers();
		helpers.summon('patrol');
		assert.deepEqual(wait(helpers, 1), { do: 'patrol' });
		helpers.comes('boat', 'patrol');
		assert.deepEqual(wait(helpers, 1, { distance: 900, foes: ['pirates'] }), {
			do: 'defend',
			ids: ['boat']
		});
	});
});

describe('guardians', () => {
	const attacked = { foes: ['pirates'], attacked: true };
	test('come in about 1 of 20 attacks', () => {
		let came = 0;
		for (let i = 0; i < 6000; i++) if (wait(new Helpers(), 9, attacked)) came++;
		assert.ok(Math.abs(came / 6000 - GUARDIAN.chance) < 0.015, `${came}`);
	});
	test('never for a pilot who started it, nor twice in a row', (t) => {
		luck(t, 0);
		const helpers = new Helpers();
		assert.equal(wait(helpers, 60, { foes: ['white'] }), null);
		assert.equal(wait(helpers, 60, { ...attacked }), null);
		wait(helpers, GUARDIAN.over + 1, {});
		assert.equal(wait(helpers, 10, attacked).do, 'guardian');
		wait(helpers, GUARDIAN.over + 1, {});
		assert.equal(wait(helpers, 60, attacked), null);
	});
	test('are a few captains with something to say', () => {
		assert.ok(GUARDIANS.length >= 3);
		for (const { rarity, opener } of GUARDIANS) assert.ok(rarity === 'never' && opener);
	});
});

describe('helpers in a fight', () => {
	const renderer = { covers: () => false, muzzle: () => [0, 0] };
	const rocks = { strike: () => null, hit: () => null, within: () => [] };
	const me = ship({ shipClass: 'shuttle' });
	const foe = {
		...me,
		id: 'one',
		name: 'One',
		size: SHIPS.shuttle.stats.length,
		shield: 0,
		shielded: false,
		covers: () => false
	};
	const flown = (combat) =>
		combat.locals().flatMap(([id]) => {
			const state = combat.fighters.get(id).flown;
			return state ? [[id, state]] : [];
		});
	const run = (combat, seconds, seen = []) => {
		for (let i = 0; i < seconds * 30; i++) {
			combat.place(seen);
			const ships = [...flown(combat), ...seen.filter(([id]) => !combat.fighters.get(id)?.flown)];
			combat.step(1 / 30, ships, foe, [], rocks, renderer);
		}
	};
	const pirate = {
		id: 'test',
		callsign: 'Test',
		leader: { ship: 'fighter', name: 'Leader' },
		wings: []
	};

	test('a guardian goes for whoever is after the pilot, says goodbye and leaves', () => {
		const combat = new NpcCombat();
		combat.isTraffic = (id) => id === 'trader-1';
		const [[enemy]] = combat.hunt(pirate, me, 900);
		assert.deepEqual(combat.attackers(), [{ faction: 'pirates', provoked: false }]);
		const captain = GUARDIANS[0];
		const id = combat.visit({ ...captain, behaviorClass: 'guardian' }, me, 900);
		combat.defend(id, me);
		run(combat, 1);
		assert.equal(combat.fighters.get(id).shipClass, captain.ship);
		const guard = combat.fighters.get(id);
		assert.equal(guard.target, enemy);
		assert.ok(combat.isEscort(id) && !combat.isHostile(id));
		combat.remove([enemy]);
		combat.drain();
		run(combat, 20);
		assert.ok(!guard.flown && guard.mood === 'gone');
		const said = combat.drain().filter(({ kind }) => kind === 'said');
		assert.deepEqual(
			said.map(({ text }) => text),
			[captain.farewell.replace('{player}', 'One')]
		);
	});
	test('a patrol from the traffic helps and then goes back to its route', () => {
		const combat = new NpcCombat();
		combat.isTraffic = (id) => id === 'trader-1';
		combat.who = () => ({ name: 'Patrol', faction: 'white', behaviorClass: 'patrol' });
		const route = ship({ shipClass: 'corvette', x: 700, y: 0 });
		assert.ok(combat.isFree('trader-1'));
		const [[enemy]] = combat.hunt(pirate, me, 600);
		combat.place([['trader-1', route]]);
		combat.defend('trader-1', route);
		const patrol = combat.fighters.get('trader-1');
		assert.ok(!combat.isFree('trader-1') && patrol.friendly);
		assert.equal(combat.report().ships.find(({ id }) => id === 'trader-1').own, undefined);
		combat.remove([enemy]);
		run(combat, 40, [['trader-1', route]]);
		assert.deepEqual([patrol.mood, patrol.friendly, patrol.flown], ['calm', false, null]);
		assert.ok(combat.isFree('trader-1'));
	});
	test('a trader flies up to the pilot and then goes back to its route', () => {
		const combat = new NpcCombat();
		combat.isTraffic = (id) => id === 'trader-1';
		combat.who = () => ({ name: 'Trader', faction: 'gold', behaviorClass: 'hauler' });
		const seen = [['trader-1', ship({ shipClass: 'heavy-freighter', x: 2000, y: 0 })]];
		combat.place(seen);
		combat.approach(...seen[0]);
		const trader = combat.fighters.get('trader-1');
		run(combat, AID.tries - 5, seen);
		assert.ok(Math.hypot(trader.flown.x, trader.flown.y) < AID.beside, `${trader.flown.x}`);
		combat.dismiss('trader-1');
		run(combat, 60, seen);
		assert.deepEqual([trader.mood, trader.flown], ['calm', null]);
	});
});
