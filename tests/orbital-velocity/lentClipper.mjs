import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, database, logic, page, server, ship, storage } from './game.mjs';

const {
	CLIPPER,
	CLIPPER_CHOICES,
	GRUDGE,
	isGrudgeDue,
	keptNote,
	MUSTER_WHEEL,
	pathfinderTalk,
	withClipperChoice
} = await data('lentClipper');
const { barOffersAt } = await data('missionEncounters');
const { lentShip, taken } = await data('missions');
const { backInGame, boardQuestShip, QUEST_SHIP } = await data('questShip');
const { cantSell, FLEET, fleetFull, withStored } = await data('hangar');
const { answered, nextEvent, readEvents } = await data('storyEvents');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { swapCost, tradeInOf } = await data('prices');
const { refitBill } = await data('deals');
const { stockFit } = await data('outfits');
const { LETTERS } = await data('mail');
const { findSystem, pathBetween, SYSTEMS } = await data('systems/index');
const { legsOf } = await logic('leaps');
const { Inspections, INSPECTIONS } = await page('inspections.ts');
const { orbitalVelocity } = await server('orbitalVelocity');

const PORT = { system: 'home', port: 'orb-station' };
const portIn = ({ system, port }) => findSystem(system).objects.find(({ id }) => id === port);
const offersAt = (at, save) => barOffersAt(findSystem(at.system), portIn(at), Date.now(), save);
const offerOf = (id, at, save) => offersAt(at, save).find(({ story }) => story === id);

const paid = { ...NEW_PILOT, introduced: true, bits: ['errand', 'into-the-dark'] };
const offer = offerOf('clipper-run', PORT, paid);
const waiting = {
	...taken({ ...offer, id: 'parcel', story: undefined, lends: undefined, days: 5 }, 1),
	cargo: null,
	loaded: false
};
const escort = {
	id: 'a',
	shipClass: 'fighter',
	name: 'Al',
	faction: null,
	look: 'x',
	kind: 'permanent'
};
const own = {
	...paid,
	day: 3,
	credits: 5000,
	ship: { ...newShip('light-freighter'), name: 'Mine' },
	cargo: { food: 4 },
	spares: [{ id: 'pulse-laser' }],
	missions: [waiting],
	escorts: [escort]
};
const lent = (save, changes = {}) => {
	const mission = { ...taken(offer, save.day), ...changes };
	const flying = boardQuestShip(save, lentShip(offer.lends), mission.id, 1, offer.lends.waits);
	return { ...flying, missions: [...flying.missions, mission] };
};
const there = (save) => lent(save, { visited: true, loaded: false });

describe('The offer', () => {
	test('is certain in the bars around Home once the rescue is paid, and only then', () => {
		assert.ok(offer);
		assert.ok(!offerOf('clipper-run', PORT, { ...paid, bits: ['errand'] }));
		assert.ok(!offerOf('clipper-run', PORT, { ...paid, bits: [...paid.bits, 'clipper-run'] }));
		assert.ok(
			offerOf('clipper-run', { system: 'pennywhistle', port: 'pennywhistle-spaceport' }, paid)
		);
	});

	test('goes two Clipper jumps, to a port that takes anyone', () => {
		const route = pathBetween(findSystem('home'), findSystem(MUSTER_WHEEL.system));
		assert.equal(route.length, 4);
		assert.equal(legsOf(findSystem('home'), route, 2).length, 2);
		const port = portIn(MUSTER_WHEEL);
		assert.ok(port.landable && port.standing === undefined);
	});

	test('doesn’t say what’s in the crates', () => {
		const words = JSON.stringify([offer.title, offer.description, offer.arrived, offer.cargo]);
		assert.doesNotMatch(words, /illegal|contraband|stim|smuggl|scan/i);
		assert.equal(offer.kind, 'story');
		assert.equal(offer.cargo.good, undefined);
	});

	test('the loan waits for pilots who leave, and the other ones still don’t', () => {
		const long = 1 + QUEST_SHIP.awayMs * 1000;
		const read = readPilotSave(structuredClone(lent(own)));
		assert.equal(backInGame(read, long).save.ship.shipClass, 'clipper');
		const { waits, ...quest } = read.quest;
		assert.equal(waits, true);
		const back = backInGame({ ...read, quest }, long);
		assert.equal(back.left, true);
		assert.equal(back.save.ship.name, 'Mine');
	});
});

describe('The choices', () => {
	test('only count on the job, and once', () => {
		for (const choice of CLIPPER_CHOICES) {
			assert.equal(withClipperChoice(own, choice), own);
			const before = there(own);
			const after = withClipperChoice(before, choice);
			assert.notEqual(after, before);
			for (const again of CLIPPER_CHOICES) assert.equal(withClipperChoice(after, again), after);
		}
	});

	test('returning it changes nothing until it’s back', () => {
		const before = there(own);
		const after = withClipperChoice(before, 'clipper-returned');
		assert.deepEqual({ ...after, bits: before.bits }, before);
	});

	test('keeping it loses nothing that waited with the old ship', () => {
		const before = { ...there(own), day: 7 };
		const after = readPilotSave(structuredClone(withClipperChoice(before, 'clipper-kept')));
		assert.equal(after.quest, null);
		assert.equal(after.ship.shipClass, 'clipper');
		assert.equal(after.ship.notForSale, true);
		assert.equal(after.hangar.length, 1);
		assert.equal(after.hangar[0].ship.name, 'Mine');
		assert.equal(after.hangar[0].port, PORT.port);
		assert.deepEqual(after.cargo, own.cargo);
		assert.deepEqual(
			after.spares.map(({ id }) => id),
			['pulse-laser']
		);
		assert.deepEqual(
			after.escorts.map(({ id }) => id),
			['a']
		);
		assert.deepEqual(
			after.missions.map(({ id, deadline }) => [id, deadline]),
			[['parcel', waiting.deadline + 4]]
		);
		assert.equal(after.credits, before.credits);
		assert.deepEqual(after.grudge, { since: 7 });
		assert.match(keptNote(before, after), /Mine.*Orb Station/);
	});

	test('cargo that doesn’t fit is sold instead of lost', () => {
		const full = { ...own, cargo: { food: 400 }, ship: newShip('heavy-freighter') };
		const before = there(full);
		const after = withClipperChoice(before, 'clipper-kept');
		const kept = after.cargo.food;
		assert.ok(kept > 0 && kept < 400);
		assert.ok(after.credits > before.credits);
		assert.match(keptNote(before, after), /sold for/);
	});

	test('a full library still has room for it, and for nothing more', () => {
		let { hangar } = own;
		for (let i = 1; i < FLEET.most; i++)
			hangar = withStored(hangar, newShip('shuttle'), { system: 'home', port: 'orb-prime' });
		const full = { ...own, hangar };
		assert.ok(fleetFull(full));
		const after = readPilotSave(structuredClone(withClipperChoice(there(full), 'clipper-kept')));
		assert.equal(after.hangar.length, FLEET.most);
		assert.equal(new Set(after.hangar.map(({ id }) => id)).size, FLEET.most);
		assert.ok(fleetFull(after));
	});

	test('a kept Clipper is worth nothing at a yard, and neither is what came on it', () => {
		const { ship, deals } = withClipperChoice(there(own), 'clipper-kept');
		assert.ok(cantSell(ship));
		assert.equal(cantSell(own.ship), null);
		const bare = { ...ship, mounts: ship.mounts.map(() => null), outfits: [] };
		const { cost } = refitBill(deals, ship, bare);
		assert.ok(Math.abs(cost) < 1);
		const moved = { ...newShip('clipper') };
		const empty = { ...moved, mounts: moved.mounts.map(() => null), outfits: [] };
		assert.equal(tradeInOf(moved, deals), tradeInOf(empty, deals));
		assert.ok(swapCost(moved, 'shuttle', 0, deals) > swapCost(moved, 'shuttle'));
		assert.ok(stockFit('clipper').mounts.some(Boolean));
	});

	test('reporting it pays once, and ends well even for pilots the navy doesn’t like', () => {
		const before = there({ ...own, standing: { ...own.standing, blue: -40 } });
		const after = withClipperChoice(before, 'clipper-reported');
		assert.equal(after.credits, before.credits + CLIPPER.reward);
		assert.equal(after.standing.blue, CLIPPER.standing);
		assert.ok(CLIPPER.reward < CLIPPER.pay);
		assert.ok(!after.missions.some(({ story }) => story));
		assert.equal(after.grudge, null);
		const patrol = offerOf('first-patrol', MUSTER_WHEEL, {
			...after,
			quest: null
		});
		assert.equal(patrol.lends.shipClass, 'chandler');
		assert.ok(patrol.lends.outfits.includes('contraband-scanner'));
		assert.ok(!offerOf('vey-1', PORT, after));
	});

	test('the question waits in the save until it’s answered', () => {
		const crate = { ...there(own), events: [{ id: 'clipper-crate' }] };
		const asked = answered(crate, 'clipper-crate', 0);
		const read = readPilotSave(structuredClone(asked));
		assert.equal(nextEvent(read.events).id, 'clipper-choice');
		const { words } = read.events[0];
		assert.match(words.port, /Orb Station/);
		assert.equal(readEvents(read.events).length, 1);
		const again = { ...crate, bits: [...crate.bits, 'clipper-returned'] };
		assert.equal(nextEvent(answered(again, 'clipper-crate', 0).events).id, 'clipper-again');
		const late = { ...own, events: read.events };
		const after = answered(late, 'clipper-choice', 1);
		assert.equal(after.ship, late.ship);
		assert.equal(after.events.length, 0);
	});
});

describe('What follows', () => {
	test('Lucan has two more jobs for those who came back, and the second gives the pass', () => {
		const back = { ...paid, bits: [...paid.bits, 'clipper-run', 'clipper-returned'] };
		const first = offerOf('vey-1', PORT, back);
		assert.equal(first.kind, 'smuggling');
		assert.ok(first.cargo.good);
		assert.ok(!offerOf('vey-2', PORT, back));
		const second = offerOf('vey-2', PORT, { ...back, bits: [...back.bits, 'vey-1'] });
		assert.equal(second.license, 'gutter-pass');
		const kept = { ...paid, bits: [...paid.bits, 'clipper-run', 'clipper-kept'] };
		assert.ok(!offerOf('vey-1', PORT, kept));
	});

	test('the jobs go to bars all around Home, whenever the boards change', () => {
		const back = { ...paid, bits: [...paid.bits, 'clipper-run', 'clipper-returned', 'vey-1'] };
		const home = findSystem('home');
		const near = [home, ...SYSTEMS.filter((one) => pathBetween(home, one)?.length === 1)];
		for (const { id, objects } of near)
			for (const { id: port, services, quiet, landable } of objects) {
				if (!landable || quiet || services === undefined) continue;
				const offers = offersAt({ system: id, port }, back);
				if (offers.length)
					assert.ok(
						offers.some(({ story }) => story === 'vey-2'),
						port
					);
			}
	});

	test('the pathfinder talks once, when he’s aboard and it’s all over', () => {
		const crew = { ...own.crew, days: { ...own.crew.days, dov: 0 } };
		for (const [choice, event] of [
			['clipper-returned', 'dov-returned'],
			['clipper-kept', 'dov-kept'],
			['clipper-reported', 'dov-reported']
		]) {
			const done = { ...own, crew, bits: [...own.bits, 'clipper-run', choice] };
			const talk = pathfinderTalk(done);
			assert.equal(talk.event, event);
			assert.equal(pathfinderTalk(talk.save), null);
			assert.equal(pathfinderTalk({ ...done, crew: own.crew }), null);
			assert.deepEqual(readPilotSave(structuredClone(talk.save)).bits, talk.save.bits);
		}
		assert.equal(pathfinderTalk({ ...there(own), crew, bits: ['clipper-returned'] }), null);
	});

	test('a letter comes first, and someone else later', () => {
		const at = (day) => ({ ...own, quest: null, grudge: { since: 3 }, day });
		const { when } = LETTERS['clipper-papers'];
		assert.equal(when(at(3 + GRUDGE.letter - 1), []), false);
		assert.equal(when(at(3 + GRUDGE.letter), []), true);
		assert.equal(when({ ...at(30), grudge: null }, []), false);
		assert.equal(isGrudgeDue(at(3 + GRUDGE.days - 1)), false);
		assert.equal(isGrudgeDue(at(3 + GRUDGE.days)), true);
		assert.equal(isGrudgeDue({ ...at(30), quest: there(own).quest }), false);
		assert.equal(isGrudgeDue({ ...at(30), grudge: { since: 3, met: true } }), false);
	});
});

describe('Patrols on the way', () => {
	test('come one after the other, and the first holds up the jump', () => {
		const inspections = new Inspections();
		const run = (seconds, most) => {
			const cues = [];
			for (let t = 0; t < seconds; t += 0.1) {
				const cue = inspections.step(0.1, most);
				if (!cue) continue;
				cues.push(cue.do);
				if (cue.do === 'come') {
					inspections.came(`p${cues.length}`);
					assert.equal(inspections.holding, cues.length === 1);
					inspections.finished(`p${cues.length}`);
					assert.equal(inspections.holding, false);
				}
			}
			return cues.join(' ');
		};
		assert.equal(run(40, 1), 'come leave');
		inspections.clear();
		assert.equal(run(60, 3), 'come leave come leave come leave');
	});

	test('one that never gets there doesn’t hold the pilot up for good', () => {
		const inspections = new Inspections();
		for (let t = 0; t <= INSPECTIONS.first + 0.2; t += 0.1)
			if (inspections.step(0.1, 1)?.do === 'come') inspections.came('p');
		assert.equal(inspections.holding, true);
		for (let t = 0; t <= INSPECTIONS.patience + 0.2; t += 0.1) inspections.step(0.1, 1);
		assert.equal(inspections.holding, false);
	});
});

describe('On the server', () => {
	async function open(t, save) {
		storage.reset();
		database.reset();
		let now = Date.now();
		t.mock.method(Date, 'now', () => now);
		t.mock.method(Math, 'random', () => 0.99);
		const sent = [];
		const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
		const pilot = { id: 'one', name: 'One', connected: true, guest: false, rights: [] };
		storage.pilots.set(pilot.id, structuredClone(save));
		room.join(pilot);
		await setImmediate();
		const last = (type) => sent.findLast((one) => one.type === type);
		const say = (message) => {
			now += 2000;
			room.message(pilot, message);
		};
		const fly = (system, changes = {}) =>
			say({ type: 'ship', system, ...ship({ shipClass: 'clipper', ...changes }) });
		return { last, say, fly, sent };
	}
	const landedAt = ({ system, port }, save) => ({ ...save, system, landed: port });
	const choose = async (t, choice, save = own) => {
		const game = await open(t, {
			...landedAt(MUSTER_WHEEL, there(save)),
			events: [{ id: 'clipper-crate' }]
		});
		game.say({ type: 'event', answer: 'clipper-crate', choice: 0 });
		assert.equal(game.last('pilot').events[0].id, 'clipper-choice');
		game.say({ type: 'event', answer: 'clipper-choice', choice });
		await setImmediate();
		return game;
	};

	test('taking the job lends the Clipper', async (t) => {
		const { last, say, fly } = await open(t, { ...own, landed: null });
		const { x, y } = portIn(PORT);
		const at = { shipClass: own.ship.shipClass, x, y };
		fly('home', at);
		fly('home', { ...at, landed: PORT.port });
		say({ type: 'mission', accept: 'story:clipper-run' });
		await setImmediate();
		const { quest, missions } = last('pilot');
		assert.equal(quest?.waits, true);
		assert.equal(last('yours').ship.shipClass, 'clipper');
		assert.ok(missions.some(({ story }) => story === 'clipper-run'));
	});

	test('the whole trip, there and back, through the real systems', async (t) => {
		const { last, fly, say } = await open(t, {
			...lent(own, { loaded: true }),
			system: 'home',
			landed: null
		});
		const jump = (from, to) => {
			fly(from, { jumping: true, y: -9000 });
			fly(null, { jumping: true });
			fly(to, { jumping: true });
			fly(to);
		};
		const land = ({ system, port }, changes = {}) => {
			const { x, y } = portIn({ system, port });
			fly(system, { x, y, ...changes });
			fly(system, { x, y, landed: port, ...changes });
		};
		fly('home');
		jump('home', 'gatehouse');
		jump('gatehouse', MUSTER_WHEEL.system);
		land(MUSTER_WHEEL);
		assert.equal(last('pilot').events[0].id, 'clipper-crate');
		say({ type: 'event', answer: 'clipper-crate', choice: 0 });
		say({ type: 'event', answer: 'clipper-choice', choice: 0 });
		assert.ok(last('pilot').quest);
		fly(MUSTER_WHEEL.system);
		jump(MUSTER_WHEEL.system, 'gatehouse');
		jump('gatehouse', 'home');
		land(PORT);
		await setImmediate();
		const { quest, credits, missions } = last('pilot');
		assert.equal(quest, null);
		assert.equal(credits, own.credits + CLIPPER.pay);
		assert.equal(last('yours').ship.name, 'Mine');
		assert.deepEqual(
			missions.map(({ id }) => id),
			['parcel']
		);
	});

	test('keeping it sends the ship once, and asking again does nothing', async (t) => {
		const { last, say, sent } = await choose(t, 1);
		const { quest, hangar, credits } = last('pilot');
		assert.equal(quest, null);
		assert.equal(hangar.length, 1);
		assert.equal(credits, own.credits);
		assert.equal(last('yours').ship.shipClass, 'clipper');
		assert.deepEqual(
			last('escorts').escorts.map(({ id }) => id),
			['a']
		);
		const before = sent.length;
		say({ type: 'event', answer: 'clipper-choice', choice: 1 });
		say({ type: 'event', answer: 'clipper-choice', choice: 2 });
		await setImmediate();
		assert.ok(!sent.slice(before).some(({ type }) => type === 'yours'));
		assert.equal(last('pilot').hangar.length, 1);
		assert.equal(last('pilot').credits, own.credits);
	});

	test('reporting it gives the own ship back there, with the reward', async (t) => {
		const { last, say } = await choose(t, 2);
		const { quest, credits, hangar, events } = last('pilot');
		assert.equal(quest, null);
		assert.equal(credits, own.credits + CLIPPER.reward);
		assert.equal(hangar.length, 0);
		assert.equal(events[0].id, 'clipper-reported');
		assert.equal(last('yours').ship.name, 'Mine');
		say({ type: 'event', answer: 'clipper-choice', choice: 2 });
		assert.equal(last('pilot').credits, own.credits + CLIPPER.reward);
	});

	test('the one sent after the pilot only counts once he’s due', async (t) => {
		const due = { ...own, missions: [], escorts: [], grudge: { since: 1 }, landed: null };
		const early = await open(t, { ...due, day: 5 });
		early.fly('home');
		early.say({ type: 'mission', grudge: true });
		assert.ok(!early.last('pilot')?.grudge?.met);
		t.mock.restoreAll();
		const late = await open(t, { ...due, day: 11 });
		late.fly('home');
		late.say({ type: 'mission', grudge: true });
		assert.equal(late.last('pilot').grudge.met, true);
	});
});
