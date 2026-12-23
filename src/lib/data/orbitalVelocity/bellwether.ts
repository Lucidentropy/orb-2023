import { design } from './catalogKit';
import { form } from './hullForms';
import { belly, clutter } from './kitParts';
import { mast, MIRROR, type ShipDesign } from './shipParts';
import { beam, blend, solid, type Paint, type Point } from './solidParts';
import { house, husk } from './structures';

/** The beak: a pale shell that curves over and down to a hooked point. */
const BEAK = [
	[0.98, 0.014, -0.27, -0.29, -0.31, 0.7],
	[0.92, 0.055, -0.155, -0.225, -0.285, 0.7],
	[0.8, 0.095, -0.035, -0.13, -0.225, 0.7],
	[0.62, 0.128, 0.055, -0.06, -0.165, 0.65],
	[0.42, 0.146, 0.112, -0.02, -0.135, 0.6],
	[0.22, 0.142, 0.13, 0, -0.12, 0.6]
];
/** The dark body behind it, which carries the wings. */
const BODY = [
	[0.32, 0.12, 0.1, -0.02, -0.13, 0.4],
	[0.1, 0.17, 0.122, -0.03, -0.17, 0.36],
	[-0.34, 0.19, 0.12, -0.035, -0.17, 0.36],
	[-0.68, 0.16, 0.09, -0.025, -0.13, 0.36],
	[-0.82, 0.12, 0.065, -0.02, -0.095, 0.4]
];
/** Two pale capsules along the back, the rear one standing over the front one. */
const FORE_CAPSULE = [
	[0.3, 0.02, 0.135, 0.115, 0.08, 0.8],
	[0.24, 0.062, 0.172, 0.11, 0.06, 0.7],
	[0.06, 0.08, 0.195, 0.11, 0.05, 0.65],
	[-0.2, 0.082, 0.2, 0.11, 0.05, 0.65]
];
const AFT_CAPSULE = [
	[-0.1, 0.086, 0.212, 0.11, 0.05, 0.65],
	[-0.14, 0.098, 0.23, 0.11, 0.05, 0.65],
	[-0.4, 0.095, 0.225, 0.11, 0.05, 0.65],
	[-0.58, 0.066, 0.178, 0.1, 0.05, 0.7],
	[-0.68, 0.02, 0.125, 0.09, 0.06, 0.8]
];
/** The wing's frames from root to tip, each as x, back, front, height and half its thickness. */
const WING = [
	[0.15, -0.64, 0.12, -0.03, 0.05],
	[0.34, -0.7, -0.12, -0.05, 0.036],
	[0.54, -0.74, -0.38, -0.095, 0.018]
];

function vane(color: Paint, a: number[], b: number[], [aft, fore]: [number, number], lift = 0) {
	const loop = ([x, back, front, z, half]: number[]): Point[] => {
		const [y0, y1] = [blend(back, front, aft), blend(back, front, fore)];
		const h = half + lift;
		return [
			[x, y0, z - h],
			[x, y1, z - h * 0.7],
			[x, y1, z + h * 0.7],
			[x, y0, z + h]
		];
	};
	return solid(color, loop(a), loop(b), MIRROR);
}

export const BELLWETHER: ShipDesign = design(
	'bellwether',
	'Bellwether',
	'sund',
	6,
	'Bells',
	'A command ship with more radios than guns. Fleets follow it around, partly for the orders and partly because it has the good kitchen.',
	(k, e, length) => {
		const { parts, box, link, grille, battery, station, finish } = k;
		const pane = 1.6 / length;
		const beak = form(BEAK);
		const body = form(BODY);
		const fore = form(FORE_CAPSULE);
		const aft = form(AFT_CAPSULE);

		parts.push(
			...body.body('plating'),
			...beak.body('hull'),
			...fore.body('hull'),
			...aft.body('hull')
		);
		// The beak's shell stops short of the jaw, which is dark and full of equipment.
		parts.push(
			beak.patch('plating', [0.24, 0.9], [-88, -14], 0.004, MIRROR),
			beak.plate('trim', [0.3, 0.88], [-14, -8], 0.009, MIRROR),
			beak.plate('hull', [0.4, 0.56], [-46, -22], 0.012, MIRROR),
			beak.patch('nozzles', [0.44, 0.52], [-40, -28], 0.015, MIRROR),
			...beak.works(401, 26, [0.3, 0.84], [-80, -20], 0.02, MIRROR),
			beak.hoop('plating', [0.885, 0.9], 0.004),
			beak.hoop('accent', [0.232, 0.246], 0.006),
			...beak.windows(16, [0.34, 0.7], [4, 11], MIRROR),
			...beak.windows(12, [0.34, 0.62], [17, 23], MIRROR),
			...beak.plates(409, [0.28, 0.86], [28, 86], [5, 2], MIRROR),
			beak.seam(0.74),
			beak.seam(0.5)
		);
		// Decks and ribs down the dark flanks.
		parts.push(
			...body.plates(419, [-0.74, 0.2], [30, 84], [7, 2], MIRROR),
			...body.works(421, 34, [-0.72, 0.24], [-70, -14], 0.024, MIRROR),
			...body.louvre(8, [-0.6, -0.36], [40, 64], MIRROR),
			body.hoop('hull', [-0.79, -0.75], 0.008),
			body.hoop('faction', [-0.735, -0.72], 0.008)
		);
		parts.push(
			...fore.plates(431, [-0.06, 0.22], [20, 86], [3, 2], MIRROR),
			...aft.plates(433, [-0.54, -0.16], [20, 86], [4, 2], MIRROR),
			...fore.windows(9, [-0.06, 0.18], [6, 16], MIRROR),
			...aft.windows(12, [-0.5, -0.18], [6, 16], MIRROR),
			fore.hoop('plating', [0.02, 0.034], 0.004),
			aft.hoop('plating', [-0.3, -0.284], 0.004),
			aft.hoop('trim', [-0.142, -0.12], 0.006)
		);

		// Wings: dark, open frames between a pale leading edge and a pale root.
		const [root, joint, tip] = WING;
		parts.push(
			vane('plating', root, joint, [0, 1]),
			vane('plating', joint, tip, [0, 1]),
			vane('hull', root, joint, [0.8, 1.03], 0.008),
			vane('hull', joint, tip, [0.8, 1.04], 0.007),
			vane('hull', root, joint, [0.36, 0.7], 0.009),
			vane('trim', joint, tip, [0.42, 0.54], 0.006),
			vane('nozzles', joint, tip, [0.1, 0.32], 0.003)
		);
		for (let i = 1; i < 6; i++) {
			const frame = joint.map((value, n) => blend(value, tip[n], i / 6));
			const next = frame.map((value, n) => (n ? value : value + 0.008));
			parts.push(vane('hull', frame, next, [0.02, 0.78], 0.009));
		}
		// Curved blades close off the wing tips, with long feelers reaching forward beside them.
		parts.push(
			...husk(
				'hull',
				[
					[-0.14, 0.49, 0.498, -0.102, -0.094],
					[-0.3, 0.522, 0.562, -0.118, -0.078],
					[-0.5, 0.546, 0.6, -0.124, -0.072],
					[-0.7, 0.54, 0.588, -0.12, -0.076],
					[-0.86, 0.51, 0.536, -0.11, -0.084],
					[-0.98, 0.478, 0.484, -0.1, -0.094]
				],
				{ cut: 0.6 }
			),
			...husk(
				'faction',
				[
					[-0.56, 0.56, 0.604, -0.116, -0.068],
					[-0.62, 0.56, 0.602, -0.115, -0.068]
				],
				{ cut: 0.6 }
			),
			beam('plating', [0.44, -0.3, -0.075], [0.44, 0.04, -0.09], 0.012, 0.003, MIRROR),
			beam('plating', [0.38, -0.2, -0.06], [0.38, 0.06, -0.07], 0.01, 0.003, MIRROR)
		);

		// A bridge looking out over the beak, and aerials for a fleet's worth of traffic.
		house(k, 0.36, 0.105, [0.11, 0.12, 0.05], 2, pane, { seed: 443, color: 'plating' });
		parts.push(
			mast([0, -0.24, 0.232], 0.12),
			mast([0.05, -0.36, 0.215], 0.08, MIRROR),
			mast([0.03, -0.46, 0.2], 0.06, MIRROR)
		);
		// A short pale tail over the drives.
		parts.push(
			...husk(
				'hull',
				[
					[-0.62, -0.06, 0.06, 0.075, 0.12],
					[-0.8, -0.05, 0.05, 0.07, 0.105],
					[-0.95, -0.02, 0.02, 0.065, 0.08]
				],
				{ mirror: false, cut: 0.5 }
			)
		);
		grille(0.24, -0.3, 0.02, 0.06, 0.12);
		for (const y of [-0.1, -0.5]) link([0.16, y, -0.12], [0.34, y, -0.075], 0.012, 'trim');
		box('plating', 0.25, -0.62, -0.045, 0.1, 0.2, 0.085, 0.02);
		clutter(k, 449, [0.2, 0.32], [-0.52, -0.08], -0.09, 0.018, 16, -1);
		belly(k, [-0.7, 0.24], 0.11, -0.16, 0.045, 457);

		battery(0.4, 0.0, -0.03, 0.012);
		const seat = (f: ReturnType<typeof form>, y: number) => f.on(y, 90)[2] + 0.022;
		station(0.11, 0.16, body.on(0.16, 55)[2] + 0.03, 0.026);
		station(0.36, -0.34, -0.01 + 0.022, 0.026);
		station(0, 0.12, seat(fore, 0.12), 0.026);
		station(0, -0.5, seat(aft, -0.5), 0.026);
		return finish(
			e,
			[
				[0.075, -0.82, -0.02, 0.05],
				[0.25, -0.72, -0.045, 0.036]
			],
			[
				[0.1, 0.7, -0.09, 0.012],
				[0.6, -0.48, -0.098, 0.01, true]
			],
			[0.6, -0.5, -0.09]
		);
	}
);
