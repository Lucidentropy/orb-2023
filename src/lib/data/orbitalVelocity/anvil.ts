import { design } from './catalogKit';
import { belly, clutter, funnel, lit, portholes, ribs, type Kit } from './kitParts';
import { launchBay } from './landingPads';
import { block, mast, MIRROR, slab, type ShipDesign } from './shipParts';
import { beam } from './solidParts';
import { armored, house, prism, type Section } from './structures';

/** The bow and stern castings, as frames of y, half width, half height and middle height. */
const RAM = [
	[0.985, 0.012, 0.1, 0.005],
	[0.92, 0.06, 0.115, 0.005],
	[0.86, 0.1, 0.122, 0.005],
	[0.5, 0.13, 0.125, 0.005]
];
const STERN = [
	[-0.42, 0.24, 0.1, 0],
	[-0.5, 0.3, 0.115, 0],
	[-0.8, 0.3, 0.115, 0],
	[-0.87, 0.25, 0.1, 0]
];
const CUT = 0.2;
const STEPS = 5;

/** A dark casting with belts of armor around it, so many to each stretch between frames. */
function casting(k: Kit, rows: number[][], belts: number[]) {
	k.parts.push(...prism('plating', rows, { cut: CUT }));
	for (const [i, count] of belts.entries()) {
		const stretch = [rows[i], rows[i + 1]].map(([y, w, h, z]): Section => [y, -w, w, z - h, z + h]);
		k.parts.push(...armored(['hull'], stretch, count, 0.006, { cut: CUT, mirror: false }));
	}
}

/** A slot of furnace light in a deck, under a grate. */
function forge(k: Kit, [aft, fore]: [number, number], z: number, w: number) {
	const [y, l] = [(aft + fore) / 2, fore - aft];
	k.box('nozzles', 0, y, z, w * 1.5, l + 0.01, 0.004);
	k.parts.push(block('windows', [0, y, z + 0.003], [w, l, 0.003], { light: 'steady' }));
	ribs(k, 'plating', 0, [aft, fore], z + 0.006, w * 1.7, 0.005, Math.round(l / 0.011), 0.004);
}

const anvilDesign = design(
	'anvil',
	'Anvil',
	'harrow',
	6,
	'Spikes',
	'Harrow’s flagship, and its answer to the Dreadnought. The bow steps back from a ram, the broadsides are stacked two decks deep, and a furnace burns down the middle where you can see it from the next planet over.',
	(k, e) => {
		const { parts, hull, panel, box, link, battery, station, finish } = k;
		hull(
			[
				[0.52, 0.19, 0.12],
				[0.48, 0.2, 0.125],
				[-0.46, 0.2, 0.125],
				[-0.52, 0.18, 0.115]
			],
			0,
			'hull',
			44
		);

		// The bow: a ram with a furnace mouth, and a stair of gun decks falling away on each side of it.
		casting(k, RAM, [1, 1, 6]);
		forge(k, [0.54, 0.84], 0.131, 0.024);
		station(0.09, 0.76, 0.12, 0.018);
		for (let i = 0; i < STEPS; i++) {
			const [edge, face] = [0.15 + i * 0.04, 0.86 - i * 0.075];
			const [low, high] = [-0.1 + i * 0.008, 0.105 - i * 0.014];
			const mid = edge - 0.02;
			panel(
				'hull',
				[
					[0.03, face],
					[edge, face],
					[edge, 0.5],
					[0.03, 0.5]
				],
				low,
				high
			);
			box('nozzles', mid, face + 0.001, 0, 0.034, 0.006, 0.07);
			battery(mid, face + 0.045, 0, 0.011);
			box('plating', mid, face - 0.03, high + 0.003, 0.034, 0.05, 0.006, 0.002);
			for (const z of [0.05 - i * 0.006, -0.05 + i * 0.004])
				for (const x of [mid - 0.009, mid + 0.009])
					parts.push(lit(x, face + 0.002, z, 0.01, 0.004, 0.005));
			parts.push(
				slab(
					i % 2 ? 'plating' : 'hull',
					[
						[face - 0.008, low + 0.012],
						[face - 0.008, high - 0.012],
						[face - 0.067, high - 0.012],
						[face - 0.067, low + 0.012]
					],
					edge + 0.003,
					0.006,
					MIRROR
				)
			);
			ribs(
				k,
				'nozzles',
				mid,
				[0.51, face - 0.07],
				high + 0.002,
				0.03,
				0.004,
				4 + i * 2,
				0.004,
				true
			);
			portholes(k, edge + 0.0005, [face - 0.066, face - 0.01], high - 0.006, 6, 0.005);
		}
		box('faction', 0.13, 0.69, 0.1065, 0.03, 0.05, 0.004);
		station(0.17, 0.62, 0.106, 0.016);
		box('plating', 0, 0.68, -0.108, 0.36, 0.3, 0.02, 0.006);
		ribs(k, 'nozzles', 0, [0.54, 0.82], -0.12, 0.3, 0.008, 20, 0.005, true);

		// Two gun decks down each side, the lower one with its guns run out.
		panel(
			'plating',
			[
				[0.17, 0.5],
				[0.33, 0.46],
				[0.33, -0.4],
				[0.24, -0.46]
			],
			-0.105,
			-0.03
		);
		panel(
			'hull',
			[
				[0.17, 0.5],
				[0.27, 0.44],
				[0.27, -0.42],
				[0.17, -0.46]
			],
			-0.03,
			0.03
		);
		panel(
			'plating',
			[
				[0.19, 0.46],
				[0.255, 0.42],
				[0.255, -0.4],
				[0.19, -0.44]
			],
			0.03,
			0.036
		);
		for (let i = 0; i < 6; i++) {
			const y = 0.3 - i * 0.12;
			box('hull', 0.326, y, -0.066, 0.03, 0.044, 0.05, 0.006);
			box('nozzles', 0.342, y, -0.066, 0.004, 0.026, 0.03);
			parts.push(
				beam('nozzles', [0.335, y, -0.066], [0.385, y, -0.066], 0.008, 0.006, MIRROR),
				beam('trim', [0.378, y, -0.066], [0.39, y, -0.066], 0.009, 0.009, MIRROR)
			);
		}
		for (let i = 0; i < 7; i++) {
			const [y, half] = i < 6 ? [0.36 - i * 0.12, 0.034] : [-0.35, 0.022];
			parts.push(
				slab(
					i % 2 ? 'plating' : 'hull',
					[
						[y + half, -0.112],
						[y + half, -0.04],
						[y - half, -0.04],
						[y - half, -0.112]
					],
					0.334,
					0.008,
					MIRROR
				)
			);
		}
		ribs(k, 'hull', 0.323, [-0.37, 0.39], -0.024, 0.012, 0.012, 38, 0.01);
		box('accent', 0.264, 0.04, 0.033, 0.008, 0.78, 0.006);
		for (const y of [0.3, 0.1, -0.1, -0.3]) station(0.298, y, -0.015, 0.018);
		for (const y of [0.36, 0.02, -0.28]) {
			station(0.226, y, 0.051, 0.018);
			box('plating', 0.224, y - 0.1, 0.048, 0.044, 0.05, 0.024, 0.005);
			box('crates', 0.224, y - 0.1, 0.062, 0.026, 0.03, 0.004, 0, true);
			box('plating', 0.224, y - 0.2, 0.044, 0.04, 0.07, 0.016, 0.004);
			ribs(k, 'trim', 0.224, [y - 0.23, y - 0.17], 0.053, 0.042, 0.003, 6, 0.004, true);
		}
		clutter(k, 239, [0.275, 0.32], [-0.36, 0.38], -0.03, 0.007, 30);
		clutter(k, 241, [0.195, 0.25], [-0.38, 0.44], 0.036, 0.006, 24);
		portholes(k, 0.271, [-0.34, 0.42], 0.008, 76, 0.006);
		portholes(k, 0.271, [-0.34, 0.42], -0.012, 76, 0.006);
		box('hull', 0.25, 0.02, -0.115, 0.12, 0.78, 0.02, 0.006);
		ribs(k, 'nozzles', 0.25, [-0.36, 0.4], -0.127, 0.13, 0.01, 24, 0.006, true);

		// The citadel, stepped like a kiln, with the furnace running under it.
		forge(k, [0.27, 0.5], 0.126, 0.026);
		const roof = house(k, 0.25, 0.125, [0.24, 0.36, 0.1], 5, 0.005, { seed: 31 });
		parts.push(mast([0, 0, roof], 0.1), mast([0.03, -0.02, roof], 0.055, MIRROR));
		box('accent', 0, 0.03, roof + 0.002, 0.06, 0.012, 0.004);
		for (const y of [0.3, 0.42]) {
			box('plating', 0.085, y, 0.137, 0.05, 0.07, 0.024, 0.006);
			ribs(k, 'trim', 0.085, [y - 0.028, y + 0.028], 0.151, 0.052, 0.004, 5, 0.004, true);
		}

		// Stacks over the furnace, lit from inside.
		forge(k, [-0.41, -0.13], 0.126, 0.022);
		for (const y of [-0.17, -0.235, -0.3, -0.365]) {
			funnel(k, 0.07, y, 0.125, 0.05, 0.05, 0.075);
			parts.push(
				block('windows', [0.07, y, 0.2045], [0.024, 0.024, 0.002], {
					light: 'steady',
					mirror: true
				})
			);
		}
		for (const y of [-0.2025, -0.2675, -0.3325])
			link([0.07, y - 0.03, 0.17], [0.07, y + 0.03, 0.17], 0.006, 'trim');
		clutter(k, 229, [0.1, 0.125], [-0.42, -0.14], 0.125, 0.008, 12);

		// The stern: one block for all the engines, between two cheeks of plate.
		casting(k, STERN, [1, 5, 1]);
		for (const [i, inset] of [0, 0.012].entries())
			panel(
				i ? 'plating' : 'hull',
				[
					[0.3, -0.45 - inset * 4],
					[0.36 + inset * 0.6, -0.55 - inset * 3],
					[0.36 + inset * 0.6, -0.84 + inset * 3],
					[0.33, -0.985 + inset * 6],
					[0.3, -0.9]
				],
				-0.1 + inset * 3,
				0.1 - inset * 3,
				0.92
			);
		parts.push(block('faction', [0.37, -0.6, 0], [0.006, 0.05, 0.1], MIRROR));
		launchBay(k, 0.368, -0.74, 0, [0.14, 0.05], 0.01);
		const poop = house(k, -0.5, 0.118, [0.3, 0.2, 0.06], 3, 0.005, { seed: 37 });
		parts.push(mast([0.05, -0.62, poop], 0.06, MIRROR));
		for (const x of [0.09, 0.2]) {
			box('nozzles', x, -0.78, 0.121, 0.085, 0.1, 0.004);
			ribs(k, 'plating', x, [-0.83, -0.73], 0.126, 0.08, 0.008, 14, 0.004);
		}
		station(0.235, -0.56, 0.136, 0.018);
		box('faction', 0, -0.85, 0.12, 0.4, 0.012, 0.004);

		station(0, -0.45, 0.14, 0.018);
		station(0, -0.78, 0.136, 0.018);

		for (const [i, aft] of [-0.44, -0.04, 0.36].entries())
			belly(k, [aft, aft + 0.39], 0.15, -0.115, 0.036, 211 + i);
		box('plating', 0, -0.65, -0.122, 0.44, 0.28, 0.02, 0.006);
		ribs(k, 'nozzles', 0, [-0.78, -0.52], -0.134, 0.4, 0.008, 20, 0.005, true);
		return {
			...finish(
				e,
				[
					[0, -0.865, 0, 0.058],
					[0.155, -0.865, 0, 0.058],
					[0.262, -0.875, -0.04, 0.022],
					[0.262, -0.875, 0.04, 0.022]
				],
				[
					[0.075, 0.9, -0.06, 0.007],
					[0.2, 0.787, 0.06, 0.007],
					[0.312, 0.53, 0.03, 0.006, true],
					[0.332, -0.35, -0.035, 0.006, true],
					[0.372, -0.62, -0.07, 0.007, true],
					[0.372, -0.8, 0.07, 0.007, true]
				],
				[0.33, 0.44, -0.02]
			),
			bellyShade: true,
			panels: 2
		};
	}
);

export const ANVIL: ShipDesign = { ...anvilDesign, faction: 'red' };
