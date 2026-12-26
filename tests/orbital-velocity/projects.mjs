import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, database, server, ship, storage } from './game.mjs';

const { marketOf } = await data('goods');
const { portFaction } = await data('law');
const { barOffersAt } = await data('missionEncounters');
const { boardAt, cantTake, factsOf, portsOf, taken } = await data('missions');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
const { projectOffersAt } = await data('projectMissions');
const { deliveriesTo, isDerelict, isFinished, projectIds, projectPort, PROJECTS, setDeliveries } =
	await data('projects');
const { findSystem, pathBetween, SYSTEMS } = await data('systems/index');
const { orbitalVelocity } = await server('orbitalVelocity');

const id = 'tidewrack-depot';
const { needs } = PROJECTS[id];
const { system, port } = projectPort(id);
const home = findSystem('home');
const orbStation = home.objects.find((object) => object.id === 'orb-station');
const quillon = findSystem('quillon');
const supplier = quillon.objects.find((object) => object.id === 'quillon-station-1');

const pilotNamed = (name) => ({ id: name, name, connected: true, guest: false, rights: [] });
const carrying = () => ({ ...taken(projectOffersAt(quillon, supplier)[0], 1) });
const rows = (count) => Array.from({ length: count }, () => ({ project: id, pilot: 'someone' }));

function start(t, delivered = 0) {
	storage.reset();
	database.reset();
	database.rows.ov_project_deliveries = rows(delivered);
	t.after(() => {
		database.reset();
		setDeliveries(id, 0);
	});
}

/** A room and a way to have pilots fly in with a delivery aboard. */
async function openRoom(names, changes = {}) {
	const sent = new Map(names.map((name) => [name, []]));
	const room = orbitalVelocity.createRoom({
		send: (to, message) => sent.get(to).push(structuredClone(message)),
		sendAll: (all, message) => all.forEach((to) => sent.get(to).push(structuredClone(message)))
	});
	for (const name of names) {
		storage.pilots.set(name, {
			...structuredClone(NEW_PILOT),
			introduced: true,
			system: system.id,
			landed: null,
			missions: [carrying()],
			...changes
		});
		room.join(pilotNamed(name));
	}
	await setImmediate();
	const fly = (name, landed) =>
		room.message(pilotNamed(name), { type: 'ship', system: system.id, ...ship({ landed }) });
	const last = (name, type) => sent.get(name).findLast((message) => message.type === type);
	return { room, sent, fly, last };
}

describe('Shared projects', () => {
	test('each one rebuilds a station that’s in the game, from supplies a new pilot can carry', () => {
		for (const each of projectIds()) {
			assert.equal(projectPort(each)?.port.kind, 'station', each);
			const offers = SYSTEMS.flatMap((from) =>
				portsOf(from).flatMap((at) => projectOffersAt(from, at))
			).filter(({ project }) => project === each);
			assert.ok(offers.length);
			for (const offer of offers) assert.equal(cantTake(NEW_PILOT, offer), null);
			assert.equal(new Set(offers.map((offer) => offer.id)).size, offers.length);
		}
	});

	test('only ports the right number of jumps away have deliveries', () => {
		for (const each of projectIds()) {
			const { nearest, reach } = PROJECTS[each];
			const to = projectPort(each).system;
			assert.ok(nearest >= 1 && nearest <= reach);
			for (const from of SYSTEMS) {
				const jumps = from === to ? 0 : (pathBetween(from, to)?.length ?? Infinity);
				for (const at of portsOf(from))
					assert.equal(
						projectOffersAt(from, at).some(({ project }) => project === each),
						jumps >= nearest && jumps <= reach,
						`${at.id}, ${jumps} jumps`
					);
			}
		}
	});

	test('a pilot can carry one delivery at a time', () => {
		const other = quillon.objects.find((object) => object.id === 'quillon-station-2');
		const [offer] = projectOffersAt(quillon, other);
		assert.equal(cantTake(NEW_PILOT, offer), null);
		assert.match(cantTake({ ...NEW_PILOT, missions: [carrying()] }, offer), /one community goal/);
	});

	test('a derelict station has nothing to offer, and opens after the last delivery', (t) => {
		t.after(() => setDeliveries(id, 0));
		const places = () =>
			Array.from({ length: 30 }, (_, i) => boardAt(home, orbStation, i * 20 * 60_000))
				.flat()
				.filter(({ to }) => to?.port === port.id).length;
		assert.ok(isDerelict(port) && port.landable && !port.powered && !port.outfitter);
		assert.deepEqual(marketOf(port), {});
		assert.equal(portFaction(port), null);
		assert.equal(places(), 0);
		const damage = [port.damage];
		for (let count = 1; count < needs; count++) {
			setDeliveries(id, count);
			assert.ok(isDerelict(port));
			damage.push(port.damage);
		}
		assert.deepEqual(
			damage,
			[...new Set(damage)].sort((a, b) => b - a)
		);
		setDeliveries(id, needs);
		assert.ok(!isDerelict(port) && port.powered && port.outfitter && port.damage === 0);
		assert.ok(Object.keys(marketOf(port)).length);
		assert.equal(portFaction(port), system.faction);
		assert.ok(places() > 0);
		assert.deepEqual(projectOffersAt(quillon, supplier), []);
	});

	test('a delivery under way is kept in the save and says how far along the project is', (t) => {
		t.after(() => setDeliveries(id, 0));
		const [mission] = readPilotSave({ ...NEW_PILOT, missions: [carrying()] }).missions;
		assert.equal(mission.project, id);
		assert.equal(mission.kind, 'project');
		setDeliveries(id, 3);
		assert.ok(factsOf(mission, 1).some(([, value]) => value === `3 of ${needs}`));
	});

	test('different pilots’ deliveries add up, pay, and are written down', async (t) => {
		start(t, needs - 2);
		const { room, sent, fly, last } = await openRoom(['ann', 'ben']);
		assert.equal(last('ann', 'projects').delivered[id], needs - 2);
		const { pay } = carrying();

		fly('ann', port.id);
		assert.equal(last('ann', 'pilot').credits, NEW_PILOT.credits + pay);
		assert.equal(last('ann', 'pilot').missions.length, 0);
		assert.match(last('ann', 'missions').notes.join(), new RegExp(`${needs - 1} of the ${needs}`));
		assert.deepEqual(last('ann', 'port').offers, []);
		assert.deepEqual(last('ann', 'port').bar, []);
		assert.deepEqual(last('ann', 'hires').pilots, []);
		assert.equal(last('ben', 'projects').delivered[id], needs - 1);
		assert.equal(last('ben', 'projects').finished, undefined);

		fly('ben', port.id);
		assert.ok(isFinished(id));
		assert.equal(last('ann', 'projects').finished, id);
		assert.ok(last('ann', 'port').prices.length);
		await setImmediate();
		const written = database.writes.filter(({ table }) => table === 'ov_project_deliveries');
		assert.deepEqual(
			written.map(({ values }) => values[0][0].pilot),
			['ann', 'ben']
		);
		assert.ok(sent.get('ben').length);
		room.leave(pilotNamed('ann'));
		room.leave(pilotNamed('ben'));
	});

	test('a delivery that arrives after the rebuild still pays but isn’t counted', async (t) => {
		start(t, needs);
		const { fly, last } = await openRoom(['ann']);
		fly('ann', port.id);
		assert.ok(last('ann', 'pilot').credits > NEW_PILOT.credits);
		assert.match(last('ann', 'missions').notes.join(), /already rebuilt/);
		assert.deepEqual(database.writes, []);
	});

	test('one made while the database is down is counted and written once it’s back', async (t) => {
		t.mock.method(console, 'error', () => {});
		start(t, 4);
		database.down = true;
		const { Projects } = await server('ovProjects');
		const projects = new Projects(() => {});
		await setImmediate();
		assert.equal(projects.deliver(id, 'ann'), 'counted');
		database.down = false;
		await projects.sync(Date.now() + 60_000);
		assert.equal(deliveriesTo(id), 5);
		assert.equal(database.writes.length, 1);
	});

	test('nobody in a bar sends pilots to a derelict station', () => {
		const offers = Array.from({ length: 60 }, (_, i) =>
			barOffersAt(home, orbStation, i * 20 * 60_000, NEW_PILOT)
		).flat();
		assert.ok(offers.every(({ to }) => to?.port !== port.id));
	});
});
