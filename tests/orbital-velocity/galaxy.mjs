import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { data } from './game.mjs';

const { marketOf } = await data('goods');
const { boardAt, portsOf } = await data('missions');
const { mapReach, ZONE_MAP_REACH } = await data('outfits');
const { licenseMissing } = await data('prices');
const { regionOf, REGIONS } = await data('regions');
const { newShip } = await data('pilotSave');
const { exitsOf, findSystem, pathBetween, SYSTEMS } = await data('systems/index');
const { GALAXY } = await data('systems/galaxy');

const home = findSystem('home');
const objects = SYSTEMS.flatMap((system) => system.objects.map((object) => ({ system, object })));

describe('The galaxy map', () => {
	test('undiscovered systems are nowhere in the game', () => {
		const hidden = new Set(
			GALAXY.systems.filter(({ undiscovered }) => undiscovered).map(({ id }) => id)
		);
		assert.ok(hidden.size > 0);
		for (const id of hidden) assert.equal(findSystem(id), null, id);
		for (const { id, links } of SYSTEMS)
			assert.ok(!links.some((link) => hidden.has(link)), `${id} leads to a hidden system`);
		for (const { object } of objects)
			assert.ok(!exitsOf(object).some(({ system }) => hidden.has(system)), object.id);
		for (const { systems } of REGIONS) assert.ok(!systems.some((id) => hidden.has(id)));
	});

	test('every other system is there, in a region, linked both ways and in reach of Home', () => {
		assert.equal(SYSTEMS.length, GALAXY.systems.filter((one) => !one.undiscovered).length);
		assert.equal(new Set(SYSTEMS.map(({ name }) => name)).size, SYSTEMS.length);
		for (const system of SYSTEMS) {
			assert.ok(regionOf(system.id), `${system.id} is in no region`);
			assert.ok(system.objects.length, `${system.id} is empty`);
			assert.ok(system === home || pathBetween(home, system), `${system.id} is out of reach`);
			for (const link of system.links)
				assert.ok(findSystem(link).links.includes(system.id), `${system.id} to ${link}`);
		}
	});

	test('everything has an ID of its own, and gates lead back', () => {
		assert.equal(new Set(objects.map(({ object }) => object.id)).size, objects.length);
		for (const { system, object } of objects)
			for (const exit of exitsOf(object)) {
				const end = findSystem(exit.system)?.objects.find(({ id }) => id === exit.object);
				assert.ok(end, `${object.id} leads nowhere`);
				assert.ok(
					object.adrift || exitsOf(end).some((back) => back.system === system.id),
					`${object.id} doesn’t lead back`
				);
			}
	});

	test('faction gates take a license at both ends, and hypergates none', () => {
		const passes = {
			freight: 'freight-license',
			navy: 'navy-commission',
			science: 'research-pass'
		};
		for (const [network, license] of Object.entries(passes))
			for (const [a, b] of GALAXY.networks[network])
				for (const [from, to] of [
					[a, b],
					[b, a]
				]) {
					const gate = findSystem(from).objects.find(
						(object) =>
							exitsOf(object).some(({ system }) => system === to) &&
							licenseMissing('gates', object.id, [])
					);
					assert.ok(gate, `${network}: ${from} to ${to}`);
					assert.equal(licenseMissing('gates', gate.id, [license]), null);
				}
		for (const { object } of objects)
			if (object.id.endsWith('-gate')) assert.equal(licenseMissing('gates', object.id, []), null);
	});

	test('quiet places have no work, bar or market, and the rest of the ports have work', () => {
		const ports = objects.filter(({ object }) => object.landable && !object.gateway);
		assert.ok(ports.some(({ object }) => object.quiet));
		for (const { system, object } of ports) {
			if (!object.quiet) continue;
			assert.ok(!portsOf(system).includes(object), object.id);
			assert.deepEqual(marketOf(object), {}, object.id);
			assert.ok(!object.shipyard && !object.outfitter, object.id);
		}
		for (const id of ['hallamgate', 'longlisten', 'lowtide']) {
			const system = findSystem(id);
			for (const port of portsOf(system)) assert.ok(boardAt(system, port, 0).length, port.id);
		}
	});

	test('zone maps only reach further in their own zone', () => {
		const inner = findSystem('home');
		const gutter = SYSTEMS.find(({ id }) => regionOf(id)?.id === 'gutter');
		const wearing = (...outfits) => ({ ...newShip('shuttle'), outfits });
		const [none, area, zone] = [wearing(), wearing('area-map'), wearing('map-inner')];
		assert.equal(mapReach(none, inner.id), 0);
		assert.equal(mapReach(area, inner.id), 2);
		assert.equal(mapReach(area, gutter.id), 2);
		assert.equal(mapReach(zone, inner.id), ZONE_MAP_REACH);
		assert.equal(mapReach(zone, gutter.id), 0);
	});

	test('explorers fill in two jumps without a map, and a jump more than others with one', () => {
		const inner = findSystem('home');
		const wearing = (...outfits) => ({ ...newShip('scout'), outfits });
		assert.equal(mapReach(wearing(), inner.id), 2);
		assert.equal(mapReach(wearing('area-map'), inner.id), 3);
		assert.equal(mapReach(wearing('map-inner'), inner.id), ZONE_MAP_REACH + 1);
	});
});
