import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, server, ship, storage } from './game.mjs';

const { FIRST_JOB } = await data('intro');
const { taken } = await data('missions');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
const { answered, STORY_EVENTS, withEvent } = await data('storyEvents');
const { orbitalVelocity } = await server('orbitalVelocity');

const notice = { id: 'sample-notice' };
const asked = (save, id = 'sample-choice') => withEvent({ ...NEW_PILOT, ...save }, id);

describe('Story events', () => {
	test('every event has one to three choices, and one that always works', () => {
		const broke = { ...NEW_PILOT, credits: 0 };
		for (const [id, { choices }] of Object.entries(STORY_EVENTS)) {
			assert.ok(choices.length >= 1 && choices.length <= 3, id);
			assert.ok(
				choices.some((_, at) => typeof answered(withEvent(broke, id), id, at) === 'object'),
				id
			);
		}
	});

	test('the same event only waits once, and others wait their turn', () => {
		const save = asked(asked(asked({}), 'sample-choice'), 'sample-notice');
		assert.deepEqual(save.events, [{ id: 'sample-choice' }, notice]);
		assert.equal(answered(save, 'sample-notice', 0), null);
		assert.deepEqual(answered(save, 'sample-choice', 2).events, [notice]);
	});

	test('a choice can change the pilot, ask something else or be turned down', () => {
		const paid = answered(asked({ credits: 600 }), 'sample-choice', 0);
		assert.equal(paid.credits, 100);
		assert.deepEqual(paid.events, [{ id: 'sample-thanks' }]);
		assert.equal(typeof answered(asked({ credits: 100 }), 'sample-choice', 0), 'string');
		assert.equal(answered(asked({}), 'sample-choice', 3), null);
		assert.equal(answered(asked({}), 'sample-choice', '0'), null);
	});

	test('a save keeps the events that are still in the game', () => {
		const events = [
			{ id: 'gone' },
			null,
			{ id: 'sample-notice', words: { mission: 'Tea', no: 4 } }
		];
		assert.deepEqual(readPilotSave({ ...NEW_PILOT, events }).events, [
			{ ...notice, words: { mission: 'Tea' } }
		]);
		assert.deepEqual(readPilotSave({ ...NEW_PILOT, events: undefined }).events, []);
	});
});

describe('Story events on the server', () => {
	async function fly(save) {
		const player = { id: 'event-pilot', name: 'Pilot', guest: false, rights: [], connected: true };
		storage.reset();
		storage.pilots.set(player.id, { ...NEW_PILOT, introduced: true, ...save });
		const sent = [];
		const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
		room.join(player);
		await setImmediate();
		return {
			async land(landed) {
				room.message(player, { type: 'ship', system: 'home', ...ship({ landed }) });
				await setImmediate();
			},
			abandon: (id) => room.message(player, { type: 'mission', abandon: id }),
			answer: (answer, choice) => room.message(player, { type: 'event', answer, choice }),
			pilot: () => sent.findLast(({ type }) => type === 'pilot'),
			refused: () => sent.filter(({ type }) => type === 'refused').length,
			leave() {
				room.leave(player);
				return readPilotSave(storage.pilots.get(player.id));
			}
		};
	}

	const job = (events, more) => ({ ...taken(FIRST_JOB, 1), events, ...more });

	test('a mission asks on landing, once, and it’s still there after leaving', async () => {
		const mission = job({ arrived: 'sample-choice', done: 'sample-notice' });
		const one = await fly({ landed: null, missions: [mission] });
		await one.land(mission.to.port);
		assert.deepEqual(
			one.pilot().events.map(({ id }) => id),
			['sample-choice', 'sample-notice']
		);
		assert.equal(one.pilot().events[0].words.mission, mission.title);
		const save = one.leave();
		const again = await fly(save);
		again.answer('sample-notice', 0);
		assert.equal(again.pilot().events.length, 2);
		again.answer('sample-choice', 2);
		again.answer('sample-notice', 0);
		assert.deepEqual(again.pilot().events, []);
	});

	test('a mission that fails asks, but not one that’s given up', async () => {
		const favor = { faction: 'blue', amount: 2 };
		const late = job({ failed: 'sample-notice' }, { deadline: 1, favor, canAbort: true });
		const one = await fly({ landed: null, missions: [late], day: 5 });
		await one.land(late.to.port);
		assert.deepEqual(
			one.pilot().events.map(({ id }) => id),
			['sample-notice']
		);
		const two = await fly({ missions: [{ ...late, deadline: null }] });
		two.abandon(late.id);
		assert.deepEqual(two.pilot().missions, []);
		assert.deepEqual(two.pilot().events, []);
	});

	test('a choice the pilot can’t pay for is refused, and the event stays', async () => {
		const one = await fly({ credits: 10, events: [{ id: 'sample-choice' }] });
		one.answer('sample-choice', 0);
		assert.equal(one.refused(), 1);
		one.answer('sample-choice', 2);
		assert.deepEqual(one.pilot().events, []);
		assert.equal(one.pilot().credits, 10);
	});
});
