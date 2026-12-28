import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, database, server, ship, storage } from './game.mjs';

const { effectsIn } = await data('conditions');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
const { deliveriesTo, isDerelict, OWN_PROJECTS, PROJECTS, projectIds, stationAt } =
	await data('projects');
const { projectOffersAt } = await data('projectMissions');
const { taken } = await data('missions');
const { ROAMERS, roamerAt, roamerStops } = await data('roamers');
const { moveObjects } = await data('orbits');
const { greetingFrom } = await data('hails');
const { Traffic } = await server('orbitalVelocityTraffic');
const { eventsAt, eventsBetween } = await data('systemEvents');
const { SYSTEMS, pathBetween } = await data('systems/index');
const { orbitalVelocity } = await server('orbitalVelocity');
const { changeWorld } = await server('ovWorldAdmin');
const { eventsKnown } = await server('ovStatus');
const { dropChange, keptProjects, worldChanges } = await server('ovWorld');

const HOUR = 3600_000;
const change = (input) => changeWorld(input, null);
const pilot = (name) => ({ id: name, name, connected: true, guest: false, rights: [] });

async function clean() {
	database.reset();
	storage.reset();
	for (const id of Object.keys(keptProjects())) await dropChange('project', id);
	const { events, roamers } = worldChanges();
	for (const { id } of events) await dropChange('event', id);
	for (const id of Object.keys(roamers)) await dropChange('roamer', id);
	database.reset();
}

function open(t, saves) {
	const names = Object.keys(saves);
	const sent = new Map(names.map((name) => [name, []]));
	const room = orbitalVelocity.createRoom({
		players: new Map(names.map((name) => [name, pilot(name)])),
		send: (to, message) => sent.get(to).push(structuredClone(message)),
		sendAll: (all, message) => all.forEach((to) => sent.get(to).push(structuredClone(message)))
	});
	t.after(() => room.dispose());
	for (const name of names) {
		storage.pilots.set(name, { ...structuredClone(NEW_PILOT), introduced: true, ...saves[name] });
		room.join(pilot(name));
	}
	const last = (name, type) => sent.get(name).findLast((message) => message.type === type);
	return { room, last };
}

const [system, port] = (() => {
	for (const system of SYSTEMS)
		for (const port of system.objects)
			if (
				port.kind === 'station' &&
				port.landable &&
				port.outfitter &&
				!isDerelict(port) &&
				!projectIds().some((id) => PROJECTS[id].port === port.id) &&
				pathBetween(
					system,
					SYSTEMS.find(({ id }) => id === 'home')
				)?.length > 2
			)
				return [system, port];
})();
const goal = {
	do: 'goal',
	id: null,
	port: port.id,
	title: 'Fix the dock',
	about: 'The dock fell off.',
	closes: true,
	needs: 2,
	tons: 3,
	bonus: 100,
	nearest: 1,
	reach: 3,
	supplies: ['rope', ' glue '],
	announce: true
};
const newGoal = () => projectIds().find((id) => !OWN_PROJECTS[id]);
const offersFor = (id) =>
	SYSTEMS.flatMap((from) =>
		from.objects.filter(({ landable }) => landable).flatMap((at) => projectOffersAt(from, at))
	).filter(({ project }) => project === id);

describe('What admins change about the world', () => {
	test('a new community goal closes its station, takes deliveries and opens it again', async (t) => {
		t.after(clean);
		await clean();
		const before = structuredClone(port);
		assert.equal(await change(goal), null);
		const id = newGoal();
		assert.ok(isDerelict(port) && !port.outfitter);
		const [offer] = offersFor(id);
		assert.equal(offer.title, goal.title);
		const carrying = taken(offer, 1);
		assert.equal(readPilotSave({ ...NEW_PILOT, missions: [carrying] }).missions[0].project, id);

		const flying = { system: system.id, landed: null, missions: [carrying] };
		const { room, last } = open(t, { ann: flying, ben: flying });
		await setImmediate();
		assert.ok(last('ann', 'world').world.projects[id]);
		const land = (name) =>
			room.message(pilot(name), { type: 'ship', system: system.id, ...ship({ landed: port.id }) });
		land('ann');
		assert.match(last('ann', 'missions').notes.join(), /1 of the 2/);
		land('ben');
		assert.equal(last('ann', 'projects').finished, id);
		assert.ok(!isDerelict(port));
		assert.deepEqual([port.outfitter, port.description], [before.outfitter, before.description]);

		await change({ do: 'goal-count', id, count: 0 });
		assert.equal(deliveriesTo(id), 0);
		assert.equal(last('ben', 'projects').delivered[id], 0);
		assert.ok(offersFor(id).every((again) => again.id !== offer.id));

		await change({ do: 'goal-end', id, ended: true });
		assert.ok(!PROJECTS[id] && !isDerelict(port) && port.outfitter === before.outfitter);
		assert.equal(last('ann', 'world').world.projects[id], undefined);
		assert.equal(await change({ do: 'goal-delete', id }), null);
	});

	test('goals that can’t work are refused with the reason', async (t) => {
		t.after(clean);
		await clean();
		const refused = async (changes, reason) =>
			assert.match(await change({ ...goal, ...changes }), reason);
		await refused({ port: 'nowhere' }, /Pick a station/);
		await refused({ title: ' ' }, /title/);
		await refused({ supplies: [] }, /supplies/);
		await refused({ needs: 0 }, /deliveries/);
		await refused({ nearest: 3, reach: 2 }, /jumps/);
		await refused({ port: OWN_PROJECTS['tidewrack-depot'].port }, /already/);
		await refused({ port: 'orb-station' }, /New pilots/);
		await refused({ id: '__proto__' }, /gone/);
		assert.match(await change({ do: 'goal-count', id: 'constructor', count: 1 }), /gone/);
		assert.match(await change({ do: 'goal-delete', id: 'tidewrack-depot' }), /ended/);
		assert.equal(await change({ do: 'toString' }), 'Unknown change');
		assert.deepEqual(database.writes, []);
	});

	test('events begin for everyone who’s playing, and end when they’re called off', async (t) => {
		t.after(clean);
		await clean();
		const { last } = open(t, { ann: {} });
		await setImmediate();
		const now = Date.now();
		const festival = {
			do: 'event',
			id: null,
			kind: 'festival',
			system: 'home',
			start: null,
			end: now + HOUR,
			announce: true
		};
		assert.equal(await change(festival), null);
		const mine = () => eventsKnown(Date.now()).find(({ added }) => added);
		assert.match(last('ann', 'world').news, /^Festival in the/);
		assert.equal(last('ann', 'world').world.events[0].id, mine().id);
		assert.ok(eventsAt(Date.now()).some(({ id }) => id === mine().id));
		await change({ ...festival, id: mine().id, kind: 'blockade' });
		assert.equal(mine().kind, 'blockade');
		assert.ok(effectsIn('home', Date.now()).scans);
		await change({ do: 'event-end', id: mine().id });
		assert.equal(mine(), undefined);
		assert.match(await change({ ...festival, end: now - 1 }), /72 hours/);
		assert.match(await change({ ...festival, system: 'nowhere' }), /system/);
	});

	test('one that’s planned is told of when it begins', async (t) => {
		t.after(clean);
		await clean();
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		const { room, last } = open(t, { ann: {} });
		await setImmediate();
		await change({
			do: 'event',
			id: null,
			kind: 'blockade',
			system: 'home',
			start: now + HOUR,
			end: now + 2 * HOUR,
			announce: true
		});
		room.tick();
		assert.equal(last('ann', 'world').news, undefined);
		now += HOUR + 2000;
		room.tick();
		assert.match(last('ann', 'world').news, /^Blockade/);
	});

	test('an event the clock brings can be called off before or while it’s on', async (t) => {
		t.after(clean);
		await clean();
		const now = Date.now();
		const known = eventsKnown(now);
		assert.ok(known.length && known.every(({ added }) => !added));
		for (const { id } of known) assert.equal(await change({ do: 'event-end', id }), null);
		const later = Date.now() + 1;
		assert.deepEqual(eventsBetween(later, now + 6 * HOUR), []);
	});

	test('travelling pilots go where they’re sent, wander on, and stay away until they’re back', async (t) => {
		t.after(clean);
		await clean();
		for (const roamer of ROAMERS) {
			const { id } = roamer.pilot;
			const own = roamerAt(roamer, Date.now()).system;
			const to = SYSTEMS.find((one) => one.traffic && one !== own && one.links.length);
			assert.equal(await change({ do: 'roamer', id, system: to.id }), null);
			const at = Date.now();
			assert.equal(roamerAt(roamer, at).system, to);
			const places = Array.from({ length: 23 }, (_, i) => roamerAt(roamer, at + i * HOUR));
			assert.ok(new Set(places.map(({ system }) => system)).size > 3, id);
			assert.ok(roamerAt(roamer, at + 25 * HOUR));
			await change({ do: 'roamer', id, system: null });
			assert.equal(roamerAt(roamer, Date.now()), null);
			await change({ do: 'roamer-back', id });
			assert.ok(roamerAt(roamer, Date.now()));
		}
		assert.match(await change({ do: 'roamer', id: 'nobody', system: null }), /Nobody/);
		assert.match(
			await change({ do: 'roamer', id: ROAMERS[0].pilot.id, system: 'nowhere' }),
			/system/
		);
	});

	test('a travelling pilot’s ship jumps in where they’re sent and leaves when they’re sent away', async (t) => {
		t.after(clean);
		await clean();
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		const { id } = ROAMERS.find(({ pilot }) => pilot.id === 'two-penny-joe').pilot;
		const place = SYSTEMS.find((one) => one.id === 'home');
		const { room, last } = open(t, { ann: { system: place.id, landed: null } });
		await setImmediate();
		const run = (seconds) => {
			for (let i = 0; i < seconds * 20; i++) {
				now += 50;
				room.tick();
			}
		};
		const here = () => last('ann', 'ships').ships.some(({ pilot }) => pilot === id);
		await change({ do: 'roamer', id, system: null });
		room.message(pilot('ann'), { type: 'ship', system: place.id, ...ship({}) });
		run(1);
		assert.ok(!here());
		await change({ do: 'roamer', id, system: place.id });
		run(2);
		assert.ok(here());
		await change({ do: 'roamer', id, system: null });
		run(90);
		assert.ok(!here());
	});

	test('a travelling pilot’s next stops follow on from each other, past midnight too', () => {
		const midnight = Date.UTC(2026, 0, 3);
		for (const roamer of ROAMERS)
			for (const now of [midnight - 12 * 3600_000, midnight - 1200_000, midnight - 1000]) {
				const stops = roamerStops(roamer, now);
				assert.equal(stops.length, 4);
				assert.ok(stops[0].until > now);
				for (const [i, { system, since, until }] of stops.entries()) {
					for (const at of [since, (since + until) / 2, until - 1]) {
						const place = roamerAt(roamer, at);
						assert.equal(place.system, system);
						assert.notEqual(place.phase, 'jumping');
					}
					if (!i) continue;
					const gap = since - stops[i - 1].until;
					assert.ok(gap === 8000 || since === midnight, `${roamer.pilot.name}: ${gap}`);
				}
			}
	});

	test('a travelling pilot’s ship is there for the whole stay, whenever someone turns up', () => {
		const STEP = 0.1;
		for (const roamer of ROAMERS) {
			let at = Date.UTC(2026, 0, 2, 12);
			const first = roamerAt(roamer, at).until;
			const { system, since, until } = roamerAt(roamer, first + 10_000);
			const here = (traffic) => traffic.traders.some(({ pilot }) => pilot === roamer.pilot.id);
			for (const share of [0.1, 0.6, 0.95]) {
				at = Math.min(since + (until - since) * share, until - 100_000);
				const traffic = new Traffic(system, at);
				assert.ok(here(traffic), `${roamer.pilot.name} at ${share}`);
				for (; at < until - 90_000; at += STEP * 1000) {
					moveObjects(system.objects, at);
					traffic.step(at, STEP);
					assert.ok(here(traffic), `${roamer.pilot.name} left ${(until - at) / 1000} s early`);
				}
				for (; at < until + 300_000 && here(traffic); at += STEP * 1000) {
					moveObjects(system.objects, at);
					traffic.step(at, STEP);
				}
				assert.ok(!here(traffic), `${roamer.pilot.name} is still there`);
			}
		}
	});

	test('named pilots park next to a port, clear of it, where everyone can see them', () => {
		const place = { ...structuredClone(SYSTEMS.find(({ id }) => id === 'home')), traffic: null };
		for (const id of ['two-penny-joe', 'captain-vesper']) {
			let at = Date.UTC(2026, 0, 2, 12);
			moveObjects(place.objects, at);
			const traffic = new Traffic(place, at);
			traffic.invite(id, at);
			const [trader] = traffic.traders;
			let parked = 0;
			for (let i = 0; i < 12_000 && traffic.traders.includes(trader); i++) {
				moveObjects(place.objects, (at += 50));
				traffic.step(at, 0.05);
				assert.equal(trader.ship.landed, null);
				if (trader.plan.kind !== 'wait') continue;
				parked++;
				const { x, y, radius } = trader.plan.port;
				assert.ok(Math.hypot(trader.ship.x - x, trader.ship.y - y) > radius);
			}
			assert.ok(parked > 500, `${id} parked for ${parked / 20} s`);
		}
	});

	test('Milo and Mochi are with Lefty the Dingo every time, each in their own ship', (t) => {
		const place = { ...structuredClone(SYSTEMS.find(({ id }) => id === 'home')), traffic: null };
		const at = Date.UTC(2026, 0, 2, 12);
		const traffic = new Traffic(place, at);
		for (let visit = 0; visit < 50; visit++) {
			traffic.invite('lefty-the-dingo', at);
			const gang = traffic.traders.filter(({ leader }) => leader);
			const called = (name) =>
				gang.filter((one) => one.name === name).map(({ ship }) => ship.shipClass);
			assert.deepEqual(called('Milo'), ['knucklebone']);
			assert.deepEqual(called('Mochi'), ['hambone']);
			assert.equal(gang.length, 2);
			assert.ok(gang.every(({ pilot }) => !pilot));
		}
		t.mock.method(Math, 'random', () => 0);
		const say = (name) => greetingFrom({ name, shipClass: 'knucklebone' });
		for (const name of ['Milo', 'Mochi']) assert.equal(say(name), say('Somebody escort'));
	});

	test('a change that can’t be written down isn’t made', async (t) => {
		t.after(clean);
		await clean();
		database.down = true;
		await assert.rejects(change(goal));
		assert.equal(newGoal(), undefined);
		assert.ok(!isDerelict(port));
	});
});
