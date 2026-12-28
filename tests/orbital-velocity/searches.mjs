import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, page, render, server, ship, storage } from './game.mjs';

const { searchOffersAt, SEARCH } = await data('searches');
const { factsOf, landWith, nextStep, portsOf, stillThere, systemsOf, tagsOf, taken } =
	await data('missions');
const { landingRefused } = await data('law');
const { NEW_PILOT, readPilotSave } = await data('pilotSave');
const { regionOf } = await data('regions');
const { findSystem, pathBetween, SYSTEMS } = await data('systems/index');
const { orbitalVelocity } = await server('orbitalVelocity');

const BOARD = 20 * 60_000;
const offers = SYSTEMS.flatMap((system) =>
	portsOf(system).flatMap((port) =>
		[1, 2, 3, 4, 5, 6].flatMap((time) => searchOffersAt(system, port, time * BOARD))
	)
);
const offer = offers[0];
const portOf = ({ system, port }) => findSystem(system).objects.find(({ id }) => id === port);
/** Whether a text has a name in it as words of its own. */
const names = (text, name) =>
	new RegExp(`(?<![\\p{L}\\p{N}])${name}(?![\\p{L}\\p{N}])`, 'u').test(text);

describe('Search missions', () => {
	test('they take many jumps, through ports that let anyone land', () => {
		assert.ok(offers.length > 50);
		for (const { from, search, jumps, to, back } of offers) {
			assert.deepEqual([to, back], [null, null]);
			assert.ok(search.trail.length >= SEARCH.stops[0]);
			let total = 0;
			for (const [i, stop] of search.trail.entries()) {
				const last = findSystem((search.trail[i - 1] ?? from).system);
				const away = pathBetween(last, findSystem(stop.system)).length;
				assert.ok(away >= SEARCH.apart[0] && away <= SEARCH.apart[1]);
				assert.ok(!regionOf(stop.system)?.hostile);
				assert.equal(landingRefused(portOf(stop), NEW_PILOT), null);
				assert.notEqual(portOf(stop).stationClass, 'diner');
				total += away;
			}
			assert.equal(jumps, total);
			assert.ok(jumps >= 9);
		}
	});
	test('nothing shown to the pilot names the next port, its system or how far it is', async () => {
		const { default: MissionLog } = await page('MissionLog.svelte');
		const { default: Missions } = await page('Missions.svelte');
		const { default: MissionRoute } = await page('MissionRoute.svelte');
		for (const one of offers) {
			for (const [found, stop] of one.search.trail.entries()) {
				const mission = {
					...taken(one, 1),
					found,
					description: found ? stop.clue : one.description
				};
				const step = nextStep(mission);
				assert.deepEqual([step.system, step.port], [null, null]);
				assert.deepEqual(systemsOf(mission), []);
				const said = [
					one.title,
					mission.description,
					step.text,
					...factsOf(mission, 1).flat(),
					...tagsOf(mission).map(({ label }) => label)
				].join('\n');
				const past = [one.from, ...one.search.trail.slice(0, found)];
				assert.ok(!names(said, portOf(stop).name), `${portOf(stop).name}: ${said}`);
				if (!past.some(({ system }) => system === stop.system))
					assert.ok(!names(said, findSystem(stop.system).name), said);
				assert.ok(!said.includes(`${one.jumps} jumps`));
			}
		}
		const mission = { ...taken(offer, 1), found: 1 };
		const next = portOf(offer.search.trail[1]).name;
		const pilot = { ...NEW_PILOT, missions: [mission] };
		const nothing = () => {};
		const current = findSystem(offer.from.system);
		for (const { body } of [
			render(MissionLog, {
				props: { missions: [mission], day: 1, current, oncourse: nothing, onabandon: nothing }
			}),
			render(Missions, {
				props: { offers: [offer], pilot, onaccept: nothing, onabandon: nothing }
			}),
			render(MissionRoute, { props: { mission } })
		]) {
			assert.ok(!names(body, next));
			assert.ok(!body.includes('Set course there'));
			assert.ok(!body.includes(`${offer.jumps} jumps`));
		}
	});
	test('the map leaves it out, even at the system it wants next', async (t) => {
		const before = globalThis.matchMedia;
		globalThis.matchMedia = () => ({ matches: true });
		t.after(() => (globalThis.matchMedia = before));
		const { default: SystemMap } = await page('SystemMap.svelte');
		const all = SYSTEMS.map(({ id }) => id);
		const shown = (mission) =>
			render(SystemMap, {
				props: {
					current: findSystem(offer.search.trail[0].system),
					route: [],
					explored: all,
					charted: [],
					missions: [mission],
					onroute() {},
					onjump() {},
					onclose() {}
				}
			}).body;
		const mission = taken(offer, 1);
		assert.ok(!shown(mission).includes(offer.title));
		assert.ok(
			shown({ ...mission, search: undefined, to: offer.search.trail[0] }).includes(offer.title)
		);
	});
	test('landing at each port in turn gives the next clue, and the last one pays', () => {
		const { trail } = offer.search;
		let mission = taken(offer, 1);
		assert.ok(stillThere(mission));
		assert.equal(landWith(mission, trail.at(-1), NEW_PILOT).done, false);
		for (const [i, stop] of trail.entries()) {
			const { system, port } = stop;
			const other = portsOf(findSystem(system)).find(({ id }) => id !== port);
			if (other) {
				const asked = landWith(mission, { system, port: other.id }, NEW_PILOT);
				assert.equal(asked.mission.found, mission.found);
				assert.match(asked.notes[0], /in this system/);
			}
			const after = landWith(mission, { system, port }, NEW_PILOT);
			assert.equal(after.mission.found, i + 1);
			if (!after.done) assert.equal(after.mission.description, trail[i + 1].clue);
			assert.equal(after.done, i === trail.length - 1);
			assert.deepEqual(after.notes, after.done ? [] : [trail[i + 1].clue]);
			mission = after.mission;
		}
	});
	test('a search is saved, and dropped if a port on its trail is gone', () => {
		const mission = { ...taken(offer, 1), found: 1 };
		const read = (missions) => readPilotSave(structuredClone({ ...NEW_PILOT, missions })).missions;
		assert.deepEqual(read([mission])[0].search, offer.search);
		assert.equal(read([mission])[0].found, 1);
		const trail = [{ ...offer.search.trail[0], port: 'nowhere' }];
		assert.deepEqual(read([{ ...mission, search: { ...offer.search, trail } }]), []);
	});
	test('the server moves it on and pays at the end', async () => {
		const id = 'search-pilot';
		const player = { id, name: 'Pilot', guest: false, rights: [], connected: true };
		const { trail } = offer.search;
		const found = trail.length - 1;
		const mission = { ...taken(offer, 1), found };
		const last = trail.at(-1);
		storage.reset();
		storage.pilots.set(id, {
			...NEW_PILOT,
			introduced: true,
			missions: [mission],
			system: last.system,
			landed: null
		});
		const sent = [];
		const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
		room.join(player);
		await setImmediate();
		const newest = (type) => sent.findLast((one) => one.type === type);
		for (const landed of [null, last.port]) {
			room.message(player, { type: 'ship', system: last.system, ...ship({ landed }) });
			await setImmediate();
		}
		assert.deepEqual(
			newest('missions').done.map(({ title }) => title),
			[offer.title]
		);
		assert.deepEqual(newest('pilot').missions, []);
		assert.ok(newest('pilot').credits >= NEW_PILOT.credits + offer.pay);
	});
});
