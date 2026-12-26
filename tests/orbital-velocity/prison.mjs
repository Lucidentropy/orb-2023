import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, server, ship, storage } from './game.mjs';

const { FIRST_JOB } = await data('intro');
const { taken } = await data('missions');
const { STORY_STEPS } = await data('missionStories');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
const { answered, afterShift, STORY_EVENTS } = await data('storyEvents');
const { caughtWith, isHeld, lockUp, PRISON, PRISON_JOBS } = await data('prison');
const { portFaction, contrabandFor } = await data('law');
const { SYSTEMS } = await data('systems/index');
const { orbitalVelocity } = await server('orbitalVelocity');

const JOBS = Object.keys(PRISON_JOBS);
const jailed = (save) => lockUp({ ...NEW_PILOT, introduced: true, ...save });

const strict = SYSTEMS.flatMap((system) =>
	system.objects
		.filter((port) => port.landable && !port.standing)
		.map((port) => ({ system, port, faction: portFaction(port) }))
).find(
	({ faction }) =>
		faction &&
		faction !== 'pirates' &&
		contrabandFor({ ...NEW_PILOT, cargo: { arms: 1 } }, faction).goods.length
);

describe('The prison colony', () => {
	test('any mix of work and answers gets a pilot without credits out', () => {
		for (const job of JOBS)
			for (const choice of [0, 1]) {
				let save = jailed({ credits: 0 });
				let shifts = 0;
				while (save.sentence) {
					assert.ok(++shifts <= PRISON.days, `${job} ${choice}`);
					save = afterShift(save, job);
					if (save.sentence) save = answered(save, save.events[0].id, choice);
				}
				assert.deepEqual(
					save.events.map(({ id }) => id),
					['freed']
				);
			}
	});

	test('serving it makes up for some bad standing, but never more than all of it', () => {
		const faction = jailed().sentence.faction;
		const out = (level) => {
			let save = jailed({ standing: { [faction]: level } });
			while (save.sentence) save = { ...afterShift(save, 'quarry'), events: [] };
			return save.standing[faction] ?? 0;
		};
		assert.equal(out(-25), -25 + PRISON.forgiven);
		assert.equal(out(-3), 0);
		assert.equal(out(20), 20);
	});

	test('a save keeps the sentence, and mends a broken one', () => {
		const save = jailed();
		assert.deepEqual(readPilotSave(save).sentence, save.sentence);
		assert.equal(readPilotSave({ ...save, sentence: 'forever' }).sentence, null);
		const odd = readPilotSave({ ...save, sentence: { days: 1e9, of: 1e9, faction: 'nobody' } });
		assert.deepEqual(odd.sentence, {
			faction: null,
			days: PRISON.days,
			of: PRISON.days,
			favors: 0,
			shifts: 0
		});
	});

	test('nobody is locked up in a borrowed ship or out in space', () => {
		assert.equal(jailed({ landed: null }).sentence, null);
		assert.equal(jailed({ quest: { mission: null, seenAt: 0, kept: {} } }).sentence, null);
	});

	test('ports only look through the hold of pilots they already don’t trust', () => {
		const { port, faction } = strict;
		const pilot = (level, more) => ({
			...NEW_PILOT,
			cargo: { arms: 3, water: 2 },
			standing: { [faction]: level },
			...more
		});
		assert.deepEqual(caughtWith(pilot(PRISON.wanted), port), ['arms']);
		assert.deepEqual(caughtWith(pilot(PRISON.wanted + 1), port), []);
		assert.deepEqual(caughtWith(pilot(-100), port), []);
		assert.deepEqual(caughtWith(pilot(PRISON.wanted, { cargo: { water: 2 } }), port), []);
		assert.deepEqual(caughtWith(pilot(PRISON.wanted, { dominated: [port.id] }), port), []);
	});

	test('the sealed crate only goes to ports with someone to arrest the pilot', () => {
		const step = STORY_STEPS.find(({ id }) => id === 'sealed-crate');
		const { system, port } = strict;
		const lawless = { ...port, kind: 'planet', cities: null };
		const scene = (to) => ({
			random: () => 0,
			system,
			port,
			places: [{ system, port: to, jumps: 1 }],
			systems: []
		});
		assert.equal(step.offer(scene(lawless)), null);
		assert.equal(step.offer(scene(port)).events.arrived, 'arrested-crate');
	});
});

describe('The prison colony on the server', () => {
	async function fly(save) {
		const player = { id: 'convict', name: 'Pilot', guest: false, rights: [], connected: true };
		storage.reset();
		storage.pilots.set(player.id, { ...NEW_PILOT, introduced: true, ...save });
		const sent = [];
		const room = orbitalVelocity.createRoom({
			players: new Map([[player.id, player]]),
			send: (_, one) => sent.push(one),
			sendAll() {}
		});
		room.join(player);
		await setImmediate();
		return {
			async at(system, landed) {
				room.message(player, { type: 'ship', system, ...ship({ landed }) });
				await setImmediate();
			},
			say: (message) => room.message(player, message),
			pilot: () => sent.findLast(({ type }) => type === 'pilot'),
			refused: () => sent.filter(({ type }) => type === 'refused').length,
			leave() {
				room.leave(player);
				return readPilotSave(storage.pilots.get(player.id));
			}
		};
	}

	const smuggler = () => ({
		system: strict.system.id,
		landed: null,
		cargo: { arms: 3 },
		standing: { [strict.faction]: PRISON.wanted }
	});

	test('landing with contraband ends at the colony, and leaving the game doesn’t help', async () => {
		const one = await fly(smuggler());
		await one.at(strict.system.id, null);
		await one.at(strict.system.id, strict.port.id);
		assert.equal(one.pilot().events[0].id, 'arrested-contraband');
		assert.deepEqual(one.pilot().cargo, {});
		assert.equal(one.pilot().sentence, null);
		one.say({ type: 'event', answer: 'arrested-contraband', choice: 0 });
		assert.equal(one.pilot().sentence.days, PRISON.days);
		await one.at(strict.system.id, null);
		const save = one.leave();
		assert.equal(save.landed, strict.port.id);
		assert.ok(isHeld(save));
	});

	test('coming back to the game in port isn’t a landing', async () => {
		const one = await fly({ ...smuggler(), landed: strict.port.id });
		await one.at(strict.system.id, strict.port.id);
		assert.deepEqual(one.pilot().events, []);
		assert.deepEqual(one.pilot().cargo, { arms: 3 });
	});

	test('a mission can end there, and still pays afterwards', async () => {
		const mission = {
			...taken(FIRST_JOB, 1),
			back: FIRST_JOB.from,
			events: { arrived: 'arrested-crate' }
		};
		const one = await fly({ landed: null, missions: [mission] });
		await one.at('home', mission.to.port);
		one.say({ type: 'event', answer: 'arrested-crate', choice: 0 });
		assert.ok(one.pilot().sentence);
		assert.equal(one.pilot().missions.length, 1);
	});

	test('shops, missions and the ship are out of reach until the pilot is out', async () => {
		const one = await fly(jailed({ credits: 100_000 }));
		await one.at('home', NEW_PILOT.landed);
		const before = one.refused();
		one.say({ type: 'trade', good: 'water', tons: 1 });
		one.say({ type: 'gamble', stake: 100, table: 0 });
		assert.equal(one.refused(), before + 2);
		assert.equal(one.pilot().credits, 100_000);
		one.say({ type: 'prison', leave: 'fine' });
		assert.equal(one.pilot().sentence, null);
		assert.equal(one.pilot().credits, 100_000 - PRISON.days * PRISON.fine);
		assert.equal(one.pilot().events[0].id, 'fine-paid');
	});

	test('shifts take their time, and the cart takes favors', async () => {
		const one = await fly(jailed({ credits: 0 }));
		await one.at('home', NEW_PILOT.landed);
		one.say({ type: 'prison', leave: 'fine' });
		one.say({ type: 'prison', leave: 'cart' });
		assert.ok(one.pilot().sentence);
		assert.equal(one.refused(), 2);
		one.say({ type: 'prison', work: 'quarry' });
		one.say({ type: 'prison', work: 'quarry' });
		assert.equal(one.pilot().sentence.days, PRISON.days - PRISON_JOBS.quarry.days);
		assert.ok(STORY_EVENTS[one.pilot().events[0].id]);
		const save = jailed();
		save.sentence.favors = PRISON.favors;
		const two = await fly(save);
		two.say({ type: 'prison', leave: 'cart' });
		assert.equal(two.pilot().sentence, null);
		assert.equal(two.pilot().standing[save.sentence.faction], PRISON.escape);
	});
});
