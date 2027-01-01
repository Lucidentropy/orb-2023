import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data, page, ship } from './game.mjs';

const {
	cloudsLike,
	cloudsOf,
	INSIDE_NEBULAE,
	nebulaStatic,
	NEBULA_WEATHER,
	sightThrough,
	weathersOf
} = await data('gasClouds');
const { buildSectorGas, ODDITIES, SECTOR_GAS, SECTOR_STORM, sectorGasOf } = await data('sectorGas');
const { DISSONANT_PLACES, LIVABLE, PERILS } = await data('dissonant');
const { marketOf } = await data('goods');
const { interferenceIn } = await data('conditions');
const { DARK_NEBULA, MAP_NEBULAE, nebulaDepth } = await data('regions');
const { STARTING_SYSTEM, SYSTEMS } = await data('systems/index');
const { effectsOf } = await data('outfits');
const { GasField, GAS_REACH } = await page('gasField.ts');
const { NebulaWeatherNow } = await page('nebulaWeather.ts');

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
	const strikesOn = (move, safe = false, minutes = 20) => {
		let seed = 1;
		const weather = new NebulaWeatherNow(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
		weather.enter(sky);
		const me = ship();
		let [hits, bolts, last] = [0, 0, null];
		for (let i = 0; i < 3600 * minutes; i++) {
			const { strike } = weather;
			if (strike !== last && strike) bolts++;
			last = strike;
			if (strike) {
				me.x -= (Math.sin(strike.turn) * move) / 60;
				me.y += (Math.cos(strike.turn) * move) / 60;
			}
			weather.step(1 / 60, me, 80, safe, () => hits++);
		}
		return { hits: hits / minutes, bolts: bolts / minutes };
	};
	test('about half of the lightning hits a ship that stays, and hardly any hits one that gets away', () => {
		const stays = strikesOn(0);
		assert.ok(
			stays.hits / stays.bolts > 0.4 && stays.hits / stays.bolts < 0.6,
			JSON.stringify(stays)
		);
		assert.ok(stays.hits > 4.5 && stays.hits < 6.5, JSON.stringify(stays));
		const flees = strikesOn(400);
		assert.ok(flees.hits < stays.hits * 0.15, JSON.stringify(flees));
		assert.equal(strikesOn(0, true).hits, 0);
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
			assert.equal(weather.strike, null);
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
