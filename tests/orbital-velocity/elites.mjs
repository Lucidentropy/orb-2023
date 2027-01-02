import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, logic, page, server, ship, storage } from './game.mjs';

const { NpcCombat } = await page('npcCombat.ts');
const { orbitalVelocity } = await server('orbitalVelocity');
const { dropsOf, ELITE, ELITES, travellersAt } = await data('elites');
const { NEW_PILOT, newShip, readPilot } = await data('pilotSave');
const { landWith } = await data('missions');
const { OUTFITS, spareMass } = await data('outfits');
const { gearOf } = await data('plunder');
const { sellsOutfit } = await data('prices');
const { ROAMERS, roamerAt } = await data('roamers');
const { SHIPS } = await data('ships');
const { resaleOf } = await data('deals');
const { changeSpares } = await data('spares');
const { SYSTEMS } = await data('systems/index');
const { WEAPONS } = await data('weapons');
const { packFlags } = await logic('sharedFights');

const [{ pilot: MERROW, toughness, bounty }] = ELITES;
const roamer = ROAMERS.find(({ pilot }) => pilot.id === MERROW);
/** A time when they have just come to stay somewhere. */
const START = (() => {
	let at = Date.UTC(2026, 0, 2, 12);
	const { system } = roamerAt(roamer, at);
	while (roamerAt(roamer, at).system === system || roamerAt(roamer, at).phase !== 'staying')
		at += 1000;
	return at;
})();

function room(t, ...ids) {
	let now = START;
	t.mock.method(Date, 'now', () => now);
	const deliveries = [];
	const players = new Map();
	const orbital = orbitalVelocity.createRoom({
		players,
		send: (id, message) => deliveries.push({ id, message }),
		sendAll: (to, message) => to.forEach((id) => deliveries.push({ id, message }))
	});
	const home = roamerAt(roamer, now).system.id;
	const say = (id, message) => orbital.message(players.get(id), message);
	const fly = (id, changes = {}) =>
		say(id, { type: 'ship', system: home, ...ship({ shipClass: 'shuttle' }), ...changes });
	const got = (id, type) =>
		deliveries.filter((one) => one.id === id && one.message.type === type).map((d) => d.message);
	const tick = (seconds) => {
		for (let i = 0; i < seconds * 20; i++) {
			now += 50;
			orbital.tick();
		}
	};
	const join = (id) => {
		const player = { id, name: id, guest: !storage.pilots.has(id), connected: true, rights: [] };
		players.set(id, player);
		orbital.join(player);
		orbital.connection(player);
	};
	ids.forEach(join);
	const elite = (id) =>
		got(id, 'ships')
			.at(-1)
			?.ships.find(({ pilot }) => pilot === MERROW);
	const bounties = (id) =>
		(got(id, 'pilot').at(-1)?.missions ?? []).filter((one) => one.id.startsWith('elite:'));
	return { say, fly, got, tick, elite, bounties, home, skip: (ms) => (now += ms) };
}

/** What a browser that runs the fight says, with the elite as its only ship. */
const fightWith = (trader, foes, list, state = 'fighting') => ({
	list,
	ships: [{ id: trader.id, shipClass: trader.shipClass, name: 'x', foes }],
	moves: [[0, 0, 0, 0, 0, 0, packFlags({ [state]: true }), 1, 1, foes[0] ?? null]],
	shots: [],
	own: [],
	aim: null,
	out: false
});

describe('Elite ships', () => {
	test('everyone who hit it gets a mission that pays the bounty, others hear about it, and it stays away after', async (t) => {
		const { say, fly, got, tick, elite, bounties, home, skip } = room(
			t,
			'ann',
			'bob',
			'cat',
			'dan',
			'far'
		);
		await setImmediate();
		for (const id of ['ann', 'bob', 'cat', 'dan']) fly(id);
		fly('far', { system: home === 'home' ? 'sol' : 'home' });
		tick(1);
		const trader = elite('ann');
		assert.ok(trader);
		fly('ann', { fight: fightWith(trader, ['ann', 'bob'], 1) });
		tick(0.2);
		for (const id of ['ann', 'far'])
			assert.ok(got(id, 'elites').some(({ news }) => news?.includes('under attack')));
		const hit = { to: 'ann', id: trader.id, weapon: 'laser', zone: null };
		const nothing = { list: 1, moves: [], shots: [], own: [], aim: null, out: false };
		fly('bob', { fight: { ...nothing, hits: [{ ...hit, share: 90 }] } });
		fly('cat', { fight: { ...nothing, hits: [{ ...hit, share: 0.1 }] } });
		const { x, y } = trader;
		const { shipClass, id } = trader;
		say('ann', { type: 'breakup', ship: id, shipClass, x, y, vx: 0, vy: 0, angle: 0 });
		const everyone = ['ann', 'bob', 'cat', 'dan', 'far'];
		assert.deepEqual(
			everyone.map((id) => bounties(id).map(({ pay }) => pay)),
			[[bounty], [bounty], [bounty], [], []]
		);
		assert.match(got('far', 'elites').at(-1).news, /^ann, bob and cat brought down/);
		tick(1);
		assert.equal(elite('ann'), undefined);
		const { away } = got('far', 'elites').at(-1);
		assert.deepEqual(travellersAt(START + 1000, away, false), []);
		assert.ok(away[MERROW].until > START + ELITE.rest * 1000 - 10_000);
		say('ann', { type: 'breakup', ship: id, shipClass, x, y, vx: 0, vy: 0, angle: 0 });
		assert.equal(bounties('ann').length, 1);
		const [mission] = bounties('ann');
		const { save } = readPilot({ ...NEW_PILOT, missions: [mission] });
		assert.deepEqual(save.missions, [mission]);
		assert.ok(landWith(mission, mission.to, save).done);
		skip(ELITE.rest * 1000 + 5000);
		assert.equal(travellersAt(START + ELITE.rest * 1000 + 10_000, away, false).length, 1);
	});
	test('one that loses power counts as brought down, once, even if it gets going again', async (t) => {
		const { fly, tick, elite, bounties } = room(t, 'ann');
		await setImmediate();
		fly('ann');
		tick(1);
		const trader = elite('ann');
		fly('ann', { fight: fightWith(trader, ['ann'], 1) });
		for (const list of [2, 3]) fly('ann', { fight: fightWith(trader, [], list, 'derelict') });
		assert.equal(bounties('ann').length, 1);
		fly('ann', { fight: fightWith(trader, ['ann'], 4) });
		fly('ann', { fight: fightWith(trader, [], 5, 'wrecked') });
		assert.equal(bounties('ann').length, 1);
	});
	test('it leaves weapons adrift once, and whoever reaches one has it in the hold', async (t) => {
		t.after(() => storage.reset());
		storage.reset();
		storage.pilots.set('bob', { ...NEW_PILOT, introduced: true, ship: newShip('magpie') });
		const { say, fly, got, tick, elite } = room(t, 'ann', 'bob');
		await setImmediate();
		fly('ann');
		fly('bob', { shipClass: 'magpie' });
		tick(1);
		const trader = elite('ann');
		const { id, shipClass, x, y } = trader;
		const breaks = () =>
			say('ann', { type: 'breakup', ship: id, shipClass, x, y, vx: 0, vy: 0, angle: 0 });
		fly('ann', { fight: fightWith(trader, ['ann'], 1) });
		fly('ann', { fight: fightWith(trader, [], 2, 'derelict') });
		breaks();
		breaks();
		const crates = got('bob', 'crates').flatMap(({ crates }) => crates);
		assert.equal(crates.length, ELITES[0].drops);
		assert.equal(crates[0].spare.edition, 'gold');
		for (const { spare, tons } of crates) {
			assert.ok(['gold', 'military', 'experimental'].includes(spare.edition));
			assert.ok(OUTFITS[spare.id].price >= 75_000);
			assert.equal(tons, spareMass(spare));
		}
		const light = crates.reduce((a, b) => (a.tons < b.tons ? a : b));
		say('bob', { type: 'scoop', crate: light.id });
		assert.deepEqual(got('bob', 'pilot').at(-1).spares, [light.spare]);
		assert.deepEqual(got('bob', 'scooped').at(-1).spare, light.spare);
		say('ann', { type: 'scoop', crate: light.id });
		assert.equal(got('ann', 'missed').length, 1);
	});
	test('class B tractor beams only come from elites, now and then', (t) => {
		const beams = ['tractor-beam-b', 'tractor-turret-b'];
		const ports = SYSTEMS.flatMap(({ objects }) => objects);
		for (const id of beams)
			for (const port of ports) assert.ok(!sellsOutfit(port, OUTFITS[id], 1), port.id);
		for (const { id } of Object.values(SHIPS))
			for (let i = 0; i < 20; i++)
				assert.ok(!gearOf(`trader-${i}`, id).some((spare) => beams.includes(spare.id)), id);
		let seed = 1;
		t.mock.method(Math, 'random', () => (seed = (seed * 16807) % 2147483647) / 2147483647);
		const kills = Array.from({ length: 2000 }, () => dropsOf(ELITES[0], 'trader-1', 'dreadnought'));
		const found = kills.map((spares) => spares.filter(({ id }) => beams.includes(id)));
		assert.ok(found.every((list, i) => list.length <= 1 && kills[i].length === ELITES[0].drops));
		const share = found.filter(({ length }) => length).length / kills.length;
		assert.ok(Math.abs(share - ELITE.beam) < 0.04, `${share}`);
		assert.deepEqual([...new Set(found.flat().map(({ id }) => id))].sort(), beams);
	});
	test('a class B tractor beam can be stored, fitted and sold like anything else', () => {
		const spare = { id: 'tractor-beam-b', edition: 'military' };
		const at = { system: 'home', port: 'orb-station' };
		const ship = newShip('kestrel');
		ship.mounts = ship.mounts.map(() => null);
		const save = { ...NEW_PILOT, ship, spares: [spare] };
		const stored = changeSpares(save, { do: 'move', spare, from: 'hold' }, at);
		assert.deepEqual([stored.spares, stored.storage[0].spares], [[], [spare]]);
		const fitted = changeSpares(stored, { do: 'fit', spare, from: 'port', index: 0 }, at);
		assert.equal(fitted.ship.mounts[0], spare.id);
		assert.equal(readPilot(fitted).save.ship.mounts[0], spare.id);
		const sold = changeSpares(save, { do: 'sell', spare, from: 'hold' }, at);
		assert.equal(sold.credits, save.credits + resaleOf({}, spare));
	});
	test('it stays put while it’s fought, even for one player, and moves on afterwards', async (t) => {
		const { fly, got, tick, elite, home } = room(t, 'ann', 'far');
		await setImmediate();
		fly('ann');
		tick(1);
		const trader = elite('ann');
		const leaves = roamerAt(roamer, START).until;
		let list = 0;
		for (let at = START; at < leaves + 60_000; at += 5000) {
			fly('ann', { fight: fightWith(trader, ['ann'], ++list) });
			tick(5);
		}
		assert.ok(elite('ann'));
		const { away } = got('far', 'elites').at(-1);
		assert.deepEqual(away[MERROW], { system: home });
		const [shown] = travellersAt(leaves + 60_000, away, false);
		assert.equal(shown.system.id, home);
		assert.ok(shown.fighting);
		assert.ok(!travellersAt(START, {}, false)[0].fighting);
		fly('ann', {
			fight: { list: ++list, ships: [], moves: [], shots: [], own: [], aim: null, out: false }
		});
		tick(20);
		assert.deepEqual(got('far', 'elites').at(-1).away, {});
		for (let i = 0; i < 40 && elite('ann'); i++) {
			fly('ann');
			tick(5);
		}
		assert.equal(elite('ann'), undefined);
	});
	test('it takes as many times more damage as its toughness, and can’t be captured', () => {
		const taken = [undefined, MERROW].map((pilot) => {
			const combat = new NpcCombat();
			combat.who = () => ({ name: 'x', pilot });
			const at = ship({ shipClass: 'dreadnought' });
			let hits = 0;
			while (!combat.downOf('trader-1') && hits < 1e6) {
				combat.struck('trader-1', at, WEAPONS.laser, 10, []);
				hits++;
			}
			assert.equal(
				combat.capturable('trader-1'),
				!pilot && combat.downOf('trader-1') === 'derelict'
			);
			return hits;
		});
		assert.ok(Math.abs(taken[1] / taken[0] - toughness) < 0.1 * toughness, taken.join());
	});
});
