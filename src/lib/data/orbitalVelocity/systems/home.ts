import type { StarSystem } from '$lib/types/orbitalVelocity';
import { placePlanet } from '../planets';
import { placeStation, type StationPlace } from '../stations';
import home from './home.json';

export const HOME_SYSTEM: StarSystem = {
	id: 'home',
	name: 'Home',
	map: { x: 0, y: 0 },
	links: ['ashfall'],
	objects: [
		placePlanet('orb-prime', home['orb-prime']),
		placeStation('ring', {
			id: 'orb-station',
			...(home['orb-station'] as StationPlace)
		}),
		// One of each look, in a row below Orb Prime to compare them.
		placePlanet('test-gas', home['test-gas']),
		placePlanet('test-ringed', home['test-ringed']),
		placePlanet('test-star', home['test-star']),
		placePlanet('test-water', home['test-water']),
		placePlanet('test-desert', home['test-desert']),
		placePlanet('test-rock', home['test-rock']),
		placePlanet('test-lava', home['test-lava']),
		placePlanet('test-ice', home['test-ice'])
	],
	sky: {
		seed: 7,
		nebula: {
			brightness: 1,
			zoom: 1.5,
			softness: 0.25,
			cloud: [0.005, 0.021, 0.048],
			accent: [0.033, 0.008, 0.038],
			core: [0.17, 0.07, 0.035]
		},
		starDensity: 1
	},
	asteroids: {
		seed: 2000,
		counts: { large: 45, medium: 190, small: 480 },
		materials: { stone: 1, brown: 1, rust: 1, carbon: 1, ice: 1 }
	}
};
