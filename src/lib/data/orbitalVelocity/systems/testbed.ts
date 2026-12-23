import type { StarSystem } from '$lib/types/orbitalVelocity';
import { asteroidCounts, savedCounts } from '../asteroids';
import { savedLight } from '../lighting';
import { placePlanet } from '../planets';
import { placeStation, type StationPlace } from '../stations';
import { withAdded } from '../addedObjects';
import { savedClasses } from '../systemClasses';
import { DEFAULT_TRAFFIC, savedTraffic } from '../traffic';
import { HOME_SYSTEM } from './home';
import testbed from './testbed.json';

/**
 * A row of planets with one of each look and a row with one of each kind of station, to compare them.
 * Only exists in development, and is a function so the production build leaves it out.
 */
export const testbedSystem = (): StarSystem => ({
	id: 'testbed',
	name: 'Testbed',
	map: { x: -130, y: -75 },
	links: ['home', 'arena'],
	objects: withAdded(testbed, [
		placePlanet('test-gas', testbed['test-gas']),
		placePlanet('test-ringed', testbed['test-ringed']),
		placePlanet('test-star', testbed['test-star']),
		placePlanet('test-water', testbed['test-water']),
		placePlanet('test-desert', testbed['test-desert']),
		placePlanet('test-rock', testbed['test-rock']),
		placePlanet('test-lava', testbed['test-lava']),
		placePlanet('test-ice', testbed['test-ice']),
		placeStation('outpost', {
			id: 'test-outpost',
			...(testbed['test-outpost'] as StationPlace)
		}),
		placeStation('depot', {
			id: 'test-depot',
			...(testbed['test-depot'] as StationPlace)
		}),
		placeStation('market', {
			id: 'test-market',
			...(testbed['test-market'] as StationPlace)
		}),
		placeStation('shipyard', {
			id: 'test-shipyard',
			...(testbed['test-shipyard'] as StationPlace)
		}),
		placeStation('mine', {
			id: 'test-mine',
			...(testbed['test-mine'] as StationPlace)
		}),
		placeStation('habitat', {
			id: 'test-habitat',
			...(testbed['test-habitat'] as StationPlace)
		}),
		placeStation('fortress', {
			id: 'test-fortress',
			...(testbed['test-fortress'] as StationPlace)
		}),
		placeStation('observatory', {
			id: 'test-observatory',
			...(testbed['test-observatory'] as StationPlace)
		}),
		placeStation('spaceport', {
			id: 'test-spaceport',
			...(testbed['test-spaceport'] as StationPlace)
		}),
		placeStation('hulk', {
			id: 'test-hulk',
			...(testbed['test-hulk'] as StationPlace)
		}),
		placeStation('wheel', {
			id: 'test-wheel',
			...(testbed['test-wheel'] as StationPlace)
		}),
		placeStation('relay', {
			id: 'test-relay',
			...(testbed['test-relay'] as StationPlace)
		}),
		placeStation('refinery', {
			id: 'test-refinery',
			...(testbed['test-refinery'] as StationPlace)
		}),
		placeStation('starbase', {
			id: 'test-starbase',
			...(testbed['test-starbase'] as StationPlace)
		}),
		placeStation('drydock', {
			id: 'test-drydock',
			...(testbed['test-drydock'] as StationPlace)
		}),
		placeStation('ring', {
			id: 'test-wreck',
			...(testbed['test-wreck'] as StationPlace)
		})
	]),
	light: savedLight(testbed, { global: true }),
	classes: savedClasses(testbed),
	traffic: savedTraffic(testbed, {
		...DEFAULT_TRAFFIC,
		most: 12,
		every: [3, 8],
		fleets: 0.3,
		pilots: 0.15
	}),
	sky: HOME_SYSTEM.sky,
	asteroids: {
		seed: 4200,
		counts: savedCounts(testbed) ?? asteroidCounts('none'),
		materials: { stone: 1 }
	}
});
