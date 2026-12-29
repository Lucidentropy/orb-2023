import { frameKit } from './facetShips';
import { drum } from './hullForms';
import { belly, canopy, clutter, funnel, ribs } from './kitParts';
import { CARGO, manifest, onSide, STAGES, stow, taken } from './loads';
import { block, mast, MIRROR, plate } from './shipParts';
import { chain, type Paint } from './solidParts';
import { armored, husk, truss, type Section } from './structures';
import { design } from './sund';

const POD = 0.335;
const AFT = -0.2;
const FIFTH = 0.212;

export const MOTH = design(
	'moth',
	'Moth',
	3,
	'Two long pressure bottles ride ahead of a tiny tug. The pilot looks forward through the gap in the truss.',
	'Bells',
	(_kit, engine, { load, seed }) => {
		const k = frameKit(173);
		const { parts, box, link, battery, station } = k;
		const fine = { ...MIRROR, closeUp: true };

		// The tug: flat plates bolted to a frame, with a push bar around its shoulders.
		k.hull(
			[
				[0.05, 0.09, 0.06],
				[-0.08, 0.158, 0.108],
				[-0.32, 0.194, 0.138],
				[-0.64, 0.18, 0.126],
				[-0.8, 0.136, 0.096]
			],
			0,
			'hull',
			20
		);
		for (const z of [-0.03, 0.03]) {
			box('nozzles', 0, 0.064, z, 0.2, 0.03, 0.022, 0.004);
			link([0.1, 0.062, z], [0.18, -0.09, z], 0.013, 'nozzles');
		}
		for (const x of [0.02, 0.06]) box('crates', x, 0.068, 0, 0.018, 0.026, 0.075, 0.003);
		// A hook and a winch below the cab, for whatever doesn't come in a bottle.
		parts.push(
			block('trim', [0, 0.1, -0.052], [0.05, 0.05, 0.05], { round: true }),
			block('plating', [0, 0.128, -0.052], [0.07, 0.01, 0.07], { round: true }),
			block('plating', [0, 0.074, -0.052], [0.07, 0.01, 0.07], { round: true }),
			...chain([0.03, 0.12, -0.07], [0.12, -0.08, -0.12], 0.02, 0.008)
		);
		canopy(k, -0.07, 0.108, 0.092, 0.095, 0.062);
		// Guard bars over the glass, and a rack of floodlights on the roof.
		for (const x of [0.018, 0.05])
			link([x, -0.056, 0.116], [x * 0.66, -0.106, 0.176], 0.0045, 'crates');
		box('plating', 0, -0.135, 0.18, 0.13, 0.016, 0.014, 0.002);
		for (const x of [0.02, 0.053]) {
			box('nozzles', x, -0.124, 0.186, 0.026, 0.018, 0.024, 0.003);
			box('windows', x, -0.1135, 0.186, 0.02, 0.004, 0.018);
		}
		// Toolboxes, stacks, a spare bottle and a ladder on the back of the tug.
		box('plating', 0, -0.42, 0.142, 0.2, 0.3, 0.016, 0.004);
		box('crates', 0.066, -0.31, 0.164, 0.044, 0.07, 0.034, 0.003);
		box('trim', 0.066, -0.31, 0.183, 0.046, 0.01, 0.005, 0, true);
		box('otherCrates', 0.066, -0.39, 0.16, 0.044, 0.05, 0.026, 0.003);
		box('nozzles', 0.066, -0.45, 0.158, 0.05, 0.05, 0.022, 0.003);
		k.grille(0, -0.42, 0.152, 0.06, 0.15);
		funnel(k, 0.1, -0.66, 0.12, 0.04, 0.05, 0.09);
		parts.push(
			block('otherCrates', [0.186, -0.32, 0.06], [0.04, 0.16, 0.04], { ...MIRROR, round: true }),
			...[-0.27, -0.37].map((y) =>
				block('trim', [0.186, y, 0.06], [0.045, 0.012, 0.045], { ...MIRROR, round: true })
			),
			mast([0.08, -0.2, 0.13], 0.16, MIRROR),
			mast([0, -0.7, 0.12], 0.12)
		);

		// The bottles, held by straps with a ratchet on each, in a cage of rails.
		const fore = AFT + FIFTH * load;
		const bottle = drum(
			[POD, 0],
			[
				[fore + 0.09, 0.094],
				[fore + 0.055, 0.13],
				[fore, 0.134],
				[-0.19, 0.134],
				[-0.27, 0.1]
			]
		);
		const cages = [1, -1].map((side) => {
			const slots = manifest({ load, seed: seed && seed * 2 + (side > 0 ? 1 : 0) }, STAGES, {
				own: 0
			});
			return { side, slots, bottled: !seed || slots[0].random() < 0.45 };
		});
		const patches = (
			[
				[0.68, 0.78, 58, 92, 'hull'],
				[0.44, 0.52, 20, 48, 'trim'],
				[0.25, 0.35, 78, 124, 'plating'],
				[0.04, 0.1, 40, 66, 'crates'],
				[0.5, 0.58, 214, 250, 'hull'],
				[0.1, 0.16, 280, 320, 'trim']
			] as [number, number, number, number, Paint][]
		)
			.filter(([, to]) => to < fore)
			.map(([from, to, right, left, color]) =>
				bottle.plate(color, [from, to], [right, left], 0.0045)
			);
		for (const { side, slots, bottled } of cages) {
			if (!load) continue;
			if (bottled) {
				const paint = seed ? slots[0].paint : 'otherCrates';
				parts.push(...onSide([...bottle.body(paint), ...patches], side));
				for (const y of [0.84, 0.62, 0.4, 0.18, -0.04, -0.18])
					if (y < fore)
						parts.push(
							...onSide(
								[
									bottle.hoop('nozzles', [y - 0.018, y + 0.018], 0.007),
									bottle.hoop('trim', [y - 0.007, y + 0.007], 0.011)
								],
								side
							)
						);
				continue;
			}
			for (const [i, slot] of slots.entries())
				if (slot.aboard)
					parts.push(
						...stow(slot, [POD * side, AFT + FIFTH * (i + 0.5), 0], [0.222, FIFTH * 0.92, 0.222])
					);
		}
		for (const y of [0.84, 0.62, 0.4, 0.18, -0.04, -0.18]) {
			const frame = taken(parts, () => {
				for (const z of [0.128, -0.128]) box('plating', POD, y, z, 0.27, 0.014, 0.012, 0.002);
				for (const x of [POD - 0.128, POD + 0.128])
					box('plating', x, y, 0, 0.012, 0.014, 0.262, 0.002);
			});
			for (const { side, bottled } of cages)
				if (y > fore || !load || !bottled) parts.push(...onSide(frame, side));
			box('plating', POD, y, 0.142, 0.05, 0.05, 0.022, 0.003);
			box('crates', POD, y, 0.156, 0.022, 0.034, 0.012, 0.002);
			box('plating', POD + 0.14, y, 0, 0.022, 0.05, 0.05, 0.003);
		}
		for (const [x, z] of [
			[0.112, 0.112],
			[-0.112, 0.112],
			[0.112, -0.112],
			[-0.112, -0.112]
		])
			link([POD + x, 0.88, z], [POD + x, -0.24, z], 0.0085, 'plating');
		// Hard caps on both ends, with a valve and a fender in front.
		const cap: Section[] = [
			[0.975, POD - 0.088, POD + 0.088, -0.088, 0.088],
			[0.95, POD - 0.118, POD + 0.118, -0.118, 0.118],
			[0.9, POD - 0.144, POD + 0.144, -0.144, 0.144]
		];
		parts.push(
			...husk('plating', cap, { cut: 0.6 }),
			...armored(['hull', 'crates'], cap.slice(1), 2, 0.004, { cut: 0.6, gap: 0.2 }),
			block('trim', [POD, 0.984, 0], [0.11, 0.024, 0.11], { ...MIRROR, round: true }),
			block('crates', [POD, 0.994, 0], [0.05, 0.02, 0.05], { ...MIRROR, round: true })
		);
		for (let i = 0; i < 8; i++) {
			const a = ((i + 0.5) / 8) * Math.PI * 2;
			parts.push(
				block(
					'nozzles',
					[POD + Math.cos(a) * 0.072, 0.978, Math.sin(a) * 0.072],
					[0.014, 0.012, 0.014],
					fine
				)
			);
		}

		// The spine between them: an open frame with cross braces and a pipe run.
		truss(k, 0, [0.04, 0.6], 0, [0.036, 0.032], 7, 0.0075);
		box('hull', 0, 0.61, 0, 0.1, 0.03, 0.09, 0.006);
		box('crates', 0, 0.628, 0, 0.06, 0.01, 0.05, 0.004);
		link([0.012, 0.05, 0.012], [0.012, 0.6, 0.012], 0.006, 'crates');
		link([0.012, 0.05, -0.012], [0.012, 0.6, -0.012], 0.006, 'nozzles');
		for (const y of [0.62, 0.4, 0.18, -0.04]) {
			for (const z of [-0.05, 0.05]) {
				link([0.03, y, z * 0.6], [POD - 0.12, y, z], 0.013, 'hull');
				if (y > 0) link([0.04, y - 0.02, z * 0.6], [POD - 0.12, y - 0.19, z], 0.008, 'trim');
			}
			box('plating', POD - 0.128, y, 0, 0.026, 0.06, 0.13, 0.004);
			box('plating', 0, y, 0, 0.086, 0.03, 0.08, 0.004);
		}

		// Engine pods in heavy guards, joined to the tug by a beam with stripes across it.
		box('plating', 0.2, -0.48, 0, 0.2, 0.24, 0.12, 0.008);
		box('hull', 0.2, -0.48, 0.064, 0.16, 0.2, 0.012, 0.003);
		for (let i = 0; i < 5; i++) {
			const y = -0.395 - i * 0.04;
			parts.push(
				plate(
					i % 2 ? 'nozzles' : 'crates',
					[
						[0.192, y],
						[0.206, y + 0.02],
						[0.206, y - 0.02],
						[0.192, y - 0.04]
					],
					[0.066, 0.073],
					MIRROR
				)
			);
		}
		k.hull(
			[
				[-0.265, 0.088, 0.088],
				[-0.33, 0.13, 0.12],
				[-0.7, 0.134, 0.122],
				[-0.81, 0.108, 0.09]
			],
			POD,
			'plating',
			11
		);
		const guard: Section[] = [
			[-0.34, POD - 0.12, POD + 0.146, -0.128, 0.128],
			[-0.7, POD - 0.12, POD + 0.15, -0.132, 0.132]
		];
		parts.push(
			...armored(['hull', 'hull', 'crates', 'hull'], guard, 4, 0.002, { cut: 0.5, gap: 0.36 })
		);
		k.grille(POD, -0.56, 0.139, 0.1, 0.14);
		for (const y of [-0.4, -0.5, -0.6]) {
			box('nozzles', POD + 0.156, y, 0.01, 0.022, 0.07, 0.07, 0.006);
			box('trim', POD + 0.168, y, 0.01, 0.004, 0.012, 0.074, 0, true);
		}
		for (const [z, r, color] of [
			[0.1, 0.01, 'trim'],
			[0.078, 0.007, 'crates']
		] as const) {
			link([0.17, -0.6, z + 0.01], [POD - 0.12, -0.68, z], r, color);
			link([POD - 0.12, -0.68, z], [POD - 0.06, -0.8, z - 0.01], r, color);
		}
		for (const y of [-0.76, -0.79])
			parts.push({
				ring: 0.098,
				tube: [0.02, 0.014],
				at: [POD, y - 0.02, 0],
				color: 'hull',
				mirror: true
			});

		belly(k, [-0.72, -0.08], 0.12, -0.128, 0.05, 401);
		clutter(k, 403, [0.02, 0.15], [-0.56, -0.24], 0.138, 0.02, 14);
		clutter(k, 409, [POD - 0.07, POD + 0.07], [-0.68, -0.38], -0.13, 0.022, 14, -1);
		ribs(k, 'trim', 0.2, [-0.57, -0.39], -0.064, 0.15, 0.014, 6, 0.012);

		battery(0, 0.68, 0);
		station(0, -0.55, 0.172);
		station(POD, -0.44, 0.16);
		return k.finish(
			engine,
			[
				[POD, -0.81, 0, 0.088],
				[0, -0.794, 0, 0.093]
			],
			[
				[POD + 0.1, 0.93, 0, 0.02],
				[0.49, 0.69, 0, 0.016, true]
			],
			[0.486, 0.811, 0]
		);
	},
	true,
	0,
	CARGO
);
