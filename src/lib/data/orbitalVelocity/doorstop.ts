import { design } from './catalogKit';
import { bomb, bombTube, burstDrum, mineRack } from './fighterGear';
import { belly, canopy, ribs } from './kitParts';
import { block, MIRROR, slab } from './shipParts';

export const doorstop = design(
	'doorstop',
	'Doorstop',
	'harrow',
	2,
	'Spikes',
	'A wedge of armor with a seat in it and bombs hung off both sides. Stations buy them by the dozen to sit outside the door and discourage visitors.',
	(k, e, length) => {
		const { parts, hull, panel, box, link, grille, battery, finish } = k;
		const u = 2 / length;
		hull(
			[
				[0.84, 0.13, 0.085],
				[0.74, 0.16, 0.1],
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
		box('plating', 0, -0.52, 0.2, 0.1, 0.4, 0.04, 0.012);
		grille(0, -0.5, 0.222, 0.08, 0.24);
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
		// Thick, short wings that carry the bombs, two a side, with their noses out in front.
		const wing = (color: 'hull' | 'plating', z: [number, number], grow: number) =>
			panel(
				color,
				[
					[0.3, 0.16 + grow],
					[0.72 + grow, -0.06 + grow],
					[0.76 + grow, -0.16],
					[0.76 + grow, -0.44 - grow],
					[0.66, -0.56 - grow],
					[0.34, -0.5]
				],
				...z,
				0.94
			);
		wing('plating', [-0.05, 0.03], 0);
		wing('hull', [0.028, 0.048], -0.035);
		for (const [x, y] of [
			[0.52, 0.2],
			[0.68, 0.1]
		]) {
			parts.push(...bomb([x, y, 0.082], 0.56, 0.058));
			for (const at of [-0.14, -0.3]) {
				box('plating', x, y + at, 0.05, 0.05, 0.05, 0.05, 0.006);
				box('trim', x, y + at, 0.084, 0.128, 0.018, 0.116, 0.01);
			}
		}
		for (const x of [0.43, 0.6]) {
			link([x, -0.44, 0.052], [x, 0.0, 0.052], 0.01, 'nozzles');
			box('crates', x, -0.02, 0.05, 0.03, 0.05, 0.016, 0.004, true);
		}
		box('crates', 0.757, -0.3, -0.008, 0.016, 0.24, 0.05, 0.004);

		parts.push(
			...bombTube([0, 1.0, -0.012], 0.3, 0.068),
			...burstDrum([0, -0.16, 0.19], 0.105),
			...mineRack([0.16, -0.58, 0.215], 3, 0.036),
			block('glass', [0, 0.775, 0.094], [0.15, 0.09, 0.012], { gloss: 1, bevel: 0.004 }),
			...[-0.05, 0, 0.05].map((x) => block('plating', [x, 0.775, 0.1], [0.008, 0.1, 0.01]))
		);
		box('plating', 0.2, 0.66, 0.0, 0.09, 0.3, 0.09, 0.016);
		box('hull', 0.2, 0.62, 0.046, 0.06, 0.18, 0.02, 0.006);
		box('crates', 0.2, 0.76, 0.0, 0.096, 0.03, 0.096, 0.012);
		battery(0.2, 0.93, 0, 0.022);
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
