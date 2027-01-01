import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, database, page, server, ship, storage } from './game.mjs';

const { adriftFor, FAR_SIDE, HOLLOW_CROWN, isUncharted, PATHFINDER, wayThrough, withRescued } =
	await data('farSide');
const { findSystem, pathBetween, SYSTEMS } = await data('systems/index');
const { barOffersAt, foundMission } = await data('missionEncounters');
const { openSteps, STORY_STEPS } = await data('missionStories');
const { nextStep, taken } = await data('missions');
const { answered, nextEvent } = await data('storyEvents');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { crewAfterBoarding, crewInBar } = await data('crew');
const { nearestFriendly } = await page('ownDeath.ts');
const { orbitalVelocity } = await server('orbitalVelocity');

const far = findSystem(FAR_SIDE.system);
const crown = findSystem(HOLLOW_CROWN.system);
const home = findSystem('home');
const hole = (system) => system.objects.find(({ phenomenon }) => phenomenon === 'black-hole');
const portIn = (system, id) => findSystem(system).objects.find((object) => object.id === id);
const offersIn = (system, port, save) =>
	barOffersAt(findSystem(system), portIn(system, port), Date.now(), save).flatMap((offer) =>
		offer.story ? [offer.story] : []
	);

const job = taken(
	barOffersAt(home, portIn('home', 'orb-station'), Date.now(), {
		...NEW_PILOT,
		bits: ['errand']
	}).find(({ story }) => story === 'into-the-dark'),
	1
);
const searching = { ...NEW_PILOT, missions: [job], bits: ['errand'] };
const aboard = withRescued(searching);
const seated = { ...aboard, crew: { ...aboard.crew, seats: [PATHFINDER] } };

describe('The far side', () => {
	test('is on no list, has no way in but the black hole, and nowhere to land', () => {
		assert.ok(!SYSTEMS.includes(far));
		assert.ok(isUncharted(far.id));
		assert.deepEqual(far.links, []);
		assert.equal(far.traffic, null);
		assert.ok(far.objects.every(({ landable, gateway }) => !landable && !gateway));
		assert.equal(pathBetween(home, far), null);
		for (const { id, links, objects } of SYSTEMS) {
			assert.ok(!links.includes(far.id), id);
			assert.ok(!objects.some(({ gateway }) => gateway?.system === far.id), id);
		}
		const away = SYSTEMS.map(({ map }) => Math.hypot(map.x - far.map.x, map.y - far.map.y));
		assert.ok(Math.min(...away) > 2000);
	});

	test('black holes only let in a pilot on the search, or with the pathfinder seated', () => {
		const at = (save, system) => wayThrough(hole(system), save);
		assert.equal(at(NEW_PILOT, crown), null);
		assert.deepEqual(at(searching, crown), { exit: FAR_SIDE, blocked: null });
		assert.equal(at(aboard, crown), null);
		assert.deepEqual(at(seated, crown), { exit: FAR_SIDE, blocked: null });
		for (const system of SYSTEMS.filter((one) => one !== crown))
			for (const object of system.objects) assert.equal(wayThrough(object, seated), null);
	});

	test('there’s always a way back, which waits for the search and for a seat', () => {
		const back = (save) => wayThrough(hole(far), save);
		assert.match(back(searching).blocked, /been here longer/);
		assert.match(back(aboard).blocked, /needs a crew seat/);
		assert.deepEqual(back(seated), { exit: HOLLOW_CROWN, blocked: null });
		assert.deepEqual(back(NEW_PILOT), { exit: HOLLOW_CROWN, blocked: null });
	});

	test('the wreck is there for the search, and the equipment after it until it’s found', () => {
		const kinds = (save) => adriftFor(save, far).map(({ kind }) => kind);
		assert.deepEqual(kinds(searching), ['wreck']);
		assert.deepEqual(kinds({ ...searching, events: [{ id: 'wreck-found' }] }), []);
		assert.deepEqual(kinds(NEW_PILOT), []);
		assert.deepEqual(kinds(seated), ['equipment']);
		assert.deepEqual(kinds({ ...seated, bits: ['farcall-part'] }), []);
		const found = foundMission('farcall-part', far, seated);
		assert.deepEqual(kinds({ ...seated, missions: [found] }), []);
		assert.equal(found.cargo, null);
		assert.equal(nextStep(found).system, 'partyline');
		assert.deepEqual(adriftFor(searching, crown), []);
	});

	test('a pilot who dies there can come back at a friendly port', () => {
		const place = nearestFriendly(far, ship(), NEW_PILOT, () => false);
		assert.ok(place && !isUncharted(place.system.id));
	});

	test('the pathfinder is only found in the story', () => {
		const { days } = crewAfterBoarding(NEW_PILOT.crew, 'shuttle', 'pirates');
		assert.ok(!(PATHFINDER in days));
		for (const { objects } of SYSTEMS)
			for (const { id } of objects)
				assert.ok(!crewInBar(id, NEW_PILOT).some((one) => one.id === PATHFINDER));
	});

	test('everything about it is still in a save that was read again', () => {
		const save = { ...seated, visited: ['home', FAR_SIDE.system], system: FAR_SIDE.system };
		const read = readPilotSave(structuredClone({ ...save, landed: null }));
		assert.equal(read.system, FAR_SIDE.system);
		assert.ok(read.visited.includes(FAR_SIDE.system));
		assert.deepEqual(read.crew.seats, [PATHFINDER]);
		assert.equal(read.missions[0].rescued, true);
		assert.equal(read.missions[0].canAbort, false);
		assert.deepEqual(read.missions[0].rescue, { who: 'Dov Marlin', ...HOLLOW_CROWN });
	});
});

describe('The story around it', () => {
	test('comes one job after the other, for new and old pilots', () => {
		const old = { ...NEW_PILOT, day: 400, credits: 1e7 };
		for (const save of [NEW_PILOT, old]) {
			assert.ok(offersIn('home', 'orb-station', save).includes('errand'));
			assert.ok(!offersIn('home', 'orb-station', save).includes('into-the-dark'));
			assert.ok(!offersIn('ember', 'ember-station-1', save).includes('errand'));
		}
		const after = { ...NEW_PILOT, bits: ['errand'] };
		assert.ok(!offersIn('home', 'orb-station', after).includes('errand'));
		assert.ok(offersIn('home', 'orb-station', after).includes('into-the-dark'));
		assert.ok(offersIn('ember', 'ember-station-1', after).includes('into-the-dark'));
		assert.ok(!offersIn('ember', 'ember-station-1', searching).includes('into-the-dark'));
	});

	test('the errand waits for the coffee', () => {
		const open = (missions) => openSteps('bar', [], missions).map(({ id }) => id);
		assert.ok(!open([{ id: 'first-job' }]).includes('errand'));
		assert.ok(open([]).includes('errand'));
	});

	test('Farcall’s work starts with the equipment, at Tarazed Observatory', () => {
		const at = (bits) => offersIn('partyline', 'partyline-observatory', { ...NEW_PILOT, bits });
		assert.ok(!at([]).includes('farcall-science-1'));
		assert.ok(at(['farcall-part']).includes('farcall-science-1'));
		assert.ok(
			!offersIn('home', 'orb-station', { ...NEW_PILOT, bits: ['farcall-part'] }).includes(
				'farcall-science-1'
			)
		);
		assert.ok(!openSteps('bar', [], []).some(({ id }) => id === 'farcall-part'));
	});

	test('goes only to places that exist', () => {
		const { to } = STORY_STEPS.find(({ id }) => id === 'farcall-part').offer({ system: far });
		assert.ok(portIn(to.system, to.port).landable);
		assert.ok(portIn('ember', 'ember-station-1').landable);
	});
});

describe('Flying it', () => {
	async function open(t, save) {
		storage.reset();
		database.reset();
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		t.mock.method(Math, 'random', () => 0.99);
		const sent = [];
		const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
		const pilot = { id: 'one', name: 'One', connected: true, guest: false, rights: [] };
		storage.pilots.set(pilot.id, { ...structuredClone(save), introduced: true });
		room.join(pilot);
		await setImmediate();
		const last = (type) => sent.findLast((one) => one.type === type);
		const fly = (system, changes = {}) => {
			now += 2000;
			room.message(pilot, { type: 'ship', system, ...ship(changes) });
		};
		const say = (message) => {
			now += 2000;
			room.message(pilot, message);
		};
		/** Into a black hole at the middle of one system, and out of the other. */
		const through = (from, to) => {
			sent.length = 0;
			fly(from);
			fly(from, { jumping: true });
			fly(null, { jumping: true });
			fly(to, { jumping: true });
			fly(to);
			return !last('astray');
		};
		return { last, fly, say, through };
	}
	const adrift = (save, system) => ({ ...save, system, landed: null, ship: newShip('shuttle') });

	test('without the mission or the pathfinder, the server turns pilots back', async (t) => {
		const { through } = await open(t, adrift(NEW_PILOT, 'crown'));
		assert.equal(through('crown', 'longfall'), false);
	});

	test('there, the wreck, a seat, and back again', async (t) => {
		const { last, fly, say, through } = await open(t, adrift(searching, 'crown'));
		assert.equal(through('crown', 'longfall'), true);
		const [wreck] = last('signals').signals;
		assert.equal(wreck.kind, 'wreck');
		assert.ok(last('pilot').visited.includes('longfall'));

		fly('longfall', { x: wreck.x, y: wreck.y });
		say({ type: 'signal', found: wreck.id });
		assert.equal(last('pilot').events[0].id, 'wreck-found');
		say({ type: 'event', answer: 'wreck-found', choice: 0 });
		const { crew, missions } = last('pilot');
		assert.ok(PATHFINDER in crew.days && !crew.seats.includes(PATHFINDER));
		assert.equal(missions[0].rescued, true);
		assert.deepEqual(
			last('signals').signals.map(({ kind }) => kind),
			['equipment']
		);

		const [part] = last('signals').signals;
		fly('longfall', { x: part.x, y: part.y });
		say({ type: 'signal', found: part.id });
		assert.ok(last('pilot').missions.some(({ story }) => story === 'farcall-part'));

		say({ type: 'crew', seat: PATHFINDER });
		assert.deepEqual(last('pilot').crew.seats, [PATHFINDER]);
		assert.equal(through('longfall', 'crown'), true);
	});

	test('the way back is shut while the pathfinder has no seat', async (t) => {
		const { through } = await open(t, adrift(aboard, 'longfall'));
		assert.equal(through('longfall', 'crown'), false);
	});

	test('giving up on the far side leaves a way home', async (t) => {
		const { last, say, fly, through } = await open(t, adrift(searching, 'longfall'));
		fly('longfall', { x: 3000 });
		say({ type: 'mission', abandon: job.id });
		assert.deepEqual(last('pilot').missions, []);
		assert.deepEqual(last('signals').signals, []);
		assert.equal(through('longfall', 'crown'), true);
	});

	test('a full crew can make room out there, and seats stay put elsewhere', async (t) => {
		const full = {
			...aboard,
			crew: { ...aboard.crew, days: { ...aboard.crew.days, sam: 3 }, seats: ['sam'] }
		};
		const there = await open(t, adrift(full, 'longfall'));
		there.fly('longfall');
		there.say({ type: 'crew', seat: PATHFINDER });
		assert.ok(!there.last('pilot').crew.seats.includes(PATHFINDER));
		there.say({ type: 'crew', rest: 'sam' });
		there.say({ type: 'crew', seat: PATHFINDER });
		assert.deepEqual(there.last('pilot').crew.seats, [PATHFINDER]);
		t.mock.restoreAll();
		const here = await open(t, adrift(full, 'crown'));
		here.fly('crown');
		here.say({ type: 'crew', rest: 'sam' });
		assert.deepEqual(here.last('pilot').crew.seats, ['sam']);
	});

	test('Farcall asks for its part in the bar, and pays for it there', async (t) => {
		const found = taken(foundMission('farcall-part', far, seated), 1);
		const save = { ...NEW_PILOT, bits: ['errand', 'into-the-dark'], missions: [found] };
		const { last, fly, say } = await open(t, adrift(save, 'partyline'));
		const port = 'partyline-observatory';
		const { x, y } = portIn('partyline', port);
		fly('partyline', { x, y });
		fly('partyline', { x, y, landed: port });
		const landed = last('pilot');
		assert.equal(landed.missions.length, 0);
		assert.equal(landed.credits, NEW_PILOT.credits);
		assert.equal(nextEvent(landed.events, null), null);
		assert.equal(nextEvent(landed.events, 'orb-station'), null);
		assert.equal(nextEvent(landed.events, port).id, 'farcall-tracker');
		const other = { id: 'stranger-asks' };
		assert.equal(nextEvent([...landed.events, other], null), other);
		assert.equal(nextEvent([other, ...landed.events], port).id, 'farcall-tracker');
		assert.equal(answered({ ...landed, landed: null }, 'farcall-tracker', 0), null);
		assert.ok(answered({ ...landed, events: [...landed.events, other] }, 'stranger-asks', 0));

		say({ type: 'event', answer: 'farcall-tracker', choice: 0 });
		const paid = last('pilot');
		assert.equal(paid.credits - landed.credits, 5000);
		assert.ok(paid.standing.rose > (landed.standing.rose ?? 0));
		assert.equal(nextEvent(paid.events, port).id, 'farcall-thanks');
		say({ type: 'event', answer: 'farcall-tracker', choice: 0 });
		assert.equal(last('pilot').credits, paid.credits);
	});

	test('the stranger pays at the end, and then has questions', async (t) => {
		const { last, fly } = await open(t, adrift(seated, 'home'));
		const { x, y } = portIn('home', 'orb-station');
		const before = NEW_PILOT.credits;
		fly('home', { x, y });
		fly('home', { x, y, landed: 'orb-station' });
		const save = last('pilot');
		assert.equal(save.missions.length, 0);
		assert.ok(!last('port').bar.some(({ story }) => story === 'into-the-dark'));
		assert.equal(save.credits - before, job.pay);
		assert.equal(save.events[0].id, 'stranger-asks');
	});
});
