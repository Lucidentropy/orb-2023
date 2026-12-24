import type { ShotFin, ShotLathe, ShotModel, ShotModelId } from '$lib/types/orbitalVelocity';

type Vec3 = [number, number, number];

/** Four fins in a cross, turned so that none is hidden under the body from above. */
const CROSS = [45, 135, 225, 315];

/** The dark bell of a motor at the tail, with its glow inside. */
const nozzle = (from: number, radius: number): ShotLathe[] => [
	{
		lathe: [
			[from, radius],
			[1, radius * 0.8]
		],
		paint: 'dark'
	},
	{
		lathe: [
			[1, radius * 0.66],
			[from + (1 - from) * 0.3, 0]
		],
		paint: 'motor'
	}
];

/** A contact horn on a mine: a short stalk with a rounded cap, pointing out from its middle. */
function horn(axis: Vec3, lit: boolean): ShotLathe[] {
	const length = Math.hypot(...axis);
	const out = axis.map((part) => part / length) as Vec3;
	return [
		{
			lathe: [
				[0.4, 0.12],
				[0.56, 0.085],
				[0.72, 0.07]
			],
			paint: 'dark',
			at: [0, 0, 0],
			axis: out,
			sides: 6
		},
		{
			lathe: [
				[0.72, 0.085],
				[0.78, 0.07],
				[0.81, 0]
			],
			paint: lit ? 'lamp' : 'steel',
			at: [0, 0, 0],
			axis: out,
			sides: 6
		}
	];
}

/** The horns of a mine: one out of each side, and one out of each corner between them. */
const HORNS: [Vec3, boolean][] = [
	[[1, 0, 0], true],
	[[-1, 0, 0], true],
	[[0, 1, 0], true],
	[[0, -1, 0], true],
	[[0, 0, 1], true],
	[[0, 0, -1], true],
	...[-1, 1].flatMap((x) =>
		[-1, 1].flatMap((y) => [-1, 1].map((z): [Vec3, boolean] => [[x, y, z], false]))
	)
];

/** A ball of `rings` rings around the middle of a model, squeezed to `radius`. */
const ball = (radius: number, rings = 8): [number, number][] =>
	Array.from({ length: rings + 1 }, (_, ring) => {
		const turn = (ring / rings) * Math.PI;
		return [-Math.cos(turn) * radius, Math.sin(turn) * radius];
	});

const fin = (outline: [number, number][], turns = CROSS, paint: ShotFin['paint'] = 'dark') => ({
	fin: outline,
	paint,
	turns
});

/**
 * The model of every missile body, torpedo, mine and bomb, and of a fishing line's bobber and a message beacon. Along a body, 0 is the tip of the nose and
 * 1 the tail, and across it 0.5 is the weapon's width, so one model suits every weapon that uses it.
 */
export const SHOT_MODELS: Record<ShotModelId, ShotModel> = {
	standard: {
		roll: 2.4,
		parts: [
			{
				lathe: [
					[0, 0],
					[0.02, 0.1],
					[0.07, 0.24],
					[0.15, 0.38],
					[0.24, 0.47],
					[0.3, 0.5]
				],
				paint: 'warhead'
			},
			{
				lathe: [
					[0, 0],
					[0.025, 0.12]
				],
				paint: 'lamp'
			},
			{
				lathe: [
					[0.3, 0.5],
					[0.36, 0.5]
				],
				paint: 'pale'
			},
			{
				lathe: [
					[0.36, 0.5],
					[0.66, 0.5]
				],
				paint: 'steel'
			},
			{
				lathe: [
					[0.66, 0.54],
					[0.7, 0.54]
				],
				paint: 'warhead'
			},
			{
				lathe: [
					[0.7, 0.5],
					[0.92, 0.5]
				],
				paint: 'steel'
			},
			...nozzle(0.92, 0.46),
			fin([
				[0.4, 0.5],
				[0.47, 0.82],
				[0.54, 0.82],
				[0.56, 0.5]
			]),
			fin([
				[0.7, 0.5],
				[0.9, 1.5],
				[1.02, 1.5],
				[0.96, 0.5]
			])
		]
	},
	micro: {
		roll: 7,
		parts: [
			{
				lathe: [
					[0, 0],
					[0.06, 0.22],
					[0.18, 0.4],
					[0.4, 0.5]
				],
				paint: 'warhead'
			},
			{
				lathe: [
					[0.4, 0.5],
					[0.82, 0.5]
				],
				paint: 'steel'
			},
			{
				lathe: [
					[0.82, 0.5],
					[0.9, 0.68],
					[1, 0.68]
				],
				paint: 'dark',
				sides: 8
			},
			{
				lathe: [
					[1, 0.6],
					[0.86, 0]
				],
				paint: 'motor',
				sides: 8
			},
			fin(
				[
					[0.6, 0.5],
					[0.8, 0.95],
					[0.92, 0.95],
					[0.9, 0.5]
				],
				[60, 180, 300]
			)
		]
	},
	dart: {
		roll: 5,
		parts: [
			{
				lathe: [
					[0, 0],
					[0.1, 0.1],
					[0.3, 0.27],
					[0.55, 0.5]
				],
				paint: 'warhead'
			},
			{
				lathe: [
					[0, 0],
					[0.06, 0.07]
				],
				paint: 'lamp'
			},
			{
				lathe: [
					[0.55, 0.5],
					[0.9, 0.5]
				],
				paint: 'steel'
			},
			...nozzle(0.9, 0.5),
			fin(
				[
					[0.52, 0.48],
					[0.94, 1.25],
					[1.06, 1.25],
					[0.96, 0.48]
				],
				[0, 120, 240]
			)
		]
	},
	cruise: {
		parts: [
			{
				lathe: [
					[0, 0],
					[0.015, 0.2],
					[0.05, 0.36],
					[0.11, 0.46],
					[0.22, 0.5]
				],
				paint: 'warhead'
			},
			{
				lathe: [
					[0.22, 0.5],
					[0.27, 0.5]
				],
				paint: 'pale'
			},
			{
				lathe: [
					[0.27, 0.5],
					[0.86, 0.5],
					[0.95, 0.4]
				],
				paint: 'steel'
			},
			...nozzle(0.95, 0.4),
			// The air scoop of its engine, on its back.
			{
				lathe: [
					[0, 0.2],
					[0.05, 0.26],
					[0.3, 0.26],
					[0.42, 0.1]
				],
				paint: 'dark',
				at: [0, -0.5, 0.42],
				axis: [0, -1, 0]
			},
			fin(
				[
					[0.4, 0.4],
					[0.62, 2.6],
					[0.72, 2.6],
					[0.62, 0.4]
				],
				[90, 270],
				'steel'
			),
			fin(
				[
					[0.84, 0.4],
					[0.95, 1.3],
					[1.02, 1.3],
					[0.99, 0.4]
				],
				[0, 115, 245]
			)
		]
	},
	sprint: {
		roll: 6,
		parts: [
			{
				lathe: [
					[0, 0],
					[0.12, 0.12],
					[0.36, 0.3],
					[0.6, 0.5]
				],
				paint: 'warhead'
			},
			{
				lathe: [
					[0.6, 0.5],
					[0.66, 0.5]
				],
				paint: 'pale'
			},
			{
				lathe: [
					[0.66, 0.5],
					[0.84, 0.5],
					[0.88, 0.62],
					[0.94, 0.62]
				],
				paint: 'steel'
			},
			{
				lathe: [
					[0.94, 0.62],
					[1, 0.5]
				],
				paint: 'dark'
			},
			{
				lathe: [
					[1, 0.42],
					[0.9, 0]
				],
				paint: 'motor'
			},
			{
				lathe: [
					[0.86, 0.66],
					[0.9, 0.66]
				],
				paint: 'lamp'
			},
			fin([
				[0.34, 0.3],
				[0.42, 0.7],
				[0.47, 0.7],
				[0.48, 0.38]
			]),
			fin([
				[0.74, 0.5],
				[0.9, 0.95],
				[1, 0.95],
				[0.98, 0.5]
			])
		]
	},
	warhead: {
		roll: 3.2,
		parts: [
			{
				lathe: [
					[0, 0],
					[0.015, 0.22],
					[0.05, 0.42],
					[0.1, 0.56],
					[0.18, 0.62],
					[0.26, 0.62],
					[0.3, 0.5]
				],
				paint: 'warhead'
			},
			{
				lathe: [
					[0.3, 0.5],
					[0.9, 0.5]
				],
				paint: 'steel'
			},
			{
				lathe: [
					[0.34, 0.53],
					[0.38, 0.53]
				],
				paint: 'black'
			},
			...nozzle(0.9, 0.5),
			fin([
				[0.76, 0.5],
				[0.8, 1.6],
				[1, 1.6],
				[0.98, 0.5]
			])
		]
	},
	torpedo: {
		roll: 0.7,
		parts: [
			{
				lathe: [
					[0, 0],
					[0.01, 0.16],
					[0.035, 0.3],
					[0.075, 0.41],
					[0.13, 0.48],
					[0.2, 0.5]
				],
				paint: 'warhead'
			},
			{
				lathe: [
					[0, 0],
					[0.012, 0.17]
				],
				paint: 'lamp'
			},
			{
				lathe: [
					[0.2, 0.53],
					[0.24, 0.53]
				],
				paint: 'black'
			},
			{
				lathe: [
					[0.24, 0.5],
					[0.5, 0.5]
				],
				paint: 'steel'
			},
			{
				lathe: [
					[0.5, 0.53],
					[0.54, 0.53]
				],
				paint: 'dark'
			},
			{
				lathe: [
					[0.54, 0.5],
					[0.74, 0.5],
					[0.9, 0.3]
				],
				paint: 'steel'
			},
			// The shroud around its drive, held off the tail by four fins.
			{
				lathe: [
					[0.8, 0.6],
					[0.84, 0.66],
					[1, 0.62]
				],
				paint: 'dark'
			},
			{
				lathe: [
					[0.9, 0.3],
					[1, 0.24]
				],
				paint: 'dark'
			},
			{
				lathe: [
					[1, 0.58],
					[0.9, 0.3]
				],
				paint: 'motor'
			},
			fin([
				[0.72, 0.48],
				[0.8, 0.66],
				[0.98, 0.64],
				[0.98, 0.26]
			]),
			fin(
				[
					[0.3, 0.5],
					[0.33, 0.58],
					[0.7, 0.58],
					[0.73, 0.5]
				],
				[0, 90, 180, 270],
				'steel'
			)
		]
	},
	mine: {
		centered: true,
		tumble: 0.35,
		roll: 0.22,
		parts: [
			{ lathe: ball(0.42, 10), paint: 'dark', sides: 16 },
			{
				lathe: [
					[-0.07, 0.44],
					[-0.05, 0.47],
					[0.05, 0.47],
					[0.07, 0.44]
				],
				paint: 'warhead',
				sides: 16
			},
			{
				lathe: [
					[-0.012, 0.485],
					[0.012, 0.485]
				],
				paint: 'lamp',
				sides: 16
			},
			...HORNS.flatMap(([axis, lit]) => horn(axis, lit))
		]
	},
	sputnik: {
		centered: true,
		roll: 0.5,
		parts: [
			{ lathe: ball(0.3, 10), paint: 'pale', sides: 16 },
			{
				lathe: [
					[-0.035, 0.31],
					[0.035, 0.31]
				],
				paint: 'warhead',
				sides: 16
			},
			{
				lathe: [
					[-0.335, 0],
					[-0.3, 0.07],
					[-0.27, 0.13]
				],
				paint: 'lamp'
			},
			...[45, 135, 225, 315].map((degrees): ShotLathe => {
				const turn = (degrees * Math.PI) / 180;
				return {
					lathe: [
						[0.24, 0.03],
						[1.25, 0.018]
					],
					paint: 'pale',
					at: [0, 0, 0],
					axis: [Math.cos(turn) * 0.56, -0.83, Math.sin(turn) * 0.56],
					sides: 5
				};
			})
		]
	},
	beacon: {
		centered: true,
		roll: 0.4,
		parts: [
			{
				lathe: [
					[-0.2, 0.08],
					[-0.16, 0.17],
					[0.2, 0.17],
					[0.26, 0.09]
				],
				paint: 'pale'
			},
			{
				lathe: [
					[-0.09, 0.185],
					[0.03, 0.185]
				],
				paint: 'warhead'
			},
			{
				lathe: [
					[-0.42, 0.02],
					[-0.2, 0.03]
				],
				paint: 'steel',
				sides: 6
			},
			{ lathe: ball(0.075, 6), at: [0, 0.46, 0], paint: 'lamp' },
			{
				lathe: [
					[0.26, 0.05],
					[0.44, 0.02]
				],
				paint: 'dark',
				sides: 6
			},
			fin(
				[
					[-0.08, 0.15],
					[-0.08, 0.56],
					[0.12, 0.56],
					[0.12, 0.15]
				],
				[0, 90, 180, 270],
				'steel'
			)
		]
	},
	drone: {
		centered: true,
		parts: [
			{
				lathe: [
					[-0.3, 0],
					[-0.26, 0.2],
					[-0.1, 0.3],
					[0.14, 0.3],
					[0.24, 0.2]
				],
				paint: 'pale'
			},
			{
				lathe: [
					[-0.06, 0.33],
					[0.04, 0.33]
				],
				paint: 'warhead'
			},
			...[-1, 1].flatMap((side): ShotLathe[] => [
				{
					lathe: [
						[0.25, 0.07],
						[0.6, 0.05]
					],
					paint: 'steel',
					at: [0, 0, 0],
					axis: [side * 0.8, -0.6, 0],
					sides: 6
				},
				{
					lathe: [
						[0.58, 0.1],
						[0.66, 0.1],
						[0.7, 0]
					],
					paint: 'lamp',
					at: [0, 0, 0],
					axis: [side * 0.8, -0.6, 0],
					sides: 6
				}
			]),
			...nozzle(0.24, 0.18)
		]
	},
	bomb: {
		centered: true,
		tumble: 1.1,
		roll: 0.6,
		parts: [
			{
				lathe: [
					[-0.5, 0],
					[-0.47, 0.2],
					[-0.4, 0.34],
					[-0.3, 0.4],
					[0.3, 0.4],
					[0.4, 0.34],
					[0.47, 0.2],
					[0.5, 0]
				],
				paint: 'steel'
			},
			{
				lathe: [
					[-0.27, 0.43],
					[-0.15, 0.43]
				],
				paint: 'warhead'
			},
			{
				lathe: [
					[0.15, 0.43],
					[0.27, 0.43]
				],
				paint: 'warhead'
			},
			{
				lathe: [
					[-0.03, 0.44],
					[0.03, 0.44]
				],
				paint: 'lamp'
			},
			fin(
				[
					[-0.34, 0.38],
					[-0.34, 0.5],
					[0.34, 0.5],
					[0.34, 0.38]
				],
				[0, 90, 180, 270]
			)
		]
	}
};
