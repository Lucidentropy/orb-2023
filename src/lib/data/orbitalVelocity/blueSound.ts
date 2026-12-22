import { special } from './campaignParts';
import { MIRROR, mast } from './shipParts';
import { island } from './sund';
import { ribs, portholes } from './kitParts';

export const blueSound = special(
	'blue-sound',
	'Blue Sound',
	944,
	'corran',
	6,
	'A fleet carrier with separate recovery decks. The original designers kept the red keel of the submarine yard that built it.',
	[0.063, 0.162, 0.316],
	[0.524, 0.035, 0.019],
	[0.894, 0.451, 0.037],
	(k, e) => {
		const { parts, hull, box, station, battery, grille, finish } = k;
		hull(
			[
				[0.996, 0.046, 0.041],
				[0.837, 0.135, 0.083],
				[0.525, 0.216, 0.096],
				[-0.441, 0.239, 0.097],
				[-0.805, 0.211, 0.088],
				[-0.91, 0.148, 0.062]
			],
			0,
			'hull',
			31
		);
		hull(
			[
				[0.976, 0.057, 0.055, -0.041],
				[0.782, 0.119, 0.109, -0.052],
				[0.496, 0.168, 0.099, -0.068],
				[-0.53, 0.191, 0.078, -0.065],
				[-0.854, 0.141, 0.054, -0.039]
			],
			0,
			'crates',
			14
		);
		box('otherCrates', 0.075, 0.817, 0.064, 0.072, 0.156, 0.063, 0.018);
		box('nozzles', 0.075, 0.884, 0.067, 0.048, 0.032, 0.035, 0.006);
		box('trim', 0, -0.108, 0.095, 0.433, 1.394, 0.025, 0.009);
		for (const side of [0.139, 0.178]) {
			box('plating', side, -0.148, 0.112, 0.038, 1.25, 0.007);
			box('trim', side, -0.163, 0.117, 0.002, 1.18, 0.002);
			for (let j = 0; j < 34; j++)
				box('windows', side - 0.014, 0.411 - j * 0.034, 0.118, 0.003, 0.009, 0.003, 0, true);
		}
		parts.push(
			...island(-0.138, 0.112, [0.133, 0.283, 0.123]),
			mast([0, -0.181, 0.219], 0.163),
			mast([0.026, -0.198, 0.203], 0.119, MIRROR)
		);
		for (let i = 0; i < 3; i++)
			box('trim', 0, -0.181, 0.275 + i * 0.037, 0.179 - i * 0.034, 0.016, 0.006);
		grille(0, -0.566, 0.113, 0.102, 0.193);
		for (const y of [0.353, -0.436]) {
			k.panel(
				'hull',
				[
					[0.211, y + 0.142],
					[0.333, y + 0.057],
					[0.351, y - 0.096],
					[0.227, y - 0.161]
				],
				-0.017,
				0.068,
				0.894
			);
			box('nozzles', 0.268, y, 0.069, 0.081, 0.144, 0.016);
			ribs(k, 'plating', 0.268, [y - 0.067, y + 0.067], 0.079, 0.069, 0.007, 13, 0.005, true);
		}
		for (let j = 0; j < 8; j++) {
			const y = 0.508 - j * 0.171;
			box('trim', 0.214, y, 0.1, 0.042, 0.063, 0.031, 0.004);
			station(0.214, y, 0.127, 0.016);
		}
		portholes(k, 0.239, [-0.387, -0.083], 0.028, 24, 0.005);
		battery(0.029, 1, 0, 0.009);
		return finish(
			e,
			[
				[0.11, -0.898, 0, 0.059],
				[0, -0.892, 0, 0.052]
			],
			[
				[0.093, 0.863, -0.043, 0.014],
				...[0.297, 0.394, -0.391, -0.461].map((y): [number, number, number, number, boolean] => [
					0.34,
					y,
					0.035,
					0.009,
					true
				])
			],
			[0.348, -0.497, 0.034]
		);
	}
);
