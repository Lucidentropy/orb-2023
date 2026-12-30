import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data, page, server } from './game.mjs';

const { afterCommands } = await server('sandbox');
const {
	changedPilot,
	emptySandbox,
	SANDBOX_GAME,
	SANDBOX_SYSTEM,
	sandboxApi,
	sandboxGame,
	sandboxSystem,
	sessionIn,
	sessionOf,
	shownSandbox,
	usualPilot
} = await data('sandbox');
const { SANDBOX_SCENARIOS } = await data('sandboxScenarios');
const { SandboxRoom } = await server('sandboxRoom');
const { holdEvents, eventsIn } = await data('systemEvents');
const { effectsIn, priceShift } = await data('conditions');
const { portFaction } = await data('law');
const { findSystem, setApart } = await data('systems/index');
const { placeAdded } = await data('addedObjects');
const { newShip } = await data('pilotSave');
const { Condition } = await page('shipCondition.ts');

const after = (...commands) => afterCommands(emptySandbox(), commands);
const lastOf = (scene) => scene.actions.at(-1).action;

describe('sandbox', () => {
	test('has a law, an owner and events, which Clear all takes away', () => {
		const scene = after({
			do: 'setting',
			law: true,
			faction: 'blue',
			events: ['quarantine', 'quarantine']
		});
		assert.deepEqual([scene.law, scene.faction, scene.events], [true, 'blue', ['quarantine']]);
		assert.throws(() => after({ do: 'setting', events: ['picnic'] }), /No event "picnic"/);
		const { rules } = after({ do: 'setting', rules: { freeShops: false } });
		assert.deepEqual([rules.freeShops, rules.freeLosses], [false, true]);
		assert.equal(after({ do: 'setting', gravity: 2 }).gravity, 2);
		assert.throws(() => after({ do: 'setting', gravity: 9 }), /"gravity" has to be a number/);
		const cleared = afterCommands(scene, [{ do: 'clear' }]);
		assert.deepEqual([cleared.law, cleared.faction, cleared.events], [false, null, []]);
	});

	test('events and the owner apply to ports added there, and nowhere else', () => {
		const scene = after({ do: 'add', things: [{ kind: 'station', type: 'ring' }] });
		const [[id, entry]] = Object.entries(scene.objects);
		const port = placeAdded(id, entry);
		const system = { ...sandboxSystem(), objects: [port], faction: 'blue' };
		setApart(system);
		holdEvents(SANDBOX_SYSTEM, ['quarantine']);
		assert.equal(effectsIn(SANDBOX_SYSTEM, Date.now()).closed, true);
		assert.equal(portFaction(port), 'blue');
		assert.equal(priceShift(port, 'medical', Date.now()), 0.7);
		assert.ok(!eventsIn('home', Date.now()).some((event) => event.id.startsWith('held-')));
		holdEvents(SANDBOX_SYSTEM, []);
		assert.equal(eventsIn(SANDBOX_SYSTEM, Date.now()).length, 0);
	});

	test('changes only what is given of the pilot, and a reset starts over', () => {
		const scene = after(
			{ do: 'pilot', cargo: { food: 5, ore: 2 }, bits: ['relay-1'] },
			{ do: 'pilot', cargo: { ore: 0 }, record: { jumps: 100 }, languages: {} }
		);
		assert.equal(scene.pilot.cargo.food, 5);
		assert.equal(scene.pilot.cargo.ore, 0);
		assert.equal(scene.pilot.record.jumps, 100);
		assert.deepEqual(scene.pilot.bits, ['relay-1']);
		const reset = afterCommands(scene, [{ do: 'pilot', reset: true, credits: 7 }]);
		assert.deepEqual([reset.pilot.cargo, reset.pilot.credits], [{}, 7]);
		assert.deepEqual(changedPilot(scene.pilot, lastOf(reset)).cargo, {});
	});

	test('gives the pilot what the merchant sells', () => {
		const owned = ['gold-plating', 'vintage-viewscreen', 'plain-rock'];
		const worn = ['gold-plating', 'vintage-viewscreen'];
		const scene = after({ do: 'pilot', cosmetics: { owned, worn } });
		assert.deepEqual(scene.pilot.cosmetics, { owned, worn });
		assert.deepEqual(after({ do: 'pilot', cosmetics: { owned } }).pilot.cosmetics.worn, []);
		const reset = afterCommands(scene, [{ do: 'pilot', reset: true }]);
		assert.deepEqual(reset.pilot.cosmetics, { owned: [], worn: [] });
		for (const cosmetics of [{ owned: ['the-moon'] }, { worn }, { owned, worn: ['plain-rock'] }])
			assert.throws(() => after({ do: 'pilot', cosmetics }), /Not allowed in "cosmetics"/);
	});

	test('says what a pilot can’t have', () => {
		assert.throws(() => after({ do: 'pilot', cargo: { cheese: 1 } }), /"cargo": cheese/);
		assert.throws(() => after({ do: 'pilot', bits: ['nope'] }), /"bits"/);
		assert.throws(() => after({ do: 'pilot', cargo: [] }), /"cargo" has to be an object/);
		assert.throws(() => after({ do: 'pilot', licenses: 3 }), /"licenses" has to be a list/);
		assert.throws(() => after({ do: 'pilot', escorts: [{ ship: 'boat' }] }), /No ship "boat"/);
	});

	test('gives the pilot escorts, for good or on a contract', () => {
		const { pilot } = after({
			do: 'pilot',
			escorts: [
				{ ship: 'fighter', name: 'Pip' },
				{ ship: 'corvette', jumps: 3 }
			]
		});
		assert.deepEqual(
			pilot.escorts.map(({ id, name, kind, jumps }) => [id, name, kind, jumps]),
			[
				['a', 'Pip', 'captured', null],
				['b', 'Corvette', 'contract', 3]
			]
		);
	});

	test('fits the ship, from a list or as one of the test ships', () => {
		const fitted = lastOf(after({ do: 'player', ship: 'fighter', outfits: ['fuel-tank'] }));
		assert.deepEqual(fitted.fit.outfits, ['fuel-tank']);
		assert.ok(fitted.fit.mounts.some(Boolean));
		assert.equal(lastOf(after({ do: 'player', test: 'fighter' })).ship, 'fighter');
		assert.throws(() => after({ do: 'player', outfits: ['afterburner'] }), /No ship/);
		assert.throws(
			() => after({ do: 'player', ship: 'fighter', outfits: ['toaster'] }),
			/No outfit "toaster"/
		);
		assert.equal(lastOf(after({ do: 'player', ship: 'fighter' })).fit, undefined);
	});

	test('puts the ship in a state', () => {
		const ship = newShip('fighter');
		const condition = new Condition(ship);
		const { condition: change } = lastOf(
			after({
				do: 'condition',
				shield: 0.5,
				hull: 0.25,
				fuel: 0,
				heat: 1,
				parts: { engines: 0.3 },
				ailments: { emp: 20 },
				fire: 5
			})
		);
		const { shield, hull } = condition;
		condition.set(change, ship);
		assert.equal(condition.shield, shield / 2);
		assert.equal(condition.health, hull / 4);
		assert.equal(condition.fuel, 0);
		assert.equal(condition.heat.over, true);
		assert.equal(condition.parts.engines, 0.3);
		assert.equal(condition.ailments.emp.left, 20);
		assert.equal(condition.burning.left, 5);
		condition.set({ heat: 0, ailments: { emp: 0 }, hull: 0 }, ship);
		assert.deepEqual([condition.heat.over, condition.ailments.emp], [false, undefined]);
		assert.equal(condition.derelict, true);
		assert.throws(() => after({ do: 'condition', hull: 5 }), /from 0 to 1/);
	});

	test('saves a setup and puts it back', () => {
		const saved = after(
			{ do: 'add', things: [{ kind: 'ship', type: 'corvette' }] },
			{ do: 'setting', law: true },
			{ do: 'pilot', credits: 5 },
			{ do: 'save', name: ' Patrol ' }
		);
		const changed = afterCommands(saved, [{ do: 'clear' }, { do: 'pilot', credits: 9 }]);
		assert.deepEqual([changed.ships.length, Object.keys(changed.saved)], [0, ['Patrol']]);
		const loaded = afterCommands(changed, [{ do: 'load', name: 'Patrol' }]);
		assert.deepEqual([loaded.ships, loaded.law, loaded.pilot.credits], [saved.ships, true, 5]);
		assert.ok(loaded.count > changed.count);
		assert.deepEqual(shownSandbox(loaded).saved, ['Patrol']);
		assert.throws(
			() =>
				afterCommands(loaded, [
					{ do: 'forget', name: 'Patrol' },
					{ do: 'load', name: 'Patrol' }
				]),
			/Nothing is saved as "Patrol"/
		);
	});

	test('starts a saved mission over when it’s loaded', () => {
		const saved = after({ do: 'mission', what: 'first-job' }, { do: 'save', name: 'job' });
		const loaded = afterCommands(saved, [{ do: 'clear' }, { do: 'load', name: 'job' }]);
		assert.equal(loaded.mission.offer.id, saved.mission.offer.id);
		assert.ok(loaded.mission.run > saved.mission.run);
	});

	test('every test on the Tests tab sets up, whatever was there before', () => {
		const messy = after({ do: 'pilot', credits: 7 }, { do: 'setting', law: true });
		for (const { id, commands } of SANDBOX_SCENARIOS) {
			const scene = afterCommands(messy, [{ do: 'scenario', what: id }]);
			assert.ok(
				commands.some((one) => one.do === 'player' && one.ship),
				`${id} picks a ship`
			);
			const { credits = usualPilot().credits } = commands.find((one) => one.do === 'pilot') ?? {};
			const law = commands.some((one) => one.do === 'setting' && one.law);
			assert.deepEqual([scene.law, scene.pilot.credits], [law, credits], id);
		}
		assert.throws(() => after({ do: 'scenario', what: 'picnic' }), /No test "picnic"/);
	});

	test('flags tests until others are flagged', () => {
		const [one, two] = SANDBOX_SCENARIOS.map(({ id }) => id);
		const flagged = after({ do: 'flag', tests: [one, two], why: 'New' }, { do: 'clear' });
		assert.deepEqual(flagged.flags, { [one]: 'New', [two]: 'New' });
		const started = afterCommands(flagged, [{ do: 'scenario', what: one }]);
		assert.deepEqual(started.flags, flagged.flags);
		const next = afterCommands(started, [{ do: 'flag', tests: [two] }]);
		assert.deepEqual(next.flags, { [two]: '' });
		assert.deepEqual(afterCommands(flagged, [{ do: 'unflag', tests: [two] }]).flags, {
			[one]: 'New'
		});
		assert.deepEqual(afterCommands(flagged, [{ do: 'unflag' }]).flags, {});
		const loaded = afterCommands(flagged, [
			{ do: 'save', name: 'job' },
			{ do: 'unflag' },
			{ do: 'load', name: 'job' }
		]);
		assert.deepEqual(loaded.flags, {});
		assert.throws(() => after({ do: 'flag', tests: ['picnic'] }), /No test "picnic"/);
	});

	test('each session has an address and a game of its own', () => {
		const at = (search) => sessionIn(new URL(`https://example.invalid/test${search}`));
		assert.deepEqual([at(''), at('?session=flak-2')], [null, 'flak-2']);
		for (const name of ['', 'Flak', 'a/b', '../sandbox', 'a'.repeat(21)])
			assert.equal(at(`?session=${encodeURIComponent(name)}`), undefined, name);
		assert.equal(sandboxGame(null), SANDBOX_GAME);
		for (const session of [null, 'flak-2', 'a'.repeat(20)]) {
			assert.equal(sessionOf(sandboxGame(session)), session);
			assert.match(sandboxGame(session), /^[a-z0-9-]{1,32}$/);
			assert.equal(sessionIn(new URL(sandboxApi(session), 'https://example.invalid')), session);
		}
		assert.equal(sessionOf('orbital-velocity'), undefined);
	});

	test('rooms that are open together each have their own ports and events', (t) => {
		const people = { players: new Map(), send() {}, broadcast() {} };
		const roomWith = (...commands) => {
			const room = new SandboxRoom(() => {}, people, 'test');
			t.after(() => room.stop());
			room.follow(after(...commands));
			return room;
		};
		const quiet = roomWith({ do: 'add', things: [{ kind: 'station', type: 'ring' }] });
		const busy = roomWith({ do: 'setting', events: ['quarantine'] });
		const seen = [];
		const look = () =>
			seen.push([findSystem(SANDBOX_SYSTEM).objects.length, eventsIn(SANDBOX_SYSTEM, 0).length]);
		for (const room of [quiet, busy, quiet]) room.enclose({ tick: look }).tick(50);
		assert.deepEqual(seen, [
			[1, 0],
			[0, 1],
			[1, 0]
		]);
	});
});
