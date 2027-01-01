import assert from 'node:assert/strict';
import { after, before, describe, mock, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, page, server, ship, storage } from './game.mjs';

const { AMMO, magazinesOf, roundPrice } = await data('ammo');
const { priceShift } = await data('conditions');
const { FACTIONS } = await data('factions');
const { GOODS, marketOf, raresAt, tradeAt } = await data('goods');
const { RARE, RARE_GOODS } = await data('rareGoods');
const { GAME_RULES } = await data('gameRules');
const { hiresAt } = await data('hiredEscorts');
const { FIRST_JOB } = await data('intro');
const { cantTake, offerOf, taken } = await data('missions');
const { canCarry, OUTFITS, readFit } = await data('outfits');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { cantBuyOutfit, cantBuyShip, LICENSES, shipPrice, techOf } = await data('prices');
const { hasNoPort, isDesolate, sellsAmmo } = await data('desolate');
const { costOfLoss, LOSS_SHARE } = await data('shipLoss');
const { fuelPrice, refuelOf, sellsFuel } = await data('fuel');
const { projectPort, PROJECTS, setDeliveries } = await data('projects');
const { SHIPS } = await data('ships');
const { dealsWithout, lessDiscount, readPaid, withoutLostDeals } = await data('deals');
const { storedAt } = await data('spares');
const { TEST_SHIPS, testShipFit } = await data('testShips');
const { factionOf } = await data('regions');
const { MINERS } = await data('mining');
const { findSystem, SYSTEMS } = await data('systems/index');
const { Markets } = await server('ovMarkets');
const { orbitalVelocity } = await server('orbitalVelocity');
const { paidForDay } = await server('ovDealings');
const { cantFit, dropOf, ownedOf, ownedWhere, roundsIn, slotFor, slotsFor, spreadApart } =
	await page('outfitting.ts');

const HOUR = 3600_000;
const FRIENDS = { white: 60 };
const pilot = { id: 'one', name: 'One', connected: true, guest: false, rights: [] };
/** A shuttle without the equipment a new pilot is given, so that prices are easy to add up. */
const bare = newShip('shuttle');
const station = findSystem('home').objects.find(({ id }) => id === 'orb-station');
const prime = findSystem('home').objects.find(({ id }) => id === 'orb-prime');

/** A time when nothing going on in the Home system changes its prices, for as long as a test needs. */
const calm = (() => {
	for (let now = Date.UTC(2026, 0, 1); ; now += HOUR)
		if (
			[station, prime].every((port) =>
				Object.keys(marketOf(port)).every((good) =>
					[0, 1, 2, 3, 4, 5].every((hours) => !priceShift(port, good, now + hours * HOUR))
				)
			)
		)
			return now;
})();

async function join(save = {}, rights = []) {
	const player = { ...pilot, rights };
	storage.reset();
	const start = { ...structuredClone(NEW_PILOT), ship: bare, introduced: true };
	storage.pilots.set(pilot.id, { ...start, ...save });
	const sent = [];
	const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
	room.join(player);
	await setImmediate();
	const update = (system, changes) =>
		room.message(player, { type: 'ship', system, ...ship({ shipClass: undefined, ...changes }) });
	const landed = save.landed === undefined ? NEW_PILOT.landed : save.landed;
	update(save.system ?? 'home', { landed });
	return {
		sent,
		update,
		say: (type, changes) => room.message(player, { type, ...changes }),
		refused: () => sent.filter(({ type }) => type === 'refused').map(({ text }) => text),
		/** Leaves, which saves whatever changed. */
		saved() {
			room.leave(player);
			return readPilotSave(storage.pilots.get(pilot.id));
		}
	};
}

const partsOf = ({ mounts, outfits }) =>
	[...mounts, ...outfits].reduce((sum, id) => sum + (id ? OUTFITS[id].price : 0), 0);
const worthOf = (one) => SHIPS[one.shipClass].specs.price + partsOf(one);
const forSale = Object.values(SHIPS).filter(
	(one) => !one.special && one.id !== 'shuttle' && !cantBuyShip(station, one, [], NEW_PILOT.day)
);
const [bought] = forSale;
const asked = worthOf(newShip(bought.id));

/** Holds the clock still for a suite. */
function calmly() {
	before(() => mock.timers.enable({ apis: ['Date'], now: calm }));
	after(() => mock.timers.reset());
}

describe('Buying equipment to storage', () => {
	calmly();
	const item = Object.values(OUTFITS).find(
		(one) => one.mount === 'gun' && !cantBuyOutfit(station, one, [], NEW_PILOT.day)
	);
	const buy = { do: 'buy', id: item.id };

	test('costs what it does otherwise, less what friends get off, and leaves the ship as it was', async () => {
		for (const [standing, share] of [
			[{}, 1],
			[FRIENDS, 0.95]
		]) {
			const { say, saved } = await join({ credits: item.price, standing });
			say('spares', buy);
			const save = saved();
			assert.equal(save.credits, item.price - Math.round(item.price * share));
			assert.deepEqual(storedAt(save.storage, station.id), [{ id: item.id }]);
			assert.deepEqual(save.ship.mounts, bare.mounts);
			assert.equal(save.record.outfitSpend, Math.round(item.price * share));
		}
	});
	test('is refused without the credits, or for something that isn’t for sale', async () => {
		const poor = await join({ credits: item.price - 1 });
		poor.say('spares', buy);
		assert.match(poor.refused()[0], /^Costs /);
		const { storage: kept, credits } = poor.saved();
		assert.deepEqual([kept, credits], [[], item.price - 1]);

		const unsold = Object.values(OUTFITS).find((one) => one.notSold);
		const rich = await join({ credits: 1e9 });
		rich.say('spares', { do: 'buy', id: unsold.id });
		rich.say('spares', { do: 'buy', id: 'nothing' });
		assert.equal(rich.refused().length, 1);
		const save = rich.saved();
		assert.deepEqual([save.storage, save.credits], [[], 1e9]);
	});
});

describe('Selling equipment back', () => {
	calmly();
	const item = Object.values(OUTFITS).find(
		(one) => one.mount === 'gun' && !cantBuyOutfit(station, one, [], NEW_PILOT.day)
	);
	const less = lessDiscount(item.price, 0.05);
	const buy = { do: 'buy', id: item.id };
	const sell = { do: 'sell', spare: { id: item.id }, from: 'port' };
	const stored = [{ system: 'home', port: station.id, spares: [{ id: item.id }] }];
	const gunner = newShip('corvette');
	const empty = { ...gunner, mounts: gunner.mounts.map(() => null), outfits: [] };
	const [{ index }] = slotsFor(empty, item.id);
	const fitWith = (id) => ({ mounts: empty.mounts.with(index, id), outfits: [] });

	test('from storage it’s worth what was paid, whatever the standing is by then', async () => {
		const { say, saved } = await join({ credits: item.price, standing: FRIENDS });
		for (let i = 0; i < 3; i++) {
			say('spares', buy);
			say('spares', sell);
		}
		const save = saved();
		assert.deepEqual([save.credits, save.deals], [item.price, {}]);

		const later = await join({ credits: 0, storage: stored, deals: { [item.id]: [less] } });
		later.say('spares', sell);
		assert.equal(later.saved().credits, less);
	});
	test('off the ship it’s worth the same, also after waiting in storage', async () => {
		const start = { credits: item.price, standing: FRIENDS, ship: empty };
		const fitted = await join(start);
		fitted.update('home', { landed: station.id, fit: fitWith(item.id) });
		fitted.update('home', { landed: station.id, fit: fitWith(null) });
		assert.equal(fitted.saved().credits, item.price);

		const kept = await join(start);
		kept.update('home', { landed: station.id, fit: fitWith(item.id) });
		kept.say('spares', { do: 'stow', id: item.id, index, to: 'port' });
		kept.say('spares', sell);
		assert.equal(kept.saved().credits, item.price);
	});
	test('of two that cost different amounts, the cheaper one is sold first', async () => {
		const { say, saved } = await join({ credits: less, standing: FRIENDS, storage: stored });
		say('spares', buy);
		say('spares', sell);
		const save = saved();
		assert.deepEqual([save.credits, save.deals], [less, {}]);
	});
	test('a ship bought for less has equipment that’s worth less too', async () => {
		const armed = forSale.find((one) => partsOf(newShip(one.id)) > 0);
		const price = worthOf(newShip(armed.id));
		const { say, update, saved } = await join({ credits: price, standing: FRIENDS });
		say('hangar', { keep: armed.id });
		const { mounts, outfits } = newShip(armed.id);
		const fit = { mounts: mounts.map(() => null), outfits: [] };
		update('home', { landed: station.id, swap: 1, fit });
		const parts = [...mounts, ...outfits].filter(Boolean);
		const back = parts.reduce((sum, id) => sum + lessDiscount(OUTFITS[id].price, 0.05), 0);
		const save = saved();
		assert.deepEqual(save.ship.outfits, []);
		assert.equal(save.credits, price - lessDiscount(price, 0.05) + back);
		assert.deepEqual(save.deals, {});
	});
	test('what was paid is forgotten with equipment that’s lost or traded in', async () => {
		const spares = [{ id: item.id }, { id: item.id }];
		const owner = { ...NEW_PILOT, ship: bare, spares, deals: { [item.id]: [less] } };
		assert.deepEqual(withoutLostDeals(owner, { ...owner, spares: spares.slice(1) }).deals, {});
		assert.equal(withoutLostDeals(owner, { ...owner, credits: 5 }).deals, owner.deals);
		assert.deepEqual(dealsWithout({ [item.id]: [1, 2] }, { id: item.id }), { [item.id]: [2] });

		const { update, saved } = await join({
			credits: asked,
			ship: { ...empty, ...fitWith(item.id) },
			deals: { [item.id]: [less] }
		});
		update('home', { landed: station.id, shipClass: bought.id });
		const save = saved();
		assert.deepEqual([save.ship.shipClass, save.deals], [bought.id, {}]);
	});
	test('a save can’t have more than the pilot owns, or prices that make no sense', () => {
		const spares = [{ id: item.id }, { id: item.id }];
		const paid = { [item.id]: [less, less, less, item.price, -1, 'x'], nothing: [1] };
		assert.deepEqual(readPaid(paid, { ...NEW_PILOT, ship: bare, spares }), {
			[item.id]: [less, less]
		});
		assert.deepEqual(readPilotSave({ ...NEW_PILOT, deals: undefined }).deals, {});
	});
});

describe('What a pilot owns of something', () => {
	const laser = { id: 'laser' };
	const armed = newShip('corvette');
	const bay = armed.mounts.map(() => null);
	const flown = { ...armed, mounts: bay.with(0, 'laser').with(1, 'laser'), editions: undefined };
	const none = { spares: [], storage: [], hangar: [], quest: null };

	test('counts every place it’s kept, and says which', () => {
		const holdings = {
			...none,
			spares: [{ ...laser, edition: 'damaged' }, { id: 'autocannon' }],
			storage: [
				{ system: 'home', port: station.id, spares: [laser] },
				{ system: 'home', port: prime.id, spares: [laser, { ...laser, edition: 'damaged' }] }
			],
			hangar: [{ id: 'a', system: 'home', port: prime.id, ship: flown }]
		};
		const owns = ownedOf('laser', flown, holdings, station.id);
		assert.equal(owns.count, 8);
		assert.equal(
			ownedWhere(owns),
			`2 on your ship, 1 in your hold (damaged), 1 stored here, 2 stored at ${prime.name} in ${findSystem('home').name} (1 damaged), 2 with your other ships`
		);
		assert.match(ownedWhere(owns, true), /^2 on gun 1 and gun 2, 1 in your hold/);
	});
	test('counts nothing for something they don’t have, and equipment inside the ship', () => {
		const scoop = Object.values(OUTFITS).find(({ mount }) => !mount).id;
		assert.deepEqual(ownedOf('railgun', flown, none, null), { count: 0, parts: [] });
		const owns = ownedOf(scoop, { ...flown, outfits: [scoop] }, none, null);
		assert.equal(ownedWhere(owns, true), '1 on your ship');
	});
	test('says how many rounds are loaded, and nothing for what needs none', () => {
		const slot = armed.mounts.length - 1;
		const loaded = {
			...armed,
			mounts: bay.with(slot, 'missile-launcher'),
			rounds: bay.with(slot, 1)
		};
		assert.match(roundsIn(loaded, 'missile-launcher'), /^1 of \d+ missiles loaded$/);
		assert.equal(roundsIn(flown, 'laser'), '');
	});
});

describe('Fitting a ship', () => {
	calmly();
	const base = newShip('corvette');
	const empty = { ...base, mounts: base.mounts.map(() => null), outfits: [], editions: undefined };
	const kinds = slotsFor(empty, 'laser').map(({ index }) => index);
	const [turret] = slotsFor(empty, 'laser-turret');
	const armed = { ...empty, mounts: empty.mounts.with(kinds[0], 'laser') };
	const spare = (id, from = 'port') => ({ kind: 'spare', spare: { id }, from });
	const drop = (ship, what, place) => dropOf(ship, NEW_PILOT, what, place);

	test('a spare goes to the first empty hardpoint of its kind, or to the one it’s put on', () => {
		assert.equal(slotFor(armed, 'laser'), kinds[1]);
		assert.equal(slotFor(armed, 'laser', kinds[0]), kinds[0]);
		assert.equal(slotFor(armed, 'laser', turret.index), kinds[1]);
		assert.deepEqual(drop(armed, spare('autocannon'), { on: 'ship' }), {
			label: 'Fit to gun 2',
			change: { do: 'fit', spare: { id: 'autocannon' }, from: 'port', index: kinds[1] }
		});
		assert.equal(
			drop(armed, spare('autocannon'), { on: 'slot', index: kinds[0] }).label,
			'Swap with the laser on gun 1'.replace('laser', OUTFITS.laser.name.toLowerCase())
		);
	});
	test('nothing happens on the wrong kind of hardpoint, on a full ship or back where it was', () => {
		const wrong = drop(armed, spare('laser'), { on: 'slot', index: turret.index });
		assert.deepEqual(wrong, { label: 'It goes on a gun hardpoint' });
		const full = {
			...empty,
			mounts: empty.mounts.map((_, i) => (kinds.includes(i) ? 'laser' : null))
		};
		const none = drop(full, spare('laser'), { on: 'ship' });
		assert.ok(none.label && !none.change);
		assert.equal(
			drop(armed, { kind: 'mount', index: kinds[0] }, { on: 'slot', index: kinds[0] }),
			null
		);
		assert.match(cantFit(newShip('shuttle'), { id: 'laser' }, -1), /no gun hardpoint/);
	});
	test('dragging a fitted gun moves it in one change, or stores it', async () => {
		const from = { kind: 'mount', index: kinds[0] };
		const special = {
			...armed,
			editions: empty.mounts.map((_, i) => (i === kinds[0] ? 'damaged' : null))
		};
		const { fit, label } = drop(special, from, { on: 'slot', index: kinds[1] });
		assert.equal(label, 'Move to gun 2');
		assert.deepEqual([fit.mounts[kinds[0]], fit.mounts[kinds[1]]], [null, 'laser']);
		const { update, saved, refused } = await join({ ship: special, credits: 500 });
		update('home', { landed: NEW_PILOT.landed, fit });
		assert.deepEqual(refused(), []);
		assert.equal(saved().credits, 500);
		assert.equal(saved().ship.mounts[kinds[1]], 'laser');
		assert.equal(saved().ship.editions[kinds[1]], 'damaged');
		assert.deepEqual(drop(armed, from, { on: 'gear' }).change, {
			do: 'stow',
			id: 'laser',
			index: kinds[0],
			to: 'port'
		});
	});
	test('markers that are too close are moved apart, and the rest stay put', () => {
		const spots = [
			[100, 100],
			[104, 100],
			[104, 100],
			[300, 300]
		];
		const placed = spreadApart(spots, 34, 400);
		assert.deepEqual(placed[3], [300, 300]);
		placed.forEach(([x, y], a) =>
			placed.slice(a + 1).forEach(([u, v]) => assert.ok(Math.hypot(x - u, y - v) > 33))
		);
	});
});

describe('Buying and selling ships', () => {
	calmly();
	test('a new ship costs its price less a quarter of the old one', async () => {
		const { update, saved } = await join({ credits: asked });
		update('home', { landed: station.id, shipClass: bought.id });
		const save = saved();
		assert.equal(save.ship.shipClass, bought.id);
		assert.equal(save.credits, Math.round(worthOf(bare) / 4));
	});
	test('friends of whoever runs the port pay 5% less', async () => {
		const { update, saved } = await join({ credits: asked, standing: FRIENDS });
		update('home', { landed: station.id, shipClass: bought.id });
		const paid = Math.round(asked * 0.95) - Math.round(worthOf(bare) / 4);
		assert.equal(saved().credits, asked - paid);
	});
	test('a ship the pilot can’t pay for isn’t sold', async () => {
		const { update, refused, saved } = await join({ credits: 100 });
		update('home', { landed: station.id, shipClass: bought.id });
		assert.match(refused()[0], /^Costs .* and you have 100 cr$/);
		const save = saved();
		assert.deepEqual([save.ship.shipClass, save.credits], ['shuttle', 100]);
	});
	test('keeping the old ship costs the full price, and it waits at the yard', async () => {
		const { say, saved } = await join({ credits: asked + 7 });
		say('hangar', { keep: bought.id });
		const save = saved();
		assert.equal(save.credits, 7);
		assert.equal(save.ship.shipClass, bought.id);
		assert.deepEqual(
			save.hangar.map(({ ship, system, port }) => [ship.shipClass, system, port]),
			[['shuttle', 'home', station.id]]
		);
	});
	const owned = (id, port = station.id) => ({ id, ship: newShip(bought.id), system: 'home', port });
	test('a ship at the yard is flown for nothing and sold for a quarter', async () => {
		const { say, saved } = await join({ credits: 500, hangar: [owned('ship-1'), owned('ship-2')] });
		say('hangar', { fly: 'ship-1' });
		say('hangar', { sell: 'ship-2' });
		say('hangar', { sell: 'ship-2' });
		const save = saved();
		assert.equal(save.ship.shipClass, bought.id);
		assert.equal(save.credits, 500 + Math.round(asked / 4));
		assert.deepEqual(
			save.hangar.map(({ ship }) => ship.shipClass),
			['shuttle']
		);
	});
	test('a ship at another port can’t be flown or sold from here', async () => {
		const { say, refused, saved } = await join({ hangar: [owned('ship-1', prime.id)] });
		say('hangar', { fly: 'ship-1' });
		say('hangar', { sell: 'ship-1' });
		assert.equal(refused().length, 2);
		const save = saved();
		assert.deepEqual([save.ship.shipClass, save.hangar.length], ['shuttle', 1]);
		assert.equal(save.credits, NEW_PILOT.credits);
	});
	test('nobody owns more than five', async () => {
		const hangar = ['ship-1', 'ship-2', 'ship-3', 'ship-4'].map((id) => owned(id));
		const { say, refused, saved } = await join({ credits: asked * 2, hangar });
		say('hangar', { keep: bought.id });
		assert.match(refused()[0], /more than 5/);
		assert.equal(saved().credits, asked * 2);
	});
});

describe('Test ships', () => {
	calmly();
	const pick = (test) => ({ shipClass: test.shipClass, fit: testShipFit(test), gratis: true });

	test('every one of them fits its ship, and each is a ship of its own', () => {
		for (const test of TEST_SHIPS) assert.ok(testShipFit(test), test.name);
		assert.equal(new Set(TEST_SHIPS.map(({ shipClass }) => shipClass)).size, TEST_SHIPS.length);
	});
	test('a tester flies any of them for nothing, in space or landed, and keeps it', async () => {
		for (const landed of [null, station.id])
			for (const test of TEST_SHIPS) {
				const { update, refused, saved } = await join({ credits: 100, landed }, ['test']);
				update('home', { landed, ...pick(test) });
				const { ship: flown, credits } = saved();
				const { mounts, outfits } = flown;
				assert.deepEqual(refused(), []);
				assert.deepEqual([flown.shipClass, credits], [test.shipClass, 100]);
				assert.deepEqual({ mounts, outfits }, testShipFit(test), test.name);
			}
	});
	test('anyone else keeps the ship they have, whatever their game asks for', async () => {
		for (const landed of [null, station.id])
			for (const rights of [[], ['create']])
				for (const test of TEST_SHIPS) {
					const { update, saved } = await join({ credits: 100, landed }, rights);
					update('home', { landed, ...pick(test) });
					const { ship: flown, credits } = saved();
					assert.deepEqual([flown.shipClass, credits], ['shuttle', 100], test.name);
					assert.deepEqual(flown.outfits, bare.outfits);
				}
	});
});

describe('Give credits', () => {
	test('admins and testers get theirs each time, and it is saved', async () => {
		for (const [from, credits] of [
			['admin', 200_100],
			['test', 20_100]
		]) {
			const { say, saved } = await join({ credits: 100 }, [from]);
			say('gift', { from });
			say('gift', { from });
			assert.equal(saved().credits, credits);
		}
	});
	test('nobody gets any without the right to it', async () => {
		for (const [rights, from] of [
			[[], 'admin'],
			[[], 'test'],
			[['test'], 'admin'],
			[['create'], 'test'],
			[['admin'], 'toString']
		]) {
			const { say, saved } = await join({ credits: 100 }, rights);
			say('gift', { from });
			assert.equal(saved().credits, 100);
		}
	});
});

describe('Reset factions', () => {
	const standing = { white: 60, blue: -80, pirates: 20 };
	test('puts a tester’s standing back to a new pilot’s, and nothing else', async () => {
		const { say, saved } = await join({ credits: 100, standing }, ['test']);
		say('reset-standing');
		const save = saved();
		assert.deepEqual(save.standing, NEW_PILOT.standing);
		assert.equal(save.credits, 100);
	});
	test('does nothing without the right to it', async () => {
		for (const rights of [[], ['create'], ['admin']]) {
			const { say, saved } = await join({ standing }, rights);
			say('reset-standing');
			assert.deepEqual(saved().standing, standing);
		}
	});
});

describe('Buying equipment', () => {
	calmly();
	const extra = Object.values(OUTFITS).find(
		(one) =>
			!one.mount &&
			one.price > 0 &&
			canCarry('shuttle', one) &&
			!cantBuyOutfit(station, one, [], NEW_PILOT.day) &&
			readFit('shuttle', { ...bare, outfits: [one.id] })
	);
	const fitted = { mounts: bare.mounts, outfits: [extra.id] };

	test('it costs its price, and is sold for as much', async () => {
		const buying = await join({ credits: extra.price + 3 });
		buying.update('home', { landed: station.id, fit: fitted });
		const save = buying.saved();
		assert.deepEqual([save.ship.outfits, save.credits], [[extra.id], 3]);
		const selling = await join(save);
		selling.update('home', { landed: station.id, fit: bare });
		assert.equal(selling.saved().credits, extra.price + 3);
	});
	test('it isn’t sold to a pilot who can’t pay for it', async () => {
		const { update, refused, saved } = await join({ credits: extra.price - 1 });
		update('home', { landed: station.id, fit: fitted });
		assert.equal(refused().length, 1);
		const save = saved();
		assert.deepEqual([save.ship.outfits, save.credits], [[], extra.price - 1]);
	});
	test('it can’t be bought in space', async () => {
		const { update, saved } = await join({ credits: 1e6, landed: null });
		update('home', { fit: fitted, shipClass: bought.id });
		const save = saved();
		assert.deepEqual([save.ship.shipClass, save.ship.outfits], ['shuttle', []]);
		assert.equal(save.credits, 1e6);
	});
	test('a license is paid for once, at a friend’s price, and not sold on credit', async () => {
		const price = Math.round(LICENSES.ordnance.price * 0.95);
		const { say, saved } = await join({ credits: price + 4, standing: FRIENDS });
		say('license', { license: 'ordnance' });
		say('license', { license: 'ordnance' });
		const save = saved();
		assert.deepEqual([save.licenses, save.credits], [['ordnance'], 4]);
		const poor = await join({ credits: price - 1, standing: FRIENDS });
		poor.say('license', { license: 'ordnance' });
		const left = poor.saved();
		assert.deepEqual([left.licenses, left.credits], [[], price - 1]);
	});
	test('ammunition costs what the missing rounds do, and only fills up when paid for', async () => {
		const armed = Object.keys(SHIPS)
			.map((id) => newShip(id))
			.find((one) => magazinesOf(one).length && !SHIPS[one.shipClass].special);
		const [{ index, most, ammo }] = magazinesOf(armed);
		const spent = { ...armed, rounds: armed.mounts.map((_, i) => (i === index ? most - 2 : null)) };
		const cost = AMMO[ammo].price * 2;
		const paid = await join({ ship: spent, credits: cost + 5 });
		paid.say('rearm');
		const save = paid.saved();
		assert.deepEqual([save.credits, save.ship.rounds], [5, undefined]);
		const poor = await join({ ship: spent, credits: cost - 1 });
		poor.say('rearm');
		const left = poor.saved();
		assert.deepEqual([left.credits, left.ship.rounds[index]], [cost - 1, most - 2]);
		for (const [autoAmmo, credits, after] of [
			[true, cost + 5, 5],
			[true, cost - 1, cost - 1],
			[false, cost + 5, cost + 5]
		]) {
			const flown = await join({ ship: spent, credits, landed: null });
			flown.update('home', { landed: null, autoAmmo });
			flown.update('home', { landed: 'orb-prime', autoAmmo });
			const own = flown.saved();
			const full = after < credits;
			assert.deepEqual([own.credits, own.ship.rounds === undefined], [after, full]);
		}
		const [system, empty] = SYSTEMS.flatMap(({ id, objects }) =>
			objects.filter(isDesolate).map((object) => [id, object.id])
		)[0];
		const out = await join({ ship: spent, credits: cost + 5, system, landed: null });
		out.update(system, { landed: null, autoAmmo: true });
		out.update(system, { landed: empty, autoAmmo: true });
		out.say('rearm');
		assert.ok(out.refused().includes('There’s no ammunition for sale here'));
		assert.equal(out.saved().credits, cost + 5);
	});
	test('ammunition is sold at every port, but not where there is none', () => {
		const place = { ...prime, landable: true };
		const empty = {
			...place,
			quiet: true,
			market: 'none',
			shipyard: false,
			outfitter: false,
			postOffice: false
		};
		assert.ok(sellsAmmo(place) && !isDesolate(place));
		assert.ok(!sellsAmmo(empty) && isDesolate(empty));
		assert.ok(sellsAmmo({ ...empty, waystation: true }));
		const fuelOnly = { ...empty, fuel: 'yes' };
		assert.ok(hasNoPort(fuelOnly) && !isDesolate(fuelOnly) && !sellsAmmo(fuelOnly));
	});
});

describe('Trading', () => {
	calmly();
	const good = 'water';
	const low = GOODS[good].base * 0.8;
	const high = GOODS[good].base * 1.25;

	test('goods are bought at one port and sold for more at another', async () => {
		const { say, update, saved } = await join({ credits: 5000, landed: prime.id });
		say('trade', { good, tons: 10 });
		update('home', { landed: null });
		update('home', { landed: station.id });
		say('trade', { good, tons: -10 });
		const save = saved();
		const bought = Math.ceil(10 * low * 1.00025);
		const sold = Math.floor(10 * high * 0.99975);
		assert.ok(sold > bought);
		assert.deepEqual([save.credits, save.cargo], [5000 - bought + sold, {}]);
		assert.deepEqual([save.record.tradeSpent, save.record.tradeEarned], [bought, sold]);
	});
	test('goods thrown out take what they cost along', async () => {
		const { say, saved } = await join({ credits: 5000, landed: prime.id });
		say('trade', { good, tons: 10 });
		say('jettison', { good, tons: 5 });
		const { cargo, credits, crew } = saved();
		assert.deepEqual(cargo, { [good]: 5 });
		assert.deepEqual(crew.paid, { [good]: Math.round((5000 - credits) / 2) });
	});
	test('selling straight back never earns anything', async () => {
		const { say, saved } = await join({ credits: 5000, landed: prime.id });
		for (let i = 0; i < 5; i++) {
			say('trade', { good, tons: 10 });
			say('trade', { good, tons: -10 });
		}
		const { credits } = saved();
		assert.ok(credits <= 5000 && credits >= 5000 - 10);
	});
	test('nothing is traded without the credits, the room or the goods', async () => {
		const { say, refused, saved } = await join({ credits: Math.floor(low), landed: prime.id });
		say('trade', { good, tons: 2 });
		say('trade', { good, tons: 1000 });
		say('trade', { good, tons: -1 });
		assert.equal(refused().length, 3);
		for (const tons of [0, 0.5, NaN, '3', 1e9]) say('trade', { good, tons });
		const save = saved();
		assert.deepEqual([save.credits, save.cargo], [Math.floor(low), {}]);
	});
	test('minerals are only ever sold, and the miners like whoever brings them', async () => {
		const shoal = SYSTEMS.find(
			(system) =>
				factionOf(system) === MINERS.faction && system.objects.some((port) => marketOf(port).copper)
		);
		const port = shoal.objects.find((one) => marketOf(one).copper);
		const cargo = { copper: 30 };
		const { say, refused, saved } = await join({ cargo, system: shoal.id, landed: port.id });
		say('trade', { good: 'copper', tons: 1 });
		assert.equal(refused().length, 1);
		say('trade', { good: 'copper', tons: -30 });
		const save = saved();
		assert.ok(save.credits > NEW_PILOT.credits + 30 * GOODS.copper.base);
		const before = NEW_PILOT.standing[MINERS.faction] ?? 0;
		assert.ok(save.standing[MINERS.faction] > before);
	});
	test('trading moves the price, which comes halfway back in four hours', async () => {
		const markets = new Markets(true);
		const priceAt = (now) => markets.pricesAt(prime, now).find((one) => one.good === good).pressure;
		assert.equal(priceAt(calm), 0);
		markets.trade(prime, good, 20_000, calm);
		assert.equal(priceAt(calm).toFixed(6), '0.200000');
		assert.equal(priceAt(calm + 4 * HOUR).toFixed(6), '0.100000');
		markets.trade(prime, good, -1e6, calm);
		assert.equal(priceAt(calm), -0.5);
		markets.trade(prime, good, 1e6, calm);
		markets.trade(prime, good, 1e6, calm);
		assert.equal(priceAt(calm), 1);
	});
});

describe('Rare goods', () => {
	calmly();
	const { id: good, base, rare } = RARE_GOODS.lanternglass;
	const portIn = (system, id) => findSystem(system).objects.find((one) => one.id === id);
	const home = portIn(rare.system, rare.port);
	const at = (port, id = good) => raresAt(port).find((one) => one.good === id);
	const buyer = (tons = 100) =>
		join({ credits: tons * base, system: rare.system, landed: home.id });

	test('each has one port with a market, in a system of its own, and less than 10 t', () => {
		const all = Object.values(RARE_GOODS);
		assert.equal(new Set(all.map((one) => one.rare.system)).size, all.length);
		for (const one of all) {
			const port = portIn(one.rare.system, one.rare.port);
			assert.ok(port && Object.keys(marketOf(port)).length, one.id);
			assert.ok(one.rare.stock > 0 && one.rare.stock < 10, one.id);
			assert.equal(at(port, one.id).price, one.base);
			assert.ok(!(one.id in marketOf(port)));
		}
	});
	test('they sell for more the farther away, up to a point, and never at a profit nearby', () => {
		const prices = SYSTEMS.flatMap(({ objects }) => objects.flatMap((port) => at(port) ?? []));
		const most = Math.round(base * (1 + RARE.farthest * RARE.perJump));
		assert.equal(Math.max(...prices.map(({ price }) => price)), most);
		assert.ok(at(portIn('sol', 'sol-earth')).price > base);
		assert.ok(tradeAt(at(home), -1).credits < base);
		assert.equal(at(portIn('sol', 'sol-earth')).left, undefined);
	});
	test('a port that has run out has none for anyone, and fills up again in a day', () => {
		const markets = new Markets(true);
		const left = (now) => markets.pricesAt(home, now).find((one) => one.good === good).left;
		assert.equal(left(calm), rare.stock);
		markets.trade(home, good, rare.stock, calm);
		assert.equal(left(calm), 0);
		assert.equal(left(calm + RARE.refill / 2), rare.stock / 2);
		assert.equal(left(calm + RARE.refill), rare.stock);
		assert.equal(left(calm + RARE.refill * 9), rare.stock);
	});
	test('nobody can buy more than what’s left, or buy any at another port', async () => {
		const { say, saved, refused } = await buyer();
		say('trade', { good, tons: rare.stock + 1 });
		say('trade', { good, tons: rare.stock });
		say('trade', { good, tons: 1 });
		assert.equal(refused().length, 2);
		const save = saved();
		assert.deepEqual(save.cargo, { [good]: rare.stock });
		assert.equal(save.credits, (100 - rare.stock) * base);
		const away = await join({ credits: 1e6, landed: prime.id });
		away.say('trade', { good, tons: 1 });
		assert.equal(away.refused().length, 1);
		assert.deepEqual(away.saved().cargo, {});
	});
	test('what’s sold elsewhere is paid by distance and doesn’t fill the shelf', async () => {
		const { say, saved } = await join({ credits: 0, cargo: { [good]: 3 }, landed: prime.id });
		say('trade', { good, tons: -3 });
		assert.deepEqual([saved().credits, saved().cargo], [3 * at(prime).price, {}]);
		const markets = new Markets(true);
		markets.trade(home, good, rare.stock, calm);
		markets.trade(prime, good, -3, calm);
		assert.equal(markets.leftAt(home, good, calm), 0);
	});
	test('two players buy from the same shelf', async () => {
		const sent = [];
		const room = orbitalVelocity.createRoom({
			send: (id, one) => sent.push({ id, ...one }),
			sendAll() {}
		});
		const two = [pilot, { ...pilot, id: 'two', name: 'Two' }];
		storage.reset();
		for (const player of two) {
			storage.pilots.set(player.id, {
				...structuredClone(NEW_PILOT),
				ship: bare,
				introduced: true,
				credits: 100 * base,
				system: rare.system,
				landed: home.id
			});
			room.join(player);
		}
		await setImmediate();
		for (const player of two)
			room.message(player, {
				type: 'ship',
				system: rare.system,
				...ship({ shipClass: undefined, landed: home.id })
			});
		room.message(two[0], { type: 'trade', good, tons: rare.stock });
		const seen = sent.filter(({ id, type }) => id === 'two' && type === 'port').at(-1);
		assert.equal(seen.prices.find((one) => one.good === good).left, 0);
		room.message(two[1], { type: 'trade', good, tons: 1 });
		assert.equal(sent.filter(({ id, type }) => id === 'two' && type === 'refused').length, 1);
		for (const player of two) room.leave(player);
	});
});

describe('Mission pay', () => {
	calmly();
	const job = (changes) =>
		offerOf({
			...FIRST_JOB,
			id: 'job',
			to: { system: 'home', port: prime.id },
			pay: 2500,
			...changes
		});
	const favor = { faction: 'white', amount: 8 };

	test('the first job pays once, on landing where it goes', async () => {
		const { say, update, saved } = await join({ introduced: false });
		say('introduced', { job: true });
		update('home', { landed: null });
		update('home', { landed: prime.id });
		update('home', { landed: null });
		update('home', { landed: prime.id });
		const save = saved();
		assert.equal(save.credits, NEW_PILOT.credits + 1500);
		assert.deepEqual(save.missions, []);
		assert.equal(save.record.missionsDone, 1);
	});
	test('a job from the board is taken once, and only where it’s posted', async () => {
		const here = await join();
		const { offers } = here.sent.findLast((one) => one.offers?.length);
		const { id } = offers.find((offer) => !cantTake(NEW_PILOT, offer));
		here.say('mission', { accept: id });
		here.say('mission', { accept: id });
		assert.equal(here.refused().length, 1);
		assert.deepEqual(
			here.saved().missions.map((mission) => mission.id),
			[id]
		);
		const elsewhere = await join({ landed: prime.id });
		elsewhere.say('mission', { accept: id });
		assert.equal(elsewhere.refused().length, 1);
		assert.deepEqual(elsewhere.saved().missions, []);
	});
	test('a job done for a faction raises standing with it', async () => {
		const { update, saved } = await join({ missions: [taken(job({ favor }), 1)], standing: {} });
		update('home', { landed: null });
		update('home', { landed: prime.id });
		const save = saved();
		assert.deepEqual([save.credits, save.standing.white], [NEW_PILOT.credits + 2500, 8]);
	});
	test('a job that’s late pays nothing and costs half the standing it was worth', async () => {
		const late = taken(job({ favor, days: 0 }), 1);
		const { update, saved } = await join({ missions: [late], standing: {}, day: 2 });
		update('home', { landed: null });
		update('home', { landed: prime.id });
		const save = saved();
		assert.deepEqual([save.credits, save.missions], [NEW_PILOT.credits, []]);
		assert.equal(save.standing.white, -4);
		assert.equal(save.record.missionsFailed, 1);
	});
	test('a job can be given up where it allows that, which costs the same', async () => {
		const missions = [
			taken(job({ favor, canAbort: true }), 1),
			taken(job({ id: 'bound', canAbort: false }), 1)
		];
		const { say, refused, saved } = await join({ missions, standing: {} });
		say('mission', { abandon: 'job' });
		say('mission', { abandon: 'bound' });
		assert.equal(refused().length, 1);
		const save = saved();
		assert.deepEqual(
			save.missions.map(({ id }) => id),
			['bound']
		);
		assert.deepEqual([save.credits, save.standing.white], [NEW_PILOT.credits, -4]);
	});
	test('ranks pay each day, but not a pilot who’s rich', () => {
		const paid = (standing, credits) =>
			paidForDay({ ...NEW_PILOT, standing: { white: standing }, credits }).credits - credits;
		assert.deepEqual(
			[60, 75, 95].map((standing) => paid(standing, 1000)),
			[0, 250, 600]
		);
		assert.equal(paid(95, 250_000), 0);
	});
});

describe('Fines, bribes and hires', () => {
	calmly();
	test('a patrol takes contraband and fines for it, down to nothing left', async () => {
		const good = Object.keys(GOODS).find((id) => GOODS[id].illegal?.includes('white'));
		const { law } = FACTIONS.white;
		const cargo = { [good]: 5, water: 2 };
		const owed = Math.round(Math.max(law.leastFine, GOODS[good].base * 5 * law.fine) / 100) * 100;
		const rich = await join({ cargo, credits: 1e6, landed: null });
		rich.say('scanned', { faction: 'white' });
		const save = rich.saved();
		assert.ok(owed >= 100);
		assert.deepEqual([save.credits, save.cargo], [1e6 - owed, { water: 2 }]);
		assert.ok((save.standing.white ?? 0) < 0);
		const poor = await join({ cargo, credits: 10, landed: null });
		poor.say('scanned', { faction: 'white' });
		assert.equal(poor.saved().credits, 0);
	});
	test('a patrol takes what a pilot is smuggling, and finds nothing on a Freelancer ship', async () => {
		const job = {
			...taken(FIRST_JOB, 1),
			id: 'smuggled',
			kind: 'smuggling',
			cargo: { kind: 'goods', name: 'stimulants', good: 'stims', tons: 4, pickup: 'start' },
			loaded: true
		};
		const start = { missions: [job], credits: 1e6, landed: null };
		const hauler = await join({ ...start, ship: newShip('light-freighter') });
		hauler.say('scanned', { faction: 'white' });
		const fined = hauler.saved();
		assert.deepEqual([fined.missions, fined.record.missionsFailed], [[], 1]);
		assert.ok(fined.credits < 1e6);
		const courier = await join({ ...start, ship: newShip('courier') });
		courier.say('scanned', { faction: 'white' });
		const clear = courier.saved();
		assert.deepEqual([clear.missions.length, clear.credits], [1, 1e6]);
	});
	test('an honest hold isn’t fined', async () => {
		const { say, saved } = await join({ cargo: { water: 2 }, landed: null });
		say('scanned', { faction: 'white' });
		const save = saved();
		assert.deepEqual([save.credits, save.cargo], [NEW_PILOT.credits, { water: 2 }]);
	});
	test('a pardon wipes bad standing for 450 cr a point at each tech level', async () => {
		const cost = 20 * 450 * techOf(station);
		const paid = await join({ credits: cost + 1, standing: { white: -20 } });
		paid.say('pardon');
		paid.say('pardon');
		const save = paid.saved();
		assert.deepEqual([save.credits, save.standing.white ?? 0], [1, 0]);
		const poor = await join({ credits: cost - 1, standing: { white: -20 } });
		poor.say('pardon');
		const left = poor.saved();
		assert.deepEqual([left.credits, left.standing.white], [cost - 1, -20]);
	});
	test('a port is bribed for the least it asks in a cheap ship', async () => {
		const { sent, say, saved } = await join({ credits: 3000, landed: null });
		say('bribe', { port: station.id });
		assert.ok(sent.some(({ type, port }) => type === 'cleared' && port === station.id));
		assert.equal(saved().credits, 500);
	});
	test('a wreck’s safe is emptied once', async () => {
		const { sent, say, saved } = await join({ landed: null });
		const plunder = (ship) => {
			mock.timers.tick(1000);
			say('plunder', { ship, shipClass: 'corvette', faction: 'pirates', take: 'credits' });
		};
		plunder('wreck-1');
		plunder('wreck-1');
		plunder('wreck-2');
		assert.equal(sent.filter(({ type }) => type === 'plundered').length, 2);
		const save = saved();
		assert.equal(save.credits - NEW_PILOT.credits, save.record.plunderTaken);
		assert.equal(save.record.shipsPlundered, 2);
	});
	test('a pilot for hire is paid once, and no more than six fly along', async () => {
		let now = calm;
		while (!hiresAt(station, now).length) now += 20 * 60_000;
		mock.timers.setTime(now);
		const [{ id: hire, fee, shipClass }] = hiresAt(station, now);
		const paid = await join({ credits: fee + 9 });
		paid.say('escort', { hire });
		paid.say('escort', { hire });
		const save = paid.saved();
		assert.deepEqual([save.credits, save.escorts.map((one) => one.shipClass)], [9, [shipClass]]);
		const poor = await join({ credits: fee - 1 });
		poor.say('escort', { hire });
		assert.deepEqual(poor.saved().escorts, []);
		const escorts = [...'abcdef'].map((id) => ({ ...save.escorts[0], id }));
		const full = await join({ credits: fee * 9, escorts });
		full.say('escort', { hire });
		const crew = full.saved();
		assert.deepEqual([crew.credits, crew.escorts.length], [fee * 9, 6]);
	});
});

describe('Fuel', () => {
	const flying = (shipClass, fuel) => ({ ...newShip(shipClass), fuel });

	test('costs more in a heavier ship, a fifth for nomads, and nothing for passenger pilots', () => {
		assert.equal(fuelPrice('shuttle'), 10);
		assert.ok(fuelPrice('courier') < fuelPrice('tanker'));
		assert.ok(fuelPrice('tanker') < fuelPrice('spearhead'));
		assert.ok(fuelPrice('spearhead') < 5000);
		assert.equal(fuelPrice('liner'), 0);
	});

	test('fills as much as the pilot can pay for, and never less than a jump', () => {
		assert.deepEqual(refuelOf(flying('shuttle', 200), 1000), { fuel: 400, cost: 20, full: true });
		assert.deepEqual(refuelOf(flying('shuttle', 200), 10), { fuel: 300, cost: 10, full: false });
		assert.deepEqual(refuelOf(flying('shuttle', 0), 0), { fuel: 100, cost: 0, full: false });
		assert.deepEqual(refuelOf(flying('shuttle', 0), 0, true), { fuel: 400, cost: 0, full: true });
	});

	const landing = async (autoFuel) => {
		const joined = await join({
			credits: 24,
			landed: null,
			ship: flying('shuttle', 100)
		});
		joined.update('home', { landed: null, fuel: 100, autoFuel });
		joined.update('home', { landed: 'orb-prime', fuel: 100, autoFuel });
		return joined;
	};
	const left = ({ credits, ship: { fuel } }) => [credits, fuel];

	test('is sold at ports, but not on empty planets or at stations being rebuilt', () => {
		const place = { landable: true, quiet: false };
		assert.ok(sellsFuel(place));
		assert.ok(!sellsFuel({ ...place, quiet: true }));
		assert.ok(sellsFuel({ ...place, quiet: true, waystation: true }));
		assert.ok(sellsFuel({ ...place, quiet: true, fuel: 'yes' }));
		assert.ok(!sellsFuel({ ...place, fuel: 'no' }));
		assert.ok(!sellsFuel({ ...place, landable: false, fuel: 'yes' }));
		const [id, { needs }] = Object.entries(PROJECTS).find(([, { closes }]) => closes);
		const { port } = projectPort(id);
		setDeliveries(id, 0);
		assert.ok(!sellsFuel(port));
		setDeliveries(id, needs);
		assert.ok(sellsFuel(port));
		setDeliveries(id, 0);
	});

	test('is not sold on an empty planet, asked for or not', async () => {
		const bare = SYSTEMS.flatMap((system) =>
			system.objects.map((object) => ({ system: system.id, object }))
		).find(({ object }) => object.landable && !object.gateway && object.quiet);
		const joined = await join({
			credits: 120,
			system: bare.system,
			landed: null,
			ship: flying('shuttle', 100)
		});
		joined.update(bare.system, { landed: null, fuel: 100, autoFuel: true });
		joined.update(bare.system, { landed: bare.object.id, fuel: 100, autoFuel: true });
		joined.say('refuel');
		assert.match(joined.refused().at(-1), /no fuel/);
		assert.deepEqual(left(joined.saved()), [120, 100]);
	});

	test('is bought on landing with auto on', async () => {
		assert.deepEqual(left((await landing(true)).saved()), [0, 340]);
	});

	test('is only bought when asked for with auto off, and only in port', async () => {
		assert.deepEqual(left((await landing(false)).saved()), [24, 100]);
		const asked = await landing(false);
		asked.say('refuel');
		assert.deepEqual(left(asked.saved()), [0, 340]);
		const away = await landing(false);
		away.update('home', { landed: null, fuel: 100, autoFuel: false });
		away.say('refuel');
		assert.deepEqual(left(away.saved()), [24, 100]);
	});
});

describe('Nomads', () => {
	test('pay a fifth for ammunition and for losing their ship', () => {
		for (const [id, share] of [
			['puffin', 0.2],
			['corvette', 1]
		]) {
			assert.equal(roundPrice(id, 'missiles'), Math.ceil(AMMO.missiles.price * share));
			const { fee } = costOfLoss({ credits: 1e9, cargo: {} }, id, GAME_RULES);
			assert.equal(fee, Math.round(shipPrice(id) * LOSS_SHARE * share));
		}
	});
});
