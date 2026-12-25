import type { StarSystem } from '$lib/types/orbitalVelocity';
import { savedRocks } from '../asteroidSetups';
import { seededRandom } from '$lib/orbitalVelocity/random';
import { savedLight } from '../lighting';
import { placePlanet } from '../planets';
import { withAdded } from '../addedObjects';
import { savedClasses } from '../systemClasses';
import { savedTraffic } from '../traffic';
import { starFor } from './generate';
import ashfall from './ashfall.json';

export const ASHFALL_SYSTEM: StarSystem = {
	id: 'ashfall',
	name: 'Ashfall',
	map: { x: 130, y: -75 },
	links: ['home', 'tidewrack', 'lantern', 'crown', 'gatehouse'],
	objects: withAdded(ashfall, [
		'ashfall-star' in ashfall
			? placePlanet('ashfall-star', ashfall['ashfall-star'])
			: starFor(seededRandom(23), 'ashfall-star', 'Cinder', 0),
		placePlanet('ashfall', ashfall.ashfall)
	]),
	light: savedLight(ashfall),
	traffic: savedTraffic(ashfall),
	classes: savedClasses(ashfall),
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
		fog: 0.6,
		starDensity: 0.8
	},
	asteroids: {
		seed: 3100,
		...(savedRocks(ashfall) ?? {
			counts: { huge: 5, large: 40, medium: 150, small: 380 },
			materials: { rust: 2, carbon: 2, brown: 1, metal: 0.8, crystal: 0.3 }
		})
	}
};
