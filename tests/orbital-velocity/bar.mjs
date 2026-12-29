import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, logic, server, ship, storage } from './game.mjs';

const { count, houseAt, landingOf, settleDice, settleLate, throwDice, verdictsOf } =
	await data('barDice');
const {
	hearOut,
	newsAt,
	noteFrom,
	remembered,
	ROUND_LINE,
	roundTip,
	THINGS_HEARD,
	tonguesAt,
	turnAt
} = await data('barLife');
const { roundAt } = await data('barRounds');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
const { orbitalVelocity } = await server('orbitalVelocity');
const { ageOf, labelOf, NOTES, placesIn, readNotes, textOf, toTranslate, withNote } =
	await data('notes');
const { LANGUAGES } = await data('languages');
const { findSystem, SYSTEMS } = await data('systems/index');
const { restingDice, rollDice, ROOM } = await logic('diceRoll');

const FACES = [1, 2, 3, 4, 5, 6];
const throws = FACES.flatMap((a) => FACES.flatMap((b) => FACES.map((c) => [a, b, c])));
const HOUR = 3_600_000;
/** Which of a die's own directions each face is on, from 1 to 6. */
const SIDES = [
	[2, 1],
	[0, 1],
	[1, 1],
	[1, -1],
	[0, -1],
	[2, -1]
];
const faceUp = (value, { turn }) => turn[SIDES[value - 1][0]][2] * SIDES[value - 1][1] > 0.99;

const landingFrom = (seed) => landingOf(rollDice([1, 1, 1], seed).at(-1));

describe('Dice in the bar', () => {
	test('each die gets its own verdict, the same each time the throw is shown', () => {
		for (const net of [100, 0, -100])
			for (let seed = 0; seed < 50; seed++) {
				const verdicts = verdictsOf(seed, net);
				assert.equal(new Set(verdicts).size, 3);
				assert.deepEqual(verdictsOf(seed, net), verdicts);
			}
	});
	test('whatever the rules are and however the dice land, the house keeps a little', () => {
		const counts = new Set();
		for (let table = 0; table < 12; table++) {
			const [house, landing] = [houseAt(table), landingFrom(table)];
			const settled = throws.map((faces) => settleDice(house, faces, landing));
			const back = settled.reduce((sum, { pays }) => sum + pays, 0);
			assert.equal(back, 213, 'of 216 staked');
			const paid = settled.filter(({ pays }) => pays).length;
			assert.ok(JSON.stringify(house.phases).includes(`${paid} give you something back`));
			counts.add(paid);
			const off = (paid) =>
				settled.filter(({ pays }) => paid(pays)).map(({ tally }) => Math.abs(tally - house.called));
			const furthestWin = Math.max(...off((pays) => pays > 1));
			assert.ok(furthestWin <= Math.min(...off((pays) => pays <= 1)));
			for (const { tally, reckoning } of settled) {
				assert.ok(Number.isInteger(tally * 4), 'nothing smaller than quarters');
				assert.ok(reckoning.includes(`${count(tally)}. The house called`));
				assert.doesNotMatch(reckoning, /undefined|NaN/);
			}
		}
		assert.ok(counts.size > 3, 'tables pay different numbers of throws');
	});
	test('a table keeps its rules for good, and another has quite different ones', () => {
		const wording = (table) =>
			houseAt(table).phases.flatMap(({ rules }) => rules.map(({ text }) => text));
		let shared = 0;
		for (let table = 0; table < 40; table++) {
			const rules = wording(table);
			throwDice(table);
			assert.deepEqual(wording(table), rules);
			assert.equal(new Set(rules).size, 19);
			assert.doesNotMatch(rules.join(), /undefined|NaN/);
			shared += rules.filter((text) => wording(table + 1).includes(text)).length;
		}
		assert.ok(shared / 40 < 8, `${shared / 40} rules the same`);
	});
	test('every rule that counts is on the page', () => {
		for (let table = 0; table < 40; table++) {
			const house = houseAt(table);
			const wording = JSON.stringify(house.phases);
			for (const { text } of [...house.sides, ...house.totals])
				assert.ok(wording.includes(JSON.stringify(text).slice(1, -1)), text);
			assert.doesNotMatch(wording, /\(0 throws/);
		}
	});
	test('a throw is settled by how its dice lie on the page', () => {
		const { faces, seed, late, lost, pays, reckoning } = throwDice(7);
		const landing = landingOf(rollDice(faces, seed).at(-1));
		const settled = settleLate(settleDice(houseAt(7), faces, landing, lost), late);
		assert.deepEqual([settled.pays, settled.reckoning], [pays, reckoning]);
		assert.deepEqual(landingFrom(seed), landing);
		const landings = Array.from({ length: 60 }, (_, at) => landingFrom(at));
		const share = (is) => landings.filter(is).length / landings.length;
		assert.ok(share(({ crooked }) => crooked[0]) > 0.2 && share(({ crooked }) => crooked[0]) < 0.8);
		assert.ok(share(({ spread }) => spread < 2) > 0.02, 'some huddle');
		assert.ok(share(({ spread }) => spread > 3) > 0.02, 'some scatter');
		assert.ok(new Set(landings.map(({ order }) => order.join())).size > 3);
	});
	test('numbers are said with halves and quarters', () => {
		assert.deepEqual([0, 7, -2, 0.5, -0.25, 3.75].map(count), ['0', '7', '−2', '½', '−¼', '3¾']);
	});
	test('the dice come in from the left and stop flat with the thrown faces up', () => {
		for (const [index, faces] of throws.filter((_, index) => index % 9 === 0).entries()) {
			const frames = rollDice(faces, index);
			assert.ok(frames.length > 1);
			assert.ok(frames[0].every(({ at }) => at[0] < -0.8));
			for (const [index, die] of frames.at(-1).entries()) {
				assert.ok(faceUp(faces[index], die), `${faces} shows the wrong face`);
				assert.ok(
					die.at[0] > 0.5 && die.at[0] < ROOM.width && Math.abs(die.at[1]) < ROOM.depth / 2
				);
			}
			restingDice(faces).forEach((die, index) => assert.ok(faceUp(faces[index], die)));
		}
	});
});

describe('Talk in the bar', () => {
	const ports = SYSTEMS.flatMap((star) =>
		star.objects.filter(({ landable, gateway }) => landable && !gateway).map((port) => [star, port])
	);
	test('there are always five different things to hear', () => {
		for (const [star, port] of ports.filter((_, index) => index % 8 === 0)) {
			for (let hour = 0; hour < 5; hour++) {
				const news = newsAt(star, port, turnAt(hour * HOUR)).map(({ text }) => text);
				assert.equal(news.length, THINGS_HEARD);
				assert.equal(new Set(news).size, THINGS_HEARD);
				assert.doesNotMatch(news.join(), /undefined|NaN|\{/);
			}
		}
	});
	test('the last one is in another language nine times in ten, and the first ones seldom are', () => {
		const foreign = Array(THINGS_HEARD).fill(0);
		let all = 0;
		for (const [, port] of ports)
			for (let hour = 0; hour < 20; hour++) {
				all++;
				tonguesAt(port, turnAt(hour * HOUR)).forEach((language, index) => {
					if (!language) return;
					assert.ok(LANGUAGES[language]);
					foreign[index]++;
				});
			}
		assert.ok(Math.abs(foreign.at(-1) / all - 0.9) < 0.04, `${foreign.at(-1)} of ${all}`);
		assert.ok(foreign[0] / all < 0.2);
	});
	test('the last one is a trade run with prices', () => {
		const star = findSystem('home');
		const port = star.objects.find(({ id }) => id === 'orb-station');
		for (let hour = 0; hour < 24; hour++)
			assert.match(newsAt(star, port, turnAt(hour * HOUR)).at(-1).text, /\d+ cr.* \d*,?\d+ cr/);
	});
	test('small talk isn’t useful, and the trade run is', () => {
		const star = findSystem('home');
		const port = star.objects.find(({ id }) => id === 'orb-station');
		const useful = newsAt(star, port, 0).map(({ kind }) => !!kind);
		assert.deepEqual([useful[0], useful[1], useful.at(-1)], [false, false, true]);
	});
});

describe('A round for the bar', () => {
	const star = findSystem('home');
	const port = star.objects.find(({ id }) => id === 'orb-station');
	const now = 50 * HOUR;
	const turn = turnAt(now);

	test('a regular tells of a trade run that isn’t in the talk', () => {
		for (const star of SYSTEMS)
			for (const port of star.objects.filter(({ landable, gateway }) => landable && !gateway)) {
				const { text, kind, systems } = roundTip(star, port, turn);
				assert.doesNotMatch(text, /undefined|NaN|[{}]/);
				if (!kind) continue;
				const numbers = (said) => said.match(/[\d,]+ cr/g).sort();
				const told = newsAt(star, port, turn).at(-1);
				assert.notDeepEqual([numbers(text), systems], [numbers(told.text), told.systems]);
				for (const id of systems) assert.ok(text.includes(findSystem(id).name), text);
			}
		assert.equal(roundTip(star, port, turn).kind, 'run');
	});
	test('only whoever bought the round can write it down, for as long as the rest', () => {
		const write = (rounds, at = turn) =>
			noteFrom(star, port, { turn: at, line: ROUND_LINE }, now, rounds);
		assert.equal(write([]), null);
		assert.equal(write([{ port: 'market', turn }]), null);
		assert.equal(write([{ port: port.id, turn: turn - 1 }]), null);
		assert.equal(write([{ port: port.id, turn: turn - 50 }], turn - 50), null);
		const note = write([{ port: port.id, turn }]);
		assert.equal(note.text, roundTip(star, port, turn).text);
		assert.equal(note.language, null);
	});
	test('a round costs the same every time, and saved ones are kept', () => {
		assert.deepEqual(roundAt(port), roundAt(port));
		assert.equal(roundAt(port).cost, roundAt(port).people * 10);
		const rounds = [{ port: port.id, turn }];
		assert.deepEqual(readPilotSave({ ...NEW_PILOT, rounds }).rounds, rounds);
		assert.deepEqual(readPilotSave({ ...NEW_PILOT, rounds: undefined }).rounds, []);
	});
	test('is paid for once until the talk changes, and only by someone who can', async (t) => {
		t.mock.method(Date, 'now', () => now);
		const pilot = { id: 'one', name: 'One', connected: true, guest: false, rights: [] };
		const { cost } = roundAt(port);
		const buy = async (credits, landed = port.id) => {
			storage.reset();
			const save = { ...structuredClone(NEW_PILOT), introduced: true, credits };
			storage.pilots.set(pilot.id, save);
			const sent = [];
			const room = orbitalVelocity.createRoom({
				send: (_, message) => sent.push(message),
				sendAll() {}
			});
			room.join(pilot);
			await setImmediate();
			room.message(pilot, {
				type: 'ship',
				system: save.system,
				...ship({ shipClass: save.ship.shipClass, landed })
			});
			sent.length = 0;
			room.message(pilot, { type: 'round' });
			room.message(pilot, { type: 'round' });
			return {
				refused: sent.filter(({ type }) => type === 'refused').length,
				pilot: sent.findLast(({ type }) => type === 'pilot')
			};
		};
		const { refused, pilot: after } = await buy(1000);
		assert.equal(after.credits, 1000 - cost);
		assert.deepEqual(after.rounds, [{ port: port.id, turn }]);
		assert.equal(refused, 1);
		assert.equal((await buy(cost - 1)).refused, 2);
		assert.equal((await buy(1000, null)).refused, 2);
	});
});

describe('Notes from the bar', () => {
	const ports = SYSTEMS.flatMap((star) =>
		star.objects.filter(({ landable, gateway }) => landable && !gateway).map((port) => [star, port])
	);
	const star = findSystem('home');
	const port = star.objects.find(({ id }) => id === 'orb-station');
	const now = 50 * HOUR;
	const turn = turnAt(now);
	const note = (line, at = turn) => noteFrom(star, port, { turn: at, line }, now);

	test('only things said lately can be written down', () => {
		assert.equal(note(4).kind, 'run');
		assert.equal(note(4).text, newsAt(star, port, turn)[4].text);
		assert.ok(note(4, turn - 1));
		for (const at of [turn - 50, turn + 5, 0.5, '1', null]) assert.equal(note(4, at), null);
		for (const line of [5, -1, 'length', undefined]) assert.equal(note(line), null);
	});
	test('small talk can only be written down when it may be anything', () => {
		const said = { null: 0, talk: 0 };
		for (let at = turn - 2; at <= turn; at++)
			for (const [star, port] of ports)
				for (const line of [0, 1]) {
					const written = noteFrom(star, port, { turn: at, line }, now);
					assert.equal(written?.language ?? null, tonguesAt(port, at)[line]);
					said[written ? written.kind : 'null']++;
					if (!written) continue;
					assert.match(labelOf(written, {}), /^Something in/);
					assert.equal(labelOf({ ...written, translated: true }, {}), 'Small talk');
				}
		assert.ok(said.null && said.talk);
	});
	test('a note only leads somewhere once the pilot can read the name', () => {
		const kept = { ...note(4), language: 'gutter', day: 3 };
		assert.ok(kept.systems.length);
		assert.deepEqual(placesIn(kept, {}), []);
		assert.match(labelOf(kept, {}), /^Something in/);
		assert.deepEqual(
			placesIn(kept, { gutter: 100 }).map(({ id }) => id),
			kept.systems
		);
		assert.equal(labelOf(kept, { gutter: 100 }), 'Trade run');
	});
	test('a translated note reads in full, and needs no translating again', () => {
		const kept = { ...note(4), language: 'gutter', day: 3 };
		const done = { ...kept, translated: true };
		assert.notEqual(textOf(kept, {}), kept.text);
		assert.equal(textOf(done, {}), kept.text);
		assert.ok(placesIn(done, {}).length);
		const waiting = (notes, languages = {}) => toTranslate({ notes, languages }, 'gutter');
		assert.deepEqual(waiting([done, { ...kept, language: 'relay' }]), []);
		assert.deepEqual(waiting([kept], { gutter: 100 }), []);
		const five = [1, 2, 3, 4, 5].map((id) => ({ ...kept, id: `n${id}` }));
		assert.deepEqual(
			waiting(five).map(({ id }) => id),
			['n5', 'n4', 'n3']
		);
	});
	test('the systems a note is about are always named in it', () => {
		for (let at = 0; at < 60; at++)
			for (const said of newsAt(star, port, at))
				for (const id of said.systems)
					assert.ok(said.text.includes(findSystem(id).name), said.text);
	});
	test('a note marks every system it names, or names a port of', () => {
		const told = { ...note(4), language: null, systems: [] };
		const said = (text) => placesIn({ ...told, text }, {}).map(({ id }) => id);
		assert.deepEqual(said('Meet me at Event Desk, then Orb Station. Not Orb Stationary.'), [
			'crown',
			'home'
		]);
		assert.deepEqual(said('Hollow Crown, or Event Desk in Hollow Crown.'), ['crown']);
		assert.deepEqual(said('I just want to go home to my lantern.'), []);
	});
	test('talk a pilot has heard stays until the half hour is over, and can be written down for an hour more', () => {
		const talk = hearOut([], { port: port.id, turn }, now);
		assert.deepEqual(talk, [{ port: port.id, turn }]);
		assert.equal(hearOut(talk, { port: port.id, turn }, now), null, 'not renewed');
		assert.equal(hearOut([], { port: port.id, turn: turn + 40 }, now), null);
		assert.deepEqual(remembered(talk, now + HOUR / 2 - 1), talk);
		assert.deepEqual(remembered(talk, now + HOUR / 2), []);
		const old = { turn, line: 4 };
		assert.equal(noteFrom(star, port, old, now + 1.5 * HOUR - 1).kind, 'run');
		assert.equal(noteFrom(star, port, old, now + 1.5 * HOUR), null);
	});
	test('a note says how old it is', () => {
		const ages = [4, 5, 6, 1204].map((day) => ageOf({ ...note(4), day: 4 }, day));
		assert.deepEqual(ages, ['Today', 'Yesterday', '2 days ago', '1,200 days ago']);
	});
	test('a new note replaces the oldest that isn’t pinned once they’re full', () => {
		const ids = (notes) => notes.map(({ id }) => id);
		const full = Array.from({ length: NOTES.most }, (_, id) => ({ id: `n${id}` }));
		const fresh = { id: 'new' };
		assert.deepEqual(ids(withNote(full.slice(1), fresh)), [...ids(full.slice(1)), 'new']);
		assert.deepEqual(ids(withNote(full, fresh)), [...ids(full.slice(1)), 'new']);
		const pinned = full.map((note, at) => ({ ...note, pinned: at < 2 }));
		assert.deepEqual(ids(withNote(pinned, fresh)), ['n0', 'n1', ...ids(full.slice(3)), 'new']);
		assert.equal(
			withNote(
				full.map((note) => ({ ...note, pinned: true })),
				fresh
			),
			null
		);
	});
	test('saved notes are read back, and nonsense is left out', () => {
		const kept = { ...note(4), day: 3 };
		assert.deepEqual(readNotes([kept, kept]), [kept]);
		assert.deepEqual(readNotes([null, 4, {}, { ...kept, kind: 'toString' }]), []);
		assert.deepEqual(readNotes('notes'), []);
		const many = Array.from({ length: NOTES.most + 5 }, (_, id) => ({ ...kept, id: `n${id}` }));
		assert.equal(readNotes(many).length, NOTES.most);
		assert.equal(readNotes([{ ...kept, pinned: true }])[0].pinned, true);
	});
});
