import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, server, ship, storage } from './game.mjs';

const {
	cantBuyShip,
	hasTruce,
	LICENSE_TECH,
	LICENSES,
	licenseMissing,
	shipLicenses,
	SOLD_LICENSES,
	techOf
} = await data('prices');
const { landingRefused, portFaction } = await data('law');
const { barOffersAt } = await data('missionEncounters');
const { offerOf, portsOf } = await data('missions');
const { STORY_STEPS } = await data('missionStories');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { SHIPS } = await data('ships');
const { sizeClassOf } = await data('sizeClasses');
const { exitsOf, findSystem, SYSTEMS } = await data('systems/index');
const { orbitalVelocity } = await server('orbitalVelocity');

const pilot = { id: 'one', name: 'One', connected: true, guest: false, rights: [] };
const port = findSystem('home').objects.find(({ id }) => id === 'orb-prime');

/** Has the Gutter pass open something for the length of a check. */
function opening(opens, check) {
	const before = LICENSES['gutter-pass'].opens;
	LICENSES['gutter-pass'].opens = opens;
	try {
		check();
	} finally {
		LICENSES['gutter-pass'].opens = before;
	}
}

async function join(save) {
	storage.reset();
	storage.pilots.set(pilot.id, { ...structuredClone(NEW_PILOT), introduced: true, ...save });
	const sent = [];
	const room = orbitalVelocity.createRoom({
		send: (_, message) => sent.push(message),
		sendAll() {}
	});
	room.join(pilot);
	await setImmediate();
	const update = (system, changes) =>
		room.message(pilot, { type: 'ship', system, ...ship(changes) });
	/** Leaves, which saves whatever changed. */
	const saved = () => {
		room.leave(pilot);
		return readPilotSave(storage.pilots.get(pilot.id));
	};
	return { room, update, saved, sent };
}

describe('Licenses', () => {
	test('everything a license opens is in the game', () => {
		const objects = SYSTEMS.flatMap((system) => system.objects);
		const named = (id) => objects.find((object) => object.id === id);
		for (const { opens = {} } of Object.values(LICENSES)) {
			for (const id of opens.ships ?? []) assert.ok(SHIPS[id], id);
			for (const id of opens.ports ?? []) assert.ok(named(id)?.landable, id);
			for (const id of opens.gates ?? []) assert.ok(named(id)?.gateway, id);
		}
	});

	test('every license can be bought or earned', () => {
		const system = findSystem('home');
		const other = system.objects.find((object) => object.landable && object !== port);
		const scene = {
			random: () => 0.5,
			system,
			port,
			places: [{ system, port: other, jumps: 1 }],
			systems: [{ system, jumps: 0 }]
		};
		const earned = STORY_STEPS.flatMap((step) => step.offer(scene)?.license ?? []);
		for (const id of Object.keys(LICENSES))
			assert.ok(SOLD_LICENSES.some((sold) => sold.id === id) || earned.includes(id), id);
	});

	test('ships, ports and truces take the license that lists them', () => {
		assert.equal(licenseMissing('ports', port.id, []), null);
		opening({ ships: ['longhaul'], ports: [port.id], truce: ['pirates'] }, () => {
			assert.match(cantBuyShip(port, SHIPS.longhaul, [], 1), /Gutter pass/);
			assert.doesNotMatch(cantBuyShip(port, SHIPS.longhaul, ['gutter-pass'], 1) ?? '', /pass/);
			assert.match(landingRefused(port, NEW_PILOT), /Gutter pass/);
			assert.equal(landingRefused(port, { ...NEW_PILOT, licenses: ['gutter-pass'] }), null);
			assert.equal(landingRefused(port, { ...NEW_PILOT, dominated: [port.id] }), null);
			assert.equal(hasTruce([], 'pirates'), false);
			assert.equal(hasTruce(['gutter-pass'], 'pirates'), true);
			assert.equal(hasTruce(['gutter-pass'], 'blue'), false);
		});
	});

	test('heavy ships and up take a license, apart from the first three tiers of a career', () => {
		for (const each of Object.values(SHIPS)) {
			const { letter } = sizeClassOf(each);
			if (each.careerTier <= 3) assert.deepEqual(shipLicenses(each), [], each.id);
			else if ('EF'.includes(letter) || each.tier >= 6)
				assert.deepEqual(shipLicenses(each), ['capital-ships']);
			else if (letter === 'D')
				assert.deepEqual(shipLicenses(each), ['heavy-ships', 'capital-ships']);
			else assert.deepEqual(shipLicenses(each), []);
		}
	});

	test('any pilot with the money can buy every ship of tier 1 to 3 at some yard', () => {
		const yards = SYSTEMS.flatMap(({ objects }) => objects.filter((o) => o.shipyard));
		const days = Array.from({ length: 30 }, (_, day) => day + 1);
		const sellersOf = (each) =>
			yards.filter((yard) => days.some((day) => !cantBuyShip(yard, each, [], day)));
		const open = Object.values(SHIPS).filter(
			({ careerTier, notSold, special }) => careerTier <= 3 && !notSold && !special
		);
		assert.ok(open.length);
		for (const each of open) assert.ok(sellersOf(each).length, each.id);
		assert.ok(new Set(sellersOf(SHIPS.caravan).map((yard) => portFaction(yard))).size > 1);
	});

	test('a pilot who had a license that is gone still loads, with the rest', () => {
		const { licenses, credits } = readPilotSave({
			...NEW_PILOT,
			credits: 1234,
			licenses: ['caravan', 'heavy-ships']
		});
		assert.deepEqual([licenses, credits], [['heavy-ships'], 1234]);
	});

	test('only Tally sells the freight license, from +30', async () => {
		const offices = SYSTEMS.flatMap((system) =>
			system.objects
				.filter((o) => o.landable && !o.gateway && techOf(o) >= LICENSE_TECH)
				.map((o) => ({ system: system.id, port: o.id, faction: portFaction(o) }))
		);
		const tally = offices.find(({ faction }) => faction === 'gold');
		const crown = offices.find(({ faction }) => faction === 'white');
		for (const [office, level, sold] of [
			[tally, 29, false],
			[tally, 30, true],
			[crown, 90, false]
		]) {
			const { room, update, saved } = await join({
				system: office.system,
				landed: office.port,
				credits: 1e9,
				standing: { gold: level, white: 90 }
			});
			update(office.system, { landed: office.port });
			room.message(pilot, { type: 'license', license: 'freight-license' });
			assert.equal(saved().licenses.includes('freight-license'), sold);
		}
	});

	test('Tally hires traders from +30, and its gates only know them in a trader ship', async () => {
		const at = SYSTEMS.flatMap((system) =>
			system.objects
				.filter((o) => o.landable && !o.gateway && techOf(o) >= LICENSE_TECH)
				.map((o) => ({ system: system.id, port: o.id, faction: portFaction(o) }))
		).find(({ faction }) => faction === 'gold');
		for (const [shipClass, level, hired] of [
			['handcart', 30, true],
			['handcart', 29, false],
			['courier', 30, false]
		]) {
			const { room, update, saved } = await join({
				system: at.system,
				landed: at.port,
				credits: 0,
				standing: { gold: level },
				ship: newShip(shipClass)
			});
			update(at.system, { landed: at.port, shipClass });
			room.message(pilot, { type: 'license', license: 'tally-staff' });
			assert.equal(saved().licenses.includes('tally-staff'), hired, `${shipClass} ${level}`);
		}
		const gate = LICENSES['tally-staff'].opens.gates[0];
		assert.equal(licenseMissing('gates', gate, ['tally-staff'], 'handcart'), null);
		assert.match(licenseMissing('gates', gate, ['tally-staff'], 'courier').name, /Freight/);
		assert.equal(licenseMissing('gates', gate, ['freight-license'], 'courier'), null);
	});

	test('finishing a mission gives its license once, and a saved mission keeps it', async () => {
		const mission = {
			...offerOf({
				id: 'test',
				kind: 'story',
				title: 'A test',
				description: 'A test',
				done: 'Done',
				from: { system: 'home', port: 'orb-station' },
				to: { system: 'home', port: port.id },
				license: 'mail-corps'
			}),
			deadline: null
		};
		const [kept] = readPilotSave({ missions: [mission] }).missions;
		assert.equal(kept.license, 'mail-corps');
		const [unknown] = readPilotSave({ missions: [{ ...mission, license: 'x' }] }).missions;
		assert.equal(unknown.license, undefined);
		for (const licenses of [[], ['mail-corps']]) {
			const { update, saved } = await join({ landed: null, licenses, missions: [mission] });
			update('home', { landed: null });
			update('home', { landed: port.id });
			const save = saved();
			assert.deepEqual(save.licenses, ['mail-corps']);
			assert.equal(save.missions.length, 0);
		}
	});

	test('the Mail Corps test pays out its pass back where it was taken, not at the pickup', async () => {
		const system = findSystem('home');
		const other = system.objects.find((object) => object.landable && object !== port);
		const step = STORY_STEPS.find(({ id }) => id === 'mail-2');
		const offer = step.offer({
			random: () => 0.5,
			system,
			port,
			places: [{ system, port: other, jumps: 0 }],
			systems: []
		});
		const mission = { ...offer, id: 'story:mail-2', story: 'mail-2', deadline: 9 };
		const { update, saved } = await join({ landed: port.id, missions: [mission] });
		update('home', { landed: port.id });
		update('home', { landed: null });
		update('home', { landed: other.id });
		update('home', { landed: null });
		assert.deepEqual(saved().licenses, []);
		const back = await join({
			landed: null,
			missions: [{ ...mission, visited: true, loaded: true }]
		});
		back.update('home', { landed: null });
		back.update('home', { landed: port.id });
		const save = back.saved();
		assert.deepEqual([save.licenses, save.bits], [['mail-corps'], ['mail-2']]);
	});

	test('a story job that was given up or turned down is offered again on the next landing', async (t) => {
		t.mock.timers.enable({ apis: ['Date'], now: 1.8e12 });
		const [at, bar, story] = SYSTEMS.flatMap((system) =>
			portsOf(system).flatMap((port) =>
				barOffersAt(system, port, Date.now(), NEW_PILOT)
					.filter(({ story, canAbort }) => story && canAbort)
					.map(({ id }) => [system.id, port.id, id])
			)
		)[0];
		const { room, update, sent } = await join({ system: at, landed: bar });
		const offered = () =>
			sent.findLast(({ type }) => type === 'port').bar.some(({ id }) => id === story);
		const landAgain = () => {
			update(at, { landed: null });
			update(at, { landed: bar });
		};
		update(at, { landed: bar });
		assert.ok(offered());
		room.message(pilot, { type: 'mission', refuse: story });
		assert.ok(!offered());
		landAgain();
		assert.ok(offered());
		room.message(pilot, { type: 'mission', accept: story });
		landAgain();
		assert.ok(!offered());
		room.message(pilot, { type: 'mission', abandon: story });
		landAgain();
		assert.ok(offered());
	});

	test('a license that is only earned cannot be bought, and others can', async () => {
		const friendly = Object.fromEntries(
			['white', 'blue', 'gold', 'red', 'green', 'rose', 'teal'].map((id) => [id, 90])
		);
		const [system, office] = SYSTEMS.flatMap((system) =>
			system.objects
				.filter((o) => o.landable && !o.gateway && portFaction(o) && techOf(o) >= LICENSE_TECH)
				.map((o) => [system.id, o])
		).find(([, o]) => friendly[portFaction(o)]);
		const { room, update, saved } = await join({
			system,
			landed: office.id,
			credits: 1e9,
			standing: friendly
		});
		update(system, { landed: office.id });
		room.message(pilot, { type: 'license', license: 'mail-corps' });
		room.message(pilot, { type: 'license', license: 'ordnance' });
		assert.deepEqual(saved().licenses, ['ordnance']);
	});

	test('the server only lets holders of the pass through the mail wormholes', async () => {
		const gate = findSystem('rivet').objects.find(({ id }) => id === 'rivet-mail');
		const exits = exitsOf(gate).map(({ system }) => system);
		assert.deepEqual(exits.sort(), ['muster', 'shoal']);
		for (const licenses of [[], ['mail-corps']]) {
			const { update, saved } = await join({ system: 'rivet', landed: null, licenses });
			const at = { x: gate.x, y: gate.y };
			update('rivet', at);
			update('rivet', { ...at, jumping: true });
			update('shoal', { ...at, jumping: true });
			assert.equal(saved().system, licenses.length ? 'shoal' : 'rivet');
		}
	});
});
