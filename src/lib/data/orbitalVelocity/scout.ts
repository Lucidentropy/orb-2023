import type { BlockPart, ModelPart } from '$lib/types/orbitalVelocity';
import { barrel, form, hose } from './hullForms';
import { block, engineType, MIRROR, pair, plate, ROUND, type ShipDesign } from './shipParts';
import { beam, fine, fineBoth, solid, type Paint, type Point } from './solidParts';
import { yard } from './sund';

const CAB_Y = 0.63;
const CAB_Z = 0.05;
const CAB_R = 0.27;
/** The tub around the glass, which stands out from it a little. */
const TUB_R = CAB_R + 0.006;
const CAB_FLOOR = CAB_Z - 0.008;
/** A real meter on a ship that's 20 m long, which is 2 units. People in the cab are 1.8 of these. */
const METER = 0.1;
/** How far ahead of the cab's middle the pilot sits, and the height of the step under them. */
const PILOT_Y = 0.55;
const STEP = 0.24;
/** Half the width of the frame that everything is bolted to, and its rails above and below. */
const RAIL = 0.075;
const RAILS = [0.07, -0.08];
const FRONT = 0.42;
const REAR = -0.6;
const TANKS = [0.1, -0.31];

/** A ball as slices for `form`, a little longer than it's wide if `long` is more than 1. */
const ball = (y: number, z: number, r: number, long = 1) =>
	[0.995, 0.94, 0.8, 0.58, 0.3, 0, -0.3, -0.58, -0.8, -0.94, -0.995].map((share) => {
		const wide = r * Math.sqrt(1 - share ** 2);
		return [y + share * r * long, wide, z + wide, z, z - wide];
	});

/** The open frame from the cab to the engine: four rails with a zigzag of struts on every side. */
function frame(): ModelPart[] {
	const parts: ModelPart[] = [];
	const bays = 5;
	const at = (i: number) => FRONT + ((REAR - FRONT) * i) / bays;
	for (const z of RAILS)
		parts.push(beam('hull', [RAIL, FRONT, z], [RAIL, REAR, z], 0.016, 0.016, MIRROR));
	for (let i = 0; i <= bays; i++) {
		const y = at(i);
		parts.push(
			beam('trim', [RAIL, y, RAILS[0]], [RAIL, y, RAILS[1]], 0.011, 0.011, MIRROR),
			...RAILS.map((z) => beam('trim', [-RAIL, y, z], [RAIL, y, z], 0.011))
		);
		if (i === bays) continue;
		const [a, b] = i % 2 ? RAILS : RAILS.toReversed();
		parts.push(
			beam('trim', [RAIL, y, a], [RAIL, at(i + 1), b], 0.009, 0.009, MIRROR),
			beam(
				'trim',
				[i % 2 ? RAIL : -RAIL, y, RAILS[0]],
				[i % 2 ? -RAIL : RAIL, at(i + 1), RAILS[0]],
				0.009
			)
		);
	}
	return parts;
}

/** Where something is in the cab, in meters right of its middle, ahead of it and above the floor. */
const inCab = (x: number, y: number, z: number): Point => [
	x * METER,
	CAB_Y + y * METER,
	CAB_FLOOR + z * METER
];

/** The same, by how far it is from the pilot's seat and at how many degrees from dead ahead. */
const fromSeat = (away: number, degrees: number, z: number) => {
	const angle = (degrees * Math.PI) / 180;
	return inCab(Math.sin(angle) * away, PILOT_Y + Math.cos(angle) * away, z);
};

/** A box on the cab's floor or `z` above it, in meters. */
const item = (
	color: Paint,
	[x, y, z]: Point,
	[wide, long, high]: Point,
	more: Partial<BlockPart> = {}
) =>
	block(color, inCab(x, y, z + high / 2), [wide * METER, long * METER, high * METER], {
		closeUp: true,
		...more
	});

/** A flat round piece on the cab's floor, in meters. */
const disc = (color: Paint, y: number, r: number, [low, high]: [number, number], more = {}) =>
	plate(
		color,
		Array.from({ length: 32 }, (_, i): [number, number] => {
			const angle = (i / 32) * Math.PI * 2;
			return [Math.cos(angle) * r * METER, CAB_Y + (y + Math.sin(angle) * r) * METER];
		}),
		[CAB_FLOOR + low * METER, CAB_FLOOR + high * METER],
		more
	);

/** The pilot's seat, on a round step so they can see over the desk. */
function pilotSeat(): ModelPart[] {
	const foot = STEP;
	const y = PILOT_Y;
	return [
		disc('trim', y, 0.86, [0, foot - 0.04]),
		disc('plating', y, 0.82, [foot - 0.04, foot]),
		item('nozzles', [0, y, foot], [0.44, 0.44, 0.05], { ...ROUND, segments: 16 }),
		item('trim', [0, y, foot], [0.13, 0.13, 0.36], { bevel: 0.003 }),
		item('plating', [0, y, foot + 0.34], [0.54, 0.52, 0.07], { bevel: 0.003 }),
		item('crates', [0, y + 0.03, foot + 0.4], [0.5, 0.54, 0.12], { bevel: 0.005, closeUp: false }),
		item('plating', [0, y - 0.3, foot + 0.42], [0.42, 0.06, 0.72], { bevel: 0.002 }),
		item('crates', [0, y - 0.22, foot + 0.48], [0.5, 0.12, 0.66], { bevel: 0.005, closeUp: false }),
		item('otherCrates', [0, y - 0.21, foot + 1.16], [0.28, 0.1, 0.18], { bevel: 0.004 }),
		item('trim', [0, y - 0.24, foot + 1.12], [0.08, 0.04, 0.06]),
		...[-1, 1].flatMap((side) => [
			item('otherCrates', [side * 0.15, y - 0.155, foot + 0.52], [0.05, 0.02, 0.6]),
			item('plating', [side * 0.31, y - 0.02, foot + 0.62], [0.08, 0.42, 0.05], { bevel: 0.002 }),
			item('trim', [side * 0.31, y - 0.2, foot + 0.4], [0.05, 0.05, 0.24]),
			item('nozzles', [side * 0.31, y + 0.13, foot + 0.66], [0.04, 0.04, 0.15], ROUND),
			item('accent', [side * 0.31, y + 0.13, foot + 0.79], [0.055, 0.055, 0.04], ROUND)
		])
	];
}

/** A desk of dials that curves around the pilot, with screens along its far edge. */
function pilotDesk(): ModelPart[] {
	const parts: ModelPart[] = [];
	const wide = 27;
	/** An upright or leaning slab along a stretch of the curve, from its near side to its far one. */
	const arc = (
		color: Paint,
		[from, to]: [number, number],
		[lowNear, lowFar, low]: Point,
		[highNear, highFar, high, rise]: [number, number, number, number],
		more: object = {}
	) =>
		solid(
			color,
			[
				fromSeat(lowNear, from, low),
				fromSeat(lowNear, to, low),
				fromSeat(lowFar, to, low),
				fromSeat(lowFar, from, low)
			].reverse(),
			[
				fromSeat(highNear, from, high),
				fromSeat(highNear, to, high),
				fromSeat(highFar, to, high + rise),
				fromSeat(highFar, from, high + rise)
			].reverse(),
			more
		);
	for (let i = -2; i <= 2; i++) {
		const [from, to] = [(i - 0.5) * wide, (i + 0.5) * wide];
		const middle = i * wide;
		parts.push(
			arc('plating', [from, to], [1.04, 1.36, 0], [1.04, 1.36, 0.82, 0.12]),
			arc('hull', [from, to], [0.92, 1.42, 0.8], [0.92, 1.42, 0.86, 0.16]),
			arc('nozzles', [from + 3, to - 3], [0.98, 1.3, 0.86], [0.98, 1.3, 0.885, 0.1], fine),
			arc('accent', [from, to], [0.9, 0.93, 0.78], [0.9, 0.93, 0.87, 0], fine)
		);
		if (Math.abs(i) < 2)
			parts.push(
				arc('nozzles', [from + 2, to - 2], [1.34, 1.38, 1], [1.44, 1.48, 1.36, 0], fine),
				arc('windows', [from + 4, to - 4], [1.325, 1.335, 1.05], [1.41, 1.42, 1.32, 0], {
					...fine,
					light: i ? 'blips' : 'steady'
				})
			);
		for (let row = 0; row < 3; row++)
			for (let n = -2; n <= 2; n++) {
				const [x, y, z] = fromSeat(1.05 + row * 0.09, middle + n * 4.2, 0.925 + row * 0.028);
				const lit = (row * 3 + n + i * 5 + 20) % 6;
				parts.push(
					block(
						lit === 0 ? 'leftLight' : lit === 3 ? 'rightLight' : lit % 2 ? 'windows' : 'trim',
						[x, y, z],
						[0.0045, 0.0045, 0.003],
						{ closeUp: true, ...(lit % 2 || lit % 3 === 0 ? { light: 'steady' as const } : {}) }
					)
				);
			}
	}
	return parts;
}

/** A bunk down the left side, as trips take days. */
function bunk(): ModelPart[] {
	const [x, y] = [-1.7, 0.22];
	return [
		item('hull', [x, y, 0], [0.82, 1.98, 0.42], { bevel: 0.003, closeUp: false }),
		...[-0.64, 0, 0.64].flatMap((along) => [
			item('plating', [x + 0.41, y + along, 0.08], [0.03, 0.58, 0.27], { bevel: 0.001 }),
			item('trim', [x + 0.43, y + along, 0.25], [0.03, 0.2, 0.03])
		]),
		item('trim', [x, y, 0.42], [0.8, 1.96, 0.12], { bevel: 0.004 }),
		item('otherCrates', [x, y + 0.26, 0.46], [0.84, 1.42, 0.11], { bevel: 0.004, closeUp: false }),
		item('crates', [x, y - 0.42, 0.47], [0.845, 0.16, 0.11], { bevel: 0.004 }),
		item('hull', [x, y - 0.74, 0.52], [0.52, 0.32, 0.12], { bevel: 0.005 })
	];
}

/** A bench for looking at what the dish finds, with a telescope that points out through the glass. */
function surveyBench(): ModelPart[] {
	const [x, y] = [1.74, -0.04];
	return [
		item('hull', [x, y, 0], [0.62, 1.5, 0.82], { bevel: 0.003, closeUp: false }),
		item('plating', [x - 0.03, y, 0.82], [0.7, 1.56, 0.05], { bevel: 0.002, closeUp: false }),
		...[-0.5, 0, 0.5].flatMap((along) => [
			item('plating', [x - 0.31, y + along, 0.1], [0.03, 0.44, 0.3], { bevel: 0.001 }),
			item('plating', [x - 0.31, y + along, 0.46], [0.03, 0.44, 0.28], { bevel: 0.001 }),
			item('trim', [x - 0.33, y + along, 0.33], [0.03, 0.16, 0.03]),
			item('trim', [x - 0.33, y + along, 0.67], [0.03, 0.16, 0.03])
		]),
		item('nozzles', [x + 0.12, y - 0.1, 0.87], [0.08, 0.6, 0.4], { bevel: 0.002 }),
		item('windows', [x + 0.075, y - 0.1, 0.92], [0.02, 0.52, 0.3], { light: 'blips' }),
		item('nozzles', [x - 0.16, y - 0.1, 0.87], [0.2, 0.46, 0.03]),
		item('crates', [x, y - 0.6, 0.87], [0.26, 0.22, 0.2], { bevel: 0.003 }),
		item('trim', [x - 0.02, y + 0.5, 0.87], [0.24, 0.24, 0.06], { ...ROUND, segments: 12 }),
		item('trim', [x - 0.02, y + 0.5, 0.9], [0.07, 0.07, 0.34], fine),
		beam('hull', inCab(1.56, 0.26, 1.12), inCab(1.72, 0.8, 1.42), 0.011, 0.013, fine),
		beam('nozzles', inCab(1.72, 0.8, 1.42), inCab(1.745, 0.885, 1.467), 0.0155, 0.0155, fine),
		beam('nozzles', inCab(1.52, 0.12, 1.04), inCab(1.56, 0.26, 1.12), 0.005, 0.007, fine)
	];
}

/** The wall at the back of the cab, with a door to the frame between two lockers. */
function bulkhead(): ModelPart[] {
	const y = -1.26;
	return [
		block('hull', inCab(0, y, 0.08), [4.62 * METER, 0.06 * METER, 4.62 * METER], {
			...ROUND,
			segments: 32
		}),
		item('trim', [0, y + 0.04, 0], [0.98, 0.06, 1.98], { bevel: 0.003 }),
		item('plating', [0, y + 0.07, 0.04], [0.8, 0.06, 1.86], { bevel: 0.004, closeUp: false }),
		item('glass', [0, y + 0.105, 1.3], [0.34, 0.02, 0.34], { ...ROUND, segments: 16 }),
		item('accent', [0, y + 0.105, 0.86], [0.8, 0.02, 0.1]),
		item('trim', [0.29, y + 0.13, 1.02], [0.05, 0.06, 0.2]),
		item('windows', [0, y + 0.06, 2.04], [0.7, 0.06, 0.05], { light: 'steady' }),
		...[-1, 1].flatMap((side) => [
			item('otherCrates', [side * 1.02, y + 0.24, 0], [0.92, 0.42, 1.66], {
				bevel: 0.003,
				closeUp: false
			}),
			...[-0.23, 0.23].flatMap((over) => [
				item('plating', [side * 1.02 + over, y + 0.455, 0.06], [0.42, 0.025, 1.54], {
					bevel: 0.001
				}),
				item('trim', [side * 1.02 + over * 0.35, y + 0.48, 0.8], [0.03, 0.03, 0.22]),
				...[1.3, 1.37, 1.44].map((z) =>
					item('nozzles', [side * 1.02 + over, y + 0.47, z], [0.26, 0.02, 0.03])
				)
			]),
			item('crates', [side * 0.98, y + 0.24, 1.66], [0.5, 0.32, 0.2], { bevel: 0.004 })
		])
	];
}

/** The cab: a glass ball on a tub, with room for one person to live in. */
function cab(): ModelPart[] {
	const glass = form(ball(CAB_Y, CAB_Z, CAB_R), 0, 2);
	const tub = form(ball(CAB_Y, CAB_Z, TUB_R), 0, 2);
	const [back, nose] = [CAB_Y - CAB_R * 0.98, CAB_Y + TUB_R * 0.995];
	/** Shorter stretches toward the nose, where it curves the most. */
	const front = (
		[
			[-0.13, 0.12],
			[0.12, 0.2],
			[0.2, 0.24],
			[0.24, TUB_R * 0.995]
		] as const
	).map(([from, to]): [number, number] => [CAB_Y + from, CAB_Y + to]);
	const rail = Array.from({ length: 13 }, (_, i): Point => {
		const angle = ((i / 12) * 54 * Math.PI) / 180;
		return inCab(Math.sin(angle) * 2.42, Math.cos(angle) * 2.42, 0.86);
	});
	return [
		tub.patch('hull', [back, nose], [180, 360], 0),
		tub.patch('hull', [back, CAB_Y - 0.13], [0, 180], 0),
		...[[back, CAB_Y - 0.13] as [number, number], ...front].flatMap((span) => [
			tub.patch('accent', span, [180, 192], 0.005),
			tub.patch('accent', span, [348, 360], 0.005)
		]),
		tub.hoop('plating', [CAB_Y - 0.142, CAB_Y - 0.122], 0.007),
		...front.map((span) => tub.patch('plating', span, [87, 93], 0.006)),
		tub.patch('plating', [CAB_Y + 0.05, CAB_Y + 0.07], [0, 180], 0.006),
		tub.patch('nozzles', [CAB_Y - 0.1, CAB_Y + 0.12], [285, 330], 0.003, MIRROR),
		block('plating', [0, nose, CAB_Z], [0.066, 0.02, 0.066], { ...ROUND, segments: 20 }),
		block('trim', [0, nose + 0.012, CAB_Z], [0.034, 0.008, 0.034], { ...ROUND, ...fine }),
		disc('plating', 0, 2.62, [-0.12, 0]),
		...front.map((span) => ({ ...glass.patch('glass', span, [0, 180], 0), clear: true })),
		item('nozzles', [0, -0.55, 0], [0.9, 1.2, 0.015]),
		...Array.from({ length: 9 }, (_, i) =>
			item('trim', [0, -1.07 + i * 0.13, 0.015], [0.82, 0.05, 0.02])
		),
		hose('trim', rail, 0.0035),
		...rail
			.filter((_, i) => i % 3 === 0)
			.map(([x, y, z]) => beam('trim', [x, y, CAB_FLOOR], [x, y, z], 0.003, 0.003, fineBoth)),
		...pilotSeat(),
		...pilotDesk(),
		...bunk(),
		...surveyBench(),
		...bulkhead()
	];
}

export const SCOUT: ShipDesign = {
	id: 'scout',
	name: 'Scout',
	maker: 'meridian',
	tier: 2,
	description:
		'One seat and a bunk in a glass ball, four fuel tanks and an engine meant for something bigger, all bolted to an open frame. There’s nothing else to it, so it’s cheap, it’s quick, and it can go a long way to look at something.',
	model: {
		colors: { hull: [0.5, 0.47, 0.39], trim: [0.5, 0.49, 0.45], crates: [0.5, 0.16, 0.04] },
		details: {
			engine: engineType('Bells'),
			tanks: { label: 'Fuel tank size', min: 0.75, max: 1.15, step: 0.05, start: 1 },
			dish: { label: 'Dish size', min: 0.6, max: 1.4, step: 0.05, start: 1 }
		},
		build: ({ engine, tanks, dish }) => {
			const k = yard();
			const { parts, box, link, finish } = k;
			parts.push(...frame(), ...cab());

			// Four round tanks strapped to the frame, one of them off another ship.
			const r = 0.19 * tanks;
			const out = RAIL + r + 0.012;
			for (const [i, y] of TANKS.entries())
				for (const side of [1, -1]) {
					const odd = i === 1 && side === -1;
					const one = { mirror: false };
					const tank = form(ball(y, 0, r), side * out);
					parts.push(
						...tank.body(
							odd ? 'crates' : 'hull',
							{},
							{ ...one, ...(odd ? { surface: 'rough' } : {}) }
						),
						tank.hoop('plating', [y - 0.012, y + 0.012], 0.008, one),
						tank.hoop(odd ? 'trim' : 'faction', [y + r * 0.32, y + r * 0.5], 0.006, one),
						tank.hoop('nozzles', [y - r * 0.5, y - r * 0.44], 0.004, { ...one, ...fine }),
						block('trim', [side * out, y - r * 0.3, r * 0.95], [0.05, 0.05, 0.03], ROUND),
						block('plating', [side * out, y - r * 0.3, r * 0.95 + 0.02], [0.03, 0.03, 0.02], ROUND)
					);
					if (i === 0)
						parts.push(
							hose(
								'crates',
								[
									[side * out, y - r * 0.3, r * 0.95 + 0.02],
									[side * out * 0.7, y - r * 0.75, r * 1.05],
									[side * RAIL, y - r * 1.2, RAILS[0] + 0.05],
									[side * 0.03, y - r * 1.6, RAILS[0]]
								],
								0.011,
								one
							)
						);
				}

			// What little it carries, under a strap on top of the frame.
			box('otherCrates', 0, 0.3, 0.125, 0.15, 0.15, 0.08, 0.006);
			box('trim', 0, 0.3, 0.127, 0.158, 0.018, 0.085, 0, true);
			box('plating', 0, -0.32, 0.105, 0.1, 0.16, 0.05, 0.01);
			for (let i = 0; i < 5; i++)
				box('nozzles', 0, -0.38 + i * 0.03, 0.132, 0.08, 0.012, 0.006, 0, true);

			// The engine, far too large for the rest, on a plate at the back of the frame.
			const motor = form([
				[-0.56, 0.12, 0.12, 0, -0.12, 0.6],
				[-0.6, 0.155, 0.155, 0, -0.155, 0.6],
				[-0.74, 0.155, 0.155, 0, -0.155, 0.6],
				[-0.78, 0.12, 0.12, 0, -0.12, 0.8]
			]);
			parts.push(
				...motor.body('plating'),
				motor.hoop('accent', [-0.635, -0.61], 0.006),
				...motor.louvre(5, [-0.74, -0.65], [55, 125]),
				...motor.works(12, 12, [-0.74, -0.65], [-20, 40], 0.05, MIRROR)
			);
			for (const [x, z] of [
				[0.13, 0.13],
				[0.13, -0.13]
			])
				parts.push(
					hose(
						'trim',
						[
							[RAIL, -0.48, z * 0.6],
							[x, -0.55, z * 1.1],
							[x * 1.15, -0.7, z * 1.15],
							[x * 0.8, -0.82, z * 0.8]
						],
						0.014,
						MIRROR
					)
				);

			// Skids, like on a small helicopter.
			parts.push(
				hose(
					'trim',
					[
						[0.24, 0.62, -0.25],
						[0.25, 0.5, -0.31],
						[0.25, 0.1, -0.32],
						[0.25, -0.45, -0.32],
						[0.25, -0.52, -0.31]
					],
					0.015,
					MIRROR
				)
			);
			for (const y of [0.34, -0.42]) {
				link([RAIL, y, RAILS[1]], [0.25, y, -0.32], 0.012, 'hull');
				link([RAIL, y - 0.08, RAILS[1]], [0.25, y, -0.32], 0.008, 'trim');
			}

			// Thrusters on short arms at both ends, so it can move any way at once.
			for (const [y, x] of [
				[0.36, 0.2],
				[-0.56, 0.24]
			]) {
				link([RAIL, y, 0.05], [x, y, 0.07], 0.012, 'trim');
				box('plating', x, y, 0.07, 0.05, 0.05, 0.05, 0.01);
				box('nozzles', x + 0.03, y, 0.07, 0.02, 0.026, 0.026, 0.004);
				box('nozzles', x, y, 0.1, 0.026, 0.026, 0.02, 0.004);
				box('nozzles', x, y, 0.04, 0.026, 0.026, 0.02, 0.004);
			}

			// Lamps and the two guns under the cab.
			const round = { ...ROUND, ...MIRROR, segments: 16 };
			parts.push(
				block('plating', [0.075, 0.845, -0.075], [0.07, 0.05, 0.07], round),
				block('windows', [0.075, 0.874, -0.075], [0.054, 0.012, 0.054], {
					...round,
					light: 'steady'
				}),
				...barrel([0.17, 0.52, -0.17], 0.34, 0.034)
			);
			link([0.12, 0.6, -0.13], [0.17, 0.6, -0.17], 0.014);

			// The dish looks around on a post behind the cab, beside two whip aerials.
			const hub: [number, number] = [0, 0.02];
			const base = 0.2;
			parts.push(
				beam('trim', [hub[0], hub[1], RAILS[0]], [hub[0], hub[1], base], 0.022, 0.016),
				beam('trim', [0.05, -0.1, RAILS[0]], [0.08, -0.16, 0.42], 0.006, 0.003),
				beam('trim', [-0.05, -0.14, RAILS[0]], [-0.07, -0.2, 0.3], 0.006, 0.003),
				block('leftLight', [0.08, -0.16, 0.425], [0.016, 0.016, 0.016], {
					...ROUND,
					light: 'blink'
				})
			);
			const d = 0.17 * dish;
			const tip = (forward: number, across: number, up: number): Point => [
				hub[0] + across,
				hub[1] + forward * 0.77 - up * 0.64,
				base + 0.03 + forward * 0.64 + up * 0.77
			];
			const bowl = (depth: number) =>
				[0.02, 0.35, 0.7, 1].map((share) =>
					Array.from({ length: 21 }, (_, i): Point => {
						const angle = -(i / 20) * Math.PI * 2;
						return tip(
							0.02 + depth + 0.07 * dish * share ** 2,
							Math.cos(angle) * d * share,
							Math.sin(angle) * d * share
						);
					})
				);
			const front = bowl(0.006);
			const turning: ModelPart[] = [
				{ color: 'trim', skin: front },
				{ color: 'plating', skin: bowl(0).map((row) => row.toReversed()) },
				beam('plating', tip(0.03, 0, 0), tip(0.16 * dish, 0, 0), 0.007, 0.005),
				block('crates', tip(0.16 * dish, 0, 0), [0.03, 0.03, 0.03], ROUND),
				block('plating', [hub[0], hub[1], base + 0.01], [0.05, 0.05, 0.04], { bevel: 0.01 }),
				...[0.9, 2.99, 5.08].map((angle) =>
					beam(
						'trim',
						tip(0.07 * dish, Math.cos(angle) * d * 0.9, Math.sin(angle) * d * 0.9),
						tip(0.16 * dish, 0, 0),
						0.004,
						0.004,
						fineBoth
					)
				)
			];

			const shape = finish(engine, [[0, -0.76, 0, 0.115]], [], [out + r + 0.002, TANKS[1], 0]);
			return {
				...shape,
				panels: 1.4,
				lamps: [-1, 1].map((side) => ({
					at: [side * 0.075, 0.95, -0.09] as Point,
					radius: 0.2,
					color: [1, 0.72, 0.42] as Point,
					strength: 0.8
				})),
				turning: [{ parts: turning, at: hub, speed: 0.9 }],
				hardpoints: { guns: pair(0.17, 0.86, -0.17), turrets: [] }
			};
		}
	}
};
