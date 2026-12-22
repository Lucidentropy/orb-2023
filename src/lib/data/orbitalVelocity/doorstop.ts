import { belly, canopy, longGun, ribs } from './kitParts';
import { MIRROR, slab } from './shipParts';

import { design } from './catalogKit';

export const doorstop = design(
	'doorstop',
	'Doorstop',
	'harrow',
	2,
	'Spikes',
	'A wedge of armor with a seat in it. Stations buy them by the dozen to sit outside the door and discourage visitors.',
	(k, e, length) => {
		const { parts, hull, panel, box, grille, finish } = k;
		const u = 2 / length;
		hull(
			[
				[0.97, 0.06, 0.04],
				[0.8, 0.13, 0.08],
				[0.5, 0.22, 0.12],
				[0.1, 0.34, 0.17],
				[-0.3, 0.42, 0.2],
				[-0.62, 0.42, 0.2],
				[-0.84, 0.3, 0.15]
			],
			0,
			'hull',
			17
		);
		canopy(k, 0.36, 0.14, 5 * u, 6 * u, 2.4 * u);
		// Slabs bolted over the shoulders, and a strake down each flank.
		panel(
			'plating',
			[
				[0.2, 0.52],
				[0.5, -0.12],
				[0.54, -0.7],
				[0.3, -0.78]
			],
			-0.07,
			0.07,
			0.88
		);
		panel(
			'hull',
			[
				[0.27, 0.3],
				[0.47, -0.14],
				[0.5, -0.62],
				[0.33, -0.68]
			],
			0.07,
			0.095,
			0.9
		);
		panel(
			'crates',
			[
				[0.36, -0.2],
				[0.46, -0.2],
				[0.48, -0.3],
				[0.36, -0.3]
			],
			0.095,
			0.1
		);
		ribs(k, 'nozzles', 0.41, [-0.6, -0.36], 0.1, 0.13, 0.012, 6, 0.02, true);
		grille(0.14, -0.5, 0.2, 0.14, 0.2);
		box('plating', 0, -0.3, 0.2, 0.1, 0.5, 0.04, 0.012);
		parts.push(
			slab(
				'plating',
				[
					[-0.3, 0.15],
					[-0.68, 0.4],
					[-0.84, 0.4],
					[-0.8, 0.15]
				],
				0.3,
				0.035,
				{ ...MIRROR, lean: 0.3 }
			)
		);
		longGun(k, 0.36, 0.7, -0.01, 0.6, 0.026, 0.2);
		belly(k, [-0.7, 0.3], 0.3, -0.16, 0.07, 41);
		return finish(
			e,
			[
				[0, -0.84, 0, 0.14],
				[0.26, -0.84, 0, 0.08]
			],
			[],
			[0.55, -0.5, 0.03]
		);
	}
);
