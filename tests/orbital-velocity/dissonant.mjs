import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, database, logic, page, server, ship, storage } from './game.mjs';

const {
	anomaliesIn,
	canPick,
	DISSONANT,
	DISSONANT_PLACES,
	drainIn,
	easedIn,
	ENTRANCES,
	glimpseAt,
	hiddenLanes,
	isDissonant,
	isSettled,
	LIVABLE,
	perilDamage,
	PERILS,
	placeIn,
	SECTORS,
	sectorOf,
	wayOut
} = await data('dissonant');
const { exitsOf, findSystem, lanesOf, pathBetween, SYSTEMS, systemsWithin } =
	await data('systems/index');
const { withDissonance } = await data('dissonantSave');
const { sectorGasOf } = await data('sectorGas');
const { greetingIn } = await data('systems/dissonant');
const { recordingOf } = await data('relics');
const { systemRadius } = await data('systemEdge');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { STORY_EVENTS } = await data('storyEvents');
const { SHIPS } = await data('ships');
const { isResilient } = await data('shipCareers');
const { sizeClassOf } = await data('sizeClasses');
const { Condition } = await page('shipCondition.ts');
const { garbleText, garblingOf } = await page('garble.ts');
const { Dissonance } = await page('dissonance.ts');
const { Jump } = await logic('jump');
const { cool, warm } = await logic('heat');
const { pathOf, Perils } = await page('perils.ts');
const { ECHO_DELAY } = await data('anomalies');
const { seededRandom } = await logic('random');
const { nearestFriendly } = await page('ownDeath.ts');
const { orbitalVelocity } = await server('orbitalVelocity');

const places = [...DISSONANT_PLACES.values()];

function reached(from, wormholes) {
	const found = new Set([from]);
	for (const id of found) {
		const { lanes, wormhole } = DISSONANT_PLACES.get(id) ?? { lanes: [] };
		for (const next of lanes) found.add(next);
		if (wormholes && wormhole) found.add(wormhole);
	}
	return found;
}

describe('Dissonant space', () => {
	test('all of it can be reached from every way in', () => {
		assert.equal(places.length, 315);
		assert.equal(ENTRANCES.length, 5);
		for (const { outside, inside } of ENTRANCES) {
			assert.ok(SYSTEMS.some(({ id }) => id === outside));
			const found = reached(inside, true);
			for (const { id } of places) assert.ok(found.has(id), `${id} from ${inside}`);
			assert.ok(found.has(LIVABLE));
			assert.deepEqual(hiddenLanes(outside), [inside]);
		}
	});

	test('lanes and wormholes go both ways', () => {
		for (const { id, lanes, wormhole } of places) {
			assert.equal(new Set(lanes).size, lanes.length);
			for (const next of lanes) assert.ok(hiddenLanes(next).includes(id), `${next} to ${id}`);
			if (wormhole) assert.equal(DISSONANT_PLACES.get(wormhole).wormhole, id);
			assert.ok(findSystem(wayOut(id)) && !isDissonant(wayOut(id)));
		}
	});

	test('is on no list of systems and at the end of no route', () => {
		const listed = new Set(SYSTEMS);
		for (const system of SYSTEMS) {
			assert.ok(!isDissonant(system.id));
			assert.ok(!system.links.some(isDissonant), system.name);
			for (const object of system.objects)
				assert.ok(!exitsOf(object).some((exit) => isDissonant(exit.system)), object.name);
		}
		for (const { outside, inside } of ENTRANCES) {
			const [from, to] = [findSystem(outside), findSystem(inside)];
			assert.equal(pathBetween(from, to), null);
			assert.equal(pathBetween(to, from), null);
			assert.ok(systemsWithin(from, 40).every((system) => listed.has(system)));
			assert.deepEqual(systemsWithin(to, 3), [to]);
			assert.ok(lanesOf(from).includes(inside));
			assert.ok(lanesOf(to).includes(outside));
		}
	});

	test('every system can be made, has nobody in it and nowhere to land but the livable and settled ones', () => {
		const ports = [];
		for (const { id, name, wormhole, sector } of places) {
			const system = findSystem(id);
			assert.equal(system, findSystem(id));
			assert.equal(system.name, name);
			assert.equal(system.traffic, null);
			assert.deepEqual(system.links, []);
			assert.ok(Number.isFinite(systemRadius(system)), name);
			assert.ok(system.objects.every(({ x, y, radius }) => [x, y, radius].every(Number.isFinite)));
			const ways = system.objects.filter(({ gateway }) => gateway);
			assert.deepEqual(
				ways.map(({ gateway }) => gateway.system),
				wormhole ? [wormhole] : []
			);
			for (const { id: way, gateway } of ways)
				assert.equal(
					findSystem(gateway.system).objects.find((one) => one.id === gateway.object).gateway
						.object,
					way
				);
			ports.push(...system.objects.filter(({ landable, gateway }) => landable && !gateway));
			if (sector === 'void') assert.equal(system.sky.starDensity, 0);
		}
		const inhabited = places.filter(({ id, settled }) => settled || id === LIVABLE);
		assert.equal(ports.length, inhabited.length);
		for (const { id } of inhabited)
			assert.equal(ports.filter((port) => findSystem(id).objects.includes(port)).length, 1, id);
		for (const port of ports) {
			assert.ok(port.quiet && !port.shipyard && !port.outfitter && !port.postOffice);
			assert.equal(port.market, 'none');
			assert.ok(port.waystation);
		}
		for (const system of SYSTEMS)
			assert.ok(!system.objects.some(({ waystation }) => waystation), system.name);
		const next = nearestFriendly(findSystem(LIVABLE), ship(), NEW_PILOT, () => false);
		assert.ok(next && !isDissonant(next.system.id));
	});

	test('goes easier on explorers', () => {
		const { resilient, shieldSeconds, fuelSeconds } = DISSONANT;
		assert.ok(isResilient('scout') && !isResilient('light-freighter'));
		assert.equal(drainIn(placeIn('null'), true) * shieldSeconds, resilient.drain);
		assert.equal(drainIn(placeIn('blank'), true) * shieldSeconds, resilient.drain * 2);
		assert.equal(drainIn(LIVABLE, true), 0);
		assert.equal(drainIn('home', true), 0);
		assert.ok(resilient.fuelSeconds < fuelSeconds);
		const firstAt = (spacing) => {
			const perils = new Perils(() => 0.5, spacing);
			perils.enter('null');
			const me = { shipClass: 'scout', x: 0, y: 0, vx: 0, vy: 0, angle: 0, thrust: false };
			const { acceleration, maxSpeed, turnRate } = SHIPS.scout.stats;
			const handling = { acceleration, maxSpeed, turnRate };
			const around = { me, length: 46, handling, star: null, planets: [], covered: false };
			let t = 0;
			for (; !perils.shown && t < 200; t += 0.1)
				perils.step(0.1, around, { hurt() {}, hold: () => true });
			return t;
		};
		const [usual, spaced] = [firstAt(), firstAt(() => resilient.spacing)];
		assert.ok(Math.abs(spaced / usual - resilient.spacing) < 0.05);
	});

	test('drains any shield in 5 minutes, in half that in Blank and not at all at the port', () => {
		const at = (sector) => places.find((one) => one.sector === sector && one.id !== LIVABLE).id;
		assert.equal(drainIn(at('null')) * 300, 1);
		assert.equal(drainIn(at('blank')) * 150, 1);
		assert.equal(drainIn(LIVABLE), 0);
		assert.equal(drainIn('home'), 0);
		const drain = drainIn(at('null'));
		for (const size of ['small', 'heavy', 'supercapital']) {
			const [id] = Object.entries(SHIPS).find(([, one]) => sizeClassOf(one).id === size);
			const own = newShip(id);
			const condition = new Condition(own);
			const { shield, health } = condition;
			condition.crew.shields = 1;
			const fly = (seconds, drain) => {
				for (let i = 0; i < seconds * 10; i++) condition.step(0.1, own, 0, { drain });
			};
			fly(150, drain);
			assert.ok(Math.abs(condition.shield / shield - 0.5) < 0.01, id);
			condition.shield = shield;
			fly(149, drain);
			assert.ok(condition.shield > 0 && condition.shield < shield * 0.01, id);
			fly(60, drain);
			assert.equal(condition.shield, 0);
			assert.equal(condition.health, health);
			fly(5, 0);
			assert.ok(condition.shield > 0, id);
		}
		assert.equal(sectorOf('home'), null);
		assert.equal(new Set(places.map(({ sector }) => sector)).size, Object.keys(SECTORS).length);
	});
});

describe('Locking on to a system', () => {
	const start = Date.UTC(2026, 11, 29);
	const STEP = 250;
	const moments = Array.from({ length: 480 }, (_, i) => start + i * STEP);

	/** The seconds of every whole spell that something holds for. */
	function spells(holds) {
		const found = [];
		let since = null;
		for (const [i, now] of moments.entries()) {
			if (holds(now)) since ??= i;
			else if (since !== null) {
				if (since) found.push(((i - since) * STEP) / 1000);
				since = null;
			}
		}
		return found;
	}

	for (const [where, from, stays, gone] of [
		['outside', ENTRANCES[0].outside, [8, 14], [5, 7]],
		['inside', ENTRANCES[0].inside, [25, 35], [4, 4]]
	])
		test(`from ${where}, systems stay and go for as long as they should`, () => {
			const within = (list, [least, most], id) => {
				assert.ok(list.length, id);
				for (const seconds of list)
					assert.ok(seconds >= least - 0.5 && seconds <= most + 0.5, `${id}: ${seconds} s`);
			};
			for (const { id } of places.filter(({ settled }) => !settled)) {
				within(
					spells((now) => canPick(id, from, now)),
					stays,
					id
				);
				within(
					spells((now) => !canPick(id, from, now)),
					gone,
					id
				);
			}
		});

	test('a name is garbled for just as long as its system can’t be picked', () => {
		const { outside, inside } = ENTRANCES[0];
		for (const calm of [false, true])
			for (const from of [outside, inside])
				for (const { id, name } of places.slice(0, 60))
					for (const now of moments) {
						const garbling = garblingOf(id, from, now, calm);
						assert.equal(!garbling, canPick(id, from, now), id);
						if (garbling) assert.equal(garbleText(name, garbling).length, name.length);
					}
	});

	test('normal systems can always be jumped to', () => {
		for (const { id } of SYSTEMS)
			for (const from of ['home', ENTRANCES[0].inside])
				assert.ok(moments.every((now) => canPick(id, from, now)));
	});

	test('it holds still for those who want less motion', () => {
		const { outside, inside } = ENTRANCES[0];
		const ticks = moments.map((now) => garblingOf(inside, outside, now, true)?.tick);
		assert.deepEqual([...new Set(ticks)].sort(), [0, undefined]);
	});
});

describe('Settled systems', () => {
	const settled = places.filter((place) => place.settled).map(({ id }) => id);
	const way = ENTRANCES.find((entrance) => isSettled(entrance.inside));

	test('are in a row from one way in, far from the livable one', () => {
		const jumps = new Map([[LIVABLE, 0]]);
		for (const [id, count] of jumps) {
			const { lanes, wormhole } = DISSONANT_PLACES.get(id) ?? { lanes: [] };
			for (const next of [...lanes, ...(wormhole ? [wormhole] : [])])
				if (!jumps.has(next)) jumps.set(next, count + 1);
		}
		assert.equal(settled.length, 3);
		for (const id of settled) {
			assert.ok(jumps.get(id) >= 27, id);
			assert.ok(!/^DS-/.test(DISSONANT_PLACES.get(id).name));
			assert.ok(pathBetween(findSystem(way.outside), findSystem(id), settled));
			assert.equal(pathBetween(findSystem(way.outside), findSystem(id)), null);
		}
	});

	test('have mild effects, and milder ones for explorers', () => {
		const { mild, resilient, shieldSeconds, anomalies } = DISSONANT;
		for (const id of settled) {
			assert.ok(Math.abs(drainIn(id) * shieldSeconds - mild.drain) < 1e-9);
			assert.ok(Math.abs(drainIn(id, true) * shieldSeconds - mild.drain * resilient.drain) < 1e-9);
			for (const effect of ['damage', 'snow', 'spacing']) {
				assert.equal(easedIn(id)[effect], mild[effect]);
				assert.equal(easedIn(id, true)[effect], mild[effect] * resilient[effect]);
			}
			assert.equal(anomaliesIn(id), mild.anomalies);
			const { weather, more, amount, mix } = sectorGasOf(id);
			assert.ok(!weather && !more && !mix.oddity && amount <= 0.25);
		}
		const usual = placeIn('null');
		assert.ok(!isSettled(usual));
		assert.deepEqual(easedIn(usual), { drain: 1, damage: 1, snow: 1, spacing: 1 });
		assert.equal(anomaliesIn(usual), anomalies);
		assert.equal(anomaliesIn('home'), 1);
	});

	test('greet a pilot once, without saying that there are no ports', async (t) => {
		const start = readPilotSave(pilotAt(way.outside));
		const { jump, say, quit } = await flight(t, start);
		jump(way.outside, way.inside);
		say({ type: 'event', answer: 'dissonant-settled', choice: 0 });
		const { lanes } = DISSONANT_PLACES.get(way.inside);
		const next = lanes.find((id) => isDissonant(id) && !isSettled(id));
		jump(way.inside, next);
		const saved = await quit();
		assert.ok(saved.dissonant.told);
		assert.deepEqual(saved.events, []);
		const [usual, here] = [STORY_EVENTS['dissonant-space'], STORY_EVENTS['dissonant-settled']];
		assert.deepEqual(usual, { ...here, text: [...here.text, 'No ports or ships in range.'] });
		const first = withDissonance(start, way.inside);
		assert.deepEqual(
			first.events.map(({ id }) => id),
			['dissonant-settled']
		);
		assert.equal(withDissonance(first, next).events.length, 1);
	});

	test('have a beacon beside where ships arrive, which greets them', () => {
		const ways = { 'ds-8293': way.outside, 'ds-9441': 'ds-8293', 'ds-5670': 'ds-9441' };
		for (const [id, from] of Object.entries(ways)) {
			const system = findSystem(id);
			const { name, objects } = system;
			const beacon = objects.find(({ stationClass }) => stationClass === 'beacon');
			assert.equal(beacon.name, `${name} Beacon`);
			assert.ok(!beacon.landable && !beacon.waystation && !beacon.gateway && !beacon.orbit);
			assert.ok(beacon.description.includes(name));
			assert.ok(beacon.placedBy);
			assert.deepEqual(recordingOf(beacon), {
				detail: `Map beacon · Put up by ${beacon.placedBy} · Recording`,
				says: beacon.description,
				asks: []
			});
			assert.equal(recordingOf(objects.find(({ waystation }) => waystation)), null);
			const me = ship({ shipClass: 'light-freighter' });
			const jump = new Jump(findSystem(from), system, me, { jumpDistance: 1000 });
			for (let i = 0; i < 6000 && jump.phase !== 'done'; i++)
				jump.step(1 / 60, SHIPS['light-freighter'].stats);
			assert.equal(jump.phase, 'done');
			const away = Math.hypot(me.x - beacon.x, me.y - beacon.y);
			assert.ok(away > 250 && away < 400, `${name}: ${away}`);
			const [star, world] = objects;
			const out = Math.hypot(beacon.x, beacon.y);
			assert.ok(out - beacon.radius > star.radius, name);
			const nearest = world.orbit.distance * Math.cos(world.orbit.tilt) - world.radius;
			assert.ok(out + beacon.radius * 0.5 < nearest, `${name}: ${out} and ${nearest}`);
			assert.deepEqual(greetingIn(system), {
				from: beacon,
				text: `You’re in ${name}. Fuel and repairs at ${world.name}.`
			});
		}
		const oreShip = findSystem('ds-8293').objects.find(({ recording }) => recording);
		assert.equal(recordingOf(oreShip).says, oreShip.description);
		for (const id of [LIVABLE, placeIn('null'), 'home'])
			assert.equal(greetingIn(findSystem(id)), null);
	});

	test('hold still', () => {
		const start = Date.UTC(2026, 11, 29);
		for (const id of settled)
			for (let now = start; now < start + 120_000; now += 250)
				assert.ok(canPick(id, way.outside, now) && !garblingOf(id, way.outside, now, false));
	});

	test('stay on the map of a pilot who has been to them', async (t) => {
		const path = pathBetween(findSystem(way.outside), findSystem('ds-5670'), settled);
		const { jump, quit } = await flight(t, pilotAt(way.outside));
		let from = way.outside;
		for (const { id } of path) {
			assert.ok(jump(from, id));
			from = id;
		}
		const saved = await quit();
		assert.deepEqual(
			saved.dissonant.found,
			path.map(({ id }) => id)
		);
		const read = readPilotSave(JSON.parse(JSON.stringify(saved)));
		assert.deepEqual(read.dissonant, saved.dissonant);
		assert.ok(!read.visited.some(isDissonant));
	});
});

describe('Glimpses of dissonant space', () => {
	test('come every 3 to 5 minutes by the clock, and never of the livable system', () => {
		const start = Date.UTC(2026, 11, 29);
		const { every, lasts } = DISSONANT.glimpse;
		const seen = [];
		let last = null;
		for (let now = start; now < start + 24 * 3_600_000; now += 500) {
			const glimpse = glimpseAt(now);
			if (glimpse && !last) seen.push({ from: now, place: glimpse.place });
			if (glimpse) seen.at(-1).until = now;
			if (glimpse && last) assert.equal(glimpse.place, last.place);
			last = glimpse;
		}
		for (const [i, { from, until, place }] of seen.entries()) {
			assert.ok(Math.abs(until - from - lasts) <= 1000);
			assert.notEqual(place.id, LIVABLE);
			assert.ok(!ENTRANCES.some(({ inside }) => inside === place.id) && !place.settled);
			if (!i) continue;
			const gap = from - seen[i - 1].from;
			assert.ok(gap >= every[0] - 500 && gap <= every[1] + 500, `${gap}`);
		}
		assert.ok(seen.length > 280);
		assert.ok(new Set(seen.map(({ place }) => place.id)).size > 100);
	});
});

const [{ outside, inside }] = ENTRANCES;
const player = { id: 'ann', name: 'Ann', connected: true, guest: false, rights: [] };
const pilotAt = (system, more = {}) => ({
	...structuredClone(NEW_PILOT),
	introduced: true,
	system,
	landed: null,
	...more
});

/** A game with one pilot in it, who gets nothing from chance. */
async function flight(t, save) {
	database.reset();
	storage.reset();
	t.after(() => database.reset());
	t.mock.method(Math, 'random', () => 0.999);
	storage.pilots.set(player.id, structuredClone(save));
	const sent = [];
	const room = orbitalVelocity.createRoom({
		players: new Map([[player.id, player]]),
		send: (_, message) => sent.push(structuredClone(message)),
		sendAll: (_, message) => sent.push(structuredClone(message))
	});
	t.after(() => room.dispose());
	room.join(player);
	await setImmediate();
	const fly = (system, changes = {}) =>
		room.message(player, { type: 'ship', system, ...ship(changes) });
	fly(save.system);
	const all = (type) => sent.filter((message) => message.type === type);
	return {
		fly,
		all,
		holdings: () => all('pilot').at(-1),
		/** Whether the server let the pilot go from where they are to another system. */
		jump(from, to, at = { x: 0, y: -systemRadius(findSystem(from)) }) {
			const before = all('astray').length;
			fly(from, at);
			fly(from, { ...at, jumping: true });
			fly(null, { jumping: true });
			fly(to);
			return all('astray').length === before;
		},
		say: (message) => room.message(player, message),
		async quit() {
			room.leave(player);
			await setImmediate();
			await setImmediate();
			return storage.pilots.get(player.id);
		}
	};
}

describe('Flying in dissonant space', () => {
	const [first, second] = DISSONANT_PLACES.get(inside).lanes.filter(isDissonant);
	const far = places.find(({ id }) => id !== inside && !hiddenLanes(inside).includes(id)).id;

	test('ships can jump in and along its lanes', async (t) => {
		const { jump } = await flight(t, pilotAt(outside));
		assert.ok(jump(outside, inside));
		assert.ok(jump(inside, first));
		assert.ok(jump(first, inside));
		assert.ok(jump(inside, outside));
	});

	test('ships can’t jump where there’s no lane', async (t) => {
		const { jump } = await flight(t, pilotAt(inside));
		assert.ok(!jump(inside, far));
	});

	test('ships can’t get in from anywhere else', async (t) => {
		const { jump } = await flight(t, pilotAt('home'));
		assert.ok(!jump('home', inside));
	});

	test('wormholes lead to each other', async (t) => {
		const { id, wormhole } = places.find((place) => place.wormhole);
		const { jump } = await flight(t, pilotAt(id));
		const by = (system) => {
			const { x, y } = findSystem(system).objects.find(({ gateway }) => gateway);
			return { x, y };
		};
		assert.ok(jump(id, wormhole, by(id)));
		assert.ok(jump(wormhole, id, by(wormhole)));
	});

	test('nothing is kept of a visit but the way in, the message and the achievement', async (t) => {
		const start = readPilotSave(pilotAt(outside));
		const { jump, fly, holdings, say, all, quit } = await flight(t, start);
		jump(outside, inside);
		assert.deepEqual(
			holdings().events.map(({ id }) => id),
			['dissonant-space']
		);
		say({ type: 'event', answer: 'dissonant-space', choice: 0 });
		jump(inside, first);
		jump(first, inside);
		if (second) jump(inside, second) && jump(second, inside);
		assert.ok(
			all('online').every(({ pilots }) => !pilots.some(({ at }) => isDissonant(at?.system)))
		);
		jump(inside, outside);
		fly(outside);
		const saved = await quit();
		assert.deepEqual(saved.dissonant, { found: [inside], told: true });
		assert.deepEqual(saved.visited, start.visited);
		assert.deepEqual(saved.stamps, start.stamps);
		assert.deepEqual(saved.lastPort, start.lastPort);
		assert.deepEqual(saved.events, []);
		const { dissonant, ...rest } = saved;
		assert.ok(dissonant);
		assert.doesNotMatch(JSON.stringify(rest), /ds-\d/i);
	});

	test('a pilot who quits inside comes back in the same system', async (t) => {
		const { jump, quit } = await flight(t, pilotAt(inside));
		jump(inside, first);
		const saved = await quit();
		assert.equal(saved.system, first);
		const read = readPilotSave(JSON.parse(JSON.stringify(saved)));
		assert.equal(read.system, first);
		assert.ok(!read.visited.some(isDissonant));
		assert.ok(!isDissonant(read.lastPort.system));
	});

	test('the port is somewhere to land, but not to come back to', async (t) => {
		const [next] = DISSONANT_PLACES.get(LIVABLE).lanes;
		const { jump, fly, quit } = await flight(t, pilotAt(next));
		jump(next, LIVABLE);
		const port = findSystem(LIVABLE).objects.find(({ landable }) => landable);
		fly(LIVABLE, { landed: port.id, x: port.x, y: port.y });
		const saved = await quit();
		assert.equal(saved.landed, port.id);
		assert.ok(saved.deeds.includes('porch-light'));
		const read = readPilotSave(JSON.parse(JSON.stringify(saved)));
		assert.equal(read.landed, port.id);
		assert.deepEqual(read.lastPort, NEW_PILOT.lastPort);
		const { system, landed, ...rest } = read;
		assert.ok(system && landed);
		assert.doesNotMatch(JSON.stringify(rest), /ds-\d/i);
	});

	test('saves from before it load unchanged', () => {
		const { dissonant, ...old } = readPilotSave(pilotAt('home'));
		assert.deepEqual(dissonant, { found: [], told: false });
		const { dissonant: added, ...read } = readPilotSave(JSON.parse(JSON.stringify(old)));
		assert.deepEqual(added, dissonant);
		assert.deepEqual(read, old);
		const odd = { found: ['home', inside, inside, far], told: 'yes' };
		assert.deepEqual(readPilotSave({ ...old, dissonant: odd }).dissonant, {
			found: [inside],
			told: false
		});
	});

	test('the message has one way to answer it', () => {
		assert.equal(STORY_EVENTS['dissonant-space'].choices.length, 1);
	});
});

describe('What can hurt a ship in dissonant space', () => {
	const KINDS = {
		lightning: 'null',
		whirlpool: 'abyss',
		rocks: 'void',
		crack: 'lacuna',
		flare: 'blank'
	};
	const DT = 0.05;

	const handlingOf = ({ stats }, extra = {}) => ({
		acceleration: stats.acceleration,
		maxSpeed: stats.maxSpeed,
		turnRate: stats.turnRate,
		brakes: false,
		dampeners: false,
		inertialess: false,
		...extra
	});

	/** Flies a ship through a sector until its first danger is over. `flies` says what it does from `react` after it shows. */
	function meet(shipClass, sector, { state, extra, around, flies, seed = 1, seconds = 90 } = {}) {
		const handling = handlingOf(SHIPS[shipClass], extra);
		const { length } = SHIPS[shipClass].stats;
		const me = { shipClass, x: 0, y: 0, vx: 0, vy: 0, angle: 0, thrust: false, ...state };
		const cruises = me.thrust;
		const perils = new Perils(seededRandom(seed));
		perils.enter(sector);
		const hits = [];
		const seen = { from: null, held: 0 };
		const trail = [];
		let move = null;
		let now = 0;
		const signs = {
			hurt: (from) => hits.push({ at: now, from }),
			hold: () => {
				seen.held++;
				return true;
			}
		};
		for (; now < seconds; now += DT) {
			trail.push({ x: me.x, y: me.y });
			if (trail.length > ECHO_DELAY / DT) trail.shift();
			const copy = trail.length + 1 > ECHO_DELAY / DT ? trail[0] : null;
			const world = { star: null, planets: [], overheated: false, covered: false, ...around };
			perils.step(DT, { me, length, handling, copy, ...world }, signs);
			const { shown } = perils;
			if (shown && seen.from === null) seen.from = now;
			if (!shown && seen.from !== null) break;
			if (flies && shown && move === null && shown.age >= PERILS.react)
				move = flies(shown, me, handling);
			const at = pathOf({ ...me, thrust: cruises }, handling, DT, move ?? undefined, DT);
			Object.assign(me, at);
		}
		return { hits, seen, me };
	}

	/** Whatever takes the ship furthest from the course it was on, the way out of the danger. */
	const away = (shown, me, handling) => {
		const left = PERILS[shown.kind].warning - shown.age;
		const kept = pathOf(me, handling, left);
		const [x, y] = [Math.cos(shown.angle), Math.sin(shown.angle)];
		const gains = (move) => {
			const at = pathOf(me, handling, left, move, left);
			if (shown.kind === 'flare') return Math.hypot(at.x - shown.x, at.y - shown.y);
			return (at.x - kept.x) * x + (at.y - kept.y) * y;
		};
		return ['thrust', 'coast', 'left', 'right', 'brake'].sort((a, b) => gains(b) - gains(a))[0];
	};

	const star = { x: 0, y: 3000, radius: 900 };
	const flying = {
		'at rest': ({ stats: _ }) => ({}),
		'at full speed': ({ stats }) => ({ vy: -stats.maxSpeed, thrust: true })
	};

	test('a hit costs the square root of the hull, and can destroy the ship', () => {
		for (const id of ['scout', 'heavy-freighter', 'spearhead']) {
			const condition = new Condition(newShip(id));
			const { hull } = condition;
			const damage = perilDamage(hull);
			assert.ok(Math.abs(damage - Math.sqrt(hull)) < 1e-9);
			const { shield } = condition;
			condition.strike(damage);
			assert.equal(condition.shield, shield - damage);
			assert.equal(condition.health, hull);
			condition.shield = damage / 2;
			condition.strike(damage);
			assert.equal(condition.shield, 0);
			assert.ok(Math.abs(condition.health - (hull - damage / 2)) < 1e-9);
			let hits = 1;
			while (!condition.breaking && hits < 200) {
				condition.strike(damage);
				hits++;
			}
			assert.ok(condition.breaking && condition.health === 0);
			assert.equal(hits, Math.ceil(Math.sqrt(hull) - 0.5 - 1e-9) + 1);
		}
	});

	for (const [kind, sector] of Object.entries(KINDS))
		test(`${kind}: every ship that carries on is hit once, and every one that gets out of the way isn't`, () => {
			const spared = new Set();
			for (const [id, ship] of Object.entries(SHIPS))
				for (const [how, state] of Object.entries(flying))
					for (const seed of [1, 2]) {
						const setup = { state: state(ship), around: { star }, seed };
						if (kind === 'flare' && how === 'at full speed') continue;
						const said = `${id} ${how}, seed ${seed}`;
						const idle = meet(id, sector, setup);
						if (idle.seen.from === null) {
							assert.equal(how, 'at full speed', said);
							spared.add(id);
							continue;
						}
						assert.equal(idle.hits.length, 1, `${said} carries on`);
						const { warning } = PERILS[kind];
						const notice = idle.hits[0].at - idle.seen.from;
						assert.ok(notice >= Math.min(warning, 2) - DT * 2, `${said} had ${notice} s`);
						const clear = meet(id, sector, { ...setup, flies: away });
						assert.equal(clear.hits.length, 0, `${said} gets away`);
					}
			assert.ok(spared.size < Object.keys(SHIPS).length / 6);
		});

	test('it takes nothing but brakes or dampeners to get away in a slow ship at full speed', () => {
		for (const extra of [{ brakes: true }, { dampeners: true }])
			for (const kind of ['lightning', 'whirlpool', 'rocks', 'crack']) {
				const state = { vy: -SHIPS.spearhead.stats.maxSpeed, thrust: true };
				const met = meet('spearhead', KINDS[kind], { state, extra, flies: away });
				assert.ok(met.seen.from !== null && !met.hits.length, kind);
			}
	});

	test('a flare spares ships behind a planet or far from the star', () => {
		const state = {};
		const planet = { x: 0, y: 1200, radius: 200 };
		assert.equal(meet('scout', 'blank', { state, around: { star } }).hits.length, 1);
		const hidden = meet('scout', 'blank', { state, around: { star, planets: [planet] } });
		assert.ok(hidden.seen.from !== null);
		assert.equal(hidden.hits.length, 0);
		const beside = { ...planet, x: 400 };
		assert.equal(meet('scout', 'blank', { around: { star, planets: [beside] } }).hits.length, 1);
		const far = { ...star, y: star.radius + PERILS.flare.reach + 200 };
		const safe = meet('scout', 'blank', { around: { star: far } });
		assert.ok(safe.seen.from !== null);
		assert.equal(safe.hits.length, 0);
	});

	test('the copy hurts a ship that stopped, once it catches up, but none that keeps moving', () => {
		for (const [id, { stats }] of Object.entries(SHIPS)) {
			const stopped = meet(id, 'absent');
			assert.equal(stopped.hits.length, 1, id);
			assert.ok(stopped.hits[0].at - stopped.seen.from >= PERILS.copy.warning - DT * 2);
			const moving = meet(id, 'absent', { flies: () => 'thrust' });
			assert.equal(moving.hits.length, 0, id);
			const state = { vy: -stats.maxSpeed, thrust: true };
			assert.equal(meet(id, 'absent', { state }).hits.length, 0, id);
		}
	});

	test('only a ship that thrusts after being told to hold still is hit', () => {
		const state = { vy: -300, thrust: true };
		const cruising = meet('scout', 'forsaken', { state });
		assert.equal(cruising.seen.held, 1);
		assert.equal(cruising.hits.length, 1);
		const notice = cruising.hits[0].at - cruising.seen.from;
		assert.ok(Math.abs(notice - PERILS.pulse.warning) < DT * 2);
		assert.equal(meet('scout', 'forsaken', { state, flies: () => 'coast' }).hits.length, 0);
		assert.equal(meet('scout', 'forsaken').hits.length, 0);
	});

	test('an overheated ship burns every so often until it has cooled down', () => {
		const perils = new Perils();
		perils.enter('barren');
		const hits = [];
		const me = { x: 0, y: 0 };
		const burn = (seconds, overheated) => {
			for (let t = 0; t < seconds; t += DT)
				perils.step(DT, { me, overheated }, { hurt: () => hits.push(1) });
		};
		burn(60, false);
		assert.equal(hits.length, 0);
		burn(PERILS.burn.warning - 0.2, true);
		assert.equal(hits.length, 0);
		burn(PERILS.burn.warning, true);
		assert.equal(hits.length, 1);
		burn(1, false);
		burn(PERILS.burn.warning - 0.2, true);
		assert.equal(hits.length, 1);
	});

	test('in the Barren engines overheat a ship that never lets off, but not one that coasts', () => {
		const dissonance = new Dissonance(seededRandom(1));
		dissonance.enter(places.find(({ sector }) => sector === 'barren'), 0, false);
		for (const id of Object.keys(SHIPS)) {
			const { heat } = new Condition(newShip(id));
			const fly = (seconds, thrust) => {
				for (let t = 0; t < seconds; t += DT) {
					cool(heat, DT);
					warm(heat, dissonance.heatFor(heat, DT, thrust));
				}
			};
			fly(60, false);
			assert.ok(!heat.over && heat.now < heat.room * 0.52, id);
			fly(8, true);
			assert.ok(!heat.over && heat.now > heat.room * 0.8, id);
			fly(8, true);
			assert.ok(heat.over, id);
			fly(6, false);
			assert.ok(!heat.over, id);
		}
	});

	test('one comes every 40 to 70 s, none right after arriving or while something else goes on', () => {
		const me = { shipClass: 'scout', x: 0, y: 0, vx: 0, vy: 0, angle: 0, thrust: false };
		const handling = handlingOf(SHIPS.scout);
		const around = { me, length: 46, handling, star: null, planets: [], covered: false };
		const signs = { hurt() {}, hold: () => true };
		for (let seed = 1; seed <= 30; seed++) {
			const perils = new Perils(seededRandom(seed));
			perils.enter('null');
			const starts = [];
			let ended = null;
			for (let t = 0; t < 400; t += 0.1) {
				const was = !!perils.shown;
				perils.step(0.1, around, signs);
				if (!was && perils.shown) {
					starts.push(t);
					if (ended !== null) assert.ok(t - ended > 39 && t - ended < 71);
				}
				if (was && !perils.shown) ended = t;
			}
			assert.ok(starts[0] >= PERILS.calm && starts.length >= 5);
			while (!perils.shown) perils.step(0.1, around, signs);
			perils.wait();
			assert.equal(perils.shown, null);
			for (let t = 0; t < PERILS.calm - 0.2; t += 0.1) perils.step(0.1, around, signs);
			assert.equal(perils.shown, null);
			for (let t = 0; t < 100; t += 0.1) perils.step(0.1, { ...around, covered: true }, signs);
			assert.equal(perils.shown, null);
			perils.enter(null);
			for (let t = 0; t < 100; t += 0.1) perils.step(0.1, around, signs);
			assert.equal(perils.shown, null);
		}
	});
});
