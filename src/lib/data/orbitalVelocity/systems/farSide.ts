import type { StarSystem } from '$lib/types/orbitalVelocity';
import { placePhenomenon } from '../phenomena';
import { chartedSystem } from './charted';

/** Where Hollow Crown comes out. It's on no list, so nothing leads here or ever mentions it. */
export const FAR_SIDE_SYSTEM: StarSystem = {
	...chartedSystem(
		{
			id: 'longfall',
			name: 'Longfall',
			map: { x: 4700, y: -3300 },
			links: [],
			region: '',
			seed: 90210,
			rocks: 'few',
			star: 'none'
		},
		{},
		{},
		[
			placePhenomenon('longfall-hole', {
				name: 'Longfall',
				description:
					'The same kind of black hole, with none of the same stars behind it. It’s the only way in, and the only way out.',
				x: 0,
				y: 0,
				radius: 150,
				axis: [-0.34, 0.9, 0.26],
				look: { phenomenon: 'black-hole' }
			})
		]
	),
	traffic: null,
	sky: {
		seed: 611,
		nebula: {
			brightness: 1.1,
			zoom: 0.8,
			softness: 0.4,
			cloud: [0.03, 0.008, 0.034],
			accent: [0.006, 0.03, 0.036],
			core: [0.05, 0.02, 0.13]
		},
		fog: 0.3,
		starDensity: 0.35
	}
};
