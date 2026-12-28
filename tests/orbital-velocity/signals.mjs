import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, page, server, ship, storage } from './game.mjs';

const {
	ARTIFACT_IDS,
	ARTIFACT_MAKERS,
	ARTIFACTS,
	artifactsLeft,
	madeBy,
	MAKER_IDS,
	readArtifacts
} = await data('artifacts');
const { SIGNALS, signalIn, signalsFor, withSignal } = await data('signals');
const { sweptAreas } = await data('orbits');
const { systemRadius } = await data('systemEdge');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
const { REGIONS } = await data('regions');
const { SYSTEMS, STARTING_SYSTEM } = await data('systems/index');
const { orbitalVelocity } = await server('orbitalVelocity');
const { SignalTracker } = await page('signals.ts');

const NOW = Date.UTC(2026, 11, 26, 12);
const signal = { id: 'one', kind: 'artifact', x: 3000, y: 0 };

/** A time and system with a signal of a kind in it. */
function somewhere(kind) {
	for (let turn = 0; turn < 200; turn++)
		for (const system of SYSTEMS) {
			const now = NOW + turn * SIGNALS.lasts;
			const found = signalIn(system, now);
			if (found?.kind === kind) return { system, now, found };
		}
	throw new Error(`No ${kind} anywhere`);
}

describe('Hidden signals', () => {
	test('are the same for everyone, and about as common as they should be', () => {
		let count = 0;
		for (let turn = 0; turn < 100; turn++)
			for (const system of SYSTEMS) {
				const now = NOW + turn * SIGNALS.lasts;
				const found = signalIn(system, now);
				assert.deepEqual(signalIn(system, now), found);
				if (!found) continue;
				count++;
				const out = Math.hypot(found.x, found.y);
				assert.ok(out >= SIGNALS.from - 1 && out < systemRadius(system));
				for (const { x, y, radius } of sweptAreas(system.objects))
					assert.ok(Math.hypot(x - found.x, y - found.y) > radius);
			}
		const share = count / (100 * SYSTEMS.length);
		assert.ok(share > SIGNALS.share * 0.75 && share < SIGNALS.share * 1.1, `${share}`);
	});
	test('one a pilot has found isn’t there for them anymore', () => {
		const { system, now, found } = somewhere('strongbox');
		assert.deepEqual(signalsFor(NEW_PILOT, system, now), [found]);
		const { save, note } = withSignal(NEW_PILOT, found, system);
		assert.deepEqual(signalsFor(save, system, now), []);
		assert.ok(save.credits > NEW_PILOT.credits);
		assert.match(note, /cr/);
	});
	test('a flight recorder pays and says its last words', () => {
		const { system, found } = somewhere('recorder');
		const { save } = withSignal(NEW_PILOT, found, system);
		assert.ok(save.credits > NEW_PILOT.credits);
		assert.equal(save.events[0].id, 'recorder-found');
	});
	test('a system that isn’t on the map has none', () => {
		assert.equal(signalIn({ ...STARTING_SYSTEM }, NOW), null);
	});
});

describe('Artifacts', () => {
	test('every region has some, and every maker has some', () => {
		for (const { kind } of REGIONS) assert.ok(artifactsLeft([], kind).length, kind);
		for (const maker of MAKER_IDS) assert.equal(madeBy(maker).length, 4);
	});
	test('one from around there turns up, and never twice', () => {
		const { system, found } = somewhere('artifact');
		const region = REGIONS.find(({ systems }) => systems.includes(system.id));
		let save = NEW_PILOT;
		const all = artifactsLeft([], region?.kind ?? null).length;
		for (let i = 0; i < all; i++) {
			({ save } = withSignal(save, { ...found, id: `${found.id}-${i}` }, system));
			const [event] = save.events;
			assert.equal(event.words.artifact, save.artifacts.at(-1));
			save = { ...save, events: [] };
		}
		assert.equal(new Set(save.artifacts).size, all);
		if (region)
			for (const id of save.artifacts)
				assert.ok(ARTIFACT_MAKERS[ARTIFACTS[id].maker].regions.includes(region.kind));
		const paid = withSignal(save, { ...found, id: 'last' }, system);
		assert.equal(paid.save.artifacts.length, all);
		assert.ok(paid.save.credits > save.credits);
	});
	test('with none left around there, the signal is a strongbox', () => {
		const { system, now } = somewhere('artifact');
		const [seen] = signalsFor({ artifacts: ARTIFACT_IDS, signals: [] }, system, now);
		assert.equal(seen.kind, 'strongbox');
	});
	test('are kept in the save, without what isn’t in the game', () => {
		assert.deepEqual(readArtifacts(['plumb-bob', 'plumb-bob', 'cup', 4]), ['plumb-bob']);
		const saved = { ...NEW_PILOT, artifacts: ['snuffer'], signals: ['home:1', 3] };
		const { artifacts, signals } = readPilotSave(saved);
		assert.deepEqual([artifacts, signals], [['snuffer'], ['home:1']]);
		const { artifacts: none, signals: nothing, ...old } = NEW_PILOT;
		assert.deepEqual(readPilotSave(old).artifacts, none);
		assert.deepEqual(readPilotSave(old).signals, nothing);
	});
});

describe('Tracking a signal down', () => {
	const ping = (tracker, x, y, reach = 1200) => {
		tracker.ping({ x, y }, { reach });
		return tracker.step(10, { x, y });
	};
	function tracking() {
		const tracker = new SignalTracker();
		tracker.receive([signal]);
		return tracker;
	}
	test('the radar notices something once, a while after arriving', () => {
		const tracker = tracking();
		assert.deepEqual(tracker.step(1, { x: 0, y: 0 }), []);
		assert.equal(tracker.step(10, { x: 0, y: 0 }).length, 1);
		tracker.receive([signal]);
		assert.deepEqual(tracker.step(10, { x: 0, y: 0 }), []);
	});
	test('each echo gives a ring it’s on, and the third pins it down', () => {
		const tracker = tracking();
		ping(tracker, 0, 0);
		ping(tracker, 100, 0);
		assert.equal(tracker.rings.length, 1);
		ping(tracker, 0, 2000);
		assert.equal(tracker.rings.length, 2);
		for (const { x, y, near, far } of tracker.rings) {
			const off = Math.hypot(signal.x - x, signal.y - y);
			assert.ok(near <= off && off <= far);
		}
		assert.deepEqual(tracker.found, []);
		ping(tracker, 0, -2000);
		assert.deepEqual(tracker.found, [signal]);
		assert.deepEqual(tracker.rings, []);
	});
	test('one too far off can’t be placed, and one close by is found at once', () => {
		const tracker = tracking();
		ping(tracker, -4000, 0);
		assert.deepEqual(tracker.rings, []);
		ping(tracker, signal.x - SIGNALS.close + 50, 0);
		assert.deepEqual(tracker.found, [signal]);
	});
	test('flying right up to it shows it without any pings', () => {
		const tracker = tracking();
		tracker.step(0.1, { x: signal.x + SIGNALS.near - 10, y: 0 });
		assert.deepEqual(tracker.found, [signal]);
		assert.equal(tracker.inReach({ x: signal.x + SIGNALS.takes + 60, y: 0 }, 50), null);
		assert.equal(tracker.inReach(signal, 50), signal);
		assert.equal(tracker.inReach(signal, 50), null);
	});
	test('what’s known stays when the list changes, and goes when the signal does', () => {
		const tracker = tracking();
		ping(tracker, 0, 0);
		tracker.receive([signal, { ...signal, id: 'two' }]);
		assert.equal(tracker.rings.length, 1);
		tracker.receive([]);
		assert.deepEqual(tracker.rings, []);
	});
});

describe('Hidden signals in the game', () => {
	test('are sent on arriving, and only picked up from close by', async (t) => {
		let now = NOW;
		while (signalIn(STARTING_SYSTEM, now)?.kind !== 'artifact') now += SIGNALS.lasts;
		t.mock.timers.enable({ apis: ['Date'], now });
		storage.reset();
		const inbox = [];
		const player = { id: 'ann', name: 'Ann', guest: false, rights: [], connected: true };
		const handlers = orbitalVelocity.createRoom({
			players: new Map(),
			send: (id, message) => inbox.push(message),
			sendAll: () => {},
			broadcast: () => {}
		});
		storage.pilots.set('ann', { ...NEW_PILOT, introduced: true });
		handlers.join(player);
		await setImmediate();
		const say = async (message) => {
			handlers.message(player, message);
			await setImmediate();
		};
		const fly = (state) => say({ type: 'ship', system: STARTING_SYSTEM.id, ...ship(state) });
		const last = (type) => inbox.findLast((message) => message.type === type);
		await fly({});
		const [here] = last('signals').signals;
		assert.equal(here.kind, 'artifact');
		const held = () => last('pilot').artifacts;
		await say({ type: 'signal', found: here.id });
		await say({ type: 'signal', found: 'nothing' });
		assert.deepEqual(held(), []);
		for (let step = 1; step <= 40; step++) {
			t.mock.timers.tick(1000);
			await fly({ x: (here.x * step) / 40, y: (here.y * step) / 40 });
		}
		await say({ type: 'signal', found: here.id });
		assert.equal(held().length, 1);
		assert.deepEqual(last('signals').signals, []);
		await say({ type: 'signal', found: here.id });
		assert.equal(held().length, 1);
	});
});
