import type { StarSystem } from '$lib/types/orbitalVelocity';
import { placePlanet } from '../planets';
import { placeStation, type StationPlace } from '../stations';
import ashfall from './ashfall.json';

export const ASHFALL_SYSTEM: StarSystem = {
	id: 'ashfall',
	name: 'Ashfall',
	map: { x: 130, y: -75 },
	links: ['home'],
	objects: [
		placePlanet('ashfall', ashfall.ashfall),
		// One of each kind of station, in a row below Ashfall to compare them.
		placeStation('outpost', {
			id: 'test-outpost',
			...(ashfall['test-outpost'] as StationPlace)
		}),
		placeStation('depot', {
			id: 'test-depot',
			...(ashfall['test-depot'] as StationPlace)
		}),
		placeStation('market', {
			id: 'test-market',
			...(ashfall['test-market'] as StationPlace)
		}),
		placeStation('shipyard', {
			id: 'test-shipyard',
			...(ashfall['test-shipyard'] as StationPlace)
		}),
		placeStation('mine', {
			id: 'test-mine',
			...(ashfall['test-mine'] as StationPlace)
		}),
		placeStation('habitat', {
			id: 'test-habitat',
			...(ashfall['test-habitat'] as StationPlace)
		}),
		placeStation('fortress', {
			id: 'test-fortress',
			...(ashfall['test-fortress'] as StationPlace)
		}),
		placeStation('observatory', {
			id: 'test-observatory',
			...(ashfall['test-observatory'] as StationPlace)
		}),
		placeStation('spaceport', {
			id: 'test-spaceport',
			...(ashfall['test-spaceport'] as StationPlace)
		}),
		placeStation('hulk', {
			id: 'test-hulk',
			...(ashfall['test-hulk'] as StationPlace)
		})
	],
	sky: {
		seed: 23,
		nebula: {
			brightness: 1,
			zoom: 1.8,
			softness: 0.35,
			cloud: [0.05, 0.016, 0.006],
			accent: [0.04, 0.006, 0.016],
			core: [0.2, 0.09, 0.02]
		},
		starDensity: 0.8
	},
	asteroids: {
		seed: 3100,
		counts: { large: 30, medium: 120, small: 300 },
		materials: { rust: 2, carbon: 2, brown: 1 }
	}
};
