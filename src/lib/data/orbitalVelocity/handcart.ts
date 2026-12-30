import { design, type Kit } from './catalogKit';
import { cockpit } from './catalogParts';
import { drum, hose, LIT, near, nearBoth, steps } from './hullForms';
import { CARGO, manifest, onSide, stow, taken } from './loads';
import { prismHull, stationAt, type Station } from './prismHull';
import { block, mast, MIRROR } from './shipParts';
import { beam, solid, type Paint, type Point } from './solidParts';
import { truss } from './structures';

type Span = [number, number];

/** The cab: a square-nosed box for two, like a truck's. */
const CAB: Station[] = [
	[0.985, 0.178, 0.036, -0.13, 0.22],
	[0.955, 0.206, 0.092, -0.146, 0.2],
	[0.86, 0.22, 0.146, -0.152, 0.2],
	[0.485, 0.22, 0.152, -0.152, 0.2],
	[0.455, 0.196, 0.13, -0.134, 0.22]
];
/** The engine block behind the boxes. */
const BLOCK: Station[] = [
	[-0.5, 0.2, 0.13, -0.13, 0.25],
	[-0.55, 0.3, 0.19, -0.19, 0.2],
	[-0.81, 0.3, 0.19, -0.19, 0.2],
	[-0.87, 0.254, 0.152, -0.152, 0.25]
];
/** Where each row of boxes sits along the spine. */
const ROWS = [0.26, -0.04, -0.34];
const BOX: Point = [0.25, 0.26, 0.29];
const nearLit = { ...nearBoth, ...LIT };

function cargoBox({ parts }: Kit, paint: Paint, [x, y, z]: Point): void {
	const [w, l, h] = BOX;
	const add = (color: Paint, at: Point, size: Point, closeUp = true) =>
		parts.push(
			block(color, [x + at[0] * w, y + at[1] * l, z + at[2] * h], [size[0], size[1], size[2]], {
				...MIRROR,
				closeUp
			})
		);
	const post = 0.014;
	add(paint, [0, 0, 0], [w - 0.012, l - 0.012, h - 0.012], false);
	for (const sx of [-0.5, 0.5]) {
		for (const sz of [-0.5, 0.5]) add(paint, [sx * 0.95, 0, sz * 0.95], [post, l, post], false);
		for (const sy of [-0.5, 0.5]) add(paint, [sx * 0.95, sy * 0.95, 0], [post, post, h], false);
	}
	for (const sy of [-0.5, 0.5])
		for (const sz of [-0.5, 0.5]) add(paint, [0, sy * 0.95, sz * 0.95], [w, post, post], false);
	for (const sx of [-0.5, 0.5])
		for (const sy of [-0.5, 0.5])
			for (const sz of [-0.5, 0.5])
				add('trim', [sx * 0.95, sy * 0.95, sz * 0.95], [0.021, 0.024, 0.021]);
	for (const at of steps(11).slice(1, -1))
		add(paint, [0, (at - 0.5) * 0.98, 0.478], [w * 0.86, 0.01, 0.009]);
	for (const at of steps(10).slice(1, -1))
		for (const sy of [-0.478, 0.478])
			add(paint, [(at - 0.5) * 0.98, sy, 0], [0.01, 0.009, h * 0.86]);
	add('hull', [0.05, 0.22, 0.486], [w * 0.42, 0.036, 0.006]);
	add('nozzles', [0.05, 0.22, 0.496], [w * 0.32, 0.008, 0.004]);
	add('nozzles', [0.05, 0.27, 0.496], [w * 0.2, 0.006, 0.004]);
	add('nozzles', [0.482, 0, 0], [0.006, 0.005, h * 0.9]);
	for (const sy of [-0.34, -0.12, 0.12, 0.34]) {
		add('trim', [0.496, sy, 0], [0.007, 0.007, h * 0.86]);
		for (const sz of [-0.36, 0.36]) add('plating', [0.498, sy, sz], [0.011, 0.014, 0.014]);
	}
	for (const sy of [-0.23, 0.23]) add('trim', [0.502, sy, -0.08], [0.008, 0.042, 0.009]);
	for (const sy of [-0.46, 0.46])
		for (const sz of [-0.3, 0, 0.3]) add('plating', [0.49, sy, sz], [0.012, 0.012, 0.022]);
	add('hull', [0.488, 0.23, 0.24], [0.006, 0.05, 0.034]);
	add('crates', [0.488, -0.23, 0.24], [0.006, 0.03, 0.03]);
}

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
		const engines = prismHull(BLOCK);
		parts.push(...cab.body('hull'), ...engines.body('plating'));

		parts.push(
			...cockpit(0.92, stationAt(CAB, 0.8)[2], length, { seats: 2 }),
			cab.band('crates', [0.695, 0.735], 0.005),
			cab.band('crates', [0.745, 0.752], 0.004, near),
			cab.band('plating', [0.655, 0.662], 0.003, near),
			cab.band('trim', [0.462, 0.486], 0.007),
			cab.band('plating', [0.952, 0.958], 0.003, near),
			cab.panel('plating', [0.5, 0.95], 4, [0.08, 0.92], 0.005)
		);
		const crown = stationAt(CAB, 0.8)[2] + 5.2 / length;
		box('plating', 0, 0.826, crown + 0.006, 0.11, 0.014, 0.014, 0.003);
		for (const x of [0.015, 0.041])
			parts.push(block('windows', [x, 0.834, crown + 0.006], [0.019, 0.004, 0.009], nearLit));

		box('plating', 0, 0.978, -0.126, 0.38, 0.034, 0.05, 0.008);
		for (let i = 0; i < 5; i++) {
			const x = 0.025 + i * 0.036;
			parts.push(
				solid(
					'crates',
					[
						[x, 0.9965, -0.146],
						[x + 0.016, 0.9965, -0.146],
						[x + 0.03, 0.9965, -0.106],
						[x + 0.014, 0.9965, -0.106]
					],
					[
						[x, 0.998, -0.146],
						[x + 0.016, 0.998, -0.146],
						[x + 0.03, 0.998, -0.106],
						[x + 0.014, 0.998, -0.106]
					],
					nearBoth
				)
			);
		}
		box('nozzles', 0, 0.985, -0.046, 0.18, 0.01, 0.074, 0.004);
		for (let i = 0; i < 5; i++)
			box('trim', 0, 0.992, -0.074 + i * 0.014, 0.172, 0.006, 0.006, 0, true);
		box('plating', 0.135, 0.98, -0.046, 0.07, 0.018, 0.066, 0.006);
		for (const z of [-0.031, -0.061])
			parts.push(block('windows', [0.135, 0.991, z], [0.052, 0.005, 0.02], { ...MIRROR, ...LIT }));

		parts.push(
			cab.panel('nozzles', [0.502, 0.578], 2, [0.06, 0.95], 0.003, MIRROR),
			cab.panel('hull', [0.506, 0.574], 2, [0.08, 0.93], 0.008, MIRROR),
			cab.panel('plating', [0.514, 0.566], 2, [0.13, 0.42], 0.0095, MIRROR),
			cab.panel('glass', [0.519, 0.561], 2, [0.16, 0.39], 0.011, { ...MIRROR, gloss: 1 }),
			cab.panel('trim', [0.513, 0.523], 2, [0.52, 0.62], 0.014, nearBoth),
			cab.panel('trim', [0.594, 0.688], 2, [0.12, 0.47], 0.005, MIRROR),
			...[0.61, 0.641, 0.672].flatMap((y) => [
				cab.panel('nozzles', [y - 0.0135, y + 0.0135], 2, [0.16, 0.43], 0.007, nearBoth),
				cab.panel('windows', [y - 0.011, y + 0.011], 2, [0.18, 0.41], 0.0085, { ...MIRROR, ...LIT })
			]),
			cab.panel('hull', [0.594, 0.688], 2, [0.56, 0.95], 0.007, MIRROR),
			cab.panel('nozzles', [0.628, 0.654], 2, [0.62, 0.68], 0.0085, nearBoth),
			cab.panel('plating', [0.768, 0.84], 2, [0.52, 0.93], 0.004, MIRROR),
			...cab.ribs('trim', 6, [0.776, 0.832], 2, [0.56, 0.89], 0.006, 0.01, MIRROR),
			cab.panel('hull', [0.768, 0.84], 2, [0.1, 0.44], 0.006, MIRROR),
			cab.panel('trim', [0.862, 0.94], 2, [0.12, 0.42], 0.004, MIRROR),
			cab.panel('glass', [0.868, 0.934], 2, [0.16, 0.38], 0.006, { ...MIRROR, gloss: 1 }),
			cab.panel('hull', [0.862, 0.94], 2, [0.5, 0.92], 0.006, nearBoth),
			cab.panel('crates', [0.878, 0.898], 2, [0.62, 0.74], 0.0075, nearBoth),
			cab.panel('hull', [0.768, 0.85], 1, [0.15, 0.85], 0.005, nearBoth),
			cab.panel('hull', [0.5, 0.64], 1, [0.15, 0.85], 0.005, nearBoth),
			cab.panel('trim', [0.6, 0.64], 1, [0.3, 0.7], 0.008, nearBoth),
			cab.panel('trim', [0.496, 0.606], 0, [0.16, 0.84], 0.006),
			cab.panel('nozzles', [0.502, 0.6], 0, [0.19, 0.81], 0.008),
			...cab.ribs('plating', 8, [0.51, 0.592], 0, [0.19, 0.81], 0.006, 0.018),
			...[-1, 1].map((s) =>
				cab.panel('hull', [0.86, 0.945], 0, [0.5 + s * 0.38 - 0.08, 0.5 + s * 0.38 + 0.08], 0.005)
			),
			cab.panel('plating', [0.625, 0.68], 0, [0.08, 0.3], 0.007),
			cab.panel('trim', [0.635, 0.67], 0, [0.12, 0.26], 0.012, near),
			cab.panel('hull', [0.625, 0.68], 0, [0.7, 0.92], 0.007)
		);
		for (const z of [-0.128, -0.092]) box('trim', 0.226, 0.54, z, 0.022, 0.06, 0.007, 0, true);
		link([0.23, 0.582, -0.05], [0.23, 0.582, 0.07], 0.0035, 'trim');
		for (const y of [0.505, 0.54]) {
			const stack = drum(
				[0.172, 0.17],
				[
					[y + 0.013, 0.012],
					[y - 0.013, 0.012]
				]
			);
			parts.push(...stack.body('nozzles').map((part) => ({ ...part, ...near })));
		}
		parts.push(
			hose(
				'trim',
				[
					[0.19, 0.475, 0.02],
					[0.192, 0.475, 0.12],
					[0.186, 0.475, 0.2]
				],
				0.014,
				MIRROR
			),
			beam('nozzles', [0.186, 0.475, 0.19], [0.18, 0.465, 0.235], 0.018, 0.018, MIRROR),
			mast([0.1, 0.62, 0.15], 0.16, MIRROR),
			mast([0.125, 0.605, 0.15], 0.09, nearBoth)
		);

		truss(k, 0, [-0.54, 0.47], 0, [0.066, 0.062], 12, 0.011);
		box('nozzles', 0, -0.035, 0.066, 0.1, 1, 0.006);
		for (const at of steps(42).slice(1, -1))
			box('trim', 0, 0.465 - at * 1, 0.071, 0.094, 0.007, 0.005, 0, true);
		link([0.052, 0.465, 0.075], [0.052, -0.535, 0.075], 0.005, 'crates');
		for (const at of steps(10))
			link([0.066, 0.46 - at * 0.99, 0.066], [0.066, 0.46 - at * 0.99, 0.128], 0.0035, 'trim');
		link([0.066, 0.46, 0.128], [0.066, -0.53, 0.128], 0.005, 'trim');
		link([0.066, 0.46, 0.1], [0.066, -0.53, 0.1], 0.003, 'trim');
		parts.push(
			block('crates', [0.03, -0.035, -0.02], [0.03, 1, 0.03], { ...MIRROR, round: true }),
			block('trim', [0, -0.035, 0.02], [0.034, 1, 0.034], { round: true })
		);
		const load = manifest(details, ROWS.length * 2);
		ROWS.forEach((y, i) => {
			// A cradle: a frame across the spine with a clamp over each box.
			for (const end of [0.14, -0.14]) {
				box('plating', 0, y + end, -0.09, 0.71, 0.018, 0.02, 0.004);
				box('plating', 0, y + end, 0.03, 0.2, 0.018, 0.09, 0.004);
				link([0.1, y + end, 0.05], [0.35, y + end, -0.09], 0.007, 'trim');
			}
			box('plating', 0.18, y, -0.158, 0.36, 0.03, 0.022, 0.004);
			box('plating', 0.3, y, -0.158, 0.03, 0.29, 0.018, 0.004);
			box('trim', 0.103, y, 0.02, 0.016, 0.1, 0.05, 0.004);
			for (const [n, side] of [1, -1].entries()) {
				const slot = load[i * 2 + n];
				if (!slot.aboard) continue;
				const paint = details.seed ? slot.paint : i === 1 ? 'crates' : 'otherCrates';
				const cargo = taken(parts, () => cargoBox(k, paint, [0.235, y, 0]));
				const clamps = taken(parts, () => {
					for (const end of [0.139, -0.139]) {
						box('trim', 0.225, y + end, 0.149, 0.29, 0.014, 0.012, 0.002);
						box('trim', 0.367, y + end, 0, 0.012, 0.014, 0.31, 0.002);
						box('crates', 0.367, y + end, 0.142, 0.022, 0.022, 0.03, 0.003, true);
						box('nozzles', 0.376, y + end, -0.05, 0.01, 0.022, 0.05, 0.002, true);
						parts.push(block('windows', [0.367, y + end, 0.161], [0.01, 0.01, 0.006], nearLit));
					}
				});
				parts.push(
					...(slot.kind === 'own' ? onSide(cargo, side) : stow(slot, [0.235 * side, y, 0], BOX)),
					...onSide(clamps, side)
				);
			}
		});

		parts.push(
			engines.panel('trim', [-0.8, -0.58], 0, [0.05, 0.95], 0.006),
			engines.panel('nozzles', [-0.79, -0.59], 0, [0.08, 0.92], 0.008),
			...engines.ribs('plating', 14, [-0.782, -0.598], 0, [0.08, 0.92], 0.006, 0.024),
			...[0.32, 0.66].map((at) =>
				engines.panel('trim', [-0.79, -0.59], 0, [at, at + 0.02], 0.027, near)
			),
			engines.band('crates', [-0.574, -0.553], 0.006),
			engines.band('trim', [-0.845, -0.822], 0.01),
			engines.band('nozzles', [-0.815, -0.806], 0.004, near),
			engines.panel('hull', [-0.8, -0.7], 1, [0.08, 0.92], 0.006, MIRROR),
			engines.panel('hull', [-0.692, -0.58], 1, [0.08, 0.92], 0.006, MIRROR),
			engines.panel('trim', [-0.77, -0.73], 1, [0.3, 0.7], 0.01, nearBoth),
			...engines.ribs('nozzles', 6, [-0.67, -0.6], 1, [0.25, 0.75], 0.006, 0.0075, nearBoth),
			engines.panel('hull', [-0.8, -0.58], 2, [0.04, 0.96], 0.006, MIRROR),
			...engines.windows(3, [-0.675, -0.595], 2, [0.08, 0.2], MIRROR),
			engines.panel('nozzles', [-0.79, -0.7], 2, [0.07, 0.21], 0.0075, MIRROR),
			...engines.ribs('trim', 7, [-0.783, -0.707], 2, [0.07, 0.21], 0.005, 0.012, nearBoth),
			engines.panel('plating', [-0.8, -0.56], 4, [0.08, 0.92], 0.006)
		);
		for (const z of [0.045, -0.075]) {
			const tank = drum(
				[0.338, z],
				[
					[-0.565, 0.004],
					[-0.572, 0.022],
					[-0.588, 0.035],
					[-0.61, 0.039],
					[-0.77, 0.039],
					[-0.792, 0.035],
					[-0.808, 0.022],
					[-0.815, 0.004]
				]
			);
			parts.push(
				...tank.body('trim'),
				...[-0.625, -0.755].map((y) => tank.hoop('plating', [y - 0.008, y + 0.008], 0.005)),
				tank.hoop('crates', [-0.7, -0.68], 0.002, near),
				tank.plate('plating', [-0.72, -0.66], [70, 110], 0.006, near)
			);
			box('plating', 0.31, -0.69, z, 0.04, 0.17, 0.04, 0.004);
		}
		parts.push(
			hose(
				'crates',
				[
					[0.338, -0.575, 0.045],
					[0.338, -0.545, 0.03],
					[0.3, -0.53, 0.02],
					[0.24, -0.52, 0.02]
				],
				0.008
			),
			mast([0.22, -0.6, 0.18], 0.1, nearBoth)
		);
		for (const x of [0.115, 0.235]) box('plating', x, -0.5, 0.05, 0.03, 0.08, 0.1, 0.006);
		box('nozzles', 0.16, -0.885, 0, 0.24, 0.02, 0.24, 0.02);

		battery(0, 0.995, -0.08, 0.018);
		return finish(e, [[0.16, -0.89, 0, 0.1]], [], [0.386, -0.69, -0.015]);
	},
	CARGO
);
