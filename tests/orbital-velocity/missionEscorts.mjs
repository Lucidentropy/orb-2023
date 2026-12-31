import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, logic, page, server, ship, storage } from './game.mjs';

const { allyEvent, allyWords, isAllyEvent } = await data('allies');
const { ESCORTS, escortShipId, missionEscorts } = await data('hiredEscorts');
const { sceneAt, storyOffer } = await data('missionEncounters');
const { STORY_STEPS } = await data('missionStories');
const { cantTake, factsOf, landWith, MISSIONS, nextStep, portsOf, portsWithin, taken } =
	await data('missions');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
const { regionOf } = await data('regions');
const { specialOffersAt } = await data('specialMissions');
const { answered, STORY_EVENTS, withEvent } = await data('storyEvents');
const { findSystem, pathBetween, SYSTEMS } = await data('systems/index');
const { minds, sightsLeft } = await data('tours');
const { seededRandom } = await logic('random');
const { NpcCombat } = await page('npcCombat.ts');
const { orbitalVelocity } = await server('orbitalVelocity');

const step = STORY_STEPS.find(({ id }) => id === 'flagships');
const flagships = SYSTEMS.flatMap((system, i) => {
	const [port] = portsOf(system);
	const offer = port && storyOffer(step, sceneAt(seededRandom(i), system, port, MISSIONS.reach));
	return offer ? [offer] : [];
});
const story = taken(flagships[0], 1);
const expeditions = SYSTEMS.flatMap((system) =>
	portsOf(system).flatMap((port) =>
		Array.from({ length: 6 }, (_, i) => specialOffersAt(system, port, i * MISSIONS.boardMs))
			.flat()
			.filter(({ kind }) => kind === 'escort')
	)
);
const home = findSystem('home');
const loader = { ...NEW_PILOT, introduced: true };
const wing = [
	{ id: 'a', shipClass: 'fighter', name: 'Al', look: 'x', kind: 'permanent', jumps: null }
];

describe('Ships that fly along for a mission', () => {
	test('are kept on the mission, apart from the wing', () => {
		const save = readPilotSave(structuredClone({ ...loader, escorts: wing, missions: [story] }));
		assert.deepEqual(save.missions, [story]);
		assert.deepEqual(save.escorts, wing);
		const along = missionEscorts(save.missions);
		assert.deepEqual(
			along.map(({ name, kind, broken }) => [name, kind, !!broken]),
			[
				['Paramount', 'mission', false],
				['Steadfast', 'mission', true]
			]
		);
		assert.equal(new Set(along.map(({ id }) => id)).size, 2);
		assert.ok(along.every(({ id }) => /^[a-z]+$/.test(id)));
	});

	test('there’s only room for so many, however full the wing is', () => {
		const two = { ...story, id: 'other', story: undefined };
		const full = Array.from({ length: ESCORTS.most }, (_, i) => ({ ...wing[0], id: `m${i}` }));
		assert.equal(cantTake({ ...loader, escorts: full }, two), null);
		assert.match(cantTake({ ...loader, missions: [story] }, two), /No more than 3 ships/);
		const one = { ...two, escorts: two.escorts.slice(0, 1) };
		assert.equal(cantTake({ ...loader, missions: [story] }, one), null);
	});

	test('ones that are no longer in the game are left out of a save', () => {
		const escorts = [{ shipClass: 'gone', name: 'Gone' }, { shipClass: 'fighter', name: 7 }, null];
		const [mission] = readPilotSave({ ...loader, missions: [{ ...story, escorts }] }).missions;
		assert.deepEqual(mission.escorts, [{ shipClass: 'fighter', name: 'Fighter' }]);
	});
});

describe('Two flagships home', () => {
	test('it’s offered well away from the yard and stops on the way there', () => {
		assert.ok(flagships.length > 50, String(flagships.length));
		for (const { from, to, back, jumps, description, arrived } of flagships) {
			const [start, stop, end] = [from, to, back].map(({ system }) => findSystem(system));
			assert.equal(back.system, 'quartermaster');
			assert.ok(pathBetween(start, end).length >= 4);
			assert.equal(jumps, pathBetween(start, stop).length + pathBetween(stop, end).length);
			assert.ok(!/undefined|NaN/.test(description + arrived));
		}
	});

	test('it says who follows, and where to take them next', () => {
		assert.deepEqual(
			factsOf(story, 1).filter(([label]) => label === 'Follows you'),
			[['Follows you', 'Paramount, Dreadnought; Steadfast, Dreadnought, badly damaged']]
		);
		assert.match(nextStep(story).text, /^Take Paramount and Steadfast to /);
		const halfway = landWith(story, story.to, loader);
		assert.deepEqual([halfway.done, halfway.notes], [false, [story.arrived]]);
		assert.equal(nextStep(halfway.mission).port, story.back.port);
		assert.ok(landWith(halfway.mission, story.back, loader).done);
	});
});

describe('Science ships', () => {
	test('they go past a few sights and back, and nobody complains or tips', () => {
		assert.ok(expeditions.length > 50, String(expeditions.length));
		for (const offer of expeditions) {
			const mission = taken(offer, 1);
			const { stops } = offer.tour;
			assert.deepEqual(sightsLeft(mission), stops);
			assert.equal(nextStep(mission).system, stops[0].system);
			assert.ok(!minds(mission, 'hull'));
			assert.ok(!landWith(mission, offer.back, loader).done);
			const seen = { ...mission, seen: stops.map(({ object }) => object) };
			const { done, notes, mission: paid } = landWith(seen, offer.back, loader);
			assert.deepEqual([done, notes, paid.pay], [true, [], offer.pay]);
			assert.ok(!factsOf(offer, 1).some(([label]) => ['Tip', 'Complaints'].includes(label)));
			assert.ok(!/[{}]|undefined/.test(offer.description + offer.done), offer.description);
		}
	});
});

describe('Allies met on the way', () => {
	const [to] = portsWithin(home, null, 3).filter(({ jumps }) => jumps === 2);
	const ids = Object.keys(STORY_EVENTS).filter(isAllyEvent);

	test('fly along until the pilot lands where they’re going, if the pilot agrees', () => {
		for (const id of ids) {
			const asked = withEvent(loader, id, allyWords(seededRandom(1), home, to));
			const agreed = answered(asked, id, 0);
			const [mission] = agreed.missions;
			assert.ok(missionEscorts(agreed.missions).length);
			const labels = factsOf(mission, 1).map(([label]) => label);
			assert.equal(new Set(labels).size, labels.length);
			assert.deepEqual(readPilotSave(structuredClone(agreed)).missions, [mission]);
			assert.ok(!/[{}]|undefined/.test(mission.title + mission.description + mission.done));
			assert.ok(landWith(mission, { system: to.system.id, port: to.port.id }, loader).done);
			assert.deepEqual(answered(asked, id, 1).missions, []);
			assert.equal(typeof answered(withEvent(loader, id), id, 0), 'string');
		}
	});

	test('only ask pilots who have nobody along for a mission, and stay out of pirate space', () => {
		const random = seededRandom(3);
		assert.equal(allyEvent(random, home, { ...loader, missions: [story] }), null);
		assert.equal(allyEvent(random, home, withEvent(loader, 'sample-notice')), null);
		for (const system of SYSTEMS) {
			const met = allyEvent(random, system, loader);
			if (met) assert.ok(!regionOf(met.words.system)?.hostile);
		}
		const hated = { ...loader, standing: { ...loader.standing, blue: -50 } };
		const bastion = findSystem('bastion');
		const met = Array.from({ length: 60 }, () => allyEvent(random, bastion, hated).id);
		assert.ok(!met.includes('allies-patrol'));
	});
});

describe('Mission ships on the server', () => {
	async function fly(save) {
		const player = { id: 'convoy', name: 'Pilot', guest: false, rights: [], connected: true };
		storage.reset();
		storage.pilots.set(player.id, save);
		const sent = [];
		const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
		room.join(player);
		await setImmediate();
		const say = async (message) => {
			room.message(player, message);
			await setImmediate();
		};
		await say({ type: 'ship', system: 'home', ...ship() });
		return { say, last: (type) => sent.findLast((one) => one.type === type) };
	}

	test('losing one fails the mission, and the wing stays as it was', async () => {
		const { say, last } = await fly({ ...loader, escorts: wing, missions: [story] });
		const [{ id }] = missionEscorts([story]);
		await say({ type: 'escort', release: id });
		assert.equal(last('missions'), undefined);
		assert.equal(last('pilot').missions.length, 1);
		await say({ type: 'escort', release: id, lost: true });
		assert.deepEqual(
			last('missions').failed.map(({ id }) => id),
			[story.id]
		);
		assert.deepEqual(last('pilot').missions, []);
		assert.deepEqual(last('pilot').escorts, wing);
	});
});

describe('A broken ship in a fight', () => {
	const leader = ship({ shipClass: 'corvette' });
	const own = {
		...leader,
		id: 'me',
		name: 'Me',
		size: 120,
		shield: 1,
		shielded: true,
		covers: () => false
	};
	const renderer = { covers: () => false, muzzle: () => [0, 0] };
	const rocks = { strike: () => null, hit: () => null, within: () => [] };
	const flown = (combat) =>
		combat
			.locals()
			.map(([id]) => [id, combat.fighters.get(id).flown])
			.filter(([, state]) => state);

	test('has no shield or guns, stays back, and is who the hunters are after', () => {
		const combat = new NpcCombat();
		const roster = missionEscorts([story]);
		const squad = {
			id: 'test',
			callsign: 'Test',
			leader: { ship: 'corvette', name: 'Leader' },
			wings: [{ ship: 'fighter', count: [2, 2] }]
		};
		combat.hunt(squad, leader, 1500, undefined, { quest: 'hunter:x', name: 'Flint' });
		const broken = () => combat.fighters.get(escortShipId(roster[1]));
		let after = 0;
		let picks = 0;
		for (let i = 0; i < 30 * 30; i++) {
			combat.follow(roster, { ship: leader, target: null }, 'space');
			combat.step(1 / 30, flown(combat), own, [], rocks, renderer);
			assert.equal(broken().shield, 0);
			assert.ok(!broken().shots.busy);
			for (const one of combat.fighters.values())
				if (one.quest) {
					picks++;
					if (one.mark === broken().id) after++;
				}
		}
		assert.equal(broken().health, broken().hull * ESCORTS.brokenHull);
		assert.ok(after / picks > 0.35, String(after / picks));
	});

	test('the fighters a flagship launches are on the pilot’s side, and go back once it’s over', () => {
		const combat = new NpcCombat();
		const roster = missionEscorts([story]);
		const squad = {
			id: 'test',
			callsign: 'Test',
			leader: { ship: 'corvette', name: 'Leader' },
			wings: []
		};
		const [[hunter]] = combat.hunt(squad, leader, 900, undefined, { quest: 'hunter:x' });
		const fly = (seconds) => {
			for (let i = 0; i < seconds * 30; i++) {
				combat.follow(roster, { ship: leader, target: null }, 'space');
				combat.step(1 / 30, flown(combat), own, [], rocks, renderer);
			}
		};
		const craft = () => [...combat.fighters.values()].filter((one) => one.carrier && one.flown);
		fly(12);
		assert.ok(craft().length > 0);
		assert.ok(craft().every(({ friendly }) => friendly));
		combat.fighters.delete(hunter);
		fly(30);
		assert.equal(craft().length, 0);
	});
});
