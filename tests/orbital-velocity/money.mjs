import assert from 'node:assert/strict';
import { after, before, describe, mock, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, server, ship, storage } from './game.mjs';

const { AMMO, magazinesOf } = await data('ammo');
const { priceShift } = await data('conditions');
const { FACTIONS } = await data('factions');
const { GOODS, marketOf } = await data('goods');
const { hiresAt } = await data('hiredEscorts');
const { FIRST_JOB } = await data('intro');
const { cantTake, offerOf, taken } = await data('missions');
const { canCarry, OUTFITS, readFit } = await data('outfits');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { cantBuyOutfit, cantBuyShip, LICENSES, techOf } = await data('prices');
const { SHIPS } = await data('ships');
const { TEST_SHIPS, testShipFit } = await data('testShips');
const { factionOf } = await data('regions');
const { MINERS } = await data('mining');
const { findSystem, SYSTEMS } = await data('systems/index');
const { Markets } = await server('ovMarkets');
const { orbitalVelocity } = await server('orbitalVelocity');
const { paidForDay } = await server('ovDealings');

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
		markets.trade(prime, good, 4000, calm);
		assert.equal(priceAt(calm).toFixed(6), '0.200000');
		assert.equal(priceAt(calm + 4 * HOUR).toFixed(6), '0.100000');
		markets.trade(prime, good, -1e6, calm);
		assert.equal(priceAt(calm), -0.5);
		markets.trade(prime, good, 1e6, calm);
		markets.trade(prime, good, 1e6, calm);
		assert.equal(priceAt(calm), 1);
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
