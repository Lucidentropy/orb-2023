import { design } from './catalogKit';
import { barrel, hose, LIT, near, nearBoth } from './hullForms';
import type { Span } from './kitParts';
import { framesOf, platedHull, smoothed } from './platedHull';
import { fanBarrels, repelCoil } from './fighterGear';
import { block, MIRROR } from './shipParts';
import { beam, blend, solid, type More, type Paint, type Point } from './solidParts';

const RADIANS = Math.PI / 180;

/** The middle of the drive, which lies flat like a dish. */
const CORE_Y = -0.3;
/** The housing around the drive: how high it stands at each distance from the middle of the drive. */
const RIM: Span[] = [
	[0.243, 0.05],
	[0.268, 0.088],
	[0.352, 0.088],
	[0.394, 0.05]
];

/** A spot around the drive. Angles are in degrees, 0 to the right and 90 toward the bow. */
const around = (angle: number, r: number, z: number): Point => [
	Math.cos(angle * RADIANS) * r,
	CORE_Y + Math.sin(angle * RADIANS) * r,
	z
];

/** How high the housing stands at a distance from the middle of the drive. */
function rimHeight(r: number): number {
	const i = Math.max(
		1,
		RIM.findIndex(([at]) => at >= r)
	);
	const [[a, low], [b, high]] = [RIM[i - 1], RIM[i]];
	return blend(low, high, (r - a) / (b - a));
}

/** A length of the housing, `grow` larger or smaller all round. */
function housing(color: Paint, [from, to]: Span, grow = 0, more: More = {}) {
	const loop = (angle: number): Point[] => [
		...RIM.map(([r, z], i) => around(angle, r + (i > 1 ? grow : -grow), z + grow)),
		...[...RIM].reverse().map(([r, z], i) => around(angle, r + (i < 2 ? grow : -grow), -z - grow))
	];
	return solid(color, loop(from), loop(to), { ...MIRROR, ...more });
}

/** A flat plate between two angles and two distances from the middle, `z` giving its foot and top. */
function sector(
	color: Paint,
	[from, to]: Span,
	[r0, r1]: Span,
	[low, high]: Span,
	more: More = {}
) {
	const loop = (z: number) => [
		around(from, r0, z),
		around(from, r1, z),
		around(to, r1, z),
		around(to, r0, z)
	];
	return solid(color, loop(low), loop(high), { ...MIRROR, ...more });
}

/** The same lying on the housing, above and below. */
const rimPlate = (color: Paint, [from, to]: Span, [r0, r1]: Span, lift: number, more: More = {}) =>
	[1, -1].map((side) => {
		const loop = (h: number) =>
			(
				[
					[from, r0],
					[from, r1],
					[to, r1],
					[to, r0]
				] as Span[]
			).map(([angle, r]) => around(angle, r, side * (rimHeight(r) + h)));
		return solid(color, loop(-0.002), loop(lift), { ...MIRROR, ...more });
	});

/** The pilot's capsule, with y, half width, half height and middle height from the bow back. */
const CAPSULE = smoothed(
	framesOf([
		[0.7, 0.03, 0.022, -0.014],
		[0.66, 0.052, 0.038, -0.01],
		[0.56, 0.074, 0.06, -0.002],
		[0.4, 0.084, 0.074, 0],
		[0.14, 0.08, 0.072, 0],
		[-0.02, 0.066, 0.06, 0]
	]),
	0.08
);
/** Where the panes of the visor begin and end, from the bow back. */
const PANES: Span[] = [
	[0.592, 0.65],
	[0.522, 0.584],
	[0.446, 0.514],
	[0.38, 0.438]
];

/** The right horn: y, how far out its middle is, half its width and half its height. */
const HORN = smoothed(
	[
		[0.87, 0.118, 0.025, 0.027],
		[0.74, 0.18, 0.037, 0.04],
		[0.56, 0.252, 0.05, 0.054],
		[0.34, 0.313, 0.06, 0.068],
		[0.1, 0.342, 0.066, 0.08],
		[-0.12, 0.34, 0.064, 0.086],
		[-0.32, 0.322, 0.056, 0.082]
	].map(([y, x, w, h]) => [y, x - w, x + w, -h, h]),
	0.04
);
/** The lengths of armor along each horn, with dark joints between them. */
const ARMOR: Span[] = [
	[-0.262, -0.075],
	[-0.062, 0.15],
	[0.163, 0.36],
	[0.373, 0.55],
	[0.563, 0.7],
	[0.712, 0.8],
	[0.811, 0.868]
];
/** The housing's lengths: behind the horns, then ahead of them. */
const LENGTHS: Span[] = [
	[-87, -70],
	[-68, -50],
	[-48, -30],
	[-28, -10],
	[-8, 7],
	[44, 58],
	[60, 74]
];
/** The rays around the stern: where each points, and how far from the middle of the drive. */
const RAYS: Span[] = [
	[-13, 0.525],
	[-26.5, 0.6],
	[-40, 0.615],
	[-53.5, 0.58]
];

export const zenith = design(
	'zenith',
	'Zenith',
	'meridian',
	3,
	'Bells',
	'A drive laid flat like a sun, with two horns of guns and a seat bolted to the front of it. It gets to a fight before anyone else, then needs a wide turn to come back.',
	(k, e) => {
		const { parts, box, link, battery, finish } = k;
		const capsule = platedHull(CAPSULE, 0.5, false);
		const flank = platedHull(CAPSULE, 0.5);
		const horn = platedHull(HORN, 0.45);

		for (let i = 0; i < 18; i++) {
			const span: Span = [-90 + i * 10, -80 + i * 10];
			parts.push(
				sector('plating', span, [0.23, 0.25], [0, 0.06]),
				sector('trim', span, [0.236, 0.242], [0.05, 0.065], near),
				sector('plating', span, [0.168, 0.178], [0.02, 0.063], near),
				sector('trim', span, [0.171, 0.175], [0.06, 0.068], near),
				sector('hull', [span[0] + 0.4, span[1] - 0.4], [0.05, 0.08], [0.05, 0.066], near),
				sector('trim', [span[0] + 3.5, span[1] - 3.5], [0.061, 0.069], [0.06, 0.071], near)
			);
		}
		for (let i = 0; i < 9; i++) {
			const span: Span = [-90 + i * 20, -70 + i * 20];
			parts.push(
				sector('nozzles', span, [0, 0.25], [-0.03, 0.006]),
				sector('windows', span, [0.115, 0.234], [0.004, 0.012], LIT),
				sector('otherCrates', span, [0.08, 0.118], [0.004, 0.022], LIT),
				sector('plating', span, [0, 0.087], [0, 0.056]),
				sector('nozzles', span, [0, 0.05], [0.05, 0.064], near),
				sector('otherCrates', span, [0.034, 0.045], [0.06, 0.068], { ...LIT, ...near }),
				sector('trim', span, [0, 0.03], [0.06, 0.082], near),
				sector('nozzles', span, [0, 0.014], [0.08, 0.086], near)
			);
		}
		const blade = (
			a: number,
			[r0, r1]: Span,
			turn: number,
			wide: number,
			[low, high]: Span,
			more: More = {}
		) => {
			const [foot, tip] = [wide * 0.75, wide * 0.55];
			const loop = (z: number, lean: number) => [
				around(a + lean, r0, z),
				around(a + lean + foot, r0, z),
				around(a + lean + turn + tip, r1, z),
				around(a + lean + turn, r1, z)
			];
			return solid('plating', loop(low, 0), loop(high, 3), more);
		};
		for (let i = 0; i < 24; i++)
			parts.push(
				blade(i * 15, [0.084, 0.17], 18, 5.5, [0.016, 0.046], i % 2 ? near : {}),
				blade(i * 15 + 22, [0.176, 0.234], 11, 5, [0.014, 0.044], i % 2 ? near : {})
			);
		for (const a of [-66, -22, 22, 66]) {
			const claw = (color: Paint, w: number, [r0, r1]: Span, lift: number, more: More = {}) => {
				const loop = (h: number) => [
					around(a - w * 0.6, r0, 0.066 + h),
					around(a + w * 0.6, r0, 0.066 + h),
					around(a + w, r1, 0.088 + h),
					around(a - w, r1, 0.088 + h)
				];
				return solid(color, loop(-0.03), loop(lift), { ...MIRROR, ...more });
			};
			parts.push(
				claw('hull', 3.4, [0.186, 0.29], 0.012),
				claw('plating', 1.4, [0.2, 0.28], 0.016, near),
				claw('crates', 3.6, [0.196, 0.203], 0.014, near)
			);
		}
		for (let i = 0; i < 9; i++) {
			const [from, to] = [-90 + i * 20, -70 + i * 20];
			parts.push(
				sector('hull', [from + 0.8, to - 0.8], [0.14, 0.236], [-0.052, -0.02], near),
				sector('plating', [from + 5, to - 5], [0.16, 0.216], [-0.057, -0.05], near),
				sector('plating', [from + 0.8, to - 0.8], [0.07, 0.132], [-0.062, -0.02], near),
				sector('nozzles', [from, to], [0, 0.066], [-0.066, -0.02], near),
				sector('windows', [from, to], [0.03, 0.05], [-0.069, -0.06], { ...LIT, ...near }),
				sector('trim', [from, to], [0, 0.024], [-0.075, -0.06], near)
			);
		}

		for (let i = 0; i < 9; i++) parts.push(housing('nozzles', [-90 + i * 20, -70 + i * 20], -0.01));
		LENGTHS.forEach(([from, to], n) => {
			const mid = (from + to) / 2;
			parts.push(
				housing('hull', [from, to]),
				...rimPlate('plating', [from + 0.6, to - 0.6], [0.36, 0.388], 0.003, near),
				...rimPlate('hull', [from + 2.6, mid - 0.4], [0.276, 0.345], 0.005, near),
				...rimPlate('hull', [mid + 0.4, to - 2.6], [0.276, 0.345], 0.005, near)
			);
			if (n % 2)
				parts.push(
					...rimPlate('plating', [from + 3.6, to - 3.6], [0.286, 0.335], 0.0075),
					...Array.from({ length: 6 }, (_, i) =>
						rimPlate(
							'nozzles',
							[blend(from + 4.4, to - 4.4, i / 6), blend(from + 4.4, to - 4.4, (i + 0.55) / 6)],
							[0.291, 0.33],
							0.0095,
							near
						)
					).flat()
				);
			else
				parts.push(
					...rimPlate('faction', [from + 3.6, to - 3.6], [0.318, 0.335], 0.0065),
					...rimPlate('plating', [mid - 2.6, mid + 2.6], [0.284, 0.308], 0.0085, near),
					...rimPlate('trim', [mid - 1.4, mid + 1.4], [0.29, 0.302], 0.0105, near)
				);
			for (const a of [from + 1.6, to - 1.6])
				for (const r of [0.28, 0.34])
					parts.push(...rimPlate('trim', [a - 0.5, a + 0.5], [r - 0.003, r + 0.003], 0.006, near));
			for (let i = 0; i < 4; i++) {
				const [a, b] = [i + 0.2, i + 0.8].map((at) => blend(from + 2, to - 2, at / 4));
				parts.push(sector('nozzles', [a, b], [0.385, 0.397], [-0.03, 0.03], near));
			}
		});

		for (const [from, to] of [
			[9, 19],
			[20.5, 30.5],
			[32, 42]
		])
			parts.push(
				...rimPlate('plating', [from, to], [0.252, 0.312], 0.003),
				...rimPlate('hull', [from + 1.5, to - 1.5], [0.27, 0.286], 0.005, near),
				...rimPlate('trim', [from + 4, to - 4], [0.275, 0.281], 0.007, near)
			);

		for (const [a, long] of RAYS) {
			const ray = (color: Paint, wide: number, [r0, r1]: Span, high: number, more: More = {}) => {
				const loop = (side: number) => [
					around(a + wide, r0, side * high),
					around(a - 1.5, r1, side * high * 0.35),
					around(a - 2.3, r1, side * high * 0.35),
					around(a - wide, r0, side * high)
				];
				return solid(color, loop(-1), loop(1), { ...MIRROR, ...more });
			};
			parts.push(
				ray('hull', 5.8, [0.38, long], 0.032),
				ray('plating', 3.6, [0.385, long - 0.035], 0.037),
				ray('windows', 1, [0.39, long - 0.075], 0.0405, LIT),
				sector('trim', [a - 6, a + 6], [0.385, 0.402], [-0.042, 0.042])
			);
			for (let i = 0; i < 6; i++) {
				const r = 0.41 + i * 0.022;
				const share = (r - 0.38) / (long - 0.38);
				const [wide, high] = [blend(5, 0.6, share), blend(0.04, 0.017, share)];
				parts.push(
					sector(
						'nozzles',
						[a - wide - share, a + wide - share],
						[r, r + 0.006],
						[-high, high],
						near
					)
				);
			}
		}

		parts.push(
			horn.band('nozzles', [-0.318, -0.255], -0.002, near),
			...ARMOR.slice(1).map(([aft], n) =>
				horn.band('nozzles', [ARMOR[n][1] - 0.004, aft + 0.004], -0.002, near)
			)
		);
		ARMOR.forEach(([aft, fore], n) => {
			const count = Math.max(1, Math.round((fore - aft) / 0.1));
			for (let i = 0; i < count; i++)
				parts.push(
					horn.band('hull', [blend(aft, fore, i / count), blend(aft, fore, (i + 1) / count)], 0.006)
				);
			const [a, b] = [aft + 0.008, fore - 0.008];
			if (n < 5)
				parts.push(
					...[0, 6].flatMap((face) => [
						horn.plate('plating', [a, b], face, [0.36, 0.64], 0.009, face ? near : {}),
						horn.plate('hull', [a, b], face, [0.05, 0.3], 0.0085, near),
						horn.plate('hull', [a, b], face, [0.7, 0.95], 0.0085, near)
					]),
					horn.plate('plating', [a, b], 3, [0.3, 0.7], 0.0085, near),
					horn.plate('plating', [a, b], 9, [0.12, 0.88], 0.0075, near)
				);
			for (const y of [aft + 0.006, fore - 0.006])
				for (const face of [1, 2])
					parts.push(horn.plate('trim', [y - 0.003, y + 0.003], face, [0.35, 0.65], 0.009, near));
		});
		for (const [from, to, count] of [
			[-0.04, 0.13, 9],
			[0.18, 0.345, 9],
			[0.39, 0.535, 8],
			[0.58, 0.685, 6]
		])
			for (let i = 0; i < count; i++) {
				const y = blend(from, to, i / count);
				const step = (to - from) / count;
				parts.push(
					horn.plate('nozzles', [y, y + step * 0.6], 0, [0.4, 0.6], 0.011, near),
					horn.plate('windows', [y, y + step * 0.72], 9, [0.34, 0.66], 0.0095, { ...LIT, ...near })
				);
			}
		parts.push(
			horn.plate('nozzles', [-0.235, -0.1], 3, [0.18, 0.82], 0.0095, near),
			...Array.from({ length: 8 }, (_, i) => {
				const y = -0.23 + i * 0.0165;
				return horn.plate('plating', [y, y + 0.009], 3, [0.14, 0.86], 0.014, near);
			}),
			...[0, 1, 2, 3].map((face) => horn.plate('faction', [0.255, 0.33], face, [0, 1], 0.0095)),
			...[0, 1, 2, 3].map((face) =>
				horn.plate('crates', [0.235, 0.246], face, [0, 1], 0.0095, near)
			),
			horn.band('crates', [0.752, 0.762], 0.0085)
		);
		for (const y of [0.44, 0.49])
			parts.push(
				horn.plate('nozzles', [y - 0.016, y + 0.016], 3, [0.32, 0.68], 0.0105, near),
				horn.plate('trim', [y - 0.01, y + 0.01], 3, [0.4, 0.6], 0.012, near)
			);
		parts.push(...barrel([0.112, 0.845, 0], 0.13, 0.036));

		parts.push(
			...capsule.body('hull'),
			...flank.tiles(73, [0.02, 0.34], { 1: 1, 2: 1, 3: 2, 4: 1, 5: 1 }, 'hull', 0.05),
			...capsule.tiles(79, [0.02, 0.62], { 6: 3 }, 'hull', 0.05)
		);
		const visor = (face: number): Span => [face ? 0 : 0.5, face === 3 ? 0.62 : 1];
		for (const face of [0, 1, 2, 3]) {
			const [l, r] = visor(face);
			parts.push(flank.plate('plating', [0.368, 0.662], face, [l, r], 0.004));
			for (const [aft, fore] of PANES)
				parts.push(
					flank.plate(
						'nozzles',
						[aft, fore],
						face,
						[l + (face ? 0.05 : 0.035), r - 0.05],
						0.0055,
						near
					),
					flank.plate(
						'glass',
						[aft + 0.004, fore - 0.004],
						face,
						[l + (face ? 0.08 : 0.05), r - 0.08],
						0.007,
						{ gloss: 1 }
					)
				);
		}
		parts.push(
			...[0, 1, 2, 3].map((face) => flank.plate('hull', [0.342, 0.374], face, visor(face), 0.012)),
			flank.plate('trim', [0.368, 0.656], 3, [0.62, 0.68], 0.0075),
			flank.plate('windows', [0.4, 0.63], 3, [0.73, 0.79], 0.004, LIT),
			capsule.band('plating', [0.662, 0.67], 0.004, near)
		);
		parts.push(
			...[0, 1, 2, 3].map((face) =>
				flank.plate('faction', [0.262, 0.318], face, [face ? 0 : 0.5, 1], 0.0065)
			),
			...[0, 1, 2, 3].map((face) =>
				flank.plate('crates', [0.244, 0.253], face, [face ? 0 : 0.5, 1], 0.0065)
			),
			capsule.plate('plating', [0.1, 0.225], 0, [0.12, 0.88], 0.006),
			capsule.plate('hull', [0.11, 0.215], 0, [0.2, 0.8], 0.01),
			capsule.plate('trim', [0.122, 0.13], 0, [0.36, 0.64], 0.013, near),
			capsule.plate('nozzles', [0.145, 0.2], 0, [0.34, 0.66], 0.0115, near),
			flank.plate('nozzles', [0.05, 0.2], 3, [0.24, 0.76], 0.0055, near),
			...Array.from({ length: 9 }, (_, i) => {
				const y = 0.056 + i * 0.016;
				return flank.plate('plating', [y, y + 0.009], 3, [0.24, 0.76], 0.009, near);
			}),
			capsule.band('plating', [-0.02, 0.012], 0.008, near),
			capsule.band('trim', [0.022, 0.028], 0.0055, near)
		);
		box('plating', 0.05, 0.52, -0.066, 0.034, 0.14, 0.03, 0.008);
		box('trim', 0.05, 0.575, -0.066, 0.038, 0.012, 0.034, 0.008);
		for (let i = 0; i < 4; i++)
			box('nozzles', 0.05, 0.47 + i * 0.02, -0.066, 0.036, 0.008, 0.032, 0.008, true);

		const arm = (y: number, wide: number): Point[] => [
			[0.06, y + wide, 0.024],
			[0.06, y - wide, 0.024],
			[0.06, y - wide, -0.024],
			[0.06, y + wide, -0.024]
		];
		const reach = (y: number, wide: number): Point[] =>
			arm(y, wide).map(([, at, z]): Point => [0.3, at, z * 1.2]);
		parts.push(
			solid('plating', arm(0.1, 0.034), reach(0.12, 0.05), MIRROR),
			beam('trim', [0.07, 0.14, 0], [0.3, 0.176, 0], 0.01, 0.01, MIRROR),
			hose(
				'nozzles',
				[
					[0.07, 0.085, 0.03],
					[0.14, 0.09, 0.044],
					[0.22, 0.1, 0.046],
					[0.29, 0.1, 0.05]
				],
				0.008,
				MIRROR
			),
			hose(
				'crates',
				[
					[0.07, 0.108, 0.03],
					[0.15, 0.115, 0.042],
					[0.22, 0.125, 0.044],
					[0.29, 0.13, 0.05]
				],
				0.005,
				nearBoth
			)
		);
		for (const x of [0.12, 0.18, 0.24]) box('hull', x, 0.112, 0, 0.012, 0.1, 0.064, 0.006);
		link([0, -0.03, 0.05], [0, 0.06, 0.055], 0.02, 'plating');

		const cowl = platedHull(
			framesOf([
				[-0.6, 0.15, 0.076],
				[-0.7, 0.142, 0.09],
				[-0.8, 0.118, 0.092],
				[-0.85, 0.104, 0.088]
			]),
			0.6,
			false
		);
		parts.push(
			...cowl.body('hull'),
			cowl.band('plating', [-0.852, -0.825], 0.008, near),
			cowl.band('trim', [-0.818, -0.812], 0.004, near),
			cowl.band('faction', [-0.8, -0.785], 0.003),
			...[0, 6].flatMap((face) => [
				cowl.plate('nozzles', [-0.775, -0.69], face, [0.1, 0.9], 0.004),
				...Array.from({ length: 7 }, (_, i) => {
					const y = -0.772 + i * 0.012;
					return cowl.plate('plating', [y, y + 0.007], face, [0.06, 0.94], 0.008, near);
				})
			]),
			...[1, 2, 3, 4, 5, 7, 8, 9, 10, 11].map((face) =>
				cowl.plate('plating', [-0.77, -0.7], face, [0.12, 0.88], 0.004, near)
			),
			block('plating', [0.19, -0.655, 0], [0.105, 0.09, 0.105], { ...MIRROR, round: true }),
			block('trim', [0.19, -0.688, 0], [0.112, 0.01, 0.112], { ...MIRROR, round: true }),
			hose(
				'trim',
				[
					[0.13, -0.6, 0.075],
					[0.125, -0.68, 0.082],
					[0.09, -0.76, 0.088],
					[0.08, -0.82, 0.092]
				],
				0.01,
				nearBoth
			)
		);

		parts.push(
			...fanBarrels([0.124, 0.79, 0], 0.17, 0.0125, 0.3, 'otherCrates'),
			horn.band('plating', [0.72, 0.795], 0.011),
			horn.band('trim', [0.79, 0.798], 0.013, near),
			...repelCoil([0.318, 0.02, 0.094], 0.056),
			...repelCoil([0, 0.13, 0.082], 0.036)
		);
		battery(0.112, 0.985, 0, 0.014);
		return finish(
			e,
			[
				[0, -0.87, 0, 0.1],
				[0.19, -0.7, 0, 0.042]
			],
			[],
			[0.413, -0.02, 0]
		);
	}
);

zenith.model.colors = {
	...zenith.model.colors,
	windows: [1, 0.07, 0.17],
	otherCrates: [1, 0.36, 0.07],
	crates: [0.78, 0.3, 0.03]
};
