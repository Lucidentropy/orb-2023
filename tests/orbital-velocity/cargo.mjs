import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, server, ship, storage } from './game.mjs';

const { dayAboard } = await data('cargoAging');
const { mixedAge, tonsNextDay, turnsText } = await data('cargoTraits');
const { CARGO_GROUPS } = await data('cargoGroups');
const { GOODS, MARKET, marketOf, onlyBought } = await data('goods');
const { ESCORTS, feesFor, readEscorts, reviveFee } = await data('hiredEscorts');
const { CLASS_WORK } = await data('missionClasses');
const {
	boardAt,
	cantTake,
	cargoSpaceOf,
	escortSpaceOf,
	factsOf,
	hasSurprise,
	isSurprise,
	landWith,
	LATE_PAY,
	MISSIONS,
	offerOf,
	portsOf,
	portsWithin,
	roomFor,
	shortWith,
	spaceShort,
	spaceTaken,
	systemsNear,
	tagsOf,
	taken,
	withoutRoom
} = await data('missions');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { SPECIAL, specialOffersAt } = await data('specialMissions');
const { effectsOf } = await data('outfits');
const { SHIPS } = await data('ships');
const { sizeClassOf } = await data('sizeClasses');
const { SYSTEMS, findSystem } = await data('systems/index');
const { orbitalVelocity } = await server('orbitalVelocity');

const PORTS = SYSTEMS.flatMap((system) => portsOf(system).map((port) => ({ system, port })));
const home = findSystem('home');
const start = home.objects.find(({ id }) => id === 'orb-station');
const other = portsOf(home).find(({ id }) => id !== start.id);
const at = { system: 'home', port: other.id };
const hauler = newShip('light-freighter');
const BOARDS = 200;
const special = PORTS.slice(0, 30).flatMap(({ system, port }) =>
	Array.from({ length: BOARDS }, (_, i) => specialOffersAt(system, port, i * MISSIONS.boardMs))
		.flat()
		.filter(({ tour }) => !tour)
		.map((offer) => ({ system, offer }))
);

const load = (cargo, more = {}) =>
	offerOf({
		id: 'job',
		kind: 'delivery',
		title: 'A job',
		description: '',
		done: '',
		from: { system: 'home', port: start.id },
		to: at,
		cargo: { kind: 'goods', name: 'things', tons: 10, start: 10, pickup: 'start', ...cargo },
		pay: 1000,
		...more
	});
const flying = (changes) => ({ ...NEW_PILOT, ship: hauler, ...changes });
const daysLater = (save, days) => {
	for (let i = 0; i < days; i++) save = dayAboard(save).save;
	return save;
};

describe('Goods that turn into something else', () => {
	test('fruit spoils and wine ages, then sours', () => {
		const save = flying({ cargo: { fruit: 10, wine: 5, ore: 2 } });
		assert.deepEqual(daysLater(save, 4).cargo, save.cargo);
		assert.deepEqual(daysLater(save, 5).cargo, { compost: 10, wine: 5, ore: 2 });
		assert.deepEqual(daysLater(save, 8).cargo, { compost: 10, vintage: 5, ore: 2 });
		assert.deepEqual(daysLater(save, 18).cargo, { compost: 10, vinegar: 5, ore: 2 });
		assert.equal(dayAboard(daysLater(save, 4)).notes.length, 1);
	});
	test('fresh goods bring the average age down, and only by their share', () => {
		assert.equal(mixedAge(10, 4, 10), 2);
		assert.equal(mixedAge(0, 4, 10), 0);
		assert.equal(turnsText('fruit', { fruit: 4 }), 'Spoils in 1 day');
		assert.equal(turnsText('ore', {}), null);
	});
	test('what was paid for goods goes over to what they turn into', () => {
		const crew = { ...NEW_PILOT.crew, paid: { wine: 900 } };
		assert.deepEqual(daysLater(flying({ cargo: { wine: 2 }, crew }), 8).crew.paid, {
			vintage: 900
		});
	});
	test('ages are kept in the save, for goods that have one', () => {
		const save = readPilotSave({ ...NEW_PILOT, ages: { fruit: 2.5, ore: 3, wine: -1 } });
		assert.deepEqual(save.ages, { fruit: 2.5 });
	});
	test('each has somewhere to buy it, somewhere to sell it and a kind of hold', () => {
		for (const id of ['fruit', 'compost', 'wine', 'vintage', 'vinegar']) {
			assert.ok(CARGO_GROUPS.provisions.goods.includes(id));
			const levels = PORTS.map(({ port }) => marketOf(port)[id]).filter(Boolean);
			assert.ok(levels.length > 5, id);
			if (!onlyBought(id)) assert.ok(levels.includes('low'), id);
		}
	});
	test('waiting for wine pays, and waiting for fruit doesn’t', () => {
		const { low, high } = MARKET.levels;
		assert.ok(GOODS.vintage.base > GOODS.wine.base * 1.5);
		assert.ok(GOODS.compost.base * high < GOODS.fruit.base * low);
		assert.ok(GOODS.vinegar.base * high < GOODS.wine.base * low);
	});
});

describe('Cargo with a catch', () => {
	test('live cargo grows to twice as much and ice melts to a fifth', () => {
		let [up, down] = [100, 100];
		for (let i = 0; i < 40; i++) {
			up = tonsNextDay('breeds', up, 100);
			down = tonsNextDay('melts', down, 100);
		}
		assert.deepEqual([up, down], [200, 20]);
		assert.equal(tonsNextDay('volatile', 100, 100), 100);
	});
	test('the pay goes by the tons, and growth stops when the hold is full', () => {
		const breeding = taken(load({ trait: 'breeds' }), 1);
		const next = dayAboard(flying({ missions: [breeding] })).save.missions[0];
		assert.deepEqual([next.cargo.tons, next.pay], [12, 1200]);
		const small = { ...newShip('shuttle') };
		const full = flying({ ship: small, missions: [breeding], cargo: { ore: 1000 } });
		assert.equal(dayAboard(full).save.missions[0].cargo.tons, 10);
	});
	test('a mission keeps all of it in the save', () => {
		const timed = { ...taken(load({ trait: 'melts' }, { seconds: 90 }), 1), secondsLeft: 40 };
		const calm = { ...taken(load({}, { calm: 500 }), 1), id: 'two', disturbed: true };
		const { missions } = readPilotSave({ ...NEW_PILOT, missions: [timed, calm] });
		assert.deepEqual(
			[missions[0].cargo.trait, missions[0].cargo.start, missions[0].secondsLeft],
			['melts', 10, 40]
		);
		assert.deepEqual([missions[1].calm, missions[1].disturbed], [500, true]);
	});
	test('late deliveries pay less, and a quiet trip pays more', () => {
		const pay = (changes, more) =>
			landWith({ ...taken(load({}, changes), 1), ...more }, at, flying({})).mission.pay;
		assert.equal(pay({ seconds: 60 }), 1000);
		assert.equal(pay({ seconds: 60 }, { secondsLeft: 0 }), 1000 * LATE_PAY);
		assert.equal(pay({ calm: 500 }), 1500);
		assert.equal(pay({ calm: 500 }, { disturbed: true }), 1000);
	});
});

describe('The jobs on the board', () => {
	test('every kind comes up, is the same for everyone and says what the catch is', () => {
		const kinds = new Set();
		for (const { offer } of special) {
			if (offer.tow) continue;
			kinds.add(offer.cargo.trait ?? (offer.seconds ? 'timed' : 'calm'));
			assert.ok(!/[{}]|undefined/.test(offer.description + offer.title), offer.description);
			assert.ok(factsOf(offer, 1).length > 3 && tagsOf(offer).length > 2);
			if (offer.seconds) assert.ok(!SPECIAL.hidden.includes(offer.to.port));
			if (offer.calm) assert.ok(offer.scan && offer.back);
			else assert.ok(offer.cargo.tons <= CLASS_WORK[offer.sizeClass].tons[1]);
		}
		assert.deepEqual([...kinds].sort(), ['breeds', 'calm', 'melts', 'timed', 'volatile']);
		assert.deepEqual(specialOffersAt(home, start, 5e9), specialOffersAt(home, start, 5e9));
		const ids = special.map(({ offer }) => offer.id);
		assert.equal(new Set(ids).size, ids.length);
	});
	test('the usual board is as it was, with these next to it', () => {
		const usual = boardAt(home, start, 5e9).map(({ id }) => id);
		assert.ok(specialOffersAt(home, start, 5e9).every(({ id }) => !usual.includes(id)));
	});
	test('no load is too big for every ship of its class', () => {
		for (const [id, { tons }] of Object.entries(CLASS_WORK)) {
			const holds = Object.values(SHIPS)
				.filter((ship) => !ship.special && !ship.notSold && sizeClassOf(ship).id === id)
				.map(({ specs }) => specs.cargo);
			assert.ok(tons[1] <= Math.max(...holds), `${id}: ${tons[1]} t, ${Math.max(...holds)} t`);
		}
	});
	test('nothing is sent to a port that only lets some pilots land', () => {
		for (const { system, port } of PORTS)
			for (const to of portsWithin(system, port, MISSIONS.reach))
				assert.equal(to.port.standing, undefined, to.port.id);
	});
	test('no job gives away a place that’s meant as a surprise, but they have jobs of their own', () => {
		const surprises = PORTS.filter(({ port }) => isSurprise(port));
		assert.ok(surprises.length);
		for (const { system, port } of PORTS) {
			for (const to of portsWithin(system, port, MISSIONS.farReach))
				assert.ok(!isSurprise(to.port), `${port.id} to ${to.port.id}`);
			for (const to of systemsNear(system, MISSIONS.reach))
				assert.ok(to.system === system || !hasSurprise(to.system), `${port.id} to ${to.system.id}`);
		}
		for (const { system, port } of surprises) {
			const boards = Array.from({ length: 20 }, (_, i) => i * MISSIONS.boardMs);
			assert.ok(boards.flatMap((now) => boardAt(system, port, now)).length, port.id);
		}
	});
	test('scientists fit in a ship with probes', () => {
		const { offer } = special.find(({ offer }) => offer.calm);
		assert.equal(cantTake({ ...NEW_PILOT, missions: [] }, offer), null);
		assert.ok('probes' in effectsOf(hauler));
	});
});

describe('In a game', () => {
	async function join(changes) {
		storage.reset();
		storage.pilots.set('pilot', {
			...structuredClone(NEW_PILOT),
			ship: hauler,
			introduced: true,
			system: 'home',
			landed: null,
			...changes
		});
		const sent = [];
		const room = {
			players: new Map(),
			send: (_, message) => sent.push(structuredClone(message)),
			sendAll: (_, message) => sent.push(structuredClone(message))
		};
		const player = { id: 'pilot', name: 'Pilot', connected: true, guest: false, rights: [] };
		room.players.set('pilot', player);
		const game = orbitalVelocity.createRoom(room);
		game.join(player);
		await setImmediate();
		const update = (system, more = {}) =>
			game.message(player, {
				type: 'ship',
				system,
				...ship({ shipClass: hauler.shipClass, ...more })
			});
		update('home');
		return {
			game,
			player,
			update,
			say: (more) => game.message(player, { type: 'mission', ...more }),
			last: (type) => sent.findLast((message) => message.type === type)
		};
	}

	test('volatile cargo goes off in space and is a failed mission', async () => {
		const missions = [taken(load({ trait: 'volatile' }), 1), { ...taken(load({}), 1), id: 'safe' }];
		const { say, last } = await join({ missions });
		say({ blown: true });
		assert.deepEqual(
			last('pilot').missions.map(({ id }) => id),
			['safe']
		);
		assert.equal(last('missions').failed.length, 1);
		assert.equal(last('pilot').record.missionsFailed, 1);
	});
	test('it’s safe in port', async () => {
		const { say, update, last } = await join({ missions: [taken(load({ trait: 'volatile' }), 1)] });
		update('home', { landed: start.id });
		say({ blown: true });
		assert.equal(last('pilot').missions.length, 1);
	});
	test('a fight loses the extra pay once', async () => {
		const { say, last } = await join({ missions: [taken(load({}, { calm: 500 }), 1)] });
		say({ fought: true });
		const news = last('missions');
		say({ fought: true });
		assert.equal(last('missions'), news);
		assert.equal(last('pilot').missions[0].disturbed, true);
	});
	test('the clock runs while the pilot plays and pays a share once it’s up', async (t) => {
		t.mock.timers.enable({ apis: ['Date'], now: 1e12 });
		const { game, update, last } = await join({ missions: [taken(load({}, { seconds: 60 }), 1)] });
		t.mock.timers.tick(20_000);
		game.tick();
		t.mock.timers.tick(41_000);
		game.tick();
		assert.equal(last('pilot').missions[0].secondsLeft, 0);
		assert.equal(last('missions').notes.length, 1);
		update('home', { landed: other.id });
		assert.equal(last('missions').done[0].pay, 1000 * LATE_PAY);
	});
	test('a jump ages what’s in the hold', async () => {
		const missions = [taken(load({ trait: 'melts' }), 1)];
		const { update, last } = await join({ missions, cargo: { fruit: 3 }, ages: { fruit: 4 } });
		const [to] = home.links;
		update('home', { x: 0, y: -4900, jumping: true });
		update(null, { jumping: true });
		update(to, { jumping: true });
		const { cargo, missions: after, day } = last('pilot');
		assert.deepEqual([cargo, after[0].cargo.tons, day], [{ compost: 3 }, 9, 2]);
	});

	const escort = (id, shipClass, jumps = null) => ({
		id,
		shipClass,
		name: id,
		look: `hire-${id}`,
		kind: jumps ? 'contract' : 'permanent',
		jumps
	});
	const own = SHIPS[hauler.shipClass].specs.cargo;
	const extra = SHIPS.handcart.specs.cargo;

	test('escorts add their holds, and only the pilot’s own ship has its specialty’s room', () => {
		const save = { ...NEW_PILOT, ship: hauler, cargo: { water: 1, medical: 1 } };
		const escorts = [escort('a', 'handcart'), escort('b', 'handcart')];
		assert.equal(escortSpaceOf(escorts), extra * 2);
		assert.equal(cargoSpaceOf({ ...save, escorts }), cargoSpaceOf(save) + extra * 2);
		const good = CARGO_GROUPS[SHIPS[hauler.shipClass].specs.specialty].goods[0];
		const alone = { ...save, cargo: {} };
		assert.equal(roomFor({ ...alone, escorts }, good), roomFor(alone, good) + extra * 2);
	});
	test('a ship’s specialty takes a share of the space, whatever else is aboard', () => {
		const good = CARGO_GROUPS[SHIPS[hauler.shipClass].specs.specialty].goods[0];
		const save = { ...NEW_PILOT, ship: { ...hauler, outfits: [] } };
		const { specialtyRoom: times } = SHIPS[hauler.shipClass].specs;
		assert.equal(roomFor(save, good), own * times);
		assert.equal(roomFor(save, 'medical'), own);
		const half = { ...save, cargo: { medical: own / 2 } };
		assert.equal(roomFor(half, good), (own / 2) * times);
		const both = { ...save, cargo: { medical: own / 2, [good]: (own / 2) * times } };
		assert.equal(spaceTaken(both), own);
		assert.equal(roomFor(both, good), 0);
		assert.equal(spaceShort(both, good, 1), 1);
		assert.equal(spaceShort(both, 'medical', 5), 5);
		assert.equal(spaceShort(save, good, own * times + 30 * times), 30);
	});
	test('every load that roomFor allows fits, and a ton more doesn’t', () => {
		const good = CARGO_GROUPS[SHIPS[hauler.shipClass].specs.specialty].goods[0];
		for (const escorts of [[], [escort('a', 'handcart')]])
			for (let special = 0; special <= own * 3; special += 7)
				for (let medical = 0; medical <= own; medical += 11) {
					const cargo = { [good]: special, medical };
					const save = { ...NEW_PILOT, ship: hauler, escorts, cargo };
					if (spaceShort(save, null, 0)) continue;
					for (const more of [good, 'medical']) {
						const tons = roomFor(save, more);
						const filled = { ...save, cargo: { ...cargo, [more]: cargo[more] + tons } };
						assert.equal(spaceShort(filled, null, 0), 0);
						assert.equal(spaceShort(save, more, tons), 0);
						assert.ok(spaceShort(save, more, tons + 1) > 0);
						assert.equal(roomFor(filled, more), 0);
					}
				}
	});
	test('losing an escort spills enough of a specialty to fit the rest', () => {
		const good = CARGO_GROUPS[SHIPS[hauler.shipClass].specs.specialty].goods[0];
		const base = { ...NEW_PILOT, ship: hauler, escorts: [escort('a', 'handcart')] };
		const cargo = { [good]: 100, medical: 0 };
		cargo.medical = roomFor({ ...base, cargo }, 'medical');
		const { save, spilled } = withoutRoom({ ...base, cargo }, []);
		assert.equal(shortWith(save, []), 0);
		assert.equal(spilled[0].good, good);
		assert.equal(save.cargo.medical + (save.cargo[good] ?? 0) < cargo.medical + 100, true);
	});
	test('without an escort the cheapest goods go first, and mission cargo stays', () => {
		const missions = [taken(load({}), 1)];
		const escorts = [escort('a', 'handcart')];
		const base = { ...NEW_PILOT, ship: hauler, missions, escorts };
		const full = { ...base, cargo: { medical: roomFor(base, 'medical') - 5, water: 5 } };
		assert.equal(roomFor(full, 'medical'), 0);
		assert.equal(shortWith(full, []), extra);
		const { save, spilled } = withoutRoom(full, []);
		assert.deepEqual(spilled, [
			{ good: 'water', tons: 5 },
			{ good: 'medical', tons: extra - 5 }
		]);
		assert.equal(save.missions, missions);
		assert.equal(shortWith(save, []), 0);
		assert.deepEqual(withoutRoom({ ...full, cargo: { medical: 1 } }, []).spilled, []);
	});
	test('hiring a hauler costs by the ton at least', () => {
		assert.equal(feesFor('handcart').fee, extra * ESCORTS.leastPerTon.contract);
		assert.equal(feesFor('handcart').keep, extra * ESCORTS.leastPerTon.keep);
	});
	test('an escort can’t be let go with cargo aboard, and a lost one leaves it adrift', async () => {
		const escorts = [escort('a', 'handcart'), escort('b', 'handcart')];
		const cargo = { water: 1, medical: own + extra * 2 - 1 };
		const { game, last, player } = await join({ missions: [], cargo, escorts });
		game.message(player, { type: 'escort', release: 'a' });
		assert.match(last('refused').text, new RegExp(`${extra} t`));
		game.message(player, { type: 'escort', release: 'a', lost: true });
		assert.equal(last('escorts').spilled, extra);
		assert.deepEqual(last('pilot').cargo, { medical: own + extra });
		assert.deepEqual(
			last('pilot').escorts.map(({ id, disabled }) => [id, disabled]),
			[
				['a', true],
				['b', undefined]
			]
		);
		const adrift = last('crates').crates;
		assert.ok(adrift.length && adrift.every(({ good }) => good === 'medical'));
	});
	test('a lost escort can be paid for in port, unless it was on a contract', async () => {
		const escorts = [escort('a', 'handcart'), escort('b', 'handcart', 5)];
		const fee = reviveFee('handcart');
		const { game, last, player, update } = await join({ missions: [], escorts, credits: fee });
		const tell = (more) => game.message(player, { type: 'escort', ...more });
		const roster = () => last('escorts').escorts.map(({ id, disabled }) => [id, !!disabled]);
		tell({ revive: 'a' });
		assert.equal(last('pilot').credits, fee);
		for (const id of ['a', 'a', 'b']) tell({ release: id, lost: true });
		assert.deepEqual(roster(), [['a', true]]);
		assert.equal(last('pilot').record.escortsLost, 2);
		assert.deepEqual(readEscorts(last('escorts').escorts), last('escorts').escorts);
		assert.equal(cargoSpaceOf({ ship: hauler, escorts: last('escorts').escorts }), own);
		tell({ revive: 'a' });
		assert.match(last('refused').text, /at a port/);
		update('home', { landed: start.id });
		const before = last('pilot').credits;
		tell({ revive: 'a' });
		tell({ revive: 'a' });
		assert.deepEqual(roster(), [['a', false]]);
		assert.equal(last('pilot').credits, before - fee);
	});
	test('a contract that runs out leaves what doesn’t fit adrift where the pilot arrives', async () => {
		const escorts = [escort('a', 'handcart', 1)];
		const { update, last } = await join({ missions: [], cargo: { medical: own + extra }, escorts });
		const [to] = home.links;
		update('home', { x: 0, y: -4900, jumping: true });
		update(null, { jumping: true });
		update(to, { jumping: true });
		assert.deepEqual([last('escorts').left, last('escorts').spilled], [['a'], extra]);
		assert.deepEqual(last('pilot').cargo, { medical: own });
		assert.equal(last('crates').system, to);
	});
});
