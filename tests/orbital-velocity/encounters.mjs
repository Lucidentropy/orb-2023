import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { close, data, logic, page, server, ship, storage } from './game.mjs';

const { starKind, starColor, sunshineAt, scoopRate } = await data('stars');
const { changeSpares, readSpareChange, readStorage, stacked, storedAt } = await data('spares');
const { gearOf } = await data('plunder');
const { cargoSpaceOf, heldTons } = await data('missions');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { hardpointsOf, JUMP_FUEL, OUTFITS, spareMass } = await data('outfits');
const { FACTIONS } = await data('factions');
const { SHIPS } = await data('ships');
const { SYSTEMS } = await data('systems/index');
const languages = await data('languages');
const { turnAt } = await data('barLife');
const { AILMENTS } = await data('ailments');
const { afflict, ailing, mend, recover, takeHit, wholeParts } = await logic('combat');
const { coldHeat, flushHeat, heatEffects, heatSpecs, warm } = await logic('heat');
const { ActiveEffects } = await page('activeEffects.ts');
const { Condition } = await page('shipCondition.ts');
const { orbitalVelocity } = await server('orbitalVelocity');

const pilot = { id: 'one', name: 'One', connected: true, guest: false, rights: [] };
const outfitters = SYSTEMS.flatMap((system) =>
	system.objects
		.filter(({ outfitter, landable }) => outfitter && landable)
		.map(({ id }) => ({ system: system.id, port: id }))
);
const [here, there] = outfitters;

/** A ship with a gun hardpoint and a big hold. */
const freighter = Object.values(SHIPS)
	.filter(({ specs, special }) => !special && specs.guns && specs.cargo >= 60)
	.sort((a, b) => a.specs.cargo - b.specs.cargo)[0].id;
const gunAt = hardpointsOf(freighter).findIndex(({ mount }) => mount === 'gun');
const saveWith = (changes = {}) => ({
	...structuredClone(NEW_PILOT),
	introduced: true,
	system: here.system,
	landed: here.port,
	ship: { ...newShip(freighter), mounts: hardpointsOf(freighter).map(() => null), outfits: [] },
	...changes
});

async function join(save) {
	storage.reset();
	storage.pilots.set(pilot.id, saveWith(save));
	const sent = [];
	const room = orbitalVelocity.createRoom({
		send: (_, message) => sent.push(message),
		sendAll() {}
	});
	room.join(pilot);
	await setImmediate();
	const tell = (message) => room.message(pilot, message);
	tell({ type: 'ship', system: here.system, ...ship({ shipClass: freighter, landed: here.port }) });
	return {
		tell,
		last: (type) => sent.findLast((message) => message.type === type),
		saved() {
			room.leave(pilot);
			return readPilotSave(storage.pilots.get(pilot.id));
		}
	};
}

describe('Stars', () => {
	const stars = SYSTEMS.flatMap(({ objects }) => objects.filter(starColor));
	test('every system’s stars have a kind, a color and light that fades with distance', () => {
		assert.ok(stars.length);
		for (const star of stars) {
			assert.ok(starKind(star));
			assert.ok(starColor(star).every((part) => part >= 0 && part <= 1));
			const at = (radii) => sunshineAt([star], star.x + star.radius * radii, star.y);
			assert.ok(at(1) > at(3) && at(3) >= at(40));
		}
	});
	test('places that aren’t stars have none of it', () => {
		const port = SYSTEMS[0].objects.find(({ landable }) => landable);
		assert.equal(starKind(port), null);
		assert.equal(sunshineAt([port], port.x, port.y), 0);
	});
	test('a scoop fills faster close to one, and works as before far away', () => {
		const own = { ...newShip('shuttle'), outfits: ['fuel-scoop'] };
		const filled = (sunshine) => {
			const condition = new Condition(own);
			condition.fuel = JUMP_FUEL;
			condition.step(1, own, sunshine);
			return condition.fuel - JUMP_FUEL;
		};
		close(filled(0), OUTFITS['fuel-scoop'].effects.fuelRegen);
		close(filled(1), filled(0) * scoopRate(1));
		assert.ok(scoopRate(1) > 5);
	});
});

describe('Spare equipment', () => {
	const spare = { id: 'autocannon', edition: 'tuned' };

	test('goes off the ship, into storage and back on, with its edition', () => {
		const start = saveWith();
		start.ship.mounts[gunAt] = spare.id;
		start.ship.editions = start.ship.mounts.map((_, i) => (i === gunAt ? 'tuned' : null));
		const off = changeSpares(start, { do: 'stow', id: spare.id, index: gunAt, to: 'port' }, here);
		assert.equal(off.ship.mounts[gunAt], null);
		assert.deepEqual(storedAt(off.storage, here.port), [spare]);
		assert.equal(off.credits, start.credits);
		const on = changeSpares(off, { do: 'fit', spare, from: 'port', index: gunAt }, here);
		assert.equal(on.ship.mounts[gunAt], spare.id);
		assert.equal(on.ship.editions[gunAt], 'tuned');
		assert.deepEqual(on.storage, []);
	});
	test('what it replaces is stored, and it can’t be fitted twice', () => {
		const start = saveWith({ spares: [spare] });
		start.ship.mounts[gunAt] = 'laser';
		const change = { do: 'fit', spare, from: 'hold', index: gunAt };
		const on = changeSpares(start, change, here);
		assert.deepEqual(storedAt(on.storage, here.port), [{ id: 'laser' }]);
		assert.deepEqual(on.spares, []);
		assert.equal(typeof changeSpares(on, change, here), 'string');
	});
	test('takes up room in the hold, and is refused when there isn’t any', () => {
		const start = saveWith({ storage: [{ ...here, spares: [spare] }] });
		const move = { do: 'move', spare, from: 'port' };
		assert.equal(heldTons(changeSpares(start, move, here)), spareMass(spare));
		const full = { ...start, cargo: { water: cargoSpaceOf(start, null) } };
		assert.match(changeSpares(full, move, here), /more space/);
	});
	test('is only there at the port that has it', () => {
		const start = saveWith({ storage: [{ ...there, spares: [spare] }] });
		assert.equal(typeof changeSpares(start, { do: 'sell', spare, from: 'port' }, here), 'string');
		const sold = changeSpares(start, { do: 'sell', spare, from: 'port' }, there);
		assert.ok(sold.credits > start.credits);
	});
	test('storage at a port that has gone waits at home, and unknown equipment is dropped', () => {
		const home = { system: 'home', port: 'orb-station' };
		const read = readStorage(
			[{ system: 'gone', port: 'gone', spares: [spare, { id: 'retired-gun' }] }],
			home
		);
		assert.deepEqual(read, [{ ...home, spares: [spare] }]);
		assert.equal(stacked([spare, spare, { id: 'autocannon' }]).length, 2);
	});
	test('changes that make no sense aren’t read', () => {
		assert.equal(readSpareChange({ do: 'fit', spare: { id: 'nothing' }, from: 'hold' }), null);
		assert.equal(readSpareChange({ do: 'stow', id: 'autocannon', to: 'port' }), null);
		assert.equal(readSpareChange({ do: 'stow', id: 'fuel-scoop', index: 0, to: 'port' }), null);
	});
	test('the server moves it, sends the ship back and saves it', async () => {
		const { tell, last, saved } = await join({ spares: [spare] });
		tell({ type: 'spares', do: 'fit', spare, from: 'hold', index: gunAt });
		assert.equal(last('yours').ship.mounts[gunAt], spare.id);
		assert.equal(last('yours').swap, 1);
		tell({ type: 'spares', do: 'fit', spare, from: 'hold', index: gunAt });
		assert.ok(last('refused'));
		const save = saved();
		assert.equal(save.ship.mounts[gunAt], spare.id);
		assert.deepEqual(save.spares, []);
	});
});

describe('Equipment on boarded ships', () => {
	test('follows from the ship, and is all something that can come off', () => {
		let found = 0;
		for (const { id } of Object.values(SHIPS).filter(({ special }) => !special))
			for (const number of [1, 2, 3]) {
				const gear = gearOf(`npc-${number}`, id, 'blue');
				assert.deepEqual(gear, gearOf(`npc-${number}`, id, 'blue'));
				found += gear.length;
				for (const one of gear) assert.notEqual(OUTFITS[one.id].mount, 'heavy');
			}
		assert.ok(found > 20);
	});
	test('each piece comes along once', async () => {
		const { tell, last, saved } = await join({});
		const shipClass = 'corvette';
		const number = Array.from({ length: 50 }, (_, i) => `npc-${i}`).find((id) => {
			const [first] = gearOf(id, shipClass, 'pirates');
			return first && spareMass(first) < 30;
		});
		const take = {
			type: 'plunder',
			ship: number,
			shipClass,
			faction: 'pirates',
			take: 'gear',
			piece: 0
		};
		tell(take);
		assert.equal(last('plundered').piece, 0);
		await new Promise((done) => setTimeout(done, 350));
		tell(take);
		assert.match(last('refused').text, /nothing more/);
		assert.deepEqual(saved().spares, [gearOf(number, shipClass, 'pirates')[0]]);
	});
});

describe('Effects of hits', () => {
	const target = (changes = {}) => ({
		shield: 0,
		health: 1000,
		stalled: 0,
		hull: 1000,
		breach: 0,
		parts: wholeParts(),
		ailments: {},
		burning: { left: 0, rate: 0 },
		mass: 50,
		heat: coldHeat(heatSpecs({ shield: 0, health: 1000 })),
		...changes
	});
	const most = { shield: 0, health: 1000, shieldRecharge: 0, healthRepair: 0 };
	const hits = (kind) => ({
		damage: { shield: 10, hull: 0 },
		type: 'kinetic',
		effect: { kind, seconds: 5 }
	});

	test('acid and leaks only get to a bare hull', () => {
		for (const kind of ['corrode', 'leak']) {
			const shielded = target({ shield: 100 });
			takeHit(shielded, hits(kind));
			assert.deepEqual(shielded.ailments, {});
			const bare = target();
			takeHit(bare, hits(kind));
			assert.equal(bare.ailments[kind].left, 5);
		}
	});
	test('acid eats the hull until it wears off or is washed off, and spares derelicts', () => {
		const hurt = target();
		afflict(hurt, { kind: 'corrode', seconds: 5 });
		recover(hurt, most, 1);
		assert.ok(hurt.health < 1000 && hurt.health > 980);
		mend(hurt, most, { shield: 0, hull: 1 });
		assert.equal(ailing(hurt).corroding, 0);
		const wreck = target({ health: 0 });
		afflict(wreck, { kind: 'corrode', seconds: 5 });
		recover(wreck, most, 1);
		assert.equal(wreck.breach, 0);
	});
	test('a disrupted shield loses more to the next hit', () => {
		const shielded = target({ shield: 100 });
		takeHit(shielded, hits('disrupt'));
		close(shielded.shield, 90);
		takeHit(shielded, hits('disrupt'));
		close(shielded.shield, 75);
	});
	test('lasers heat a ship, half as much through its shield, and slugs do not', () => {
		const laser = { damage: { shield: 10, hull: 10 }, type: 'energy' };
		const [bare, shielded, shot] = [target(), target({ shield: 100 }), target()];
		takeHit(bare, laser);
		takeHit(shielded, laser);
		takeHit(shot, { ...laser, type: 'kinetic' });
		assert.ok(bare.heat.now > 0);
		close(shielded.heat.now, bare.heat.now / 2);
		assert.equal(shot.heat.now, 0);
	});
	test('an overheated ship gets no power until it has cooled well down', () => {
		const { heat } = target();
		warm(heat, heat.room * 2);
		assert.ok(heat.over && heatEffects(heat).power === 0);
		flushHeat(heat, 0.25);
		assert.ok(heat.over);
		flushHeat(heat, 0.25);
		assert.ok(!heat.over && heatEffects(heat).power === 1);
	});
	test('icons count down from the time each effect started with', () => {
		const active = new ActiveEffects();
		const own = target();
		afflict(own, { kind: 'emp', seconds: 4 });
		const show = () => active.now({ ship: own, sunshine: 0, truces: [['blue', 30]] });
		assert.deepEqual(
			show().map(({ id }) => id),
			['emp', 'truce:blue']
		);
		recover(own, most, 1);
		const [emp] = show();
		close(emp.left, 3);
		close(emp.full, 4);
		assert.ok(AILMENTS.emp.name && emp.name === AILMENTS.emp.name);
	});
});

describe('Languages', () => {
	const { heardText, voiceOf, speakingOdds, afterLesson, LANGUAGES, LEARNING, SPEECH } = languages;
	const line = 'Good day, Captain. We have no quarrel with you, so keep your distance.';

	test('every faction has one, and most of its ships speak Common', () => {
		for (const id of Object.keys(FACTIONS)) {
			assert.ok(LANGUAGES[SPEECH[id].language], id);
			const voices = Array.from({ length: 400 }, (_, i) => voiceOf(`npc-${i}`, id));
			assert.ok(voices.filter(({ common }) => common === 'fluent').length > 200, id);
			assert.ok(
				voices.some(({ common }) => common !== 'fluent'),
				id
			);
		}
		assert.equal(voiceOf('npc-1', null), null);
	});
	test('knowing more of a language makes more of it clear, and all of it everything', () => {
		const voice = { language: 'relay', common: 'none' };
		const kept = (skill) => {
			const said = heardText(line, voice, skill).split(' ');
			return line.split(' ').filter((word, i) => word === said[i]).length;
		};
		assert.ok(kept(0) < 3);
		assert.ok(kept(50) > kept(0));
		assert.equal(heardText(line, voice, 100), line);
		assert.equal(heardText(line, { ...voice, common: 'fluent' }, 0), line);
		assert.equal(heardText(line, voice, 0), heardText(line, voice, 0));
	});
	test('names stay as they are', () => {
		const voice = { language: 'relay', common: 'none' };
		const said = heardText(
			'Hold still, Guest6389. Lucid is at Orb Station, and I’m not.',
			voice,
			0
		);
		assert.match(said, /Guest6389/);
		assert.match(said, /Orb Station/);
		assert.doesNotMatch(said, /I’m/);
	});
	test('overheard talk hides names and numbers too, until the pilot knows the language', () => {
		const text = 'Fill your hold at Orb Station for 1,250 cr a ton.';
		const said = (skill) => {
			const parts = languages.overheard(text, 'gutter', skill);
			return parts.map((part) => part.text).join('');
		};
		assert.doesNotMatch(said(0), /Orb|Station|\d|hold/);
		assert.equal(said(0), said(0));
		assert.notEqual(said(50), said(0));
		assert.equal(said(100), text);
	});
	test('coming across a language lists it without teaching any, and never loses skill', async () => {
		const { tell, saved } = await join({ languages: { relay: 60 } });
		tell({ type: 'met', language: 'gutter' });
		tell({ type: 'met', language: 'relay' });
		tell({ type: 'met', language: 'toString' });
		assert.deepEqual(saved().languages, { relay: 60, gutter: 0 });
		assert.deepEqual(readPilotSave(saved()).languages, { relay: 60, gutter: 0 });
	});
	test('what a pilot hears in the bar can be written down once, and thrown away', async () => {
		const { tell, saved, last } = await join({});
		const turn = turnAt(Date.now());
		tell({ type: 'note', turn, line: 4 });
		tell({ type: 'note', turn, line: 4, text: 'Free ships at home' });
		const [note, ...more] = last('pilot').notes;
		assert.equal(more.length, 0);
		assert.equal(note.kind, 'run');
		tell({ type: 'note', turn, line: 9 });
		assert.match(last('refused').text, /Nobody remembers/);
		tell({ type: 'note', forget: note.id });
		assert.deepEqual(last('pilot').notes, []);
		tell({ type: 'note', turn, line: 4 });
		assert.deepEqual(saved().notes, [note]);
	});
	test('the server remembers which talk a pilot has heard, and saves it', async () => {
		const { tell, saved, last } = await join({});
		const turn = turnAt(Date.now());
		tell({ type: 'heard', turn: 'all' });
		tell({ type: 'heard', turn: turn - 100 });
		tell({ type: 'heard', turn });
		tell({ type: 'heard', turn: turn - 1 });
		assert.deepEqual(last('pilot').talk, [{ port: saved().landed, turn, day: 1 }]);
		assert.deepEqual(readPilotSave(saved()).talk, last('pilot').talk);
	});
	test('a crew with some Common translates notes in its language once, and each one teaches', async () => {
		const written = (id, language) => ({
			id,
			kind: 'event',
			text: 'Blockade at Quillon.',
			language,
			translated: false,
			systems: ['quillon'],
			where: 'Orb Station, Home',
			day: 1
		});
		const { tell, last, saved } = await join({
			notes: [written('a', 'relay'), written('b', 'relay'), written('c', 'gutter')]
		});
		const crew = (common) =>
			Array.from({ length: 200 }, (_, at) => `npc-${at}`).find(
				(id) => (languages.voiceOf(id, 'rose').common === 'none') === !common
			);
		const pause = () => new Promise((done) => setTimeout(done, 850));
		tell({ type: 'translate', ship: crew(false), faction: 'rose' });
		assert.match(last('refused').text, /Common/);
		await pause();
		tell({ type: 'translate', ship: crew(true), faction: 'rose' });
		const skill = afterLesson(afterLesson(0));
		assert.deepEqual([last('taught').notes, last('taught').skill], [2, skill]);
		await pause();
		tell({ type: 'translate', ship: crew(true), faction: 'rose' });
		assert.match(last('refused').text, /no notes/);
		const after = saved();
		assert.deepEqual(after.languages, { relay: skill });
		assert.deepEqual(
			after.notes.map(({ translated }) => translated),
			[true, true, false]
		);
	});
	test('lessons add up to the whole language, and talking takes some of it', () => {
		let skill = 0;
		let lessons = 0;
		while (skill < LEARNING.most && lessons < 200) {
			const next = afterLesson(skill);
			assert.ok(next > skill);
			skill = next;
			lessons++;
		}
		assert.ok(lessons > 20 && lessons < 100, `${lessons} lessons`);
		assert.equal(speakingOdds(0), 0);
		assert.ok(speakingOdds(LEARNING.speaks) < speakingOdds(50));
		assert.ok(speakingOdds(100) < 1);
	});
	test('each ship teaches once, and the pilot keeps what they learned', async () => {
		const { tell, last, saved } = await join({});
		const lesson = { type: 'lesson', ship: 'npc-5', faction: 'rose' };
		tell(lesson);
		assert.equal(last('taught').skill, afterLesson(0));
		await new Promise((done) => setTimeout(done, 850));
		tell(lesson);
		assert.match(last('refused').text, /taught you/);
		assert.deepEqual(saved().languages, { relay: afterLesson(0) });
	});
	test('speaking is a roll that can earn standing, and takes some skill first', async (t) => {
		const speak = { type: 'speak', ship: 'npc-5', faction: 'rose' };
		const mute = await join({});
		mute.tell(speak);
		assert.ok(mute.last('refused'));
		t.mock.method(Math, 'random', () => 0);
		const { tell, last, saved } = await join({ languages: { relay: 60 }, standing: {} });
		tell(speak);
		assert.equal(last('spoke').worked, true);
		const save = saved();
		assert.equal(save.standing.rose, LEARNING.favor);
		assert.equal(save.languages.relay, 61);
	});
});
