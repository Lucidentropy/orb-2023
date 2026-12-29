import { design } from './catalogKit';
import { barrel } from './hullForms';
import { belly, clutter, lit, portholes, ribs } from './kitParts';
import { CARGO, levels } from './loads';
import { bins, conveyor, DUSTY, hazard, heap, lookout, roller } from './miningParts';
import { block, mast, MIRROR, slab, type ShipDesign } from './shipParts';
import { beam } from './solidParts';
import { truss } from './structures';

const base = design(
	'grizzly',
	'Grizzly',
	'hallam',
	4,
	'Clusters',
	'Named for the bars over its hopper: what falls through is ore, and what doesn’t goes around again. The cab is on one side because that’s where there was room.',
	(k, e, _length, details) => {
		const { parts, box, link, grille, station, finish } = k;

		box('plating', 0, 0.66, -0.16, 0.76, 0.44, 0.035);
		box('hull', 0, 0.86, -0.15, 0.78, 0.05, 0.05);
		for (const x of [0.055, 0.165, 0.275, 0.385])
			parts.push(
				block('hull', [x, 0.89, -0.147], [0.062, 0.05, 0.062], MIRROR),
				beam('trim', [x, 0.9, -0.147], [x, 1, -0.13], 0.036, 0.008, MIRROR)
			);
		parts.push(
			slab(
				'hull',
				[
					[0.42, -0.18],
					[0.9, -0.18],
					[0.93, -0.1],
					[0.7, 0.09],
					[0.42, 0.11]
				],
				0.405,
				0.04,
				MIRROR
			)
		);
		for (const y of [0.5, 0.61, 0.72])
			box('plating', 0.432, y, -0.04, 0.02, 0.022, 0.24 - (y - 0.5) * 0.35);
		box('crates', 0.429, 0.6, -0.03, 0.006, 0.3, 0.05);
		for (const y of [0.56, 0.68, 0.8])
			parts.push(beam('trim', [0.385, y, -0.03], [0.335, y - 0.01, -0.04], 0.022, 0.006, MIRROR));
		hazard(k, 0.405, [0.44, 0.68], 0.115, 0.044, 7);
		parts.push(...heap(4, [-0.32, 0.32], [0.62, 0.82], -0.12, 0.02, 0.034, 26));

		box('nozzles', 0, 0.44, -0.06, 0.64, 0.36, 0.1);
		box('hull', 0.345, 0.4, 0, 0.05, 0.42, 0.22, 0.008);
		for (let i = 0; i <= 5; i++)
			parts.push(
				beam('trim', [i * 0.058, 0.68, -0.13], [i * 0.058, 0.26, 0.1], 0.013, 0.013, MIRROR)
			);
		link([0, 0.54, -0.06], [0.32, 0.54, -0.06], 0.012, 'plating');
		link([0, 0.4, 0.015], [0.32, 0.4, 0.015], 0.012, 'plating');
		for (const y of [0.34, 0.5]) parts.push(lit(0.3, y, 0.02, 0.012, 0.05, 0.02));
		parts.push(...roller([0.2, 0.09], 0.29, 0.05, 11), ...roller([0.09, 0.075], 0.29, 0.05, 11));
		box('nozzles', 0, 0.14, 0.02, 0.6, 0.24, 0.05);
		box('hull', 0.335, 0.14, 0.06, 0.07, 0.24, 0.16, 0.01);
		box('crates', 0.335, 0.14, 0.142, 0.05, 0.2, 0.008);

		for (const y of [0.46, 0.52]) box('crates', 0, y, 0.2, 0.86, 0.02, 0.03);
		ribs(k, 'plating', 0.2, [0.46, 0.52], 0.2, 0.4, 0.012, 1, 0.05);
		for (let i = 0; i < 7; i++) link([i * 0.062, 0.46, 0.2], [i * 0.062 + 0.05, 0.52, 0.2], 0.006);
		box('hull', 0.415, 0.49, 0.14, 0.05, 0.1, 0.15, 0.008);
		box('plating', 0.15, 0.51, 0.17, 0.09, 0.12, 0.07, 0.012);
		parts.push(...barrel([0.15, 0.55, 0.15], 0.26, 0.05));
		k.battery(0.15, 0.83, 0.15, 0.018);
		box('plating', 0.47, 0.52, -0.02, 0.1, 0.14, 0.09, 0.014);
		parts.push(...barrel([0.49, 0.56, -0.02], 0.32, 0.055));
		k.battery(0.49, 0.9, -0.02, 0.02);
		link([0.44, 0.44, 0.06], [0.49, 0.62, 0.02], 0.011, 'trim');

		box('plating', 0, -0.2, -0.1, 0.62, 0.86, 0.12, 0.02);
		box('hull', 0.31, -0.22, -0.06, 0.05, 0.82, 0.06, 0.01);
		const { load, seed } = details;
		const full = levels(details, 6);
		for (const [i, y] of [-0.095, -0.305, -0.515].entries())
			bins(k, 11 + i + seed, [0.095, 0.4], [y - 0.095, y + 0.095], [-0.05, 0.1], 0.014, 0.034, [
				full[i * 2],
				full[i * 2 + 1]
			]);
		conveyor(k, 21, [-0.6, 0.05], 0.1, 0.062, 0.026, load > 0);
		for (const y of [-0.095, -0.305, -0.515])
			parts.push(
				slab(
					'trim',
					[
						[y - 0.03, 0.11],
						[y + 0.03, 0.11],
						[y + 0.03, 0.125],
						[y - 0.03, 0.125]
					],
					0.09,
					0.05,
					MIRROR
				)
			);
		portholes(k, 0.337, [-0.6, 0.02], -0.06, 14, 0.016);

		parts.push(
			block('plating', [0.36, 0.26, 0.14], [0.09, 0.12, 0.12]),
			...lookout([0.36, 0.27, 0.19], [0.13, 0.17, 0.1], 1, 0.03, 3),
			block('crates', [0.36, 0.2, 0.3], [0.15, 0.02, 0.012]),
			block('hull', [0.37, 0.28, 0.302], [0.08, 0.07, 0.02], { bevel: 0.006 }),
			mast([0.32, 0.22, 0.3], 0.16),
			block('plating', [-0.36, 0.26, 0.16], [0.1, 0.1, 0.16]),
			block('crates', [-0.36, 0.26, 0.26], [0.12, 0.13, 0.06], { bevel: 0.01 }),
			beam('crates', [-0.36, 0.28, 0.28], [-0.27, -0.24, 0.33], 0.026, 0.014),
			beam('trim', [-0.36, 0.26, 0.36], [-0.27, -0.24, 0.335], 0.005),
			beam('plating', [-0.36, 0.26, 0.28], [-0.36, 0.26, 0.37], 0.012),
			beam('trim', [-0.27, -0.24, 0.32], [-0.27, -0.24, 0.17], 0.005),
			block('plating', [-0.27, -0.24, 0.16], [0.07, 0.07, 0.03])
		);

		box('hull', 0, -0.75, -0.01, 0.6, 0.26, 0.26, 0.03);
		box('plating', 0, -0.87, -0.01, 0.56, 0.05, 0.22, 0.02);
		box('plating', 0.33, -0.74, -0.04, 0.12, 0.2, 0.16, 0.02);
		box('faction', 0, -0.645, 0.121, 0.5, 0.022, 0.008);
		grille(0.2, -0.74, 0.122, 0.14, 0.15);
		parts.push(
			block('plating', [0.02, -0.74, 0.15], [0.14, 0.17, 0.06], { bevel: 0.01 }),
			...[-0.79, -0.72].map((y) => beam('trim', [0.02, y, 0.15], [0.02, y, 0.25], 0.026)),
			...[-0.79, -0.72].map((y) => beam('nozzles', [0.02, y, 0.245], [0.02, y, 0.253], 0.021))
		);
		clutter(k, 71, [0.1, 0.28], [-0.86, -0.64], 0.12, 0.022, 14);
		truss(k, 0.45, [-0.62, 0.36], -0.09, [0.018, 0.022], 12, 0.007);
		for (const y of [-0.55, -0.2, 0.3]) link([0.36, y, -0.09], [0.45, y, -0.09], 0.012, 'plating');
		belly(k, [-0.62, 0.4], 0.2, -0.16, 0.05, 91);

		station(0.415, 0.38, 0.16, 0.034);
		station(0.33, -0.74, 0.07, 0.034);
		return {
			...finish(
				e,
				[
					[0.17, -0.88, -0.01, 0.085],
					[0.36, -0.84, -0.04, 0.045]
				],
				[
					[0.45, 0.48, -0.09, 0.014],
					[0.46, 0.2, -0.09, 0.012, true],
					[0.4, -0.7, -0.05, 0.012, true]
				],
				[0.45, 0.4, 0.06]
			),
			bellyShade: true,
			panels: 2
		};
	},
	CARGO
);

export const GRIZZLY: ShipDesign = {
	...base,
	model: { ...base.model, colors: { ...base.model.colors, ...DUSTY } }
};
