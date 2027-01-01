import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { close, data, logic, page, server, ship, storage } from './game.mjs';

const { craftReported, withCraftLost } = await data('craftLost');
const { NEW_PILOT, newShip, readPilot, readPilotSave } = await data('pilotSave');
const { factionOf } = await data('regions');
const { effectsOf } = await data('outfits');
const { hasStash, hushedCargo, SHAKEDOWN, shakedownPay } = await data('shakedown');
const { FLAGSHIP, FRESH_WINGS, HARDENED } = await data('shipCareers');
const { SHIPS } = await data('ships');
const { SYSTEMS } = await data('systems/index');
const { WEAPONS } = await data('weapons');
const { BattleHardened } = await logic('battleHardened');
const { Condition } = await page('shipCondition.ts');
const { NpcCombat, wingOf } = await page('npcCombat.ts');
const { Dealings } = await server('ovDealings');
const { orbitalVelocity } = await server('orbitalVelocity');

const renderer = { covers: () => false, muzzle: () => [0, 0] };
const rocks = { strike: () => null, hit: () => null, within: () => [] };
const ids = Array.from({ length: 3000 }, (_, i) => `trader-${i}`);

describe('Fishing rigs saved before the Puffin had its own gear', () => {
	const rig = 'fishing-rig';
	test('are gone wherever they were, and paid back once at the price they cost', () => {
		const at = { system: NEW_PILOT.system, port: NEW_PILOT.landed };
		const old = { ...newShip('shuttle'), outfits: [rig] };
		const saved = {
			...NEW_PILOT,
			credits: 1000,
			ship: old,
			hangar: [{ id: 'ship-1', ship: old, ...at }],
			spares: [{ id: rig }],
			storage: [{ ...at, spares: [{ id: rig }, { id: 'scanner' }] }],
			deals: { [rig]: [2400] }
		};
		const { save, removed, refund } = readPilot(saved);
		assert.equal(refund, 2400 + 3 * 3000);
		assert.equal(save.credits, 1000 + refund);
		assert.deepEqual(removed, []);
		assert.ok(!JSON.stringify(save).includes(rig));
		const again = readPilot(structuredClone(save));
		assert.deepEqual([again.refund, again.save.credits], [0, save.credits]);
	});
	test('on a lent ship are nobody’s to be paid for, but those on the pilot’s own ship are', () => {
		const fitted = { ...newShip('shuttle'), outfits: [rig] };
		const quest = { mission: 'one', seenAt: 1, kept: { ...NEW_PILOT, ship: fitted } };
		const { save, refund } = readPilot({ ...NEW_PILOT, ship: fitted, quest });
		assert.equal(refund, 3000);
		assert.ok(!JSON.stringify(save).includes(rig));
	});
});

describe('Shakedown', () => {
	test('about one civilian in six has contraband, and pirates and warships never pay', () => {
		const some = ids.filter((id) => hushedCargo(id, 'light-freighter', null, 'blue'));
		const share = ids.filter(hasStash).length / ids.length;
		close(share, 1 / 6, 0.03);
		assert.ok(some.length / ids.length > 0.1 && some.length / ids.length < 0.25);
		for (const id of some.slice(0, 20)) {
			assert.equal(hushedCargo(id, 'light-freighter', 'pirates', 'blue'), null);
			assert.equal(hushedCargo(id, 'corvette', 'blue', 'blue'), null);
		}
	});
	test('patrol captains have the scanner built in', () => {
		for (const { id, career } of Object.values(SHIPS))
			if (career === 'patrol-captain')
				assert.ok(effectsOf({ shipClass: id, mounts: [], outfits: [] }).scanContraband, id);
		assert.ok(!effectsOf({ shipClass: 'shuttle', mounts: [], outfits: [] }).scanContraband);
	});

	const guilty = ids.find((id) => hushedCargo(id, 'light-freighter', null, 'blue'));
	const honest = ids.find((id) => !hushedCargo(id, 'light-freighter', null, 'blue'));
	const deal = (shipClass = 'corvette', there = {}) => {
		const sent = [];
		const refused = [];
		let save = { ...NEW_PILOT, credits: 100, ship: newShip(shipClass) };
		const dealings = new Dealings({
			saveOf: () => save,
			keep: (_, next) => (save = next),
			send: (_, message) => sent.push(message),
			refuse: (_, text) => refused.push(text),
			due: () => true,
			shipBy: () =>
				there && {
					rules: 'blue',
					distance: 0,
					shipClass: 'light-freighter',
					faction: null,
					...there
				}
		});
		const ask = (target, id = 'one') => {
			dealings.handle(id, { type: 'shakedown', ship: target, shipClass: 'dreadnought' });
			return save.credits;
		};
		return { ask, sent, refused, dealings };
	};
	test('the server pays by the size of the ship it knows, once for each ship', () => {
		const { ask, sent, refused, dealings } = deal();
		const pay = shakedownPay('light-freighter');
		assert.equal(ask(guilty), 100 + pay);
		assert.deepEqual(sent, [{ type: 'bribed', ship: guilty, credits: pay }]);
		dealings.forget('one');
		assert.equal(ask(guilty), 100 + pay);
		assert.equal(ask(guilty, 'two'), 100 + pay);
		assert.equal(refused.length, 2);
	});
	test('nothing comes of it for other classes, honest ships, or ones far off or not there', () => {
		assert.equal(deal('destroyer').ask(honest), 100);
		assert.equal(deal('mortar').ask(guilty), 100);
		assert.equal(deal('corvette', null).ask(guilty), 100);
		assert.equal(deal('corvette', { faction: 'pirates' }).ask(guilty), 100);
		assert.equal(deal('corvette', { distance: SHAKEDOWN.reach + 1 }).ask(guilty), 100);
	});
	test('it takes a real ship that’s out flying in the same system', async () => {
		const pilot = { id: 'cop', name: 'Cop', connected: true, guest: false, rights: [] };
		let paid = 0;
		for (const system of SYSTEMS.filter(({ traffic }) => traffic).slice(0, 25)) {
			storage.reset();
			storage.pilots.set(pilot.id, {
				...structuredClone(NEW_PILOT),
				introduced: true,
				ship: newShip('corvette'),
				system: system.id,
				landed: null
			});
			const sent = [];
			const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
			room.join(pilot);
			await setImmediate();
			const fly = ({ x, y }) =>
				room.message(pilot, {
					type: 'ship',
					system: system.id,
					...ship({ shipClass: 'corvette', x, y })
				});
			fly({ x: 0, y: 0 });
			room.tick();
			room.connection(pilot);
			const { ships } = sent.findLast(({ type }) => type === 'ships');
			const target = ships.find(
				(one) =>
					one.id.startsWith('trader-') &&
					!one.pilot &&
					hushedCargo(one.id, one.shipClass, one.faction, factionOf(system))
			);
			if (!target) continue;
			fly(target);
			room.message(pilot, { type: 'shakedown', ship: 'trader-none', shipClass: 'light-freighter' });
			assert.ok(!sent.some(({ type }) => type === 'bribed'));
			await new Promise((done) => setTimeout(done, 850));
			room.message(pilot, { type: 'shakedown', ship: target.id, shipClass: target.shipClass });
			assert.equal(
				sent.find(({ type }) => type === 'bribed')?.credits,
				shakedownPay(target.shipClass)
			);
			paid++;
			break;
		}
		assert.equal(paid, 1);
	});
});

describe('Battle Hardened', () => {
	const fight = (hardened, seconds, hits = true) => {
		for (let i = 0; i < seconds * 10; i++) {
			if (hits) hardened.hit();
			hardened.step(0.1, true);
		}
		return hardened.bonus;
	};
	test('grows by a step at a time in combat, up to the most', () => {
		const hardened = new BattleHardened();
		assert.equal(fight(hardened, 60, false), 0);
		assert.equal(fight(hardened, HARDENED.every - 1), 0);
		close(fight(hardened, 2), HARDENED.step, 1e-9);
		close(fight(hardened, 20), HARDENED.step * 3, 1e-9);
		assert.equal(fight(hardened, 300), HARDENED.most);
	});
	test('holds for a while after the last hit, and then all of it goes', () => {
		const hardened = new BattleHardened();
		fight(hardened, 50);
		assert.ok(fight(hardened, HARDENED.rests - 1, false) > 0);
		assert.equal(fight(hardened, 2, false), 0);
		fight(hardened, 50);
		hardened.hit();
		hardened.step(0.1, false);
		assert.equal(hardened.bonus, 0);
	});
});

describe('Flagship', () => {
	const faced = (faction, stance, setup = () => {}) => {
		const combat = new NpcCombat();
		const near = ship({ shipClass: 'crucible' });
		combat.shunned = (one) => one === 'pirates';
		combat.spawn(
			{ ship: 'destroyer', faction, count: 1, stance, arrival: 'spawn', distance: 300, bearing: 0 },
			near
		);
		const [fighter] = combat.fighters.values();
		fighter.shield = 10;
		combat.captains = [{ id: 'one', x: near.x, y: near.y }];
		setup(combat, fighter);
		for (let i = 0; i < 30; i++)
			combat.step(1 / 30, [[fighter.id, fighter.flown]], null, [], rocks, renderer);
		return fighter.shield - 10;
	};
	const { shield } = SHIPS.destroyer.specs;
	const own = faced(null, 'ally', (combat) => (combat.captains = []));
	const more = shield * FLAGSHIP.shield;

	test('ships on the captain’s side get a share of their shield on top of their own', () => {
		close(faced(null, 'ally'), own + more, 0.5);
		close(faced('blue', 'idle'), own + more, 0.5);
	});
	test('a second captain adds nothing', () => {
		const two = (combat) => combat.captains.push({ id: 'two', x: 0, y: 0 });
		close(faced(null, 'ally', two), own + more, 0.5);
	});
	test('hostile ships and those out of reach get nothing', () => {
		const away = (combat) => (combat.captains = [{ id: 'one', x: FLAGSHIP.reach + 2000, y: 0 }]);
		close(faced(null, 'ally', away), own, 0.5);
		close(faced('pirates', 'idle'), own, 0.5);
		close(faced('blue', 'attack'), own, 0.5);
	});
	test('a player near another captain gets it too', () => {
		const gained = (led) => {
			const mine = newShip('destroyer');
			const condition = new Condition(mine);
			condition.shield = 0;
			condition.step(1, mine, 0, { led });
			return condition.shield;
		};
		const most = new Condition(newShip('destroyer')).shield;
		close(gained(true) - gained(false), most * FLAGSHIP.shield, 0.01);
	});
});

describe('Lost fighters', () => {
	const laser = Object.values(WEAPONS).find(({ damage }) => damage.hull > 10 && damage.shield > 10);
	const flying = (shipClass) => {
		const combat = new NpcCombat();
		const player = { id: 'one', name: 'One', ship: ship({ shipClass }), target: null };
		const foe = { ...player.ship, id: 'one', covers: () => false, size: 10 };
		let lost = 0;
		const go = (seconds) => {
			for (let i = 0; i < seconds * 10; i++) {
				lost += combat.takeCraftChange();
				combat.carry({ ...player, lost });
				const ships = [...combat.fighters.values()].flatMap(({ id, flown }) =>
					flown ? [[id, flown]] : []
				);
				combat.step(0.1, ships, foe, [], rocks, renderer);
			}
			return combat.craftNow();
		};
		const down = (count) => {
			const out = [...combat.fighters.values()].filter(
				({ carrier, mood, flown }) => carrier === 'one' && mood === 'fighting' && flown
			);
			for (const { id, flown } of out.slice(0, count)) {
				combat.splashed(id, flown, laser, 1000, 'nobody');
				combat.destroyed(id);
			}
		};
		combat.carry(player);
		combat.deploy();
		go(12);
		return { combat, go, down, lost: () => lost };
	};

	test('stay lost on other ships, and count once each', () => {
		const { most } = wingOf('caravan');
		const { combat, go, down, lost } = flying('caravan');
		assert.equal(combat.craftNow().out, most);
		down(2);
		const now = go(FRESH_WINGS.seconds * 2);
		assert.deepEqual([now.out, now.most, now.lost, now.next], [most - 2, most - 2, 2, null]);
		assert.equal(lost(), 2);
		combat.clear();
		assert.equal(go(1).most, most - 2);
		combat.restockCraft();
		assert.deepEqual([combat.craftNow().most, combat.craftNow().lost], [most, 0]);
	});
	test('a fleet captain gets one back at a time, up to what the ship holds', () => {
		const { most } = wingOf('dreadnought');
		const { go, down, lost } = flying('dreadnought');
		down(2);
		const now = go(FRESH_WINGS.seconds - 5);
		assert.equal(now.most, most - 2);
		assert.ok(now.next > 0 && now.next <= 6);
		assert.equal(go(7).most, most - 1);
		assert.equal(go(FRESH_WINGS.seconds).most, most);
		const later = go(FRESH_WINGS.seconds * 2);
		assert.deepEqual([later.most, later.out, later.next, lost()], [most, most, null, 0]);
	});
	test('with none left there’s nothing to launch', () => {
		const { combat, go, down } = flying('caravan');
		down(99);
		go(1);
		assert.equal(combat.deploy(), 'empty');
		assert.equal(combat.craftNow().doing, 'docked');
	});
	test('are in the save, and only fleet captains report getting any back', () => {
		const caravan = craftReported(newShip('caravan'), 2);
		assert.equal(caravan.craftLost, 2);
		assert.equal(craftReported(caravan, 0), caravan);
		assert.equal(craftReported(caravan, 3).craftLost, 3);
		assert.equal(craftReported(newShip('dreadnought'), 3).craftLost, 3);
		assert.equal(craftReported(withCraftLost(newShip('dreadnought'), 3), 2).craftLost, 2);
		assert.equal(craftReported(newShip('shuttle'), 3).craftLost, undefined);
		assert.equal(readPilotSave({ ...NEW_PILOT, ship: caravan }).ship.craftLost, 2);
		assert.ok(!('craftLost' in withCraftLost(caravan, 0)));
	});
	test('come back on landing, and not by joining again in flight', async () => {
		const pilot = { id: 'boss', name: 'Boss', connected: true, guest: false, rights: [] };
		storage.reset();
		storage.pilots.set(pilot.id, {
			...structuredClone(NEW_PILOT),
			introduced: true,
			ship: newShip('caravan'),
			landed: null
		});
		const open = async () => {
			const room = orbitalVelocity.createRoom({ send() {}, sendAll() {} });
			room.join(pilot);
			await setImmediate();
			return {
				fly: (craftLost, landed = null) =>
					room.message(pilot, {
						type: 'ship',
						system: NEW_PILOT.system,
						...ship({ shipClass: 'caravan', landed }),
						craftLost
					}),
				async close() {
					room.leave(pilot);
					await new Promise((done) => setTimeout(done, 50));
					return storage.pilots.get(pilot.id).ship.craftLost ?? 0;
				}
			};
		};
		const first = await open();
		first.fly(0);
		first.fly(2);
		assert.equal(await first.close(), 2);
		const second = await open();
		second.fly(0);
		assert.equal(await second.close(), 2);
		const third = await open();
		third.fly(2, NEW_PILOT.landed);
		assert.equal(await third.close(), 0);
	});
});
