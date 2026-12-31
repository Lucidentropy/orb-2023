import type { ModelPart } from '$lib/types/orbitalVelocity';
import { capitalDrive } from './capitalParts';
import {
	barrel,
	blade,
	drum,
	form,
	hose,
	lamps,
	LIT,
	near,
	nearBoth,
	steps,
	type Form
} from './hullForms';
import { block, engineType, GLASS, mast, MIRROR, pair, type ShipDesign } from './shipParts';
import { blend, type Paint, type Point } from './solidParts';

type Span = [number, number];

/** The housing around each gun, as distances along the ship and radii. */
const GUN: [number, number][] = [
	[0.64, 0.02],
	[0.625, 0.03],
	[0.5, 0.033],
	[0.41, 0.031],
	[0.385, 0.018]
];
/** How far out the guns are. */
const GUN_X = 0.212;
/** Thin dark joints all the way around a hull. */
const joints = (on: Form, ys: number[]) =>
	ys.map((y) => on.hoop('nozzles', [y - 0.0032, y + 0.0032], 0.0016, near));

/** How far the wings angle down, in degrees. */
const DROOP = 16;

/** Where the cockpit's windows end at the back. */
const CAB_BACK = 0.678;
/**
 * A level cockpit around the front of a hull, as if a flat slab were pushed into its nose. The glass
 * follows the hull's curve, a little below a frame that stands out from it. Places in it have a
 * height and go from 1, at its right end, past 0 at the nose to -1 at its left end.
 */
function cockpit(on: Form): ModelPart[] {
	const top = (y: number) => on.on(y, 90)[2];
	const tipAt = (z: number) => {
		let [from, to] = [CAB_BACK, 0.98];
		for (let i = 0; i < 24; i++) {
			const middle = (from + to) / 2;
			if (top(middle) > z) from = middle;
			else to = middle;
		}
		return from;
	};
	const spot = (z: number, at: number, lift: number) => {
		const y = blend(tipAt(z), CAB_BACK, at * at);
		const angle = (Math.asin(Math.min(1, (z / top(y)) ** (1 / 0.96))) * 180) / Math.PI;
		return on.on(y, at < 0 ? 180 - angle : angle, lift);
	};
	const heights = ([low, high]: Span) =>
		steps(Math.ceil((high - low) * 200)).map((share) => blend(low, high, share));
	const places = ([right, left]: Span) =>
		steps(Math.max(2, Math.ceil((right - left) * 32))).map((share) => blend(right, left, share));
	const bar = (tall: Span, wide: Span): ModelPart[] => {
		const [proud, sunk] = [0.0055, -0.002];
		// Its faces are separate sheets, so its edges stay sharp.
		return [
			heights(tall).map((z) => places(wide).map((at) => spot(z, at, proud))),
			[sunk, proud].map((lift) => places(wide).map((at) => spot(tall[0], at, lift))),
			[proud, sunk].map((lift) => places(wide).map((at) => spot(tall[1], at, lift))),
			heights(tall).map((z) => [sunk, proud].map((lift) => spot(z, wide[0], lift))),
			heights(tall).map((z) => [proud, sunk].map((lift) => spot(z, wide[1], lift)))
		].map((skin) => ({ color: 'trim', skin }));
	};
	return [
		{
			color: 'windows',
			skin: heights([0.065, 0.087]).map((z) =>
				places([0.98, -0.98]).map((at) => spot(z, at, 0.002))
			),
			surface: 'gold',
			gloss: 0
		},
		...bar([0.061, 0.066], [1, -1]),
		...bar([0.086, 0.091], [1, -1]),
		...[0.982, 0.6, 0.2, -0.2, -0.6, -0.982].flatMap((at) =>
			bar([0.066, 0.086], [at + 0.018, at - 0.018])
		)
	];
}

/** How far out the round side of an engine is, and how much nearer its flat side is. */
const CAN = 0.083;
const CUT = 0.025;
/** An engine in a cylinder with an open intake. The side that faces the middle of the ship is flat. */
function intakeEngine([x, z]: Span, back: number, seed: number): ModelPart[] {
	const degrees = Math.PI / 180;
	const out = Math.atan2(z, x) / degrees;
	const spot = (y: number, angle: number, radius: number): Point => {
		const inward = -Math.cos((angle - out) * degrees);
		const reach = inward > 0 ? Math.min(radius, (radius - CUT) / inward) : radius;
		return [x + reach * Math.cos(angle * degrees), back + y, z + reach * Math.sin(angle * degrees)];
	};
	const corner = (radius: number) => Math.acos((radius - CUT) / radius) / degrees;
	/** A band around it through distances along it and radii. The flat side is a sheet of its own. */
	const band = (color: Paint, rows: Span[], more: Partial<ModelPart> = {}): ModelPart[] =>
		[24, 4].map((count, flat) => ({
			color,
			skin: rows.map(([y, radius]) =>
				steps(count).map((share) => {
					const half = flat ? corner(radius) : 180 - corner(radius);
					return spot(y, out + (flat ? 180 : 0) + blend(-half, half, share), radius);
				})
			),
			...MIRROR,
			...more
		})) as ModelPart[];
	const ring = (color: Paint, y: number, half: number, lift: number, more = {}) =>
		band(
			color,
			[
				[y + half, CAN - 0.002],
				[y + half * 0.6, CAN + lift],
				[y - half * 0.6, CAN + lift],
				[y - half, CAN - 0.002]
			],
			more
		);
	const can = drum(
		[x, z],
		[
			[back + 0.27, CAN],
			[back, CAN]
		]
	);
	/** The middle of the machinery on top, clear of the flat side. */
	const crown = Math.min(90, out + 94);
	return [
		...band('plating', [
			[0.27, CAN],
			[0.15, CAN],
			[0.03, CAN],
			[0, 0.077]
		]),
		...band('nozzles', [
			[0, 0.077],
			[0, 0.03]
		]),
		// A steel ring around the intake, then a dark duct with a fan at the end of it.
		...band(
			'otherCrates',
			[
				[0.302, 0.07],
				[0.309, 0.075],
				[0.309, 0.083],
				[0.302, 0.0885],
				[0.27, 0.0885],
				[0.264, 0.081]
			],
			{ gloss: 0.7 }
		),
		...band('nozzles', [
			[0.18, 0.027],
			[0.18, 0.066],
			[0.18, 0.066],
			[0.302, 0.07]
		]),
		...drum(
			[x, z],
			[
				[back + 0.235, 0.002],
				[back + 0.222, 0.011],
				[back + 0.18, 0.02]
			]
		).body('trim'),
		...steps(11).map(
			(share): ModelPart => ({
				color: 'trim',
				skin: [0.018, 0.064].map((radius, tip) =>
					[0, 20].map((turn): Point => {
						const angle = share * 330 + turn;
						const y = turn ? 0.184 : 0.194;
						return tip
							? spot(y, angle, radius)
							: [
									x + radius * Math.cos(angle * degrees),
									back + y,
									z + radius * Math.sin(angle * degrees)
								];
					})
				),
				...nearBoth
			})
		),
		...ring('trim', 0.024, 0.012, 0.005),
		...ring('trim', 0.112, 0.004, 0.003),
		...[0.075, 0.235].flatMap((y) => ring('nozzles', y, 0.0032, 0.0016, near)),
		...[crown - 68, crown + 32].map((angle) => can.line(angle, [back + 0.045, back + 0.255])),
		can.plate('trim', [back + 0.044, back + 0.1], [crown - 28, crown + 28], 0.004),
		can.patch('nozzles', [back + 0.05, back + 0.094], [crown - 24, crown + 24], 0.006),
		...can.works(seed, 14, [back + 0.055, back + 0.089], [crown - 18, crown + 18], 0.012),
		...can.louvre(5, [back + 0.145, back + 0.215], [crown - 22, crown + 22]),
		can.plate('hull', [back + 0.05, back + 0.095], [crown - 92, crown - 50], 0.003, near),
		can.patch('crates', [back + 0.126, back + 0.136], [crown - 6, crown + 6], 0.004, near)
	];
}

export const BLOCKADE_RUNNER: ShipDesign = {
	id: 'blockade-runner',
	name: 'Valkyr',
	maker: 'nightjar',
	tier: 4,
	description:
		'Near black, rated for cargo, and never where the patrol was told. Four engines for leaving early.\n\nYou notice a Valkyr by what’s missing. It has no company colors and no markings, and you can’t see in through the gold glass. Everyone in port knows what it’s for, and nobody asks.\n\nUnder the black it’s a light freighter that always flew like a racer, with twice the engines, a bigger hold and a gun on each side. Each one is built to order, and Ambrosia doesn’t keep a list of who has one. Even the gangs in the Gutter give it room. Some of them fly one, and the rest would rather not find out whose it is.',
	model: {
		colors: {
			hull: [0.05, 0.054, 0.061],
			plating: [0.04, 0.043, 0.049],
			trim: [0.095, 0.099, 0.106],
			nozzles: [0.018, 0.019, 0.022],
			otherCrates: [0.155, 0.163, 0.178],
			windows: [1, 0.72, 0.18]
		},
		details: {
			engine: engineType('Drums'),
			wings: { label: 'Wingspan', min: 0.8, max: 1.3, step: 0.05, start: 1 },
			belly: { label: 'Hull width', min: 0.7, max: 1.4, step: 0.05, start: 1 },
			barrels: { label: 'Barrel length', min: 0.5, max: 1.3, step: 0.05, start: 1 }
		},
		build: ({ engine, wings, belly, barrels }) => {
			const thick = 0.85 + 0.15 * belly;
			const tip = 0.56 * wings;
			// Ambrosia Tech turns its hulls on a lathe, so this is all smooth curves.
			const slice = ([y, r]: number[]) => [y, r * thick, r * 0.9, 0, -r * 0.9, 0.96];
			const hull = form(
				[
					[0.985, 0.006],
					[0.95, 0.034],
					[0.89, 0.062],
					[0.8, 0.09],
					[0.7, 0.114],
					[0.56, 0.136],
					[0.3, 0.152],
					[-0.1, 0.158],
					[-0.45, 0.153],
					[-0.65, 0.138],
					[-0.76, 0.11],
					[-0.81, 0.074]
				].map(slice)
			);
			const top = (y: number) => hull.on(y, 90)[2];
			const down = (x: number) => (0.1 - x) * Math.tan((DROOP * Math.PI) / 180);
			const low = down(tip) - 0.015;
			const main = capitalDrive(engine, [
				[0.187, -0.66, 0.14, 0.068],
				[tip + 0.008, -0.62, low, 0.068]
			]);
			// The wings stop just inside the flat sides of the engines.
			const end = tip - 0.049;
			const out = (share: number) => 0.1 + (end - 0.1) * share;
			const wing = blade({
				front: [
					[0.1, 0.3, -0.03],
					[out(0.25), 0, down(out(0.25)) - 0.028],
					[out(0.65), -0.24, down(out(0.65)) - 0.022],
					[end, -0.34, down(end) - 0.018]
				],
				back: [
					[0.1, -0.52, -0.03],
					[out(0.25), -0.52, down(out(0.25)) - 0.028],
					[out(0.65), -0.55, down(out(0.65)) - 0.022],
					[end, -0.58, down(end) - 0.018]
				],
				thick: [0.03, 0.017]
			});
			const brow = form([
				[0.762, 0.034, top(0.762) + 0.006, 0.03, 0, 0.6],
				[0.74, 0.046, top(0.74) + 0.01, 0.03, 0, 0.6],
				[0.65, 0.058, top(0.65) + 0.013, 0.03, 0, 0.6],
				[0.6, 0.06, top(0.6) + 0.013, 0.03, 0, 0.65],
				[0.56, 0.05, top(0.56) - 0.002, 0.03, 0, 0.7]
			]);
			const cap = form(
				[0.985, 0.97, 0.955, 0.942, 0.93].map((y) => {
					const [, wide, high, , low] = hull.at(y);
					return [y, wide + 0.002, high + 0.002, 0, low - 0.002];
				})
			);
			const gun = drum([GUN_X, -0.02], GUN);
			const spine = form([
				[0.1, 0.02, top(0.1) + 0.002, 0.05, 0, 0.8],
				[0.04, 0.04, top(0.04) + 0.018, 0.05, 0, 0.6],
				[-0.42, 0.042, top(-0.42) + 0.02, 0.05, 0, 0.6],
				[-0.56, 0.02, top(-0.56) + 0.004, 0.05, 0, 0.8]
			]);
			const holdDoor = (back: number, front: number): ModelPart[] => {
				const middle = (back + front) / 2;
				return [
					hull.plate('plating', [back, front], [-24, 14], 0.004, MIRROR),
					hull.plate('hull', [back + 0.009, front - 0.009], [-21, 11], 0.007, MIRROR),
					hull.patch('nozzles', [middle - 0.0025, middle + 0.0025], [-20, 10], 0.009, nearBoth),
					...[-0.022, 0.012].map((y) =>
						hull.plate('trim', [middle + y, middle + y + 0.01], [-9, -1], 0.012, nearBoth)
					),
					hull.patch('crates', [front - 0.03, front - 0.018], [2, 8], 0.009, nearBoth)
				];
			};
			return {
				parts: [
					...hull.body('hull', { back: 0.8, depth: 0.05 }),
					hull.hoop('trim', [-0.806, -0.79], 0.004),
					...cap.body('nozzles'),
					hull.hoop('trim', [0.92, 0.93], 0.003),
					...[-0.62, -0.42, 0.26, 0.5].map((y) => hull.hoop('trim', [y - 0.005, y + 0.005], 0.004)),
					...joints(hull, [0.666, 0.6, 0.4, 0.245, -0.1, -0.52, -0.7]),
					hull.line(-28, [-0.68, 0.86], MIRROR),
					hull.line(52, [0.27, 0.66], MIRROR),
					// A band of gold mirror glass around the nose.
					...cockpit(hull),
					// The brow over it.
					...brow.body('plating'),
					...joints(brow, [0.655, 0.71]),
					...brow.louvre(6, [0.592, 0.655], [62, 118]),
					// Sensors under the chin.
					hull.plate('plating', [0.6, 0.78], [246, 294], 0.012),
					hull.patch('glass', [0.7, 0.76], [256, 284], 0.016, GLASS),
					hull.line(270, [0.24, 0.58]),
					hull.plate('trim', [-0.5, 0.2], [247, 293], 0.004),
					hull.patch('nozzles', [-0.49, 0.19], [250, 290], 0.0055),
					...hull.louvre(8, [-0.02, 0.17], [255, 285]),
					...hull.louvre(8, [-0.47, -0.28], [255, 285]),
					...hull.works(111, 30, [-0.25, -0.05], [255, 285], 0.022),
					// A raised spine with radiators, a dorsal hatch and plumbing.
					...spine.body('trim'),
					...joints(spine, [0, -0.13, -0.26, -0.39]),
					...[-0.115, -0.245, -0.375].flatMap((y, i) => [
						spine.patch('nozzles', [y, y + 0.1], [64, 116], 0.002, near),
						...spine.works(113 + i, 9, [y + 0.018, y + 0.082], [74, 106], 0.013)
					]),
					// The after deck, between the upper engines.
					hull.plate('trim', [-0.755, -0.71], [62, 118], 0.004),
					hull.patch('nozzles', [-0.75, -0.715], [65, 115], 0.0055, near),
					...hull.works(117, 14, [-0.742, -0.722], [70, 110], 0.016),
					...hull.louvre(12, [-0.4, -0.12], [50, 66], MIRROR),
					hull.plate('plating', [0.29, 0.39], [68, 112], 0.006),
					hull.plate('trim', [0.312, 0.368], [80, 100], 0.012),
					hull.patch('nozzles', [0.322, 0.358], [83.5, 96.5], 0.014, near),
					// Open bays of machinery along both shoulders.
					hull.plate('trim', [-0.08, 0.235], [34, 62], 0.004, MIRROR),
					hull.patch('nozzles', [-0.07, 0.225], [36.5, 59.5], 0.0055, MIRROR),
					...hull.works(103, 34, [-0.05, 0.205], [40, 56], 0.022, MIRROR),
					...[0.028, 0.126].map((y) =>
						hull.plate('trim', [y - 0.005, y + 0.005], [35, 61], 0.013, nearBoth)
					),
					hose(
						'trim',
						[-0.56, -0.4, -0.1, 0.2, 0.3].map((y, i) => hull.on(y, 28, i % 4 ? 0.012 : 0.002)),
						0.007
					),
					hose(
						'plating',
						[-0.52, -0.36, -0.1, 0.12, 0.22].map((y, i) => hull.on(y, 23, i % 4 ? 0.012 : 0.002)),
						0.007
					),
					// Doors to the hold, flush enough to miss if you aren't looking.
					...holdDoor(-0.02, 0.2),
					...holdDoor(-0.34, -0.12),
					...steps(4).flatMap((share) => {
						const y = 0.305 + share * 0.15;
						return [
							hull.plate('trim', [y - 0.014, y + 0.014], [6, 19], 0.003, MIRROR),
							hull.patch('windows', [y - 0.0095, y + 0.0095], [8.5, 16.5], 0.0045, {
								...LIT,
								...MIRROR
							})
						];
					}),
					// Swept-back wings that angle down, with an engine on each tip.
					wing.body('plating'),
					...[1, -1].flatMap((side) => [
						wing.patch('nozzles', [0.12, 0.74], [0.78, 0.79], 0.002, side, near),
						wing.patch('nozzles', [0.44, 0.447], [0.05, 0.96], 0.002, side, near),
						wing.patch('nozzles', [0.447, 0.76], [0.42, 0.43], 0.002, side, near),
						wing.plate('trim', [0.24, 0.39], [0.36, 0.66], 0.002, side),
						wing.patch('nozzles', [0.255, 0.375], [0.38, 0.64], 0.004, side)
					]),
					...steps(5).map((share) =>
						wing.plate(
							'plating',
							[0.262, 0.368],
							[0.395 + share * 0.2, 0.42 + share * 0.2],
							0.007,
							1,
							near
						)
					),
					// Arched struts up to the pair of engines over the back.
					blade({
						front: [
							[0.09, -0.3, 0.09],
							[0.115, -0.38, 0.098],
							[0.14, -0.42, 0.106]
						],
						back: [
							[0.09, -0.62, 0.09],
							[0.115, -0.6, 0.098],
							[0.14, -0.6, 0.106]
						],
						thick: [0.024, 0.022]
					}).body('plating'),
					...intakeEngine([0.18, 0.135], -0.66, 107),
					...intakeEngine([tip, low], -0.62, 109),
					...main.nozzles,
					// Short guns on stub mounts, one on each side.
					...gun.body('plating'),
					...[0.6, 0.43].map((y) => gun.hoop('trim', [y - 0.006, y + 0.006], 0.003)),
					...joints(gun, [0.555, 0.475]),
					gun.plate('trim', [0.485, 0.545], [50, 130], 0.004, near),
					gun.patch('nozzles', [0.492, 0.538], [58, 122], 0.0055, near),
					block('plating', [0.17, 0.515, -0.02], [0.09, 0.15, 0.03], { ...MIRROR, bevel: 0.006 }),
					block('trim', [0.17, 0.515, -0.02], [0.07, 0.05, 0.04], { ...nearBoth, bevel: 0.004 }),
					...barrel([GUN_X, 0.61, -0.008], 0.17 * barrels, 0.03),
					...barrel([GUN_X, 0.6, -0.036], 0.11 * barrels, 0.018),
					// A cluster of whip aerials on the spine, for hearing patrols before they hear it.
					...[
						[0, -0.5, 0.2],
						[0.025, -0.46, 0.14],
						[0.02, -0.54, 0.11]
					].map(([x, y, height]) => mast([x, y, top(y) + 0.02], height, x ? MIRROR : {})),
					block('nozzles', [0, -0.5, top(-0.5) + 0.02], [0.07, 0.1, 0.012]),
					...lamps(tip + 0.08, -0.46, low, 0.6)
				],
				engines: main.engines,
				hardpoints: {
					guns: pair(GUN_X, 0.66, -0.008),
					turrets: [
						[0, 0.18, top(0.18)],
						[0, -0.3, top(-0.3) + 0.02],
						[0, -0.64, top(-0.64)]
					]
				}
			};
		}
	}
};
