import { special, turn } from './campaignParts';
import { block } from './shipParts';
import { beam, type Point } from './solidParts';

export const dawnWheel = special(
	'dawn-wheel',
	'Dawn Wheel',
	412,
	'tessaly',
	5,
	'A long-range training ship. Students rotate through all three watches before they qualify for a cabin in the wheel.',
	[0.523, 0.597, 0.683],
	[0.786, 0.034, 0.029],
	[0.038, 0.167, 0.507],
	(k, e) => {
		const { parts, drum, bridge, station, battery, finish, conduit } = k;
		for (const [r, w, l, c] of [
			[0.379, 0.078, 0.126, 'hull'],
			[0.419, 0.014, 0.102, 'crates'],
			[0.332, 0.024, 0.142, 'plating'],
			[0.39, 0.063, 0.149, 'trim']
		] as const)
			parts.push({ ring: r, tube: [w, l], at: [0, 0.637, 0], color: c });
		for (let i = 0; i < 12; i++) {
			const a = (i * turn) / 12;
			const at = (r: number, y: number): Point => [Math.cos(a) * r, y, Math.sin(a) * r];
			parts.push(
				beam('hull', at(0.045, 0.637), at(0.359, 0.637), 0.027, 0.018),
				beam('plating', at(0.063, 0.594), at(0.332, 0.65), 0.011, 0.007),
				block('crates', at(0.377, 0.718), [0.041, 0.017, 0.041], { bevel: 0.005 })
			);
			for (let j = 0; j < 6; j++) {
				const t = a + 0.067 * j;
				parts.push(
					block(
						'windows',
						[0.389 * Math.cos(t), 0.715, 0.389 * Math.sin(t)],
						[0.008, 0.008, 0.008],
						{ light: 'steady', closeUp: true }
					)
				);
			}
		}
		const wheel = parts.splice(0);
		drum(
			[
				[0.997, 0.025],
				[0.942, 0.068],
				[0.815, 0.107],
				[0.748, 0.107],
				[0.712, 0.074],
				[0.429, 0.074],
				[0.301, 0.114],
				[-0.712, 0.078]
			],
			0,
			0,
			'trim',
			0.085,
			16
		);
		bridge(0.897, 0.089);
		for (const [x, z] of [
			[0, 0.143],
			[0.124, -0.0715]
		]) {
			drum(
				[
					[0.431, 0.064],
					[0.356, 0.129],
					[0.241, 0.139],
					[-0.613, 0.139],
					[-0.739, 0.117],
					[-0.825, 0.091]
				],
				x,
				z,
				'otherCrates',
				0.075,
				20
			);
			for (const y of [0.232, 0.183, -0.415, -0.671])
				parts.push({
					ring: y < -0.63 ? 0.129 : 0.14,
					at: [x, y, z],
					tube: [0.009, 0.028],
					color: y === 0.183 ? 'trim' : 'crates',
					mirror: !!x
				});
			for (const a of [0.46, 2.682]) conduit(x, z, a, -0.606, 0.148, 0.138);
		}
		station(0, 0.077, 0.302, 0.024);
		station(0, -0.523, 0.302, 0.024);
		station(0.21, 0.006, 0.052, 0.019);
		station(0.21, -0.286, 0.052, 0.019);
		battery(0.042, 0.974, 0, 0.009);
		battery(0.19, 0.387, -0.071, 0.015);
		return {
			...finish(
				e,
				[
					[0, -0.816, 0.143, 0.092],
					[0.124, -0.816, -0.0715, 0.092]
				],
				[
					[0.077, 0.889, 0, 0.01],
					[0.262, 0.05, -0.07, 0.012, true],
					[0.262, -0.494, -0.07, 0.012, true]
				],
				[0.262, -0.408, -0.07]
			),
			spinning: { parts: wheel, speed: 0.16 }
		};
	}
);
