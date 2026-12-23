import { dev } from '$app/environment';
import type { StarSystem } from '$lib/types/orbitalVelocity';
import { asteroidCounts, savedCounts } from '../asteroids';
import { seededRandom } from '$lib/orbitalVelocity/random';
import { savedLight } from '../lighting';
import { placePlanet } from '../planets';
import { placeStation, type StationPlace } from '../stations';
import { withAdded } from '../addedObjects';
import { savedClasses } from '../systemClasses';
import { savedTraffic } from '../traffic';
import { hypergate } from './gates';
import { starFor } from './generate';
import home from './home.json';

export const HOME_SYSTEM: StarSystem = {
	id: 'home',
	name: 'Home',
	map: { x: 0, y: 0 },
	links: ['ashfall', 'tidewrack', 'quillon', ...(dev ? ['testbed'] : [])],
	objects: withAdded(home, [
		'home-star' in home
			? placePlanet('home-star', home['home-star'])
			: starFor(seededRandom(41), 'home-star', 'Orb', 2),
		placePlanet('orb-prime', home['orb-prime']),
		placeStation('ring', {
			id: 'orb-station',
			...(home['orb-station'] as StationPlace)
		}),
		placeStation('gate', {
			id: 'orb-gate',
			...hypergate('orb-gate'),
			...(home['orb-gate'] as StationPlace)
		})
	]),
	light: savedLight(home),
	traffic: savedTraffic(home),
	classes: savedClasses(home),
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
		fog: 0.5,
		starDensity: 1
	},
	asteroids: {
		seed: 2000,
		counts: savedCounts(home) ?? asteroidCounts('many'),
		materials: { stone: 1, brown: 1, rust: 1, carbon: 1, ice: 1 }
	}
};
