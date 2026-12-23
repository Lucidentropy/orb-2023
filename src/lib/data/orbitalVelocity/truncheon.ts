import { design } from './catalogKit';
import { cockpit } from './catalogParts';
import { clutter } from './kitParts';
import { prismHull, stationAt, type Station } from './prismHull';
import { mast, MIRROR, type ShipDesign } from './shipParts';
import { blend, solid, type Paint, type Point } from './solidParts';

/** A hunched hull: the bow drops to a low point and the stern thins out to a boom. */
const HULL: Station[] = [
	[0.98, 0.014, -0.24, -0.29, 0.4],
	[0.9, 0.05, -0.12, -0.28, 0.36],
	[0.74, 0.09, -0.01, -0.245, 0.34],
	[0.52, 0.12, 0.075, -0.185, 0.32],
	[0.26, 0.135, 0.11, -0.13, 0.32],
	[-0.12, 0.125, 0.11, -0.095, 0.34],
	[-0.5, 0.095, 0.09, -0.06, 0.36],
	[-0.78, 0.055, 0.06, -0.02, 0.4],
	[-0.97, 0.022, 0.035, 0.005, 0.4]
];
/** The tall block on its back, steep in front and sloping away behind. */
const BLOCK: Station[] = [
	[0.3, 0.05, 0.2, 0.08, 0.3],
	[0.25, 0.066, 0.24, 0.08, 0.28],
	[0.04, 0.066, 0.235, 0.08, 0.28],
	[-0.36, 0.05, 0.17, 0.08, 0.3],
	[-0.66, 0.026, 0.095, 0.05, 0.36]
];
/** The wing's root, joint and tip, each as x, back, front, height and half its thickness. */
const WING = [
	[0.08, -0.66, -0.26, 0.0, 0.026],
	[0.3, -0.7, -0.46, -0.035, 0.018],
	[0.33, -0.71, -0.5, -0.045, 0.02],
	[0.54, -0.9, -0.77, -0.15, 0.008]
];

/** A stretch of wing between two of its frames, and between two shares of its depth. */
function vane(color: Paint, a: number[], b: number[], [aft, fore]: [number, number], lift = 0) {
	const loop = ([x, back, front, z, half]: number[]): Point[] => {
		const [y0, y1] = [blend(back, front, aft), blend(back, front, fore)];
		const h = half + lift;
		return [
			[x, y0, z - h * 0.6],
			[x, y1, z - h * 0.6],
			[x, y1, z + h],
			[x, y0, z + h]
		];
	};
	return solid(color, loop(a), loop(b), MIRROR);
}

export const TRUNCHEON: ShipDesign = design(
	'truncheon',
	'Truncheon',
	'corran',
	4,
	'Drums',
	'Built to pull over smugglers, then bought by the smugglers. Both sides agree that it handles beautifully and that the seats are terrible.',
	(k, e, length) => {
		const { parts, link, battery, station, finish } = k;
		const hull = prismHull(HULL);
		const tower = prismHull(BLOCK);
		parts.push(...hull.body('hull'), ...tower.body('hull'));

		// A dark mask over the bow, with the jaw under it left as open machinery.
		for (const face of [0, 1, 7])
			parts.push(
				hull.panel('crates', [0.75, 0.89], face, [0, 1], 0.004),
				hull.panel('crates', [0.54, 0.735], face, [0, 1], 0.004)
			);
		for (const face of [2, 6]) {
			parts.push(
				hull.panel('crates', [0.75, 0.89], face, face === 2 ? [0, 0.5] : [0.5, 1], 0.004),
				hull.panel('nozzles', [0.55, 0.88], face, face === 2 ? [0.55, 0.98] : [0.02, 0.45], 0.003),
				...hull.ribs(
					'trim',
					9,
					[0.57, 0.86],
					face,
					face === 2 ? [0.58, 0.95] : [0.05, 0.42],
					0.012,
					0.01
				),
				hull.panel('plating', [-0.04, 0.24], face, [0.2, 0.75], 0.005),
				...hull.ribs('nozzles', 7, [-0.01, 0.12], face, [0.28, 0.68], 0.009, 0.009),
				...hull.windows(5, [-0.4, -0.12], face, [0.25, 0.5]),
				hull.panel('faction', [0.3, 0.36], face, [0, 1], 0.004)
			);
		}
		for (const y of [0.45, 0.1, -0.24, -0.54])
			parts.push(hull.band('plating', [y - 0.008, y + 0.008]));
		parts.push(
			...hull.ribs('plating', 16, [-0.5, 0.5], 4, [0.1, 0.9], 0.02, 0.008),
			...hull.ribs('trim', 5, [-0.9, -0.74], 0, [0, 1], 0.012, 0.006),
			...cockpit(0.52, stationAt(HULL, 0.44)[2], length, { seats: 2 })
		);

		// The block: sensor glass in its face, vents behind and a light bar on top.
		for (const face of [2, 6])
			parts.push(
				tower.panel('plating', [0.06, 0.22], face, [0.12, 0.6], 0.004),
				tower.panel('glass', [0.1, 0.19], face, [0.2, 0.42], 0.007, { gloss: 1 }),
				...tower.ribs('nozzles', 8, [-0.3, -0.04], face, [0.15, 0.6], 0.012, 0.004)
			);
		parts.push(
			tower.panel('plating', [-0.32, 0.02], 0, [0.2, 0.8], 0.004),
			tower.panel('crates', [0.08, 0.2], 0, [0.15, 0.85], 0.004),
			tower.panel('faction', [0.12, 0.16], 0, [0.05, 0.95], 0.014, { light: 'blink' }),
			mast([0, -0.12, 0.21], 0.09)
		);

		// Narrow wings: a deep root, a joint, and a blade that sweeps back and droops.
		const [root, joint, hinge, tip] = WING;
		const marked = hinge.map((value, i) => blend(value, tip[i], 0.82));
		parts.push(
			vane('hull', root, joint, [0, 1]),
			vane('plating', joint, hinge, [-0.06, 1.06], 0.006),
			vane('hull', hinge, marked, [0, 1]),
			vane('faction', marked, tip, [0, 1]),
			vane('plating', root, joint, [0.05, 0.28], 0.004),
			vane('crates', root, joint, [0.78, 1.02], 0.003),
			vane('crates', hinge, marked, [0.7, 1.03], 0.003)
		);

		// Drives under the wing roots, and gun pods slung low beside the bow.
		k.pod(0.165, -0.68, -0.055, 0.058, 0.34, 'hull');
		k.pod(0.185, 0.14, -0.12, 0.052, 0.3, 'hull');
		for (const y of [0.22, 0.34]) link([0.1, y, -0.06], [0.18, y, -0.11], 0.026, 'plating');
		clutter(k, 307, [0.03, 0.08], [-0.44, -0.16], -0.078, 0.022, 8, -1);

		battery(0.185, 0.56, -0.12, 0.02);
		battery(0.052, 0.82, -0.283, 0.014);
		station(0, -0.44, stationAt(BLOCK, -0.44)[2] + 0.024, 0.034);
		return finish(
			e,
			[
				[0.165, -0.68, -0.055, 0.046],
				[0.055, -0.62, -0.075, 0.026]
			],
			[[0.1, 0.62, -0.05, 0.014]],
			[0.54, -0.84, -0.15]
		);
	}
);

TRUNCHEON.model.colors = {
	...TRUNCHEON.model.colors,
	hull: [0.2, 0.225, 0.145],
	plating: [0.1, 0.11, 0.105],
	trim: [0.42, 0.43, 0.36],
	crates: [0.05, 0.085, 0.15]
};
