import type { StarSystem } from '$lib/types/orbitalVelocity';
import { savedRocks } from '../asteroidSetups';
import { savedLight } from '../lighting';
import { placePlanet } from '../planets';
import { placeStation, type StationPlace } from '../stations';
import { withAdded } from '../addedObjects';
import { savedClasses } from '../systemClasses';
import { savedTraffic } from '../traffic';
import { placeOf } from './galaxy';
import { hypergate } from './gates';
import sol from './sol.json';

/** Sizes and distances are in the right order, but nowhere near to scale. */
export const SOL_SYSTEM: StarSystem = {
	...placeOf('sol'),
	objects: withAdded(sol, [
		placePlanet('sol-sun', sol['sol-sun']),
		placePlanet('sol-mercury', sol['sol-mercury']),
		placePlanet('sol-venus', sol['sol-venus']),
		placePlanet('sol-earth', sol['sol-earth']),
		placePlanet('sol-moon', sol['sol-moon']),
		placePlanet('sol-mars', sol['sol-mars']),
		placePlanet('sol-jupiter', sol['sol-jupiter']),
		placePlanet('sol-saturn', sol['sol-saturn']),
		placePlanet('sol-uranus', sol['sol-uranus']),
		placePlanet('sol-neptune', sol['sol-neptune']),
		placeStation('ring', {
			id: 'sol-orbital',
			...(sol['sol-orbital'] as StationPlace)
		}),
		placeStation('gate', {
			id: 'sol-gate',
			...hypergate('sol'),
			...(sol['sol-gate'] as StationPlace)
		})
	]),
	light: savedLight(sol),
	traffic: savedTraffic(sol),
	classes: savedClasses(sol),
	sky: {
		seed: 61,
		nebula: {
			brightness: 0.55,
			zoom: 2.2,
			softness: 0.45,
			cloud: [0.02, 0.018, 0.026],
			accent: [0.03, 0.018, 0.012],
			core: [0.12, 0.09, 0.06]
		},
		fog: 0.2,
		starDensity: 1.3
	},
	asteroids: {
		seed: 6100,
		...(savedRocks(sol) ?? {
			counts: { huge: 0, large: 14, medium: 160, small: 520 },
			materials: { stone: 2, brown: 1, carbon: 2, ice: 0.2, metal: 0.5 }
		}),
		belt: [8780, 9090]
	}
};
