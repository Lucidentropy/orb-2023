import { special, turn } from './campaignParts';
import { block } from './shipParts';
import { beam, type Point } from './solidParts';

export const driftwood = special(
	'driftwood',
	'Driftwood',
	144,
	'hallam',
	4,
	'A deep survey boat whose long legs hold it clear of loose ice. The crew sleeps in the middle drum.',
	[0.478, 0.49, 0.503],
	[0.472, 0.167, 0.086],
	[0.11, 0.13, 0.17],
	(k, e) => {
		const { parts, drum, conduit, station, finish } = k;
		drum(
			[
				[0.834, 0.116],
				[0.776, 0.231],
				[0.653, 0.289],
				[0.488, 0.289],
				[0.417, 0.24],
				[0.338, 0.303],
				[0.163, 0.303],
				[0.085, 0.214],
				[-0.266, 0.214],
				[-0.311, 0.265],
				[-0.584, 0.265],
				[-0.663, 0.192],
				[-0.786, 0.153]
			],
			0,
			0,
			'hull',
			0.052,
			40
		);
		for (const [y, r, w, c] of [
			[0.701, 0.273, 0.015, 'trim'],
			[0.56, 0.293, 0.09, 'glass'],
			[0.439, 0.262, 0.019, 'plating'],
			[0.303, 0.306, 0.023, 'crates'],
			[0.129, 0.292, 0.029, 'trim'],
			[-0.093, 0.221, 0.027, 'plating'],
			[-0.356, 0.269, 0.028, 'trim'],
			[-0.558, 0.268, 0.042, 'crates']
		] as const)
			parts.push({ ring: r, tube: [0.013, w], at: [0, y, 0], color: c });
		for (let j = 0; j < 40; j++) {
			const a = (j * turn) / 40;
			const p = (y: number, r: number): Point => [r * Math.cos(a), y, r * Math.sin(a)];
			parts.push(beam('trim', p(0.509, 0.295), p(0.611, 0.295), 0.006, 0.006, { closeUp: true }));
			if (j % 5 !== 1)
				parts.push(
					block('windows', p(0.569, 0.301), [0.009, 0.012, 0.009], {
						light: 'steady',
						closeUp: true
					})
				);
			if (j % 4 === 0) conduit(0, 0, a, -0.284, 0.105, 0.214, 0.056);
			if (j % 5 === 0) {
				parts.push(
					beam('plating', p(0.772, 0.228), p(0.895, 0.228), 0.011, 0.006),
					beam('trim', p(0.895, 0.228), p(0.949, 0.228), 0.006, 0.002, { closeUp: true })
				);
			}
		}
		for (const a of [Math.PI / 2, (7 * Math.PI) / 6, (11 * Math.PI) / 6]) {
			const p = (y: number, r: number): Point => [r * Math.cos(a), y, r * Math.sin(a)];
			const heel = p(-0.883, 0.45);
			parts.push(
				beam('plating', p(-0.358, 0.241), heel, 0.039, 0.021),
				beam('trim', p(-0.596, 0.214), heel, 0.019, 0.013),
				block('hull', heel, [0.145, 0.058, 0.145], { round: true }),
				block('nozzles', p(-0.919, 0.45), [0.157, 0.02, 0.157], { round: true })
			);
		}
		parts.push(block('plating', [0, 0.905, 0], [0.022, 0.189, 0.022], { round: true }), {
			ring: 0.087,
			tube: [0.016, 0.02],
			at: [0, 0.83, 0],
			color: 'trim'
		});
		station(0, 0.211, 0.319, 0.034);
		station(0, -0.465, 0.281, 0.032);
		return finish(e, [[0, -0.778, 0, 0.115]], [[0.149, 0.792, -0.036, 0.021]], [0.302, 0.271, 0]);
	}
);
