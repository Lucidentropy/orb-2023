import { frameKit } from './facetShips';
import { belly, clutter, portholes, ribs } from './kitParts';
import { CARGO, manifest, onSide, stow, taken } from './loads';
import { mast, MIRROR } from './shipParts';
import type { Paint } from './solidParts';
import { armored, house, husk, panes, type Section } from './structures';
import { design } from './sund';

const ROWS = 9;
const PITCH = 0.134;

export const WAYBILL = design(
	'waybill',
	'Waybill',
	5,
	'Four tractor pods pull a train of sealed cassettes. Each rank unloads sideways so a stop need only take a few minutes.',
	'Slots',
	(_kit, engine, details) => {
		const k = frameKit(448);
		const { parts, box, link, battery, station } = k;

		// The tractor: a blunt head with a bridge as wide as its shoulders.
		k.hull(
			[
				[0.985, 0.055, 0.04, -0.012],
				[0.94, 0.108, 0.078, -0.006],
				[0.86, 0.132, 0.104],
				[0.64, 0.14, 0.112],
				[0.54, 0.11, 0.094],
				[0.43, 0.075, 0.075]
			],
			0,
			'hull',
			26
		);
		const roof = house(k, 0.872, 0.1, [0.19, 0.17, 0.092], 4, 0.0052, { seed: 61, narrows: 0.1 });
		box('hull', 0.115, 0.828, 0.152, 0.07, 0.03, 0.018, 0.003);
		box('plating', 0.115, 0.828, 0.163, 0.074, 0.034, 0.006, 0.001);
		box('windows', 0.15, 0.828, 0.152, 0.003, 0.02, 0.006);
		parts.push(
			mast([0.03, 0.75, roof], 0.09, MIRROR),
			mast([0, 0.73, roof], 0.14),
			// Rows of cabins along the flanks.
			...[-0.03, -0.012, 0.006, 0.024].flatMap((z, i) =>
				panes([0.142, 0.645, z], [0.134, 0.855, z], [0, 0, 0.014], [38, 1], {
					seed: 70 + i,
					dark: 0.4,
					mirror: true
				})
			)
		);
		box('trim', 0, 0.77, roof + 0.012, 0.07, 0.012, 0.016, 0.003);
		box('crates', 0, 0.958, 0.07, 0.12, 0.012, 0.006);
		box('plating', 0.05, 0.985, -0.012, 0.03, 0.02, 0.03, 0.004);
		box('windows', 0.05, 0.996, -0.012, 0.018, 0.003, 0.014);

		// Tractor pods, held wide so their exhaust passes outside the train.
		const pod = 0.335;
		for (const s of [-1, 1]) {
			const z = s * 0.125;
			k.hull(
				[
					[0.9, 0.05, 0.045, z],
					[0.85, 0.078, 0.072, z],
					[0.6, 0.084, 0.08, z],
					[0.52, 0.066, 0.062, z]
				],
				pod,
				'plating',
				9
			);
			const armor: Section[] = [
				[0.85, pod - 0.078, pod + 0.078, z - 0.072, z + 0.072],
				[0.62, pod - 0.084, pod + 0.084, z - 0.08, z + 0.08]
			];
			parts.push(...armored(['hull', 'hull', 'crates', 'hull'], armor, 4, 0.007, { gap: 0.22 }));
			box('nozzles', pod, 0.905, z, 0.082, 0.014, 0.07);
			ribs(k, 'trim', pod, [0.9, 0.916], z, 0.086, 0.006, 1, 0.006);
			for (const off of [-0.024, 0, 0.024]) box('trim', pod, 0.912, z + off, 0.084, 0.006, 0.006);
			k.grille(pod, 0.7, z + s * 0.088, 0.1, 0.12);
			box('hull', pod + 0.09, 0.7, z, 0.02, 0.16, 0.05, 0.005);
			box('faction', pod + 0.1, 0.7, z, 0.004, 0.12, 0.024);
			for (const y of [0.56, 0.585]) box('trim', pod, y, z, 0.156, 0.01, 0.15, 0.02);

			// Arms from the shoulders, with a second pair pulling on the coupling.
			parts.push(
				...husk('hull', [
					[0.8, 0.1, 0.27, z * 0.5 - 0.022, z * 0.5 + 0.022],
					[0.67, 0.1, 0.27, z * 0.5 - 0.03, z * 0.5 + 0.03]
				])
			);
			link([0.1, 0.64, z * 0.3], [0.29, 0.6, z], 0.02, 'trim');
			link([0.05, 0.42, z * 0.4], [0.275, 0.56, z * 0.9], 0.016, 'hull');
			link([0.05, 0.45, z * 0.4], [0.275, 0.595, z * 0.9], 0.006, 'crates');
		}
		box('plating', pod, 0.7, 0, 0.05, 0.14, 0.12, 0.012);
		box('trim', pod, 0.7, 0, 0.056, 0.02, 0.11, 0.012);

		// The coupling and the yoke that takes the whole train's weight.
		box('plating', 0, -0.25, 0, 0.142, 1.41, 0.153, 0.02);
		for (const [y, r, color] of [
			[0.44, 0.1, 'hull'],
			[0.415, 0.116, 'trim'],
			[0.39, 0.134, 'plating']
		] as const)
			parts.push({ ring: r, at: [0, y, 0], tube: [0.02, 0.02], color });
		for (const s of [-1, 1]) {
			box('hull', 0, 0.368, s * 0.135, 0.36, 0.016, 0.13, 0.012);
			box('trim', 0.084, 0.38, s * 0.135, 0.1, 0.01, 0.08, 0.008);
			box('crates', 0.084, 0.386, s * 0.135, 0.03, 0.006, 0.07);
			link([0.02, 0.44, s * 0.05], [0.15, 0.376, s * 0.17], 0.01, 'trim');
			// Tow rails run the length of the train, to the tail.
			link([0.186, 0.38, s * 0.082], [0.186, -0.87, s * 0.082], 0.008, 'trim');
		}
		box('hull', 0.2, 0.368, 0, 0.2, 0.016, 0.13, 0.012);

		const load = manifest(details, ROWS * 6, { own: 0.45 });
		for (let i = 0; i < ROWS; i++) {
			const y = 0.287 - i * PITCH;
			for (const [j, [x, z]] of [
				[0.084, 0.137],
				[0.084, -0.137],
				[0.189, 0]
			].entries()) {
				const s = Math.sign(z);
				const fixed = !i && !j;
				for (const [n, side] of [1, -1].entries()) {
					const slot = load[i * 6 + j * 2 + n];
					if (!slot.aboard && !fixed) continue;
					if (slot.kind !== 'own' && !fixed) {
						parts.push(
							...stow(
								slot,
								s ? [x * side, y, z] : [0.234 * side, y, 0],
								s ? [0.158, 0.12, 0.132] : [0.142, 0.12, 0.128]
							)
						);
						continue;
					}
					const c: Paint =
						details.seed && !fixed
							? slot.paint
							: (['hull', 'otherCrates', 'trim', 'plating', 'crates', 'hull', 'plating'] as const)[
									(i * 3 + j * 2) % 7
								];
					const cassette = taken(parts, () => {
						box(c, x, y, z, s ? 0.166 : 0.225, 0.122, 0.13, 0.008);
						if (s) {
							box('nozzles', x, y, z + s * 0.066, 0.13, 0.1, 0.004);
							ribs(k, c, x, [y - 0.05, y + 0.05], z + s * 0.069, 0.126, 0.006, 8, 0.007, true);
							box('trim', x, y, z + s * 0.071, 0.014, 0.1, 0.006, 0, true);
							ribs(k, 'nozzles', 0.168, [y - 0.05, y + 0.05], z, 0.003, 0.1, 8, 0.005, true);
						} else {
							box('nozzles', 0.302, y, 0, 0.004, 0.1, 0.106);
							ribs(k, c, 0.305, [y - 0.05, y + 0.05], 0, 0.006, 0.1, 8, 0.007, true);
							for (const off of [-0.02, 0.02])
								box('trim', 0.308, y + off, 0, 0.004, 0.005, 0.106, 0, true);
							box('windows', 0.306, y - 0.042, 0.055, 0.004, 0.008, 0.005, 0, true);
						}
					});
					parts.push(...onSide(cassette, side));
				}
			}
			// A frame between each rank and the next, with a lock on every corner.
			const gap = y - PITCH / 2;
			for (const s of [-1, 1]) {
				box('plating', 0, gap, s * 0.137, 0.342, 0.01, 0.136, 0.004);
				box('crates', 0.166, gap, s * 0.196, 0.018, 0.016, 0.018, 0.003);
			}
			box('plating', 0.19, gap, 0, 0.23, 0.01, 0.136, 0.004);
			box('crates', 0.3, gap, 0.058, 0.014, 0.016, 0.018, 0.003);
			box('crates', 0.3, gap, -0.058, 0.014, 0.016, 0.018, 0.003);
		}

		// The tail: a bulkhead that clamps the train shut, a lookout and a pair of pushers.
		const tail = 0.287 - PITCH * (ROWS - 0.5);
		for (const s of [-1, 1]) {
			box('hull', 0, tail - 0.012, s * 0.137, 0.35, 0.02, 0.144, 0.014);
			for (const x of [0.04, 0.13]) {
				box('trim', x, tail + 0.012, s * 0.212, 0.026, 0.06, 0.014, 0.004);
				box('crates', x, tail - 0.012, s * 0.214, 0.03, 0.02, 0.016, 0.004);
			}
		}
		box('hull', 0.2, tail - 0.012, 0, 0.23, 0.02, 0.144, 0.014);
		for (const z of [-0.04, 0.04]) {
			box('trim', 0.312, tail + 0.012, z, 0.014, 0.06, 0.026, 0.004);
			box('crates', 0.314, tail - 0.012, z, 0.016, 0.02, 0.03, 0.004);
		}
		k.hull(
			[
				[tail - 0.016, 0.15, 0.15],
				[tail - 0.05, 0.17, 0.165],
				[tail - 0.105, 0.156, 0.15],
				[tail - 0.128, 0.11, 0.11]
			],
			0,
			'hull',
			40
		);
		const aft = tail - 0.11;
		box('plating', 0.215, tail - 0.056, 0, 0.12, 0.07, 0.1, 0.014);
		box('hull', 0.235, tail - 0.056, 0, 0.09, 0.05, 0.11, 0.014);
		box('faction', 0.281, tail - 0.056, 0, 0.004, 0.034, 0.05);
		for (const s of [-1, 1]) {
			link([0.12, tail - 0.024, s * 0.14], [0.24, tail - 0.024, s * 0.05], 0.01, 'trim');
			link([0.05, aft, s * 0.1], [0.05, tail - 0.02, s * 0.19], 0.007, 'trim');
		}
		const lookout = 0.158;
		box('plating', 0, tail - 0.06, lookout + 0.012, 0.13, 0.07, 0.036, 0.005);
		box('hull', 0, tail - 0.056, lookout + 0.036, 0.11, 0.05, 0.026, 0.004);
		box('plating', 0, tail - 0.056, lookout + 0.051, 0.118, 0.058, 0.005);
		parts.push(
			...panes(
				[-0.05, tail - 0.082, lookout + 0.028],
				[0.05, tail - 0.082, lookout + 0.028],
				[0, 0, 0.016],
				[16, 1],
				{
					seed: 83,
					dark: 0.1
				}
			),
			...panes(
				[0.056, tail - 0.08, lookout + 0.028],
				[0.056, tail - 0.034, lookout + 0.028],
				[0, 0, 0.016],
				[7, 1],
				{
					seed: 85,
					mirror: true
				}
			),
			...panes([-0.07, aft - 0.021, 0.03], [0.07, aft - 0.021, 0.03], [0, 0, 0.03], [20, 3], {
				seed: 87
			}),
			mast([0.03, tail - 0.05, lookout + 0.05], 0.05, MIRROR)
		);
		for (let i = 0; i < 5; i++)
			box(i % 2 ? 'nozzles' : 'crates', 0.012 + i * 0.022, aft - 0.021, -0.04, 0.02, 0.006, 0.024);
		parts.push({
			color: 'leftLight',
			at: [0.14, aft + 0.01, 0.11],
			size: [0.012, 0.012, 0.012],
			light: 'steady',
			mirror: true
		});

		belly(k, [0.5, 0.86], 0.1, -0.1, 0.03, 347);
		clutter(k, 349, [0.02, 0.06], [-0.78, 0.3], -0.2, 0.012, 16, -1);
		portholes(k, 0.172, [tail - 0.09, tail - 0.03], 0.02, 6, 0.006);
		battery(0, 1, -0.022);
		station(0, 0.6, 0.14);
		station(0.084, 0.287, 0.232);
		station(0.1, tail - 0.07, 0.185);
		return k.finish(
			engine,
			[
				[pod, 0.52, 0.125, 0.05],
				[pod, 0.52, -0.125, 0.05],
				[0.225, tail - 0.09, 0, 0.028]
			],
			[
				[0.093, 0.9, -0.05, 0.012],
				[0.425, 0.64, 0.125, 0.013, true],
				[0.285, tail - 0.05, 0.03, 0.01, true]
			],
			[0.43, 0.6, 0.125]
		);
	},
	false,
	0,
	CARGO
);
