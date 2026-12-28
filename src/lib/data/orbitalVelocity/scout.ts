import type { ModelPart } from '$lib/types/orbitalVelocity';
import { barrel, form, hose } from './hullForms';
import { block, engineType, MIRROR, pair, plate, ROUND, type ShipDesign } from './shipParts';
import { beam, fine, fineBoth, type Paint, type Point } from './solidParts';
import { yard } from './sund';

const CAB_Y = 0.63;
const CAB_Z = 0.05;
const CAB_R = 0.27;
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

/** The cab: a glass ball on a tub, with one seat, a stick and a small console inside. */
function cab(): ModelPart[] {
	const glass = form(ball(CAB_Y, CAB_Z, CAB_R));
	const tub = form(ball(CAB_Y, CAB_Z, CAB_R + 0.006));
	const parts: ModelPart[] = [];
	const add = (color: Paint, at: Point, size: Point, more: object = {}) =>
		parts.push(block(color, at, size, { closeUp: true, ...more }));
	const [back, nose] = [CAB_Y - CAB_R * 0.98, CAB_Y + CAB_R * 0.98];
	parts.push(
		tub.patch('hull', [back, nose], [180, 360], 0),
		tub.patch('hull', [back, CAB_Y - 0.13], [0, 180], 0),
		tub.patch('accent', [back, nose], [180, 192], 0.005),
		tub.patch('accent', [back, nose], [348, 360], 0.005),
		tub.hoop('plating', [CAB_Y - 0.142, CAB_Y - 0.122], 0.007),
		tub.patch('plating', [CAB_Y - 0.13, nose], [87, 93], 0.006),
		tub.patch('plating', [CAB_Y + 0.05, CAB_Y + 0.07], [0, 180], 0.006),
		tub.patch('nozzles', [CAB_Y - 0.1, CAB_Y + 0.12], [285, 330], 0.003, MIRROR),
		plate(
			'plating',
			Array.from({ length: 16 }, (_, i): [number, number] => {
				const angle = (i / 16) * Math.PI * 2;
				return [Math.cos(angle) * CAB_R * 0.97, CAB_Y + Math.sin(angle) * CAB_R * 0.97];
			}),
			[CAB_Z - 0.02, CAB_Z - 0.008]
		),
		{ ...glass.patch('glass', [CAB_Y - 0.13, nose], [0, 180], 0), clear: true }
	);
	add('crates', [0, CAB_Y - 0.03, CAB_Z + 0.012], [0.13, 0.14, 0.035], {
		bevel: 0.01,
		closeUp: false
	});
	add('crates', [0, CAB_Y - 0.1, CAB_Z + 0.085], [0.13, 0.035, 0.16], {
		bevel: 0.012,
		closeUp: false
	});
	add('otherCrates', [0, CAB_Y - 0.1, CAB_Z + 0.18], [0.07, 0.03, 0.04], { bevel: 0.01 });
	add('trim', [0, CAB_Y + 0.07, CAB_Z + 0.03], [0.01, 0.01, 0.07]);
	add('nozzles', [0, CAB_Y + 0.07, CAB_Z + 0.07], [0.02, 0.02, 0.03]);
	add('plating', [0, CAB_Y + 0.15, CAB_Z + 0.03], [0.2, 0.04, 0.06], { closeUp: false });
	for (let i = 0; i < 5; i++)
		add(
			i === 3 ? 'rightLight' : i === 1 ? 'leftLight' : 'windows',
			[-0.07 + i * 0.035, CAB_Y + 0.129, CAB_Z + 0.04],
			[0.02, 0.004, 0.016],
			{ light: i % 2 ? 'blips' : 'steady' }
		);
	return parts;
}

export const SCOUT: ShipDesign = {
	id: 'scout',
	name: 'Scout',
	maker: 'meridian',
	tier: 2,
	description:
		'One seat in a glass ball, four fuel tanks and an engine meant for something bigger, all bolted to an open frame. There’s nothing else to it, so it’s cheap, it’s quick, and it can go a long way to look at something.',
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
