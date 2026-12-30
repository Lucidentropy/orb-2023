import { design } from './catalogKit';
import { blade, drum, form, LIT, near, nearBoth, steps } from './hullForms';
import { PASSENGER_PAINT, ringedPod } from './passengerLook';
import { mast, MIRROR } from './shipParts';
import { beam } from './solidParts';
import { flightDeck } from './sund';

type Span = [number, number];

const ROOF = 0.176;
const BOX = 0.46;
/** A long, narrow cabin like a bus, with a short sloping nose. */
const CABIN = [
	[0.99, 0.05, 0.008, -0.03, -0.07, 0.62],
	[0.962, 0.098, 0.04, -0.028, -0.104, 0.56],
	[0.91, 0.138, 0.078, -0.022, -0.13, 0.52],
	[0.8, 0.182, 0.138, -0.008, -0.158, 0.48],
	[0.66, 0.207, 0.17, 0, -0.17, BOX],
	[0.56, 0.21, ROOF, 0, -0.17, BOX],
	[-0.5, 0.21, ROOF, 0, -0.17, BOX],
	[-0.64, 0.198, 0.164, 0, -0.158, 0.48],
	[-0.77, 0.168, 0.138, 0, -0.132, 0.54],
	[-0.85, 0.136, 0.112, 0, -0.108, 0.6]
];
const POD_X = 0.38;

const rise = (z: number) =>
	(Math.sign(z) * Math.asin((Math.abs(z) / (z < 0 ? 0.17 : ROOF)) ** (1 / BOX)) * 180) / Math.PI;
const heights = (low: number, high: number): Span => [rise(low), rise(high)];

export const jitney = design(
	'jitney',
	'Jitney',
	'vey',
	2,
	'Drums',
	'A shuttle stretched to seat thirty, or twelve and their luggage. It runs between a port and whatever is parked in orbit above it.',
	(k, e, length) => {
		const { parts, battery, station, finish } = k;
		const cabin = form(CABIN);
		const side = (
			color: Parameters<typeof cabin.plate>[0],
			ys: Span,
			angles: Span,
			lift: number,
			more: object = {}
		) => parts.push(cabin.plate(color, ys, angles, lift, { ...MIRROR, ...more }));
		parts.push(...cabin.body('hull', { back: 0.8, depth: 0.03 }));

		parts.push(
			...flightDeck(cabin, 0.9, length),
			cabin.plate('plating', [0.915, 0.968], [-34, 12], 0.004, MIRROR),
			cabin.patch('windows', [0.922, 0.961], [-7, 6], 0.0065, { ...MIRROR, ...LIT }),
			cabin.patch('windows', [0.922, 0.961], [-17, -10], 0.0065, { ...MIRROR, ...LIT }),
			cabin.patch('glass', [0.922, 0.961], [-29, -18], 0.0065, { ...MIRROR, gloss: 1 }),
			cabin.plate('hull', [0.85, 0.9], [-30, 10], 0.004, nearBoth),
			cabin.plate('trim', [0.965, 0.978], [-64, 244], 0.005),
			cabin.seam(0.905, [-230, 50], near),
			cabin.line(16, [0.69, 0.9], MIRROR),
			cabin.line(-32, [0.69, 0.9], MIRROR),
			cabin.seam(0.8, [-32, 16], MIRROR),
			cabin.plate('plating', [0.825, 0.88], [18, 30], 0.003, MIRROR),
			cabin.patch('windows', [0.832, 0.873], [20.5, 27.5], 0.0045, { ...MIRROR, ...LIT }),
			mast([0.1, 0.76, 0.12], 0.07, MIRROR),
			mast([0.085, 0.735, 0.125], 0.04, nearBoth)
		);

		const crown = cabin.on(0.72, 90)[2] + 3.7 / length;
		for (const [y, l] of [
			[0.775, 0.036],
			[0.722, 0.044]
		]) {
			k.box('hull', 0, y, crown, 0.07, l, 0.012, 0.004);
			k.box('nozzles', 0, y, crown + 0.006, 0.054, l - 0.012, 0.003, 0, true);
			k.box('trim', 0, y, crown + 0.008, 0.026, 0.006, 0.006, 0, true);
		}
		k.box('trim', 0.052, 0.75, crown - 0.002, 0.006, 0.09, 0.006, 0, true);

		const WINDOWS: [number, Span][] = [
			[5, [0.23, 0.6]],
			[8, [-0.49, 0.07]]
		];
		const [low, high] = heights(0.006, 0.076);
		for (const [count, [from, to]] of WINDOWS) {
			const pitch = (to - from) / count;
			side('trim', [from - 0.006, to + 0.006], heights(-0.006, 0.09), 0.004);
			parts.push(cabin.patch('nozzles', [from, to], [low, high], 0.0055, MIRROR));
			for (let i = 0; i < count; i++) {
				const y = from + pitch * (i + 0.5);
				parts.push(
					cabin.patch(
						'windows',
						[y - pitch * 0.35, y + pitch * 0.35],
						heights(0.018, 0.066),
						0.007,
						{
							...MIRROR,
							...LIT
						}
					),
					cabin.plate('trim', [y + pitch * 0.46, y + pitch * 0.54], [low, high], 0.0085, nearBoth),
					cabin.patch(
						'crates',
						[y - pitch * 0.35, y + pitch * 0.35],
						heights(0.055, 0.066),
						0.0082,
						nearBoth
					)
				);
			}
		}
		const eaves: Span = [47, 63];
		parts.push(
			cabin.plate('trim', [-0.49, 0.6], [eaves[0] - 3, eaves[1] + 3], 0.004, MIRROR),
			cabin.patch('nozzles', [-0.48, 0.59], eaves, 0.0055, MIRROR),
			...steps(11)
				.slice(1)
				.flatMap((at) => {
					const y = -0.48 + 1.07 * (at - 0.5 / 11);
					return [
						cabin.patch('windows', [y - 0.034, y + 0.034], [eaves[0] + 2, eaves[1] - 2], 0.007, {
							...MIRROR,
							...LIT
						}),
						cabin.plate('trim', [y + 0.045, y + 0.052], eaves, 0.008, nearBoth)
					];
				})
		);

		side('plating', [0.085, 0.215], heights(-0.135, 0.104), 0.004);
		side('hull', [0.092, 0.148], heights(-0.128, 0.098), 0.008);
		side('hull', [0.152, 0.208], heights(-0.128, 0.098), 0.008);
		for (const y of [0.12, 0.18])
			parts.push(
				cabin.patch('windows', [y - 0.015, y + 0.015], heights(0.012, 0.07), 0.0095, {
					...MIRROR,
					...LIT
				})
			);
		side('trim', [0.078, 0.222], heights(-0.151, -0.142), 0.03);
		side('nozzles', [0.084, 0.216], heights(-0.149, -0.144), 0.032, near);
		side('windows', [0.12, 0.18], heights(0.108, 0.114), 0.008, { ...LIT, ...near });
		for (const y of [0.142, 0.158]) side('trim', [y - 0.002, y + 0.002], [-6, 3], 0.012, near);

		const stripe = heights(-0.044, -0.026);
		const pinstripe = heights(-0.056, -0.05);
		for (const ys of [
			[-0.5, 0.08],
			[0.22, 0.64]
		] as Span[])
			parts.push(
				cabin.patch('crates', ys, stripe, 0.004, MIRROR),
				cabin.patch('crates', ys, pinstripe, 0.004, nearBoth)
			);
		parts.push(
			cabin.hoop('crates', [0.64, 0.665], 0.005),
			cabin.hoop('crates', [0.675, 0.681], 0.004, near),
			cabin.hoop('trim', [0.625, 0.633], 0.004, near),
			cabin.hoop('plating', [-0.535, -0.51], 0.006),
			...[0.4, -0.14, -0.32].map((y) => cabin.seam(y, [66, 114])),
			cabin.hoop('hull', [-0.85, -0.825], 0.006),
			cabin.hoop('faction', [-0.805, -0.79], 0.005)
		);

		for (const y of [-0.46, -0.28, -0.1, 0.25, 0.43]) {
			side('plating', [y, y + 0.15], heights(-0.148, -0.074), 0.003);
			side('hull', [y + 0.006, y + 0.144], heights(-0.143, -0.079), 0.007);
			side('nozzles', [y + 0.055, y + 0.095], heights(-0.098, -0.088), 0.0085, near);
			side('trim', [y + 0.06, y + 0.09], heights(-0.095, -0.091), 0.012, near);
			for (const hinge of [0.022, 0.118])
				side('trim', [y + hinge, y + hinge + 0.01], heights(-0.15, -0.138), 0.01, near);
		}
		for (const [ys, angles] of [
			[
				[0.72, 0.79],
				[-24, 6]
			],
			[
				[0.7, 0.77],
				[-62, -34]
			],
			[
				[0.805, 0.87],
				[-40, 0]
			]
		] as [Span, Span][])
			side('hull', ys, angles, 0.004, near);
		parts.push(
			cabin.patch('crates', [0.735, 0.752], [12, 17], 0.004, nearBoth),
			cabin.plate('trim', [0.728, 0.784], [20, 23], 0.012, nearBoth)
		);

		parts.push(
			cabin.plate('plating', [-0.49, 0.26], [72, 108], 0.008),
			cabin.plate('hull', [-0.482, -0.2], [74, 106], 0.013),
			cabin.plate('trim', [-0.185, 0.25], [73.5, 106.5], 0.016),
			cabin.patch('nozzles', [-0.177, 0.242], [76, 104], 0.0175),
			...Array.from({ length: 8 }, (_, i) => {
				const y = -0.174 + i * 0.052;
				return [
					cabin.patch('windows', [y + 0.004, y + 0.045], [77.5, 102.5], 0.019, LIT),
					cabin.plate('trim', [y + 0.047, y + 0.052], [76, 104], 0.023, near)
				];
			}).flat()
		);
		for (const y of [-0.27, -0.4]) {
			const angle = (at: number) => 90 - at;
			parts.push(
				cabin.plate('plating', [y - 0.055, y + 0.055], [angle(13), angle(-13)], 0.028),
				...cabin.louvre(4, [y - 0.05, y + 0.05], [angle(-14.5), angle(-20)], near)
			);
			for (const r of [0.044, 0.037, 0.012])
				k.panel(
					r === 0.037 ? 'nozzles' : 'trim',
					steps(8).map((at): Span => [r * Math.sin(at * Math.PI), y + r * Math.cos(at * Math.PI)]),
					ROOF + 0.02,
					ROOF + (r === 0.037 ? 0.034 : r > 0.02 ? 0.032 : 0.04)
				);
			for (let i = 0; i < 6; i++) {
				const turn = (i / 6) * Math.PI * 2;
				parts.push(
					beam(
						'plating',
						[0, y, ROOF + 0.035],
						[Math.cos(turn) * 0.036, y + Math.sin(turn) * 0.036, ROOF + 0.035],
						0.006,
						0.003,
						near,
						0.3
					)
				);
			}
		}
		parts.push(
			...[-1, 1].map((way) =>
				cabin.plate('trim', [-0.49, 0.6], [90 + way * 23.4, 90 + way * 24.4], 0.012, near)
			),
			...cabin.works(57, 9, [0.44, 0.6], [74, 106], 0.012),
			cabin.plate('trim', [0.45, 0.515], [80, 100], 0.007),
			cabin.plate('hull', [0.458, 0.507], [82, 98], 0.011, near),
			cabin.plate('crates', [0.478, 0.487], [86, 94], 0.014, near),
			...cabin.louvre(5, [-0.62, -0.55], [64, 116]),
			...cabin.louvre(5, [-0.64, -0.55], [-14, 34], MIRROR),
			cabin.line(45, [-0.78, -0.55], MIRROR),
			cabin.plate('hull', [-0.75, -0.67], [68, 112], 0.005),
			...cabin.works(58, 8, [-0.74, -0.68], [72, 108], 0.012),
			cabin.plate('plating', [-0.62, 0.74], [246, 294], 0.006),
			...cabin.louvre(8, [-0.4, -0.12], [254, 286]),
			...cabin.louvre(5, [0.24, 0.42], [254, 286])
		);

		const pylon = blade({
			front: [
				[0.15, -0.28, 0],
				[0.25, -0.345, 0],
				[POD_X, -0.43, 0]
			],
			back: [
				[0.15, -0.68, 0],
				[0.25, -0.71, 0],
				[POD_X, -0.75, 0]
			],
			thick: [0.03, 0.022]
		});
		const band = (from: number, to: number, color: 'crates' | 'faction', lift = 0.002) =>
			pylon.swath(
				color,
				[0.1, 0.95],
				() => from,
				() => to,
				lift
			);
		parts.push(
			pylon.body('hull'),
			...band(0.16, 0.38, 'crates'),
			...band(0.44, 0.49, 'crates'),
			pylon.plate('plating', [0.24, 0.72], [0.62, 0.82], 0.004),
			...[0.66, 0.7, 0.74, 0.78].map((at) =>
				pylon.patch('nozzles', [0.27, 0.69], [at - 0.012, at + 0.012], 0.0055, 1, near)
			),
			pylon.patch('nozzles', [0.1, 0.95], [0.875, 0.888], 0.002, 1, near)
		);

		const core = drum(
			[POD_X, 0],
			[
				[-0.3, 0.005],
				[-0.33, 0.026],
				[-0.37, 0.036],
				[-0.42, 0.038]
			]
		);
		parts.push(
			...ringedPod([POD_X, 0], [-0.86, -0.34], 0.082),
			...core.body('trim'),
			core.hoop('crates', [-0.345, -0.335], 0.002, near),
			...[0, 90, 180, 270].map((angle) => {
				const [c, s] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
				return beam(
					'plating',
					[POD_X + c * 0.03, -0.37, s * 0.03],
					[POD_X + c * 0.074, -0.37, s * 0.074],
					0.005,
					0.005,
					nearBoth
				);
			})
		);

		battery(0, 0.985, -0.06, 0.016);
		station(0, 0.36, ROOF + 0.029, 0.04);
		return finish(
			e,
			[
				[POD_X, -0.86, 0, 0.06],
				[0, -0.84, 0, 0.09]
			],
			[],
			[POD_X + 0.08, -0.6, 0]
		);
	}
);

jitney.model.colors = { ...jitney.model.colors, ...PASSENGER_PAINT };
