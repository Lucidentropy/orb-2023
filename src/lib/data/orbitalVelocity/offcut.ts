import { drum, near } from './hullForms';
import { block, engineType, MIRROR, type ShipDesign } from './shipParts';
import { beam, fineBoth, type Point } from './solidParts';
import { yard } from './sund';

/** The crew capsule: a fat drum with a rounded nose, wrapped in blanket panels. */
const CAPSULE: [number, number][] = [
	[0.94, 0.03],
	[0.92, 0.12],
	[0.86, 0.19],
	[0.78, 0.225],
	[0.64, 0.235],
	[-0.3, 0.235],
	[-0.42, 0.215],
	[-0.48, 0.16]
];
const MIDDLE = 0.04;
const TANK = { x: 0.15, z: -0.2, r: 0.07, front: 0.5, back: -0.62 };

export const offcut: ShipDesign = {
	id: 'offcut',
	name: 'Offcut',
	maker: 'hallam',
	tier: 3,
	special: true,
	description:
		'A debris tug paid by recovered mass. Its crew keeps a ledger of every bolt they bring home.',
	model: {
		colors: {
			hull: [0.76, 0.76, 0.73],
			trim: [0.58, 0.58, 0.56],
			plating: [0.28, 0.29, 0.3],
			nozzles: [0.03, 0.03, 0.034],
			glass: [0.03, 0.05, 0.06],
			crates: [0.5, 0.18, 0.14],
			otherCrates: [0.72, 0.58, 0.28],
			windows: [1, 0.86, 0.56]
		},
		details: { engine: engineType('Bells') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, link, station, battery, finish } = k;

			// The capsule, quilted into blankets by seams, with a few panels patched in a later year.
			const capsule = drum([0, MIDDLE], CAPSULE);
			parts.push(...capsule.body('hull'));
			for (let i = 0; i < 9; i++) parts.push(capsule.seam(0.78 - i * 0.13, [-180, 180]));
			for (let i = 0; i < 12; i++) parts.push(capsule.line(i * 30, [-0.4, 0.84]));
			for (const [y, angle, c] of [
				[0.55, 60, 'trim'],
				[0.16, 120, 'trim'],
				[-0.1, 30, 'otherCrates'],
				[0.42, -30, 'trim'],
				[-0.24, 150, 'trim']
			] as const)
				parts.push(capsule.plate(c, [y, y + 0.12], [angle, angle + 28], 0.005));

			// The nose: a dark cap with a ring of small ports for the cockpit and two lamps.
			parts.push(
				capsule.patch('crates', [0.91, 0.95], [-180, 180], 0.004),
				capsule.hoop('plating', [0.86, 0.875], 0.005),
				...capsule.windows(1, [0.88, 0.905], [68, 88]),
				...capsule.windows(1, [0.88, 0.905], [92, 112]),
				...capsule.windows(1, [0.88, 0.905], [44, 62]),
				...capsule.windows(1, [0.88, 0.905], [118, 136]),
				...capsule.windows(6, [0.3, 0.6], [-8, 8], MIRROR),
				block('windows', [0.1, 0.925, 0.0], [0.016, 0.006, 0.016], { ...MIRROR, light: 'steady' })
			);

			// Two long tanks slung under it on a frame, with service racks between them.
			const { x, z, r, front, back } = TANK;
			const tank = drum(
				[x, z],
				[
					[front, 0.01],
					[front - 0.03, r * 0.8],
					[front - 0.08, r],
					[back + 0.06, r],
					[back, r * 0.7]
				]
			);
			parts.push(
				...tank.body('trim', {}, MIRROR),
				tank.hoop('plating', [front - 0.2, front - 0.18], 0.004, MIRROR),
				tank.hoop('plating', [back + 0.2, back + 0.22], 0.004, MIRROR),
				tank.patch('otherCrates', [back + 0.24, front - 0.22], [60, 120], 0.003, MIRROR)
			);
			for (const y of [0.4, 0.0, -0.4]) {
				link([0.06, y, -0.16], [x, y, z + r * 0.6], 0.014, 'plating');
				box('plating', 0, y, -0.2, 0.14, 0.03, 0.05, 0.004);
			}
			for (let i = 0; i < 5; i++)
				box(i % 2 ? 'plating' : 'trim', 0, 0.3 - i * 0.14, -0.21, 0.1, 0.1, 0.06, 0.004, true);

			// Radiators in a comb along the back, and the drive section astern.
			for (let i = 0; i < 9; i++)
				box('trim', 0, -0.06 - i * 0.04, MIDDLE + 0.26, 0.2, 0.008, 0.08, 0.002, i % 2 === 1);
			box('plating', 0, -0.22, MIDDLE + 0.23, 0.06, 0.38, 0.02, 0.004);
			box('plating', 0, -0.56, MIDDLE, 0.26, 0.14, 0.26, 0.02);
			box('trim', 0, -0.64, MIDDLE, 0.28, 0.02, 0.28, 0.006);

			// A pair of folded arms under the nose, each ending in a three-finger claw.
			const shoulder: Point = [0.14, 0.66, -0.14];
			const elbow: Point = [0.22, 0.86, -0.18];
			const wrist: Point = [0.16, 1.0, -0.1];
			parts.push(
				block('plating', shoulder, [0.05, 0.05, 0.05], { ...MIRROR, round: true }),
				beam('trim', shoulder, elbow, 0.018, 0.016, MIRROR),
				block('plating', elbow, [0.04, 0.04, 0.04], { ...MIRROR, round: true }),
				beam('trim', elbow, wrist, 0.014, 0.012, MIRROR),
				...[-1, 0, 1].map((turn) =>
					beam(
						'plating',
						wrist,
						[wrist[0] + turn * 0.02, wrist[1] + 0.05, wrist[2] + (turn ? 0 : 0.02)],
						0.006,
						0.003,
						fineBoth
					)
				),
				beam('plating', [0.06, 0.5, 0.26], [0.04, 0.58, 0.34], 0.005, 0.003, { ...near })
			);

			battery(0, 0.96, -0.08, 0.01);
			station(0, 0.3, MIDDLE + 0.262, 0.022);
			station(0, -0.4, -0.235, 0.022);
			return finish(
				engine,
				[
					[0.065, -0.66, MIDDLE + 0.065, 0.05],
					[0.065, -0.66, MIDDLE - 0.065, 0.05],
					[x, back - 0.01, z, 0.03]
				],
				[[0.1, 0.8, -0.08, 0.012]],
				[0.2, -0.2, MIDDLE]
			);
		}
	}
};
