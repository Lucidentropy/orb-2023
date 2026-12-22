import { special, turn } from './campaignParts';
import { block, MIRROR, mast } from './shipParts';
import { island } from './sund';
import { steps } from './hullForms';
import { type Point } from './solidParts';

export const rockAuger = special(
	'rock-auger',
	'Rock Auger',
	483,
	'corran',
	5,
	'A siege ship built to breach armored ice. The drill crew gets a tugboat license before anyone lets them near the controls.',
	[0.447, 0.481, 0.514],
	[0.56, 0.042, 0.014],
	[0.086, 0.15, 0.27],
	(k, e) => {
		const { parts, hull, drum, box, station, battery, finish } = k;
		// Two tapered spiral cutting edges. Only the shaft and cutting head turn.
		drum(
			[
				[1, 0.004],
				[0.628, 0.122],
				[0.588, 0.117]
			],
			0,
			0,
			'plating',
			0.024,
			28
		);
		for (const phase of [0, Math.PI]) {
			const edge = (t: number, a: number, r: number): Point => {
				const theta = phase + turn * 3.35 * t + a;
				const radius = 0.004 + t * (0.118 + r);
				return [radius * Math.cos(theta), 0.999 - 0.37 * t, radius * Math.sin(theta)];
			};
			parts.push({
				color: 'trim',
				skin: steps(180).map((t) => [
					edge(t, -0.34, -0.003),
					edge(t, -0.06, 0.019),
					edge(t, 0.02, 0.021),
					edge(t, 0.31, -0.004)
				])
			});
		}
		const cutter = parts.splice(0);
		hull(
			[
				[0.612, 0.109, 0.114],
				[0.479, 0.143, 0.127],
				[0.106, 0.171, 0.13],
				[-0.412, 0.167, 0.131],
				[-0.678, 0.124, 0.109],
				[-0.861, 0.082, 0.083]
			],
			0,
			'hull',
			24
		);
		hull(
			[
				[0.552, 0.092, 0.035, -0.085],
				[0.293, 0.149, 0.077, -0.094],
				[-0.438, 0.144, 0.083, -0.094],
				[-0.752, 0.079, 0.034, -0.081]
			],
			0,
			'crates',
			11
		);
		parts.push(...island(-0.164, 0.12, [0.176, 0.385, 0.139]), mast([0, -0.218, 0.232], 0.171));
		for (const y of [-0.058, -0.197, -0.298]) box('trim', 0, y, 0.252, 0.274, 0.021, 0.012);
		for (const y of [0.054, -0.37]) {
			box('plating', 0.179, y, 0, 0.073, 0.16, 0.132, 0.018);
			for (let i = 0; i < 6; i++) {
				const a = (turn * i) / 6;
				parts.push(
					block(
						'nozzles',
						[0.219, y + 0.039 * Math.cos(a), 0.039 * Math.sin(a)],
						[0.061, 0.023, 0.023],
						{ ...MIRROR, bevel: 0.004, closeUp: true }
					)
				);
			}
		}
		for (let i = 0; i < 8; i++)
			box('plating', 0.17, 0.348 - i * 0.079, 0.046, 0.032, 0.049, 0.026, 0.006, true);
		k.pod(0.124, -0.856, -0.04, 0.058, 0.279);
		battery(0.122, 0.544, 0.033, 0.014);
		battery(0.122, 0.544, -0.033, 0.014);
		station(0, 0.432, 0.147);
		station(0, 0.268, 0.148);
		station(0.126, 0.11, 0.13, 0.021);
		station(0.112, -0.461, 0.135, 0.022);
		return {
			...finish(
				e,
				[
					[0, -0.858, 0, 0.081],
					[0.124, -0.846, -0.04, 0.043]
				],
				[
					[0.127, 0.461, -0.063, 0.014],
					[0.171, 0.201, 0, 0.011, true],
					[0.164, -0.422, 0, 0.011, true]
				],
				[0.21, -0.351, 0.041]
			),
			spinning: { parts: cutter, speed: 0.89 }
		};
	}
);
