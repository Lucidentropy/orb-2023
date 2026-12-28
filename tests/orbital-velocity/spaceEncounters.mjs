import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, server, ship, storage } from './game.mjs';

const { newShip, NEW_PILOT, readPilotSave } = await data('pilotSave');
const { regionOf } = await data('regions');
const { findSystem, SYSTEMS } = await data('systems/index');
const { ENCOUNTER, encounterIn, encounterLeaves, ENCOUNTERS, encounterWords, dealtWith } =
	await data('spaceEncounters');
const { ALLIES } = await data('allies');
const { fill } = await data('missions');
const { answered, STORY_EVENTS, withEvent } = await data('storyEvents');
const { orbitalVelocity } = await server('orbitalVelocity');

const home = findSystem('home');
const inner = regionOf('home');
const outside = SYSTEMS.find(({ id }) => regionOf(id)?.id === 'cordon');
const pilot = { ...NEW_PILOT, landed: null, credits: 100_000 };
const armed = { ...pilot, ship: newShip('corvette') };
const crewed = (id) => ({ ...pilot, crew: { ...NEW_PILOT.crew, days: { [id]: 0 }, seats: [id] } });
const words = encounterWords(() => 0.3, outside, pilot);
const all = Object.entries(ENCOUNTERS);

/** What a pilot ends up with after each outcome of a choice, by drawing from all over the range. */
const everyWay = (save, option) =>
	Array.from({ length: 40 }, (_, at) => dealtWith(save, option, words, () => at / 40));

describe('Encounters', () => {
	test('every gap in every text is filled in', () => {
		const event = STORY_EVENTS['encounter-over'];
		const save = { ...armed, cargo: { medical: 5, water: 5 } };
		for (const [id, { title, kicker, text, choices }] of all) {
			const shown = [
				title,
				kicker,
				...text,
				...choices.flatMap(({ label, note }) => [label, note])
			];
			for (const one of shown.filter(Boolean)) {
				for (const [, gap] of one.matchAll(/\{(\w+)\}/g))
					assert.ok(gap[0].toLowerCase() + gap.slice(1) in words, `${id}: ${gap}`);
			}
			for (const option of choices) {
				const able = option.crew ? { ...save, crew: crewed(option.crew).crew } : save;
				for (const after of everyWay(able, option)) {
					assert.equal(typeof after, 'object', `${id}: ${option.label}`);
					const [over] = after.events;
					if (over?.id !== 'encounter-over') continue;
					for (const one of [event.title, ...event.text])
						assert.doesNotMatch(fill(one, over.words), /[{}]/, id);
					assert.ok(over.words.text, id);
				}
			}
		}
	});

	test('every encounter has a way out for a pilot with nothing', () => {
		for (const [id, { choices }] of all) {
			const free = choices.some(({ costs, gives, crew }) => !costs && !gives && !crew);
			assert.ok(free, id);
		}
	});

	test('pirates only turn up away from where new pilots start', () => {
		for (const [id, { where, choices }] of all) {
			const ambush = choices.some(({ outcomes }) => outcomes?.some((one) => one.ambush));
			if (ambush) assert.equal(where, 'wild', id);
		}
		const near = SYSTEMS.filter(({ id }) => regionOf(id) === inner);
		for (const system of near)
			for (let at = 0; at < 1; at += 0.02) {
				const met = encounterIn(() => at, system, pilot);
				if (met) assert.notEqual(ENCOUNTERS[met.id].where, 'wild', met.id);
			}
	});

	test('nobody is met twice in a row, in a borrowed ship or while something else waits', () => {
		const met = encounterIn(() => 0.5, home, pilot);
		assert.notEqual(encounterIn(() => 0.5, home, pilot, [met.id])?.id, met.id);
		assert.equal(
			encounterIn(() => 0.5, home, withEvent(pilot, 'sample-notice')),
			null
		);
		assert.equal(
			encounterIn(() => 0.5, home, { ...pilot, quest: { mission: null } }),
			null
		);
		assert.equal(
			encounterIn(() => 0.5, home, { ...pilot, sentence: { days: 1 } }),
			null
		);
		assert.ok(
			all.filter(([, { where, follows }]) => !where && !follows).length > ENCOUNTER.remembered
		);
	});

	test('a choice takes what it costs and gives what it says', () => {
		const stake = Number(words.stake);
		const [race] = ENCOUNTERS['encounter-race'].choices;
		assert.equal(dealtWith(pilot, race, words, () => 0).credits, pilot.credits + stake);
		assert.equal(dealtWith(pilot, race, words, () => 0.99).credits, pilot.credits - stake);
		assert.equal(typeof dealtWith({ ...pilot, credits: 1 }, race, words), 'string');

		const [help] = ENCOUNTERS['encounter-thirsty'].choices;
		const tons = Number(words.tons);
		const helped = dealtWith({ ...pilot, cargo: { water: tons } }, help, words);
		assert.deepEqual(helped.cargo, {});
		assert.ok(helped.credits > pilot.credits);
		assert.ok(helped.standing.blue > (pilot.standing.blue ?? 0));
		assert.equal(typeof dealtWith(pilot, help, words), 'string');
	});

	test('some choices need the right person aboard', () => {
		const lawyer = ENCOUNTERS['encounter-form'].choices[1];
		assert.match(dealtWith(pilot, lawyer, words), /a lawyer/);
		assert.equal(typeof dealtWith(crewed('perpetua'), lawyer, words), 'object');
	});

	test('a full hold takes no more', () => {
		const take = ENCOUNTERS['encounter-derelict'].choices[1];
		const full = dealtWith({ ...pilot, cargo: { food: 100_000 } }, take, words);
		assert.deepEqual(full.cargo, { food: 100_000 });
		assert.match(full.events[0].words.news, /no room/);
	});

	test('one encounter can lead into another, and an ambush is kept until it’s read', () => {
		const aboard = answered(withEvent(pilot, 'encounter-derelict', words), 'encounter-derelict', 0);
		assert.equal(aboard.events[0].id, 'encounter-derelict-inside');
		const cockpit = ENCOUNTERS['encounter-derelict-inside'].choices[1];
		const trap = dealtWith(armed, cockpit, words, () => 0.99);
		const { hunters } = encounterLeaves(readPilotSave(trap).events[0].words);
		assert.equal(hunters.squad, words.squad);
		const safe = dealtWith(armed, cockpit, words, () => 0);
		assert.equal(encounterLeaves(safe.events[0].words).hunters, null);
		assert.equal(encounterLeaves({}).fuel, 0);
	});

	test('a ship without a weapon is never ambushed', () => {
		const ambushed = (save, option) =>
			everyWay(save, option).some(
				({ events: [over] }) => over?.id === 'encounter-over' && over.words.squad
			);
		for (const [id, { choices }] of all)
			for (const option of choices.filter(({ outcomes }) => outcomes)) {
				const unarmed = option.crew ? crewed(option.crew) : pilot;
				assert.ok(
					option.outcomes.some(({ ambush }) => !ambush),
					`${id}: ${option.label}`
				);
				if (option.outcomes.some(({ ambush }) => ambush))
					assert.ok(ambushed(armed, option), `${id}: ${option.label}`);
				assert.ok(
					!ambushed({ ...unarmed, cargo: { medical: 5, water: 5 } }, option),
					`${id}: ${option.label}`
				);
			}
	});

	test('bigger ships have more at stake', () => {
		const at = (shipClass) =>
			Number(encounterWords(() => 0.3, outside, { ...pilot, ship: newShip(shipClass) }).stake);
		assert.ok(at('dreadnought') > at('corvette'));
		assert.ok(at('corvette') > at('shuttle'));
	});
});

describe('Encounters on the server', () => {
	test('a jump can bring one, which the pilot answers there', async (t) => {
		const player = { id: 'met-pilot', name: 'Pilot', guest: false, rights: [], connected: true };
		storage.reset();
		storage.pilots.set(player.id, { ...pilot, introduced: true, system: 'home' });
		const sent = [];
		const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
		room.join(player);
		await setImmediate();
		const fly = (system, changes) =>
			room.message(player, { type: 'ship', system, ...ship(changes) });
		const leaving = { x: 3000, jumping: true };
		fly('home');
		fly('home', leaving);
		fly(null, leaving);
		t.mock.method(Math, 'random', () => (ALLIES.chance + ENCOUNTER.chance) / 2);
		fly(home.links[0]);
		t.mock.restoreAll();
		await setImmediate();
		const news = () => sent.findLast(({ type }) => type === 'pilot');
		const [met] = news().events;
		assert.ok(met && met.id in ENCOUNTERS, met?.id);
		const free = ENCOUNTERS[met.id].choices.findIndex(
			({ costs, gives, crew }) => !costs && !gives && !crew
		);
		room.message(player, { type: 'event', answer: met.id, choice: free });
		assert.notEqual(news().events[0]?.id, met.id);
		room.leave(player);
	});
});
