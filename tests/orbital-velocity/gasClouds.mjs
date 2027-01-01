import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { data, page, server, ship, storage } from './game.mjs';

const {
	cloudsLike,
	cloudsOf,
	INSIDE_NEBULAE,
	LIGHTNING_ROD,
	nebulaStatic,
	NEBULA_WEATHER,
	sightThrough,
	weathersOf
} = await data('gasClouds');
const { buildSectorGas, ODDITIES, SECTOR_GAS, SECTOR_STORM, sectorGasOf } = await data('sectorGas');
const { DISSONANT_PLACES, LIVABLE, PERILS } = await data('dissonant');
const { GOODS, marketOf } = await data('goods');
const { interferenceIn } = await data('conditions');
const { DARK_NEBULA, MAP_NEBULAE, nebulaDepth } = await data('regions');
const { STARTING_SYSTEM, SYSTEMS } = await data('systems/index');
const { effectsOf, OUTFITS } = await data('outfits');
const { codexSections } = await data('codex');
const { cantBuyOutfit } = await data('prices');
const { bootyOf, gearOf } = await data('plunder');
const { roomFor } = await data('missions');
const { NEW_PILOT, newShip, readPilotSave } = await data('pilotSave');
const { orbitalVelocity } = await server('orbitalVelocity');
const { GasField, GAS_REACH } = await page('gasField.ts');
const { NebulaWeatherNow } = await page('nebulaWeather.ts');
const { boltAt, nearestOnBolt } = await page('boltPath.ts');

const byId = new Map(SYSTEMS.map((system) => [system.id, system]));
const thickest = (field) => {
	const at = field.gas.indexOf(Math.max(...field.gas.subarray(0, 100_000)));
	const place = (cell) => (cell + 0.5 - field.cells / 2) * field.cell;
	return { x: place(at % field.cells), y: place(Math.floor(at / field.cells)) };
};

describe('Gas clouds', () => {
	test('only systems inside a nebula on the map have them', () => {
		assert.equal(cloudsOf(STARTING_SYSTEM), null);
		const cloudy = SYSTEMS.filter((system) => cloudsOf(system));
		assert.ok(cloudy.length > Object.keys(INSIDE_NEBULAE).length * 2);
		for (const { id, map } of cloudy) {
			if (INSIDE_NEBULAE[id]) continue;
			assert.ok(MAP_NEBULAE.some((nebula) => nebulaDepth(nebula, map.x, map.y) > 0));
		}
	});
	test('the systems with weather lie in their nebula, and nobody lives there', () => {
		for (const [id, { nebula, weather, amount }] of Object.entries(INSIDE_NEBULAE)) {
			const system = byId.get(id);
			assert.ok(system, id);
			const patch = MAP_NEBULAE.find((one) => one.id === nebula) ?? DARK_NEBULA;
			assert.ok(nebulaDepth(patch, system.map.x, system.map.y) > 0, id);
			assert.ok(!system.objects.some((object) => Object.keys(marketOf(object)).length), id);
			assert.equal(cloudsOf(system).gas, 'plasma');
			assert.equal(nebulaStatic(system), NEBULA_WEATHER[weather].static * amount);
			assert.ok(interferenceIn(system, 0) >= NEBULA_WEATHER[weather].static * amount);
		}
	});
	test('a system’s own clouds go first', () => {
		assert.equal(cloudsOf({ ...byId.get('edge45'), clouds: null }), null);
		assert.equal(nebulaStatic({ ...byId.get('edge45'), clouds: null }), 0);
	});
	test('ships only lose sight of each other where there’s a lot of gas', () => {
		const sight = (amount, weather = null) =>
			sightThrough(cloudsLike('bruise', weather, { amount }));
		assert.equal(sightThrough(null), Infinity);
		assert.equal(sight(0.2), Infinity);
		assert.ok(sight(1) < sight(0.7));
		assert.equal(sight(1, 'murk'), NEBULA_WEATHER.murk.sight);
	});
	test('a nebula has a shape of its own, past the edge of the system on some sides and short of it on others', () => {
		for (const seed of [1, 7, 42, 1234, 99_991]) {
			const filled = [0.4, 0.7, 1].map((amount) => {
				const field = new GasField(cloudsLike('bruise', null, { seed, amount }), 3000);
				const { cells, cell, gas } = field;
				assert.ok(cells * cell >= 3000 * 2 * GAS_REACH);
				const around = (radius) =>
					Array.from({ length: 360 }, (_, i) => (i * Math.PI) / 180).filter(
						(turn) => field.inside(Math.cos(turn) * radius, Math.sin(turn) * radius) > 0.02
					).length;
				assert.ok(around(3050) > 0, `past the edge, ${seed} ${amount}`);
				assert.ok(around(2950) <= 324, `open sides, ${seed} ${amount}`);
				assert.ok(field.inside(0, 0) > 0.5, `middle, ${seed} ${amount}`);
				for (let i = 0; i < cells; i++)
					for (const at of [i, i * cells, (i + 1) * cells - 1, (cells - 1) * cells + i])
						assert.equal(gas[at], 0);
				return gas.reduce((sum, part) => sum + part, 0) / (cells * cells);
			});
			assert.ok(filled[2] > filled[0], filled.join());
		}
	});
	test('ships in the open see each other however thick the gas is elsewhere', () => {
		const field = new GasField(cloudsLike('bruise', null, { amount: 1 }), 3000);
		const open = { x: 3000 * GAS_REACH, y: 3000 * GAS_REACH };
		assert.equal(field.between(open, open), 0);
		assert.ok(field.between({ x: 0, y: 0 }, { x: 50, y: 0 }) > 0.5);
	});
	test('a ship clears the gas around it, and it comes back', () => {
		const field = new GasField(cloudsLike('bruise', null), 3000);
		const place = thickest(field);
		const before = field.at(place.x, place.y);
		assert.ok(before > 0.5);
		let gone = 0;
		for (let i = 0; i < 120; i++) gone += field.clear({ ...place, radius: 150 }, 1 / 60, true);
		assert.ok(gone > 10_000 && gone < Math.PI * 200 ** 2);
		assert.ok(field.at(place.x, place.y) < 0.02);
		for (let i = 0; i < 60; i++) field.step(1);
		assert.ok(field.at(place.x, place.y) < before);
		for (let i = 0; i < 200; i++) field.step(1);
		assert.equal(field.at(place.x, place.y), before);
	});
	test('the gas doesn’t depend on how fast the game runs', () => {
		const taken = [30, 120].map((rate) => {
			const field = new GasField(cloudsLike('veil', 'storm'), 3000);
			const place = thickest(field);
			let gone = 0;
			for (let i = 0; i < rate; i++) gone += field.clear({ ...place, radius: 150 }, 1 / rate, true);
			return gone;
		});
		assert.ok(Math.abs(taken[0] / taken[1] - 1) < 0.12, taken.join());
	});
	test('only a gas scoop takes gas in', () => {
		const fitted = (outfits) => effectsOf({ mounts: [], outfits }).gasScoop;
		assert.equal(fitted(['cargo-scoop']), 0);
		assert.ok(fitted(['gas-scoop']) > 0);
	});
});

describe('Inside a nebula', () => {
	const sky = cloudsLike('bruise', 'storm');
	const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
	const strikesOn = (move, { safe = false, minutes = 60, length = 80, first = 1 } = {}) => {
		const weather = new NebulaWeatherNow(seeded(first));
		weather.enter(sky);
		const me = ship();
		const known = new Set();
		const [starts, hits] = [[], []];
		for (let i = 0; i < 3600 * minutes; i++) {
			const { strikes } = weather;
			for (const strike of strikes)
				if (!known.has(strike)) {
					known.add(strike);
					starts.push(i / 60);
				}
			if (strikes[0]) {
				me.x -= (Math.sin(strikes[0].turn) * move) / 60;
				me.y += (Math.cos(strikes[0].turn) * move) / 60;
			}
			weather.step(1 / 60, me, length, safe, () => hits.push(i / 60));
		}
		const often = { hits: hits.length / minutes, bolts: starts.length / minutes };
		return { ...often, starts, struck: hits, known };
	};
	const clustersOf = (starts) => {
		const clusters = [];
		for (const at of starts) {
			if (at - (clusters.at(-1)?.at(-1) ?? -Infinity) < 1.95) clusters.at(-1).push(at);
			else clusters.push([at]);
		}
		return clusters;
	};
	test('about half of the lightning hits a ship that stays, and hardly any hits one that gets away', () => {
		for (const [length, first] of [
			[80, 1],
			[30, 2],
			[300, 3]
		]) {
			const stays = strikesOn(0, { length, first });
			const told = `${length}: ${stays.hits} of ${stays.bolts}`;
			assert.ok(stays.hits / stays.bolts > 0.4 && stays.hits / stays.bolts < 0.6, told);
			assert.ok(stays.hits > 4.5 && stays.hits < 6.5, told);
		}
		const flees = strikesOn(400);
		assert.ok(flees.hits < strikesOn(0).hits * 0.15, String(flees.hits));
		assert.equal(strikesOn(0, { safe: true, minutes: 10 }).hits, 0);
	});
	test('lightning comes in uneven clusters, and a cluster never hits more than twice', () => {
		const { starts, struck, known } = strikesOn(0);
		const clusters = clustersOf(starts);
		const sizes = clusters.map(({ length }) => length);
		assert.equal(Math.max(...sizes), 4);
		assert.ok(sizes.filter((size) => size > 1).length > sizes.length * 0.4);
		const gaps = clusters.slice(1).map((cluster, i) => cluster[0] - clusters[i].at(-1));
		assert.ok(Math.min(...gaps) < 3 && Math.max(...gaps) > 20, gaps.join());
		for (let i = 1; i < starts.length; i++) assert.ok(starts[i] - starts[i - 1] >= 0.79);
		const { warning, most } = NEBULA_WEATHER.storm;
		for (const cluster of clusters) {
			const from = cluster[0] + warning - 0.1;
			const until = cluster.at(-1) + warning + 0.1;
			const hits = struck.filter((at) => at > from && at < until).length;
			assert.ok(hits <= most, `${hits} hits`);
		}
		const seeds = [...known].map(({ seed }) => seed);
		assert.ok(new Set(seeds).size < seeds.length);
	});
	test('lightning bends a lot on its way, in parts of uneven length, and goes where it was aimed', () => {
		let [swings, turns] = [0, 0];
		for (let i = 0; i < 40; i++) {
			const strike = { x: 100, y: -50, turn: i, age: 0, seed: (i + 0.5) / 40 };
			const start = boltAt(strike, 0);
			assert.ok(Math.hypot(start.x - 100, start.y + 50) < 1e-9);
			assert.ok(nearestOnBolt(strike, { x: 100, y: -50 }).far < 4);
			const path = Array.from({ length: 76 }, (_, at) => boltAt(strike, (at - 37.5) * 40));
			const [cos, sin] = [Math.cos(strike.turn), Math.sin(strike.turn)];
			const aside = path.map(({ x, y }) => (y + 50) * cos - (x - 100) * sin);
			swings += Math.max(...aside) - Math.min(...aside);
			const ways = path.slice(1).map((to, at) => Math.atan2(to.y - path[at].y, to.x - path[at].x));
			turns += ways.slice(1).filter((way, at) => Math.cos(way - ways[at]) < Math.SQRT1_2).length;
			const along = ({ x, y }) => (x - 100) * cos + (y + 50) * sin;
			assert.ok(along(boltAt(strike, -2000)) < -1600 && along(boltAt(strike, 2000)) > 1600);
		}
		assert.ok(swings / 40 > 400, String(swings / 40));
		assert.ok(turns / 40 > 8, String(turns / 40));
	});
	test('a storm surges and dies down, and what’s far off never comes near the ship', () => {
		const weather = new NebulaWeatherNow(seeded(5));
		weather.enter(sky);
		const [surges, flashes, far] = [[], new Set(), new Set()];
		for (let i = 0; i < 60 * 300; i++) {
			weather.step(1 / 60, ship(), 80, true, () => assert.fail('hit'));
			surges.push(weather.surge);
			for (const flash of weather.flashes) flashes.add(flash);
			for (const bolt of weather.far) far.add(bolt);
		}
		assert.ok(Math.min(...surges) < 0.2 && Math.max(...surges) > 0.8);
		assert.ok([...flashes].every(({ deep }) => deep));
		assert.ok(far.size > 20, String(far.size));
		for (const { x, y } of far) assert.ok(Math.hypot(x, y) >= 800);
	});
	test('currents never push as hard as the engines', () => {
		const weather = new NebulaWeatherNow();
		weather.enter(cloudsLike('helix', 'gale'));
		for (let i = 0; i < 400; i++) {
			weather.step(0.1, ship(), 80, true, () => {});
			const { x, y } = weather.windAt({ x: i * 37, y: i * -51 });
			assert.ok(Math.hypot(x, y) <= NEBULA_WEATHER.gale.push[1] + 1e-9);
		}
		weather.enter(sky);
		assert.deepEqual(weather.windAt({ x: 0, y: 0 }), { x: 0, y: 0 });
	});
});

describe('Lightning rod', () => {
	const { good, rest } = LIGHTNING_ROD;
	const pilot = { id: 'rod', name: 'Rod', connected: true, guest: false, rights: [] };
	const caught = { type: 'scoop', good, tons: 1 };
	const fly = async (outfits, cargo = {}) => {
		storage.reset();
		const own = { ...newShip('light-freighter'), outfits };
		const start = { ...structuredClone(NEW_PILOT), ship: own, introduced: true, cargo };
		storage.pilots.set(pilot.id, { ...start, landed: null });
		const sent = [];
		const room = orbitalVelocity.createRoom({ send: (_, one) => sent.push(one), sendAll() {} });
		room.join(pilot);
		await setImmediate();
		const moved = { type: 'ship', system: 'edge45', ...ship({ shipClass: undefined }) };
		room.message(pilot, { ...moved, landed: null });
		return {
			say: (message) => room.message(pilot, message),
			got: () => sent.filter(({ type }) => type === 'scooped'),
			saved() {
				room.leave(pilot);
				return readPilotSave(storage.pilots.get(pilot.id));
			}
		};
	};
	test('each hit is worth a ton, after a wait, and only to a ship that has one', async () => {
		mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 0, 1) });
		try {
			const { say, got, saved } = await fly(['lightning-rod']);
			say(caught);
			say(caught);
			say({ ...caught, tons: 5 });
			assert.deepEqual(got(), [{ type: 'scooped', good, tons: 1 }]);
			mock.timers.tick(rest * 1000);
			say(caught);
			assert.equal(got().length, 2);
			const save = saved();
			assert.equal(save.cargo[good], 2);
			assert.deepEqual(save.ship.outfits, ['lightning-rod']);

			const without = await fly(['gas-scoop']);
			without.say(caught);
			assert.equal(without.got().length, 0);
			assert.equal(without.saved().cargo[good] ?? 0, 0);
		} finally {
			mock.timers.reset();
		}
	});
	test('a full hold gets nothing', async () => {
		const own = { ...newShip('light-freighter'), outfits: ['lightning-rod'] };
		const tons = Math.floor(roomFor({ ...NEW_PILOT, ship: own, cargo: {} }, good));
		const { say, got, saved } = await fly(['lightning-rod'], { [good]: tons });
		say(caught);
		assert.deepEqual(got(), [{ type: 'scooped', good, tons: 0 }]);
		assert.equal(saved().cargo[good], tons);
	});
	test('a bolt it catches bends into it', () => {
		const weather = new NebulaWeatherNow();
		weather.enter(cloudsLike('bruise', 'storm'));
		const me = ship();
		let hits = 0;
		for (let i = 0; i < 60 * 600 && !hits; i++) weather.step(1 / 60, me, 80, false, () => !!++hits);
		const strike = weather.strikes.find((one) => one.caught);
		const { x, y } = boltAt(strike, strike.caught.along);
		assert.ok(Math.hypot(x - me.x, y - me.y) < 20);
	});
	test('is never sold or found, no port trades what it makes, and the Codex keeps both to admins', () => {
		const rod = OUTFITS['lightning-rod'];
		assert.ok(effectsOf({ mounts: [], outfits: [rod.id] }).catchesLightning);
		for (const { objects } of SYSTEMS)
			for (const port of objects.filter(({ landable }) => landable)) {
				assert.ok(cantBuyOutfit(port, rod, [], NEW_PILOT.day));
				assert.equal(marketOf(port)[good], undefined);
			}
		for (let i = 0; i < 400; i++) {
			assert.ok(!JSON.stringify(gearOf(`ship${i}`, 'corvette') ?? null).includes(rod.id));
			assert.equal(bootyOf(`ship${i}`, 'light-freighter').cargo?.good === good, false);
		}
		const shown = (admin) =>
			JSON.stringify(codexSections({ admin, dates: null, explored: SYSTEMS.map(({ id }) => id) }));
		for (const name of [rod.name, GOODS[good].name]) {
			assert.ok(!shown(false).toLowerCase().includes(name.toLowerCase()), name);
			assert.ok(shown(true).includes(name), name);
		}
	});
});

describe('Gas in dissonant space', () => {
	const places = [...DISSONANT_PLACES.values()].filter(
		({ id, settled }) => id !== LIVABLE && !settled
	);
	const inSector = (sector) =>
		places.filter((place) => place.sector === sector).map(({ id }) => sectorGasOf(id));
	const weatherOf = (gas) => weathersOf(gas).sort().join('+') || 'none';
	const within = (value, [least, most]) => value >= least && value <= most;
	const isColor = (color) => color.length === 3 && color.every((part) => within(part, [0, 1]));

	test('every system has some that fits its sector, and the same each time', () => {
		assert.equal(DISSONANT_PLACES.size, 315);
		for (const { id, sector } of places) {
			const gas = sectorGasOf(id);
			const own = SECTOR_GAS[sector];
			assert.deepEqual(buildSectorGas(id, sector), gas);
			assert.equal(gas.mix.sector, sector);
			assert.equal(gas.gas, 'hydrogen');
			for (const color of [gas.color, gas.accent, gas.mix.odd]) assert.ok(isColor(color), id);
			assert.ok(within(gas.mix.churn, own.churn) && within(gas.mix.light, own.light), id);
			assert.ok(
				own.shapes.some(([shape]) => shape === gas.mix.shape),
				id
			);
			if (gas.mix.oddity) continue;
			assert.ok(within(gas.amount, own.amount) && within(gas.mix.odds, own.odds), id);
			const allowed = own.weathers.map(([kinds]) => [...kinds].sort().join('+') || 'none');
			assert.ok(allowed.includes(weatherOf(gas)), id);
		}
		assert.equal(sectorGasOf('edge45'), null);
		assert.equal(weatherOf(sectorGasOf(LIVABLE)), 'none');
	});

	test('a sector has a mix of weathers, shapes and colors, and no two systems are alike', (t) => {
		const common = new Set();
		for (const sector of Object.keys(SECTOR_GAS)) {
			const all = inSector(sector);
			const count = (of) => {
				const found = {};
				for (const gas of all) found[of(gas)] = (found[of(gas)] ?? 0) + 1;
				return Object.entries(found).sort(([, a], [, b]) => b - a);
			};
			const [weathers, shapes] = [count(weatherOf), count(({ mix }) => mix.shape)];
			const odd = all.filter(({ mix }) => mix.oddity).length;
			assert.ok(weathers.length >= 2, sector);
			assert.ok(shapes.length >= 3, sector);
			assert.equal(new Set(all.map(({ color }) => color.join())).size, all.length);
			const main = all.reduce((sum, { color }) => sum.map((part, i) => part + color[i]), [0, 0, 0]);
			common.add(main.map((part) => Math.round((part / all.length) * 10)).join());
			t.diagnostic([sector, all.length, weathers.join(' '), shapes.join(' '), odd].join(' | '));
		}
		assert.equal(common.size, Object.keys(SECTOR_GAS).length);
		const odd = places.filter(({ id }) => sectorGasOf(id).mix.oddity).length / places.length;
		assert.ok(Math.abs(odd - ODDITIES) < 0.05, String(odd));
	});

	test('lightning there adds at most a quarter to what a ship that holds still loses', () => {
		const often = 60 / ((PERILS.every[0] + PERILS.every[1]) / 2 + PERILS.lightning.warning);
		const gas = inSector('null').find((one) => weathersOf(one).includes('storm'));
		let seed = 1;
		const weather = new NebulaWeatherNow(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
		weather.enter(gas);
		let hits = 0;
		const minutes = 60;
		for (let i = 0; i < 3600 * minutes; i++) weather.step(1 / 60, ship(), 80, false, () => hits++);
		assert.ok(hits > 0);
		assert.ok((hits / minutes) * SECTOR_STORM.damage <= often / 4, String(hits / minutes));
	});

	test('the gas starts nothing and pushes no ship while there’s another danger', () => {
		const gas = { ...sectorGasOf(places[0].id), weather: 'storm', more: 'gale', amount: 1 };
		const weather = new NebulaWeatherNow();
		weather.enter(gas);
		for (let i = 0; i < 6000; i++) {
			weather.step(0.05, ship(), 80, false, () => assert.fail('hit'), true);
			assert.equal(weather.strikes.length, 0);
			assert.equal(weather.far.length, 0);
			assert.deepEqual(weather.pushOn(ship()), { x: 0, y: 0 });
		}
		assert.equal(weather.hush, 1);
		weather.step(0.05, ship(), 80, false, () => {});
		assert.notDeepEqual(weather.pushOn(ship()), { x: 0, y: 0 });
	});

	test('two kinds of weather hide as much as the one that hides more', () => {
		const both = { ...cloudsLike('bruise', 'storm'), more: 'murk' };
		assert.equal(sightThrough(both), NEBULA_WEATHER.murk.sight);
	});
});
