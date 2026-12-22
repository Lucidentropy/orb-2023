import { special, turn } from './campaignParts';
import { block } from './shipParts';
import { steps } from './hullForms';
import { solid, beam, type Point } from './solidParts';

export const nightDial = special(
	'night-dial',
	'Night Dial',
	242,
	'tessaly',
	4,
	'A patrol saucer with a circular promenade. The deck numbers go clockwise on one side of the lift and the other way on the next.',
	[0.51, 0.54, 0.57],
	[0.61, 0.093, 0.04],
	[0.046, 0.48, 0.82],
	(k, e) => {
		const { parts, drum, box, station, battery, finish } = k;
		drum(
			[
				[0.181, 0.164],
				[0.156, 0.236],
				[0.122, 0.409],
				[0.112, 0.597],
				[0.081, 0.773],
				[0.056, 0.916],
				[0.024, 0.96],
				[-0.023, 0.96],
				[-0.055, 0.906],
				[-0.086, 0.672],
				[-0.133, 0.461],
				[-0.179, 0.221]
			],
			0,
			0,
			'hull',
			0.022,
			64,
			1,
			true
		);
		drum(
			[
				[0.023, 0.969],
				[-0.024, 0.969]
			],
			0,
			0,
			'nozzles',
			0.038,
			64,
			1,
			true
		);
		// Thin radial divisions and oval inspection covers around the shoulder.
		for (let i = 0; i < 32; i++) {
			const a = (turn * i) / 32;
			const p = (r: number, z: number, t = 0): Point => [
				r * Math.cos(a) - t * Math.sin(a),
				r * Math.sin(a) + t * Math.cos(a),
				z
			];
			parts.push(
				beam('plating', p(0.408, 0.125), p(0.597, 0.115), 0.004, 0.004, { closeUp: true }),
				beam('trim', p(0.599, 0.113), p(0.903, 0.06), 0.006, 0.004, { closeUp: true })
			);
			const oval = (z: number, r: number) =>
				steps(12)
					.slice(1)
					.map((t) =>
						p(
							0.685 + r * Math.cos(turn * t),
							z - 0.17 * r * Math.cos(turn * t),
							r * 0.59 * Math.sin(turn * t)
						)
					);
			parts.push(
				solid('plating', oval(0.094, 0.065), oval(0.107, 0.061), { closeUp: true }),
				solid('trim', oval(0.107, 0.048), oval(0.11, 0.043), { closeUp: true })
			);
			for (let j = 0; j < 4; j++) {
				const t = a + 0.031 * j;
				parts.push(
					block('windows', [0.97 * Math.cos(t), 0.97 * Math.sin(t), 0.003], [0.009, 0.009, 0.008], {
						closeUp: true,
						light: 'steady'
					})
				);
			}
			if (i % 4 === 2) parts.push(beam('plating', p(0.858, 0.047), p(1.05, 0.075), 0.013, 0.003));
		}
		drum(
			[
				[0.384, 0.013],
				[0.306, 0.069],
				[0.236, 0.031],
				[0.204, 0.033],
				[0.179, 0.101]
			],
			0,
			0,
			'otherCrates',
			0.082,
			8,
			1,
			true
		);
		box('plating', 0, 0.221, 0.162, 0.121, 0.084, 0.037, 0.009);
		k.bridge(0.237, 0.181);
		station(0.335, 0.215, 0.142);
		station(0.335, -0.215, 0.142);
		battery(0.259, 0.981, 0.003, 0.013);
		return finish(
			e,
			[[0.221, -0.929, 0, 0.034]],
			[
				[0.376, 0.889, -0.007, 0.013],
				[0.958, 0.083, 0, 0.011, true]
			],
			[0.967, -0.076, 0]
		);
	}
);
