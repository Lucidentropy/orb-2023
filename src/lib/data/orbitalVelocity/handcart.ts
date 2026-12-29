import { design } from './catalogKit';
import { cockpit, container } from './catalogParts';
import { CARGO, manifest, onSide, stow, taken } from './loads';
import { prismHull, stationAt, type Station } from './prismHull';
import { block } from './shipParts';

/** The cab: a square-nosed box for two, like a truck's. */
const CAB: Station[] = [
	[0.985, 0.16, 0.05, -0.11, 0.3],
	[0.93, 0.21, 0.12, -0.15, 0.2],
	[0.62, 0.22, 0.15, -0.15, 0.16],
	[0.46, 0.2, 0.14, -0.14, 0.2]
];
/** The spine the boxes hang from. */
const SPINE: Station[] = [
	[0.48, 0.07, 0.07, -0.07, 0.35],
	[-0.6, 0.07, 0.07, -0.07, 0.35]
];
/** The engine block behind the boxes. */
const BLOCK: Station[] = [
	[-0.5, 0.18, 0.13, -0.13, 0.25],
	[-0.56, 0.3, 0.19, -0.19, 0.18],
	[-0.8, 0.3, 0.19, -0.19, 0.18],
	[-0.87, 0.25, 0.15, -0.15, 0.25]
];
/** Where each row of boxes sits along the spine. */
const ROWS = [0.26, -0.04, -0.34];

export const handcart = design(
	'handcart',
	'Handcart',
	'hallam',
	2,
	'Slots',
	'A cab, a spine and six boxes. It carries what a shuttle cannot and a freighter would not bother with.',
	(k, e, length, details) => {
		const { parts, box, link, battery, finish } = k;
		const cab = prismHull(CAB);
		const spine = prismHull(SPINE);
		const engines = prismHull(BLOCK);
		parts.push(...cab.body('hull'), ...spine.body('plating'), ...engines.body('plating'));

		// The cab: two seats behind a wide flat windscreen, doors, a bumper and a stripe.
		parts.push(...cockpit(0.9, stationAt(CAB, 0.8)[2], length, { seats: 2 }));
		parts.push(
			cab.band('crates', [0.7, 0.74], 0.004),
			cab.band('plating', [0.47, 0.5], 0.004),
			cab.panel('plating', [0.93, 0.985], 4, [0.05, 0.95], 0.004),
			cab.panel('nozzles', [0.955, 0.985], 3, [0.1, 0.9], 0.012),
			cab.panel('nozzles', [0.955, 0.985], 5, [0.1, 0.9], 0.012)
		);
		for (const face of [2, 6])
			parts.push(
				cab.panel('plating', [0.52, 0.66], face, [0.12, 0.88], 0.004),
				cab.panel('hull', [0.535, 0.645], face, [0.16, 0.84], 0.007),
				cab.panel('trim', [0.6, 0.63], face, [0.45, 0.55], 0.01),
				...cab.windows(3, [0.76, 0.9], face, [0.2, 0.5]),
				...cab.ribs('nozzles', 6, [0.5, 0.66], face, [0.72, 0.9], 0.008, 0.006)
			);
		for (const x of [0.09, -0.09])
			parts.push(
				block('windows', [x, 0.986, -0.06], [0.05, 0.006, 0.025], { light: 'steady' }),
				block('plating', [x, 0.984, -0.06], [0.064, 0.006, 0.036], {})
			);
		box('plating', 0, 0.56, 0.16, 0.26, 0.08, 0.03, 0.01);
		for (let i = 0; i < 4; i++)
			box('nozzles', 0, 0.53 + i * 0.022, 0.18, 0.22, 0.008, 0.012, 0, true);
		parts.push(
			block('trim', [0.08, 0.52, 0.24], [0.008, 0.008, 0.16], { mirror: true, round: true })
		);

		// The spine: a walkway with handrails and pipe runs, and a frame at each row of boxes.
		parts.push(
			spine.panel('nozzles', [-0.58, 0.46], 0, [0.15, 0.85], 0.004),
			...spine.ribs('trim', 34, [-0.56, 0.44], 0, [0.18, 0.82], 0.008, 0.007),
			...spine.ribs('trim', 20, [-0.56, 0.44], 4, [0.2, 0.8], 0.012, 0.006)
		);
		link([0.05, 0.46, 0.1], [0.05, -0.56, 0.1], 0.006, 'trim');
		link([0.072, 0.46, -0.04], [0.072, -0.56, -0.04], 0.01, 'crates');
		link([0.072, 0.46, 0.02], [0.072, -0.56, 0.02], 0.008, 'trim');
		const load = manifest(details, ROWS.length * 2);
		ROWS.forEach((y, i) => {
			// A cradle: a frame across the spine with a clamp over each box.
			box('plating', 0, y + 0.14, 0, 0.62, 0.02, 0.05, 0.006);
			box('plating', 0, y - 0.14, 0, 0.62, 0.02, 0.05, 0.006);
			box('plating', 0.18, y, -0.05, 0.22, 0.03, 0.03, 0.004);
			box('trim', 0.27, y, -0.03, 0.03, 0.05, 0.02, 0, true);
			for (const [n, side] of [1, -1].entries()) {
				const slot = load[i * 2 + n];
				if (!slot.aboard) continue;
				const paint = details.seed ? slot.paint : i === 1 ? 'crates' : 'otherCrates';
				const cargo = taken(parts, () => {
					container(k, paint, [0.235, y, 0], [0.25, 0.26, 0.29]);
				});
				const clamps = taken(parts, () => {
					box('trim', 0.235, y + 0.14, 0.15, 0.27, 0.018, 0.012, 0, true);
					box('trim', 0.235, y - 0.14, 0.15, 0.27, 0.018, 0.012, 0, true);
					box('crates', 0.36, y, 0.12, 0.012, 0.05, 0.03, 0, true);
				});
				parts.push(
					...(slot.kind === 'own'
						? onSide(cargo, side)
						: stow(slot, [0.235 * side, y, 0], [0.25, 0.26, 0.29])),
					...onSide(clamps, side)
				);
			}
		});

		// The engine block: radiators on top, a tank on each side and a heavy stern frame.
		parts.push(
			...engines.ribs('nozzles', 9, [-0.78, -0.6], 0, [0.12, 0.88], 0.012, 0.016),
			engines.panel('plating', [-0.8, -0.58], 0, [0.08, 0.92], 0.004),
			engines.band('crates', [-0.66, -0.63], 0.004),
			engines.band('trim', [-0.86, -0.84], 0.008)
		);
		for (const face of [2, 6])
			parts.push(
				engines.panel('hull', [-0.78, -0.6], face, [0.1, 0.9], 0.006),
				...engines.windows(2, [-0.76, -0.66], face, [0.2, 0.42])
			);
		for (const z of [0.09, -0.09])
			parts.push(
				block('trim', [0.33, -0.69, z], [0.07, 0.2, 0.07], { mirror: true, round: true }),
				block('plating', [0.33, -0.69, z], [0.075, 0.02, 0.075], {
					mirror: true,
					round: true,
					closeUp: true
				})
			);
		box('nozzles', 0.16, -0.885, 0, 0.24, 0.02, 0.24, 0.02);

		battery(0, 0.995, -0.08, 0.018);
		return finish(e, [[0.16, -0.89, 0, 0.1]], [], [0.36, -0.7, 0]);
	},
	CARGO
);
