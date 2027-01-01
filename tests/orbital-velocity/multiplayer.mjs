import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { close, data, logic, page, server, ship, storage } from './game.mjs';

const { Arrivals } = await page('arrivals.ts');
const { ShipPlayback } = await page('shipPlayback.ts');
const { orbitalVelocity } = await server('orbitalVelocity');
const { Traffic } = await server('orbitalVelocityTraffic');
const { SHIPS } = await data('ships');
const { SPECIAL_PILOTS } = await data('specialPilots');
const { SYSTEM_RADIUS } = await data('space');
const { systemRadius } = await data('systemEdge');
const { bearingTo, findSystem, pathBetween, SYSTEMS } = await data('systems/index');
const { isFriendlyPort } = await data('law');
const { newShip, NEW_PILOT, readPilotSave } = await data('pilotSave');
const { factionOf } = await data('regions');
const { readShipName, renamed } = await data('hangar');
const { cantBuyShip, shipPrice } = await data('prices');
const { costOfLoss, LOSS_SHARE } = await data('shipLoss');
const { NOMAD } = await data('shipCareers');
const { GAME_RULES, SANDBOX_RULES } = await data('gameRules');
const { fuelCapacityOf, readFit } = await data('outfits');
const { moveObjects } = await data('orbits');
const { occluderOf } = await logic('occlusion');
const { seededRandom } = await logic('random');
const { withMoves } = await logic('shipMoves');
const { classOdds, FLEETS, readTraffic, savedTraffic, SHIP_GROUPS, wildShare, WORKBOATS } =
	await data('traffic');
const { ENCOUNTERS, shipHasJob } = await data('missionEncounters');

const isWorkboat = ({ ship }) => !!SHIPS[ship.shipClass].portWorkboat;

describe('Remote ship playback', () => {
	const sample = (at, x, angle = 0) => ship({ id: 'other', at, x, vx: 100, angle });
	test('interpolates at delayed server time across the angle seam despite different clocks', () => {
		const playback = new ShipPlayback();
		playback.receive(1000, 5000, [sample(1000, 0, 2 * Math.PI - 0.1)]);
		playback.receive(1200, 5200, [sample(1200, 20, 0.1)]);
		const other = new Map(playback.positions(5250)).get('other');
		close(other.x, 10);
		close(Math.cos(other.angle), 1);
	});
	test('duplicate and stale samples are ignored and missing updates only coast for one second', () => {
		const playback = new ShipPlayback();
		playback.receive(1000, 1000, [sample(1000, 10)]);
		playback.receive(1100, 1100, [sample(1000, 1000), sample(900, 1000)]);
		const other = new Map(playback.positions(10000)).get('other');
		close(other.x, 110);
	});
	test('departures remove only missing ships, and a jump clears the rest', () => {
		const playback = new ShipPlayback();
		playback.receive(1000, 1000, [sample(1000, 0), { ...sample(1000, 50), id: 'second' }]);
		playback.keep(new Set(['second']));
		assert.deepEqual([...new Map(playback.positions(1100)).keys()], ['second']);
		playback.clear();
		assert.deepEqual([...playback.positions(1200)], []);
	});
	describe('of ships at peace', () => {
		const fly = (calm, until = () => 8000) => {
			const playback = new ShipPlayback();
			const shown = [];
			let heard = 0;
			for (let now = 1000; now < 8000; now += 20) {
				while (heard <= until(now) && heard + (heard % 600 ? 40 : 250) <= now) {
					const t = heard / 1000;
					const turned = { vx: 300 * Math.sin(t), vy: -300 * Math.cos(t), angle: t };
					const [x, y] = [-300 * Math.cos(t), -300 * Math.sin(t)];
					playback.receive(heard, now, [ship({ id: 'npc', at: heard, x, y, ...turned })]);
					heard += 120;
				}
				const [found] = playback.positions(now, () => calm);
				shown.push(found[1]);
			}
			return shown;
		};
		const worstJerk = (shown) =>
			Math.max(
				...shown.slice(2).map((ship, i) => {
					const [one, two] = [shown[i], shown[i + 1]];
					return Math.hypot(ship.x - 2 * two.x + one.x, ship.y - 2 * two.y + one.y);
				})
			);
		test('uneven updates make them jump only if the exact place matters', () => {
			assert.ok(worstJerk(fly(false)) > 2);
			assert.ok(worstJerk(fly(true)) < 0.5);
		});
		test('they stay close to where they should be', () => {
			const exact = fly(false);
			for (const [i, { x, y }] of fly(true).entries())
				assert.ok(Math.hypot(x - exact[i].x, y - exact[i].y) < 40);
		});
		test('a second of silence doesn’t stop them or send them back', () => {
			const shown = fly(true, (now) => (now > 4000 && now < 5500 ? 4000 : now));
			assert.ok(worstJerk(shown) < 2);
			for (const [i, ship] of shown.slice(1).entries()) {
				const [dx, dy] = [ship.x - shown[i].x, ship.y - shown[i].y];
				assert.ok(dx * ship.vx + dy * ship.vy > 0);
			}
		});
		test('they ease to the exact place once a fight starts', () => {
			const playback = new ShipPlayback();
			playback.receive(1000, 1000, [sample(1000, 0)]);
			[...playback.positions(1150, () => true)];
			playback.receive(1200, 1200, [sample(1200, 200)]);
			const at = (now, calm) => new Map(playback.positions(now, () => calm)).get('other').x;
			const before = at(1350, true);
			assert.ok(before < 150);
			assert.ok(at(1351, false) - before < 5);
			close(at(2200, false), 285, 1);
		});
	});
});

describe('Arrival announcements', () => {
	const LEFTY = 'Lefty the Dingo';
	const me = ship({ id: 'me', jumping: true });
	const lefty = ship({ id: 'trader-1', name: LEFTY, pilot: 'lefty-the-dingo', jumping: true });
	const player = ship({ id: 'player', jumping: true });
	const still = (one) => ({ ...one, jumping: false });
	function watch() {
		const arrivals = new Arrivals();
		const see = (ships, flownHere) => {
			arrivals.update([me, ...ships], 'me', () => 'Player', flownHere);
			return arrivals.take();
		};
		return { arrivals, see };
	}
	test('named pilots and players are announced once as they jump in and out, and traders are not', () => {
		const { see } = watch();
		const trader = ship({ id: 'trader-2', name: 'Trader', jumping: true });
		see([]);
		const entered = [`${LEFTY} has entered the system`, 'Player has entered the system'];
		assert.deepEqual(see([lefty, player, trader]), entered);
		assert.deepEqual(see([lefty, player, trader]), []);
		assert.deepEqual(see([still(lefty), player]), []);
		assert.deepEqual(see([lefty]), ['Player has left the system']);
		assert.deepEqual(see([]), [`${LEFTY} has left the system`]);
	});
	test('players who are there already are named in one line, and named pilots are not', () => {
		const { arrivals } = watch();
		const names = { a: 'Ann', b: 'Bob', c: 'Cy' };
		const players = Object.keys(names).map((id) => ship({ id }));
		const arrive = (ships) => {
			arrivals.clear();
			arrivals.update([me, lefty, ...ships], 'me', (id) => names[id] ?? '');
		};
		arrive(players.slice(0, 1));
		assert.deepEqual(arrivals.take(), ['Ann is already in this system']);
		assert.deepEqual(arrivals.take(), []);
		arrive(players);
		assert.deepEqual(arrivals.take(), ['Ann, Bob and Cy are already in this system']);
		arrive([]);
		assert.deepEqual(arrivals.take(), []);
		arrive(players);
		arrivals.update([me, lefty, players[1]], 'me', (id) => names[id] ?? '');
		assert.deepEqual(arrivals.take(), ['Bob is already in this system']);
	});
	test('logging in or out and breaking up are not announced', () => {
		const { see } = watch();
		assert.deepEqual(see([lefty]), []);
		assert.deepEqual(see([lefty, still(player)]), []);
		assert.deepEqual(see([lefty]), []);
		assert.deepEqual(
			see([], (id) => id === lefty.id),
			[]
		);
	});
	test('someone who comes and goes before it could be shown is not mentioned', () => {
		const { arrivals } = watch();
		arrivals.update([me], 'me', () => 'Player');
		arrivals.update([me, player], 'me', () => 'Player');
		arrivals.update([me], 'me', () => 'Player');
		assert.deepEqual(arrivals.take(), []);
	});
	test('a pilot flown by the server is announced coming in and going out', (t) => {
		t.mock.method(Math, 'random', seededRandom(5));
		const system = { ...structuredClone(findSystem('home')), objects: [], traffic: null };
		let now = 100000;
		const traffic = new Traffic(system, now);
		const { see } = watch();
		const look = () =>
			see(traffic.traders.map(({ ship: state, ...who }) => ({ ...who, ...state })));
		look();
		traffic.invite('lefty-the-dingo', now);
		const news = look();
		for (let i = 0; i < 20 * 600 && traffic.traders.length; i++) {
			traffic.step((now += 50), 0.05);
			if (i % 2) news.push(...look());
		}
		news.push(...look());
		assert.deepEqual(news, [`${LEFTY} has entered the system`, `${LEFTY} has left the system`]);
	});
});

describe('NPC traffic', () => {
	test('group weighting adds its share without losing total probability', () => {
		const base = { ...savedTraffic({}), groups: {} };
		const tech = 3;
		const total = (odds) => odds.reduce((sum, [, share]) => sum + share, 0);
		/** The odds with what makes higher tiers rarer taken out. */
		const evened = (traffic) => {
			const odds = classOdds(traffic, tech);
			close(total(odds), 1);
			const even = odds.map(([ship, share]) => [ship.id, share / wildShare(ship, tech)]);
			return new Map(even.map(([id, share]) => [id, share / total(even)]));
		};
		const normal = evened(base);
		const heavy = evened({ ...base, groups: { miners: 1 } });
		const { ships } = SHIP_GROUPS.miners;
		const share = ships.miner / Object.values(ships).reduce((sum, weight) => sum + weight, 0);
		close(heavy.get('miner'), (normal.get('miner') + share) / 2);
		close(heavy.get('shuttle'), normal.get('shuttle') / 2);
		close(heavy.get('defense-platform'), 0);
	});
	test('a ship only one faction flies never comes where that faction has no traffic', () => {
		const share = (factions) =>
			new Map(classOdds({ ...savedTraffic({}), factions }, 3).map(([s, p]) => [s.id, p])).get(
				'nacre'
			);
		assert.equal(share({ blue: 1 }), 0);
		assert.ok(share({ blue: 1, white: 1 }) > 0);
	});
	test('every ship turns up somewhere, but for the pod and the suit', () => {
		const seen = new Set([...SPECIAL_PILOTS.map(({ ship }) => ship), ...Object.keys(WORKBOATS)]);
		for (const { ships } of Object.values(SHIP_GROUPS))
			for (const id of Object.keys(ships)) seen.add(id);
		for (const { lead, escorts } of FLEETS)
			for (const id of [lead, ...escorts.map(({ ship }) => ship)]) seen.add(id);
		const missing = Object.values(SHIPS)
			.filter(({ id, escortOf, flags }) => !escortOf && !flags.stationary && !seen.has(id))
			.map(({ id }) => id);
		assert.deepEqual(missing.sort(), ['dinghy', 'onesie', 'wren']);
	});
	test('bad traffic edits are rejected while partial old files keep their valid settings', () => {
		const good = savedTraffic({});
		assert.deepEqual(readTraffic(good), good);
		for (const bad of [
			{ groups: { retired: 1 } },
			{ every: [40, 10] },
			{ most: -1 },
			{ ships: { miner: NaN } },
			{ factions: { blue: 12 } }
		]) {
			assert.equal(readTraffic({ ...good, ...bad }), null);
		}
		const kept = savedTraffic({ traffic: { most: 2, every: [2, 1] } });
		assert.equal(kept.most, 2);
		assert.deepEqual(kept.every, good.every);
	});
	test('a seeded single-class system respects the arrival cap and keeps ships moving', (t) => {
		t.mock.method(Date, 'now', () => 100000);
		t.mock.method(Math, 'random', seededRandom(123));
		const system = structuredClone(findSystem('home'));
		const ships = Object.fromEntries(Object.keys(SHIPS).map((id) => [id, id === 'miner' ? 1 : 0]));
		system.traffic = {
			...savedTraffic({}),
			most: 2,
			every: [1, 1],
			pilots: 0,
			fleets: 0,
			ships,
			groups: {}
		};
		const traffic = new Traffic(system, 100000);
		assert.ok(traffic.traders.length > 0);
		const arrived = new Set();
		for (let i = 1; i <= 400; i++) {
			traffic.step(100000 + i * 50, 0.05);
			const ordinary = traffic.traders.filter((trader) => !isWorkboat(trader));
			assert.ok(ordinary.length <= 2);
			for (const { ship: s, id } of ordinary) {
				assert.equal(s.shipClass, 'miner');
				assert.ok([s.x, s.y, s.vx, s.vy, s.angle].every(Number.isFinite));
				if (!s.jumping && Math.hypot(s.vx, s.vy) > 0) arrived.add(id);
			}
		}
		assert.ok(arrived.size > 0);
	});

	test('traders line up beside a planet that hides their port, and dock once it’s in view', (t) => {
		t.mock.method(Math, 'random', seededRandom(7));
		const system = structuredClone(findSystem('home'));
		system.objects = system.objects.filter(({ id }) => ['orb-prime', 'orb-station'].includes(id));
		const [planet, port] = ['orb-prime', 'orb-station'].map((id) =>
			system.objects.find((object) => object.id === id)
		);
		system.traffic = { ...savedTraffic({}), most: 6, every: [1, 1], pilots: 0, fleets: 0 };
		let now = 100000;
		const traffic = new Traffic(system, now);
		const moved = new Set();
		const waited = new Set();
		const docked = new Set();
		let most = 0;
		for (let i = 0; i < 20 * 900; i++) {
			const before = new Set(traffic.traders.filter(({ ship }) => ship.landed));
			moveObjects(system.objects, (now += 50));
			traffic.step(now, 0.05);
			const hidden = !!occluderOf(port, system.objects);
			const inLine = traffic.traders.filter(({ plan }) => plan.queue);
			assert.ok(hidden || !inLine.length);
			most = Math.max(most, inLine.length);
			for (const trader of inLine) {
				const { x, y, vx, vy } = trader.ship;
				if (Math.hypot(vx, vy) > 0) moved.add(trader.plan.queue);
				else if (moved.has(trader.plan.queue)) {
					waited.add(trader);
					assert.ok(Math.hypot(x - planet.x, y - planet.y) > planet.radius);
				}
			}
			for (const trader of traffic.traders) {
				if (trader.ship.landed !== port.id || before.has(trader)) continue;
				assert.ok(!hidden, 'docked at a hidden port');
				if (waited.has(trader)) docked.add(trader);
			}
			const places = inLine.map(({ plan }) => plan.queue.out);
			assert.equal(new Set(places).size, places.length);
		}
		assert.ok(most > 1, `${most} in line`);
		assert.ok(docked.size > 1, `${docked.size} of ${waited.size} docked after waiting`);
	});

	test('every named pilot sent for jumps in, passes by the player and leaves again', (t) => {
		t.mock.method(Math, 'random', seededRandom(5));
		for (const { id, ship: shipClass } of SPECIAL_PILOTS) {
			const system = { ...structuredClone(findSystem('home')), objects: [], traffic: null };
			let now = 100000;
			const traffic = new Traffic(system, now);
			const near = { x: 300, y: 100 };
			traffic.invite(id, now, near);
			traffic.invite(id, now, near);
			const leads = traffic.traders.filter(({ leader }) => !leader);
			assert.deepEqual(
				leads.map(({ pilot, ship }) => [pilot, ship.shipClass, ship.jumping]),
				[[id, shipClass, true]]
			);
			let closest = Infinity;
			for (let i = 0; i < 6000 && traffic.traders.length; i++) {
				traffic.step((now += 100), 0.1);
				const { x, y } = leads[0].ship;
				closest = Math.min(closest, Math.hypot(x - near.x, y - near.y));
			}
			assert.equal(traffic.traders.length, 0, `${id} stayed`);
			if (!SHIPS[shipClass].flags.stationary) assert.ok(closest < 900, `${id}: ${closest}`);
		}
	});

	test('a ship that is calling a pilot stops for the answer, once for each pilot', (t) => {
		t.mock.method(Math, 'random', seededRandom(12));
		const system = structuredClone(findSystem('home'));
		system.traffic = { ...savedTraffic({}), most: 1, every: [1, 1], pilots: 0, fleets: 0 };
		let now = 100000;
		t.mock.method(Date, 'now', () => now);
		const traffic = new Traffic(system, now);
		const trader = traffic.traders.find((one) => !isWorkboat(one));
		trader.id = Array.from({ length: 200 }, (_, i) => `trader-${i}`).find(shipHasJob);
		const run = (seconds) => {
			for (let i = 0; i < seconds * 20; i++) traffic.step((now += 50), 0.05);
		};
		const speed = () => Math.hypot(trader.ship.vx, trader.ship.vy);
		while (trader.plan.kind === 'jump') {
			run(1);
			assert.ok(traffic.traders.includes(trader), 'it left before it could call');
		}
		traffic.leave(trader);

		traffic.call(trader.id, 'one', now);
		run(ENCOUNTERS.call - 5);
		assert.equal(speed(), 0);
		assert.equal(trader.plan.kind, 'leave');

		traffic.answered(trader.id, now);
		traffic.call(trader.id, 'one', now);
		run(ENCOUNTERS.answered - 1);
		assert.equal(speed(), 0);
		run(3);
		assert.ok(speed() > 0);
	});

	describe('a ship that was followed out of a system', () => {
		const busy = (id, changes = {}) => ({
			...structuredClone(findSystem(id)),
			traffic: { ...savedTraffic({}), most: 1, every: [1, 1], pilots: 0, fleets: 0, ...changes }
		});
		function untilJump(traffic, trader, now) {
			for (let i = 0; i < 20 * 600; i++) {
				const party = traffic.partyOf(trader.id);
				if (party) return { party, now };
				traffic.step((now += 50), 0.05);
			}
			assert.fail('it never left');
		}
		const settled = (traffic) => {
			const trader = traffic.traders.find(({ came }) => came);
			trader.passing = true;
			traffic.leave(trader);
			return trader;
		};

		test('comes out in the next one as itself, near the pilot, and keeps going', (t) => {
			t.mock.method(Math, 'random', seededRandom(11));
			let now = 100000;
			let traffic = new Traffic(busy('home'), now);
			const ordinary = () => traffic.traders.find((one) => !isWorkboat(one));
			while (ordinary()?.plan.kind !== 'dock') traffic.step((now += 50), 0.05);
			let trader = ordinary();
			assert.equal(traffic.partyOf(trader.id), null);
			assert.equal(traffic.partyOf('trader-none'), null);
			traffic.leave(trader);
			const { id, name, faction, ship: first } = trader;
			for (let jumps = 0; jumps < 5; jumps++) {
				const left = untilJump(traffic, trader, now);
				now = left.now;
				traffic = new Traffic(busy(left.party.to.id, { most: 0 }), now);
				traffic.bring(left.party, now);
				traffic.bring(left.party, now);
				assert.equal(traffic.traders.filter((one) => one.id === id).length, 1);
				trader = settled(traffic);
				assert.deepEqual([trader.id, trader.name, trader.faction], [id, name, faction]);
				assert.equal(trader.ship.shipClass, first.shipClass);
				assert.equal(trader.ship.jumping, false);
				const links = findSystem(left.party.to.id).links;
				if (links.length > 1) assert.notEqual(trader.plan.to.id, left.party.from.id);
			}
		});

		test('brings its escorts, and shows up where there is no traffic too', (t) => {
			t.mock.method(Math, 'random', seededRandom(3));
			let now = 100000;
			const traffic = new Traffic({ ...busy('home'), traffic: null }, now);
			const fleets = SPECIAL_PILOTS.filter(({ escorted }) => escorted);
			traffic.invite(fleets[0].id, now);
			while (traffic.traders.some(({ plan }) => plan.kind === 'jump'))
				traffic.step((now += 50), 0.05);
			const [lead, ...escorts] = traffic.traders;
			assert.ok(escorts.length);
			traffic.leave(lead);
			const { party } = untilJump(traffic, escorts[0], now);
			assert.equal(party.ships[0], lead);
			const next = new Traffic({ ...busy(party.to.id), traffic: null }, now);
			next.bring(party, now);
			assert.deepEqual(
				next.traders.map(({ id, invited }) => [id, invited]),
				[lead, ...escorts].map(({ id }) => [id, true])
			);
			assert.ok(next.traders.slice(1).every(({ leader }) => leader === next.traders[0]));
			next.step(now + 50, 0.05);
			assert.ok(next.traders.slice(1).every(({ plan }) => plan.kind === 'follow'));
		});
	});
});

const pilot = { id: 'one', connected: true, guest: false, rights: [] };
const guest = { id: 'two', connected: true, guest: true, rights: [] };

function createRoom() {
	storage.reset();
	const deliveries = [];
	const room = orbitalVelocity.createRoom({
		send: (id, message) => deliveries.push({ id, message }),
		sendAll: (ids, message) => {
			for (const id of ids) deliveries.push({ id, message });
		}
	});
	function update(player, changes = {}) {
		room.message(player, { type: 'ship', system: 'home', ...ship(changes) });
	}
	// A reconnect requests the same snapshot as a tick without advancing NPC time. The first update
	// after one may come from anywhere.
	function snapshot(player) {
		deliveries.length = 0;
		room.connection(player);
		return deliveries.find((d) => d.id === player.id && d.message.type === 'ships')?.message;
	}
	return { room, update, snapshot, deliveries };
}

describe('Orbital Velocity room', () => {
	test('everyone in the system sees an anomaly, near someone who is flying, and nobody elsewhere', async (t) => {
		const { room, update, deliveries } = createRoom();
		const others = ['three', 'four'].map((id) => ({ ...guest, id }));
		for (const player of [guest, ...others]) room.join(player);
		await setImmediate();
		update(guest, { x: 500 });
		update(others[0], { x: 500 });
		update(others[1], { x: 500, system: 'ashfall' });
		const later = Date.now() + 1500;
		t.mock.method(Date, 'now', () => later);
		t.mock.method(Math, 'random', () => 0);
		deliveries.length = 0;
		room.tick();
		const told = deliveries.filter(({ message }) => message.type === 'anomaly');
		const at = (id) => told.find((one) => one.id === id)?.message.anomaly;
		assert.equal(at(guest.id).pilot, guest.id);
		assert.deepEqual(at(others[0].id), at(guest.id));
		for (const { id, message } of told)
			if (id === others[1].id) assert.equal(message.anomaly.pilot, id);
	});
	test('a trader is in the next system for whoever jumps after it, and for nobody else', (t) => {
		t.mock.method(Math, 'random', seededRandom(8));
		let now = 100000;
		t.mock.method(Date, 'now', () => now);
		const { room, update, snapshot } = createRoom();
		const other = { ...guest, id: 'three' };
		const ids = (player) => snapshot(player).ships.map(({ id }) => id);
		for (const player of [guest, other]) room.join(player);
		update(guest);
		update(other);
		let leaving;
		for (let i = 0; i < 20 * 900 && !leaving; i++) {
			now += 50;
			room.tick();
			leaving = snapshot(guest).ships.find(({ name, enginesLit, vx }) => name && enginesLit && !vx);
		}
		assert.ok(leaving);
		const [to] = findSystem('home')
			.links.map(findSystem)
			.toSorted((one, two) => {
				const off = (system) => 1 - Math.cos(bearingTo(findSystem('home'), system) - leaving.angle);
				return off(one) - off(two);
			});
		const jump = (player) => {
			for (const system of ['home', null, to.id]) {
				update(player, { system, jumping: true, y: -SYSTEM_RADIUS });
				now += 50;
				room.tick();
			}
		};
		jump(other);
		assert.ok(!ids(other).includes(leaving.id));
		room.message(guest, { type: 'chase', ship: leaving.id });
		jump(guest);
		const found = snapshot(guest).ships.find(({ id }) => id === leaving.id);
		assert.deepEqual([found.name, found.shipClass], [leaving.name, leaving.shipClass]);
		assert.ok(ids(other).includes(leaving.id));
	});
	test('waits for account loading, rejects malformed movement and bounds real updates', async () => {
		const { room, update, snapshot } = createRoom();
		storage.pilots.set(pilot.id, { ship: newShip('scout') });
		room.join(pilot);
		update(pilot);
		assert.equal(snapshot(pilot), undefined);
		await setImmediate();
		update(pilot, {
			x: 3e5,
			y: 4e5,
			vx: 3e4,
			vy: 4e4,
			angle: -Math.PI / 2,
			boost: true,
			retro: true
		});
		const [actual] = snapshot(pilot).ships;
		assert.equal(actual.shipClass, 'scout');
		close(actual.x, systemRadius(findSystem('home')) * 0.6);
		close(actual.y, systemRadius(findSystem('home')) * 0.8);
		close(Math.hypot(actual.vx, actual.vy), SHIPS.scout.stats.maxSpeed);
		close(actual.angle, 1.5 * Math.PI);
		assert.ok(!actual.boost && !actual.retro);
		for (const bad of [
			{ type: 'other' },
			{ x: NaN },
			{ angle: '0' },
			{ vy: Infinity },
			{ system: 'missing' }
		]) {
			update(pilot, bad);
			assert.deepEqual(snapshot(pilot).ships, [actual]);
		}
	});
	test('snapshots exclude pilots in another system and guests never persist', () => {
		const { room, update, snapshot } = createRoom();
		const other = { ...guest, id: 'three' };
		room.join(guest);
		room.join(other);
		update(guest);
		update(other, { system: 'sol', fuel: 40 });
		assert.deepEqual(
			snapshot(guest).ships.map((s) => s.id),
			[guest.id]
		);
		assert.deepEqual(
			snapshot(other).ships.map((s) => s.id),
			[other.id]
		);
		room.leave(other);
		assert.equal(snapshot(other), undefined);
		assert.deepEqual(storage.reads, []);
		assert.deepEqual(storage.writes, []);
	});
	test('ships are listed in full when who is there changes and now and then, and only move in between', (t) => {
		t.mock.method(Math, 'random', seededRandom(2));
		let now = 100000;
		t.mock.method(Date, 'now', () => now);
		const { room, update, deliveries } = createRoom();
		const other = { ...guest, id: 'three' };
		let roster;
		const seen = new Map();
		const tick = () => {
			now += 50;
			deliveries.length = 0;
			room.tick();
			const news = deliveries.filter(
				({ id, message }) => id === guest.id && ['ships', 'moves'].includes(message.type)
			);
			for (const { message } of news) {
				if (message.type === 'ships') roster = message;
				else assert.equal(message.roster, roster.roster);
				const ships = message.type === 'ships' ? message.ships : withMoves(roster.ships, message);
				for (const one of ships) seen.set(one.id, one);
			}
			return news.map(({ message }) => message.type);
		};
		room.join(guest);
		room.join(other);
		update(guest);
		tick();
		update(other, { x: 500 });
		assert.deepEqual(tick(), ['ships']);
		update(other, { x: 512.34, vy: -20.06, angle: 1.23456, thrust: true, unshielded: true });
		const at = now;
		assert.deepEqual(tick(), ['moves']);
		const { x, vy, angle, thrust, retro, unshielded, shipClass, at: movedAt } = seen.get('three');
		assert.deepEqual(
			[x, vy, angle, thrust, retro, unshielded, shipClass, movedAt],
			[512.3, -20.1, 1.235, true, false, true, 'shuttle', at]
		);
		update(other, { landed: 'orb-station' });
		assert.deepEqual(tick(), ['ships']);
		assert.equal(seen.get('three').landed, 'orb-station');
		update(other, { system: 'ashfall' });
		const kinds = Array.from({ length: 70 }, tick).flat();
		assert.ok(kinds.includes('moves'));
		assert.ok(kinds.filter((kind) => kind === 'ships').length >= 1);
		room.leave(other);
		tick();
		assert.ok(!roster.ships.some(({ id }) => id === 'three'));
	});
	test('a player who jumps in and out of the system is announced to those there', () => {
		const { room, update, snapshot } = createRoom();
		const other = { ...guest, id: 'three' };
		const arrivals = new Arrivals();
		const look = () => arrivals.update(snapshot(guest).ships, guest.id, () => 'Other');
		room.join(guest);
		room.join(other);
		update(guest);
		update(other, { system: 'ashfall' });
		look();
		update(other, { system: 'ashfall', x: 3000, jumping: true });
		update(other, { system: null, x: 3000, jumping: true });
		look();
		assert.deepEqual(arrivals.take(), []);
		update(other, { x: 3000, jumping: true });
		look();
		assert.deepEqual(arrivals.take(), ['Other has entered the system']);
		update(other, { x: 2000 });
		look();
		assert.deepEqual(arrivals.take(), []);
		update(other, { x: 3000, jumping: true });
		look();
		update(other, { system: null, x: 3000, jumping: true });
		look();
		assert.deepEqual(arrivals.take(), ['Other has left the system']);
	});
	test('a regular jump needs range and cannot exit into an unlinked system', () => {
		const { room, update, snapshot } = createRoom();
		room.join(guest);
		update(guest, { jumping: true });
		assert.equal(snapshot(guest).ships[0].jumping, false);
		update(guest);
		update(guest, { system: 'ashfall' });
		assert.equal(snapshot(guest).system, 'home');
		update(guest, { x: 3000, jumping: true });
		assert.equal(snapshot(guest).ships[0].jumping, true);
		update(guest, { system: null, jumping: true, x: 3000 });
		assert.equal(snapshot(guest), undefined);
		update(guest, { system: null, jumping: true, x: 3000 });
		update(guest, { system: 'crown' });
		assert.equal(snapshot(guest), undefined);
		update(guest, { system: null, jumping: true, x: 3000 });
		update(guest, { system: 'ashfall' });
		assert.equal(snapshot(guest).system, 'ashfall');
	});
	test('a pilot who lost their ship comes back in the system they last landed in, and no other', async () => {
		const { room, update, snapshot } = createRoom();
		const lastPort = { system: 'home', port: 'orb-station' };
		storage.pilots.set(pilot.id, { ...NEW_PILOT, system: 'ember', landed: null, lastPort });
		room.join(pilot);
		await setImmediate();
		update(pilot, { system: 'ember' });
		update(pilot, { system: 'home' });
		assert.equal(snapshot(pilot).system, 'ember');
		update(pilot, { system: 'ember' });
		update(pilot, { system: 'ashfall', returned: true });
		assert.equal(snapshot(pilot).system, 'ember');
		update(pilot, { system: 'ember' });
		update(pilot, { system: 'home', returned: true });
		assert.equal(snapshot(pilot).system, 'home');
		room.leave(pilot);
		const { save } = storage.writes.at(-1);
		assert.deepEqual([save.system, save.landed, save.day], ['home', null, NEW_PILOT.day]);
		assert.deepEqual(save.lastPort, lastPort);
	});
	describe('a pilot who lost their ship and picks a friendly port', () => {
		const lastPort = { system: 'home', port: 'orb-station' };
		const [system, port] = SYSTEMS.filter(
			(one) => !['home', 'ember'].includes(one.id) && !['pirates', null].includes(factionOf(one))
		).flatMap((one) =>
			one.objects
				.filter((object) => isFriendlyPort(object, one, NEW_PILOT))
				.map((object) => [one, object])
		)[0];
		const at = { system: system.id, port: port.id };
		const comeBack = async ({ lost = true, standing = NEW_PILOT.standing, message = { at } }) => {
			const { room, update, snapshot } = createRoom();
			storage.pilots.set(pilot.id, {
				...NEW_PILOT,
				system: 'ember',
				landed: null,
				lastPort,
				standing
			});
			room.join(pilot);
			await setImmediate();
			update(pilot, { system: 'ember' });
			if (lost) room.message(pilot, { type: 'record', event: 'lost' });
			room.message(pilot, { type: 'respawned', ...message });
			update(pilot, { system: system.id, returned: true });
			return { update, now: () => snapshot(pilot)?.system };
		};

		test('comes back there once, and can still fly on from it', async () => {
			const { update, now } = await comeBack({});
			assert.equal(now(), system.id);
			update(pilot, { system: system.id, returned: true });
			update(pilot, { system: null, jumping: true });
			update(pilot, { system: 'home', returned: true });
			update(pilot, { system: system.id, returned: true });
			assert.notEqual(now(), system.id);
		});
		test('stays put if nothing was lost, or the port is hostile, unknown or left out', async () => {
			const hostile = { ...NEW_PILOT.standing, [factionOf(system)]: -1000 };
			for (const refused of [
				{ lost: false },
				{ standing: hostile },
				{ message: {} },
				{ message: { at: 5 } },
				{ message: { at: { ...at, port: 'nowhere' } } },
				{ message: { at: { system: 'home', port: port.id } } }
			]) {
				const { now } = await comeBack(refused);
				assert.equal(now(), 'ember', JSON.stringify(refused));
			}
		});
		test('can still go to the last port instead', async () => {
			const { update, now } = await comeBack({ message: {} });
			update(pilot, { system: 'home', returned: true });
			assert.equal(now(), 'home');
		});
	});
	test('a lost ship and its damage outlast a reload, until the pilot respawns and lands', async () => {
		const killer = {
			name: 'Zenith 2',
			detail: 'Zenith · Pirates',
			weapon: 'Missile',
			shield: 5,
			hull: 40
		};
		const report = {
			killer,
			shield: 5,
			hull: 40,
			overkill: 12,
			entries: [killer],
			dealt: 45,
			ships: [
				{ shipClass: 'scout', damage: 30 },
				{ shipClass: 'shuttle', damage: 4 }
			]
		};
		const { ship } = NEW_PILOT;
		for (const [outfits, internals] of [
			[ship.outfits, 0.2],
			[['escape-pod'], 0.7]
		]) {
			const { room, update } = createRoom();
			const cargo = { food: 3, water: 2 };
			storage.pilots.set(pilot.id, {
				...NEW_PILOT,
				landed: null,
				cargo,
				ship: { ...ship, outfits }
			});
			const visit = async (play) => {
				room.join(pilot);
				await setImmediate();
				play();
				room.leave(pilot);
				await setImmediate();
				const save = readPilotSave(structuredClone(storage.writes.at(-1).save));
				storage.pilots.set(pilot.id, save);
				return save;
			};
			let save = await visit(() => {
				update(pilot, { x: 400, y: 300 });
				room.message(pilot, { type: 'record', event: 'lost', report });
				update(pilot, { x: 400, y: 300 });
			});
			const fee = Math.round(shipPrice('shuttle') * LOSS_SHARE * NOMAD.pays);
			const pod = internals === 0.7;
			assert.deepEqual(save.loss, { pod, x: 400, y: 300, report, fee, tons: 5 });
			assert.deepEqual([save.credits, save.cargo], [NEW_PILOT.credits - fee, {}]);
			assert.equal(save.internals, internals);
			save = await visit(() => {
				update(pilot);
				room.message(pilot, { type: 'respawned' });
			});
			assert.deepEqual([save.loss, save.internals], [null, internals]);
			save = await visit(() => update(pilot, { landed: 'orb-station' }));
			assert.deepEqual([save.loss, save.internals], [null, 1]);
		}
	});
	test('what a game says destroyed a ship is checked before it is kept', () => {
		const entry = { name: 'x'.repeat(500), detail: 5, weapon: null, shield: -3, hull: Infinity };
		const read = (loss) => readPilotSave({ ...NEW_PILOT, landed: null, loss }).loss;
		const { x, pod, report } = read({ x: 'a', pod: 1, report: { entries: Array(50).fill(entry) } });
		assert.deepEqual([x, pod, report.killer, report.entries.length], [0, false, null, 12]);
		const checked = { name: 'x'.repeat(80), detail: '', weapon: '', shield: 0, hull: 0 };
		assert.deepEqual(report.entries[0], checked);
		assert.equal(read('nonsense'), null);
		assert.equal(readPilotSave({ ...NEW_PILOT, landed: null, internals: 7 }).internals, 1);
	});
	test('the last port landed at is saved, and one that has left the game is where pilots start', async () => {
		const [system, port] = SYSTEMS.filter(({ id }) => id !== 'home').flatMap(({ id, objects }) =>
			objects.filter((object) => object.landable).map((object) => [id, object.id])
		)[0];
		const { room, update } = createRoom();
		storage.pilots.set(pilot.id, { ...NEW_PILOT, system, landed: null });
		room.join(pilot);
		await setImmediate();
		update(pilot, { system, landed: port });
		update(pilot, { system, landed: null });
		room.leave(pilot);
		const { save } = storage.writes.at(-1);
		assert.deepEqual([save.landed, save.lastPort], [null, { system, port }]);
		assert.deepEqual(readPilotSave(save).lastPort, { system, port });
		const gone = { ...save, lastPort: { system, port: 'no-such-port' } };
		assert.deepEqual(readPilotSave(gone).lastPort, NEW_PILOT.lastPort);
	});
	test('losing a ship never takes more than the pilot has, and can be made free', () => {
		const save = { credits: 40, cargo: { food: 3 } };
		assert.deepEqual(costOfLoss(save, 'shuttle', GAME_RULES), { fee: 40, tons: 3 });
		assert.deepEqual(costOfLoss(save, 'shuttle', SANDBOX_RULES), { fee: 0, tons: 0 });
	});
	test('a ship the pilot can’t pay for is refused, and they keep their own', async () => {
		const { room, update } = createRoom();
		const at = { system: 'home', landed: 'orb-station' };
		storage.pilots.set(pilot.id, { ...NEW_PILOT, ...at, introduced: true, credits: 500 });
		room.join(pilot);
		await setImmediate();
		update(pilot, at);
		update(pilot, { ...at, shipClass: 'scout' });
		room.leave(pilot);
		const { save } = storage.writes.at(-1);
		assert.deepEqual([save.ship.shipClass, save.credits], ['shuttle', 500]);
	});
	test('a docked pilot stops and may swap at a shipyard but cannot refit without an outfitter', async () => {
		const tank = 'fuel-tank';
		const [system, yard, ship] = SYSTEMS.flatMap((system) =>
			system.objects
				.filter((object) => object.landable && object.shipyard && !object.outfitter)
				.flatMap((object) =>
					Object.values(SHIPS)
						.filter((ship) => !cantBuyShip(object, ship, [], NEW_PILOT.day))
						.filter(
							({ id }) => id !== 'shuttle' && readFit(id, { ...newShip(id), outfits: [tank] })
						)
						.map((ship) => [system.id, object.id, ship.id])
				)
		)[0];
		const { room, update, snapshot } = createRoom();
		storage.pilots.set(pilot.id, {
			...NEW_PILOT,
			system,
			landed: yard,
			introduced: true,
			credits: shipPrice(ship)
		});
		room.join(pilot);
		await setImmediate();
		update(pilot, { system, landed: yard, vx: 25, vy: 50, thrust: true });
		const [docked] = snapshot(pilot).ships;
		assert.deepEqual([docked.landed, docked.vx, docked.vy, docked.thrust], [yard, 0, 0, false]);
		const { mounts } = newShip(ship);
		update(pilot, { system, landed: yard, shipClass: ship, fit: { mounts, outfits: [tank] } });
		room.leave(pilot);
		const { save } = storage.writes.at(-1);
		assert.deepEqual([save.system, save.landed], [system, yard]);
		assert.deepEqual(save.ship, newShip(ship));
		assert.equal(save.record.shipsBought, 1);
	});
	test('the list of who’s online says what a pilot is up to in port, and only there', async () => {
		storage.reset();
		const sent = [];
		const room = orbitalVelocity.createRoom({
			players: new Map([[pilot.id, pilot]]),
			send: (_, message) => sent.push(message),
			sendAll() {}
		});
		const spotted = () => {
			room.message(pilot, { type: 'who' });
			return sent.at(-1).pilots[0].spot;
		};
		const fly = (landed) =>
			room.message(pilot, { type: 'ship', system: 'home', ...ship({ landed }) });
		room.join(pilot);
		room.message(pilot, { type: 'spot', spot: 'talk' });
		await setImmediate();
		assert.equal(spotted(), undefined);
		fly('orb-station');
		assert.equal(spotted(), 'talk', 'kept from before the pilot was read');
		room.message(pilot, { type: 'spot', spot: 'dice' });
		assert.equal(spotted(), 'dice');
		fly(null);
		assert.equal(spotted(), undefined);
		fly('orb-station');
		for (const spot of [null, 'nowhere', 'toString', 7, undefined]) {
			room.message(pilot, { type: 'spot', spot: 'dice' });
			room.message(pilot, { type: 'spot', spot });
			assert.equal(spotted(), undefined);
		}
	});
	test('a ship named at a yard shows its name to others, and keeps it when saved', async () => {
		const [system, yard] = SYSTEMS.flatMap(({ id, objects }) =>
			objects
				.filter((object) => object.landable && object.shipyard)
				.map((object) => [id, object.id])
		)[0];
		const { room, update, snapshot } = createRoom();
		const hangar = [{ id: 'ship-1', ship: newShip('scout'), system: 'home', port: 'orb-station' }];
		storage.pilots.set(pilot.id, { ...NEW_PILOT, system, landed: yard, hangar });
		room.join(pilot);
		room.join(guest);
		await setImmediate();
		update(guest, { system });
		const seen = () => snapshot(guest).ships.find(({ id }) => id === pilot.id).shipName;
		const rename = (rename, name) => room.message(pilot, { type: 'hangar', rename, name });
		update(pilot, { system, x: 5000 });
		rename('flown', 'Too early');
		assert.equal(seen(), undefined);
		update(pilot, { system, landed: yard });
		assert.equal(seen(), undefined);
		rename('flown', '  Long\n  Way \u202eRound  ');
		rename('ship-1', 'x'.repeat(100));
		update(pilot, { system, landed: yard, fuel: 85 });
		assert.equal(seen(), 'Long Way Round');
		room.leave(pilot);
		const { save } = storage.writes.at(-1);
		assert.equal(save.ship.name, 'Long Way Round');
		assert.equal(save.hangar[0].ship.name.length, 24);
		const read = readPilotSave(structuredClone(save));
		assert.deepEqual(
			[read.ship.name, read.hangar[0].ship.name],
			[save.ship.name, save.hangar[0].ship.name]
		);
		assert.equal(renamed(save.ship, readShipName(' ')).name, undefined);
	});
	test('a legal refit survives disconnect, with the new tank capacity applied before saving', async () => {
		const { room, update } = createRoom();
		room.join(pilot);
		await setImmediate();
		update(pilot, { landed: 'orb-station' });
		const fit = { mounts: [], outfits: ['fuel-tank'] };
		update(pilot, { landed: 'orb-station', fit, fuel: 9999 });
		room.leave(pilot);
		assert.equal(storage.writes.length, 1);
		const ship = { ...newShip('shuttle'), ...fit };
		assert.deepEqual(storage.writes[0].save.ship, { ...ship, fuel: fuelCapacityOf(ship) });
	});
	test('in-flight updates cannot replace the owned ship or fit', async () => {
		const { room, update } = createRoom();
		room.join(pilot);
		await setImmediate();
		update(pilot);
		update(pilot, { shipClass: 'scout', fit: { mounts: [], outfits: ['fuel-tank'] }, fuel: 85 });
		room.leave(pilot);
		assert.deepEqual(storage.pilots.get(pilot.id).ship, { ...NEW_PILOT.ship, fuel: 85 });
	});
	test('a ship that can’t be where its game says is told so, and reconnecting puts that right', async (t) => {
		const { room, update, deliveries } = createRoom();
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		const told = () => deliveries.filter(({ message }) => message.type === 'astray').length;
		const ports = () => deliveries.filter(({ message }) => message.type === 'port').length;
		const landed = { system: 'tidewrack', landed: 'tidewrack-station-1' };
		room.join(pilot);
		await setImmediate();
		update(pilot);
		deliveries.length = 0;
		for (let i = 0; i < 5; i++) update(pilot, landed);
		assert.equal(told(), 1);
		now += 5000;
		update(pilot, landed);
		assert.equal(told(), 2);
		assert.equal(ports(), 0);

		room.connection(pilot);
		deliveries.length = 0;
		update(pilot, landed);
		assert.equal(told(), 0);
		assert.equal(ports(), 1);
		update(pilot, { system: 'sol' });
		assert.equal(told(), 0);
		now += 5000;
		update(pilot, { system: 'sol' });
		assert.equal(told(), 1);
	});
	test('ships can only jump as many systems at once as their class goes, which takes one day', async () => {
		const path = SYSTEMS.map((to) => pathBetween(findSystem('home'), to)).find(
			(systems) => systems?.length === 4
		);
		for (const [shipClass, most] of [
			['shuttle', 1],
			['courier', 2],
			['azimuth', 3]
		])
			for (const [i, to] of path.entries()) {
				const { room, update, deliveries } = createRoom();
				storage.pilots.set(pilot.id, {
					...structuredClone(NEW_PILOT),
					ship: newShip(shipClass),
					landed: null
				});
				room.join(pilot);
				await setImmediate();
				const out = { shipClass, y: -SYSTEM_RADIUS };
				update(pilot, out);
				update(pilot, { ...out, jumping: true });
				update(pilot, { shipClass, system: null, jumping: true });
				update(pilot, { shipClass, system: to.id });
				const astray = deliveries.some(({ message }) => message.type === 'astray');
				assert.equal(astray, i + 1 > most, `${shipClass}, ${i + 1} systems`);
				room.leave(pilot);
				await setImmediate();
				if (!astray) assert.equal(storage.pilots.get(pilot.id).day, NEW_PILOT.day + 1);
			}
	});
	test('throttled saves keep the last system in hyperspace and flush the latest fuel on leave', async (t) => {
		let now = 10000;
		t.mock.method(Date, 'now', () => now);
		const { room, update } = createRoom();
		room.join(pilot);
		await setImmediate();
		update(pilot, { system: 'sol', x: 0, y: -2600, jumping: true });
		update(pilot, { system: null, jumping: true, fuel: 300 });
		room.tick();
		await setImmediate();
		assert.equal(storage.writes.length, 1);
		assert.equal(storage.writes[0].save.system, 'sol');
		assert.equal(storage.writes[0].save.ship.fuel, 300);
		now += 100;
		update(pilot, { system: null, jumping: true, fuel: 250 });
		room.tick();
		assert.equal(storage.writes.length, 1);
		room.leave(pilot);
		assert.equal(storage.writes.length, 2);
		assert.equal(storage.writes[1].save.ship.fuel, 250);
	});
	test('a failed pilot read cannot overwrite the stored save on disconnect', async (t) => {
		const { room, update, snapshot } = createRoom();
		const log = t.mock.method(console, 'error', () => {});
		storage.pilots.set(pilot.id, Promise.reject(new Error('test read failure')));
		room.join(pilot);
		await setImmediate();
		update(pilot, { landed: 'orb-prime', fuel: 11 });
		assert.equal(snapshot(pilot).ships[0].landed, 'orb-prime');
		room.leave(pilot);
		const failures = log.mock.calls.filter((call) =>
			call.arguments.some((part) => part?.message === 'test read failure')
		);
		assert.equal(failures.length, 1);
		assert.deepEqual(storage.writes, []);
	});
});
