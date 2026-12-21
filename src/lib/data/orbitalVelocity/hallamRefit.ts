import type { ModelPart } from '$lib/types/orbitalVelocity';
import { clutter, portholes, ribs, type Kit } from './kitParts';
import { mast, MIRROR, plate } from './shipParts';
import { frameKit } from './facetShips';
import { house, husk, panes } from './structures';
import { yard } from './sund';

/** The Tanker's bow: a plated hull with a tall bridge right across it and fuel booms folded alongside. */
export function tankerBow(): ModelPart[] {
	const k = frameKit(200);
	const { parts, box, link } = k;
	k.hull(
		[
			[0.985, 0.08, 0.05, -0.03],
			[0.95, 0.125, 0.085, -0.016],
			[0.87, 0.156, 0.118],
			[0.7, 0.16, 0.124],
			[0.64, 0.11, 0.1]
		],
		0,
		'hull',
		26
	);
	const roof = house(k, 0.89, 0.108, [0.27, 0.17, 0.14], 4, 0.0105, { seed: 91, narrows: 0.05 });
	// Bridge wings reach out over the tanks, so a pilot can see down both sides when docking.
	const wing = 0.206;
	box('hull', 0.17, 0.815, wing, 0.16, 0.052, 0.03, 0.005);
	box('plating', 0.17, 0.815, wing + 0.018, 0.17, 0.062, 0.008, 0.002);
	box('plating', 0.17, 0.815, wing - 0.018, 0.16, 0.056, 0.006, 0.002);
	parts.push(
		...panes([0.242, 0.8412, wing - 0.009], [0.13, 0.8412, wing - 0.009], [0, 0, 0.018], [8, 1], {
			seed: 95,
			dark: 0.1,
			mirror: true
		}),
		...panes([0.2505, 0.795, wing - 0.009], [0.2505, 0.836, wing - 0.009], [0, 0, 0.018], [3, 1], {
			seed: 96,
			dark: 0,
			mirror: true
		}),
		mast([0.06, 0.74, roof], 0.1, MIRROR),
		mast([0, 0.73, roof], 0.15),
		...husk(
			'plating',
			[
				[0.79, -0.05, 0.05, roof, roof + 0.02],
				[0.74, -0.05, 0.05, roof, roof + 0.026]
			],
			{ mirror: false }
		)
	);
	link([0.235, 0.815, wing - 0.02], [0.15, 0.815, 0.08], 0.008, 'trim');
	box('trim', 0, 0.765, roof + 0.034, 0.12, 0.014, 0.018, 0.003);
	box('crates', 0, 0.79, roof + 0.004, 0.2, 0.01, 0.006);
	box('windows', 0.254, 0.8, wing + 0.012, 0.006, 0.01, 0.01);

	// Fuel booms with a coupling on the end of each, and the socket under the bow that takes one.
	for (const z of [-0.03, 0.03]) {
		link([0.176, 0.66, z], [0.166, 0.9, z], 0.011, 'trim');
		box('crates', 0.166, 0.91, z, 0.03, 0.026, 0.03, 0.006);
		box('nozzles', 0.166, 0.926, z, 0.02, 0.01, 0.02);
		for (const y of [0.7, 0.8]) box('plating', 0.168, y, z, 0.026, 0.016, 0.032, 0.003);
	}
	parts.push(
		{ ring: 0.036, tube: [0.012, 0.024], at: [0, 0.984, -0.03], color: 'crates' },
		{ ring: 0.022, tube: [0.008, 0.02], at: [0, 0.986, -0.03], color: 'plating' }
	);
	box('windows', 0.062, 0.982, -0.02, 0.016, 0.008, 0.012);
	for (const z of [0.05, 0.02]) portholes(k, 0.161, [0.72, 0.86], z, 9, 0.009);
	box('plating', 0, 0.8, -0.13, 0.15, 0.22, 0.026, 0.006);
	ribs(k, 'trim', 0, [0.71, 0.89], -0.144, 0.13, 0.008, 9, 0.007);
	clutter(k, 353, [0.02, 0.12], [0.68, 0.9], -0.12, 0.016, 12, -1);
	return parts;
}

/** The Heavy freighter's underside: a keel, loading doors under each bay, pipes and landing lights. */
export function freighterBelly(): ModelPart[] {
	const k = yard();
	const { parts, box, link, panel } = k;
	const z = -0.158;
	box('hull', 0, 0.05, z - 0.012, 0.09, 1.3, 0.03, 0.01);
	box('plating', 0, 0.05, z - 0.03, 0.05, 1.22, 0.016, 0.006);
	ribs(k, 'trim', 0, [-0.55, 0.65], z - 0.034, 0.066, 0.014, 20, 0.008);
	for (const [i, y] of [0.57, 0.31, 0.05, -0.21, -0.47].entries()) {
		// A pair of doors that open downward, with hinges, rams and a stripe along the edge.
		box('nozzles', 0.17, y, z - 0.002, 0.23, 0.226, 0.012);
		for (const s of [-1, 1]) {
			box('plating', 0.17 + s * 0.055, y, z - 0.01, 0.1, 0.206, 0.012, 0.003);
			box(i % 2 ? 'otherCrates' : 'crates', 0.17 + s * 0.055, y, z - 0.017, 0.07, 0.02, 0.004);
			box('trim', 0.17 + s * 0.11, y, z - 0.012, 0.012, 0.2, 0.018, 0.003);
			ribs(
				k,
				'hull',
				0.17 + s * 0.055,
				[y - 0.09, y + 0.09],
				z - 0.018,
				0.084,
				0.005,
				6,
				0.008,
				true
			);
			link(
				[0.17 + s * 0.1, y + 0.05, z - 0.02],
				[0.17 + s * 0.03, y + 0.05, z - 0.02],
				0.005,
				'trim'
			);
		}
		for (let n = 0; n < 6; n++) {
			const x = 0.075 + n * 0.036;
			parts.push(
				plate(
					n % 2 ? 'nozzles' : 'crates',
					[
						[x, y + 0.108],
						[x + 0.018, y + 0.12],
						[x + 0.036, y + 0.12],
						[x + 0.018, y + 0.108]
					],
					[z - 0.014, z - 0.004],
					{ ...MIRROR, closeUp: true }
				)
			);
		}
		for (const off of [-0.075, 0.075])
			parts.push({
				color: 'windows',
				at: [0.17, y + off, z - 0.017],
				size: [0.01, 0.022, 0.006],
				light: 'steady',
				mirror: true
			});
		// A frame between this bay and the next.
		const gap = y - 0.13;
		box('hull', 0.17, gap, z - 0.012, 0.25, 0.02, 0.026, 0.005);
		link([0.045, gap, z - 0.03], [0.28, gap, z - 0.008], 0.009, 'trim');
	}
	for (const [x, r, color] of [
		[0.062, 0.007, 'crates'],
		[0.05, 0.005, 'trim']
	] as const)
		link([x, 0.68, z - 0.022], [x, -0.6, z - 0.022], r, color);
	for (const y of [0.44, -0.08]) {
		box('plating', 0.056, y, z - 0.026, 0.036, 0.04, 0.02, 0.005);
		box('trim', 0.056, y, z - 0.038, 0.018, 0.018, 0.008, 0.002);
	}

	// Below the engine room.
	box('plating', 0, -0.79, z, 0.56, 0.27, 0.03, 0.008);
	for (const x of [0.1, 0.215]) {
		box('nozzles', x, -0.79, z - 0.016, 0.09, 0.2, 0.008);
		ribs(k, 'trim', x, [-0.88, -0.7], z - 0.021, 0.084, 0.006, 12, 0.006);
	}
	box('crates', 0, -0.79, z - 0.018, 0.05, 0.2, 0.01, 0.003);
	panel(
		'plating',
		[
			[0.02, 0.95],
			[0.1, 0.92],
			[0.16, 0.74],
			[0.02, 0.7]
		],
		-0.135,
		-0.1
	);
	portholes(k, 0.09, [0.76, 0.9], -0.137, 6, 0.01);
	clutter(k, 359, [0.02, 0.24], [-0.68, -0.64], z, 0.018, 8, -1);
	clutter(k, 367, [0.02, 0.12], [0.74, 0.9], -0.134, 0.016, 10, -1);
	return parts;
}

/** The Chandler's drives: an armored nacelle on each side, fed and cooled from the hull between them. */
export function chandlerDrives(k: Kit & Pick<ReturnType<typeof frameKit>, 'hull'>): void {
	const { parts, box, link } = k;
	const x = 0.255;
	k.hull(
		[
			[-0.42, 0.07, 0.08],
			[-0.49, 0.125, 0.135],
			[-0.76, 0.13, 0.14],
			[-0.85, 0.108, 0.116]
		],
		x,
		'plating',
		9
	);
	for (const [y, color] of [
		[-0.515, 'hull'],
		[-0.6, 'crates'],
		[-0.685, 'hull']
	] as const) {
		parts.push(
			...husk(
				color,
				[
					[y + 0.034, x - 0.12, x + 0.138, -0.142, 0.142],
					[y - 0.034, x - 0.12, x + 0.142, -0.146, 0.146]
				],
				{ cut: 0.42 }
			)
		);
		box('nozzles', x + 0.143, y, 0, 0.006, 0.044, 0.12);
		ribs(k, 'trim', x + 0.146, [y - 0.02, y + 0.02], 0, 0.005, 0.11, 4, 0.004, true);
	}
	box('nozzles', x, -0.425, 0, 0.124, 0.014, 0.13);
	for (const z of [-0.04, 0, 0.04]) box('trim', x, -0.416, z, 0.126, 0.01, 0.01);
	// Radiators stand on top, with coolant looping back to the hull.
	for (const off of [-0.05, 0, 0.05]) {
		box('trim', x + off, -0.66, 0.165, 0.008, 0.2, 0.05, 0.002);
		box('crates', x + off, -0.66, 0.192, 0.01, 0.19, 0.005);
	}
	for (const y of [-0.57, -0.75]) box('plating', x, y, 0.156, 0.13, 0.014, 0.03, 0.003);
	for (const [y, r] of [
		[-0.53, 0.012],
		[-0.565, 0.008]
	]) {
		link([0.13, y, 0.205], [x - 0.06, y, 0.185], r, 'trim');
		link([x - 0.06, y, 0.185], [x - 0.02, y, 0.13], r, 'trim');
	}
	// Thrust collars, and the rams that steer each nozzle.
	for (const [y, r, color] of [
		[-0.862, 0.106, 'hull'],
		[-0.882, 0.112, 'trim'],
		[-0.902, 0.104, 'plating']
	] as const)
		parts.push({ ring: r, tube: [0.022, 0.014], at: [x, y, 0], color, mirror: true });
	for (let i = 0; i < 6; i++) {
		const a = ((i + 0.5) / 6) * Math.PI * 2;
		const [c, s] = [Math.cos(a), Math.sin(a)];
		link([x + c * 0.118, -0.83, s * 0.122], [x + c * 0.11, -0.93, s * 0.11], 0.008, 'trim');
	}
	// The frame that takes the push, across the stern.
	for (const z of [-0.09, 0.09]) {
		box('hull', 0, -0.872, z, 0.32, 0.024, 0.03, 0.006);
		link([0.02, -0.885, z * 0.4], [0.16, -0.875, z], 0.01, 'crates');
	}
	for (const z of [-0.1, -0.13])
		link([0.1, -0.4, z - 0.07], [x - 0.02, -0.55, z - 0.02], 0.011, 'trim');
	clutter(k, 373, [x - 0.08, x + 0.08], [-0.78, -0.5], -0.142, 0.02, 14, -1);
}
