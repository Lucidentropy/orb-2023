import { frameKit } from './facetShips';
import { belly, clutter, portholes, ribs } from './kitParts';
import { mast, MIRROR, slab } from './shipParts';
import { beam, solid, spike } from './solidParts';
import { armored, house, husk, sectionAt, type Section } from './structures';
import { design } from './sund';

/** The jaws from their hooked tips back to the hull. */
const JAW: Section[] = [
	[0.985, 0.052, 0.074, -0.012, 0.012],
	[0.93, 0.07, 0.122, -0.03, 0.03],
	[0.82, 0.098, 0.172, -0.044, 0.044],
	[0.66, 0.112, 0.202, -0.056, 0.056],
	[0.44, 0.1, 0.216, -0.07, 0.072],
	[0.2, 0.076, 0.214, -0.086, 0.09],
	[-0.02, 0.06, 0.2, -0.094, 0.1]
];

export const CALIPER = design(
	'caliper',
	'Caliper',
	5,
	'The bow batteries sit on separate spars. Behind them, a pair of recessed service bays shelters the flight crews.',
	'Clusters',
	(_kit, engine) => {
		const k = frameKit(345);
		const { parts, box, link, battery, station } = k;
		const jaw = (y: number) => sectionAt(JAW, y);

		parts.push(
			...husk('nozzles', JAW),
			...armored(['hull', 'hull', 'plating'], JAW, 15, 0.005, { gap: 0.13 })
		);
		// Heavier plates over the outside of each jaw, every one lapping over the next.
		for (let i = 0; i < 6; i++) {
			const y = 0.76 - i * 0.115;
			const [, , out, low, high] = jaw(y);
			const [, , aft] = jaw(y - 0.13);
			parts.push(
				...husk(i % 3 === 1 ? 'plating' : 'hull', [
					[y + 0.05, out - 0.03, out + 0.006, low * 0.5, high * 0.5],
					[y, out - 0.034, out + 0.016, low * 0.82, high * 0.82],
					[y - 0.075, aft - 0.04, aft + 0.028, low * 0.9, high * 0.9]
				]),
				...husk(
					i % 3 === 1 ? 'crates' : 'trim',
					[
						[y - 0.02, out - 0.02, out + 0.021, low * 0.3, high * 0.3],
						[y - 0.07, aft - 0.02, aft + 0.031, low * 0.36, high * 0.36]
					],
					{ closeUp: true }
				)
			);
		}
		// A lit rail runs down the inside of each jaw between heavy clamps, with teeth at the tips.
		for (let i = 0; i < 11; i++) {
			const y = 0.8 - i * 0.056;
			const [, inner, , low, high] = jaw(y);
			box('plating', inner - 0.004, y, 0, 0.022, 0.02, (high - low) * 0.72, 0.004);
			box('trim', inner - 0.013, y, 0, 0.008, 0.012, (high - low) * 0.4, 0.002);
			const [, next] = jaw(y - 0.028);
			parts.push({
				color: 'windows',
				at: [next - 0.002, y - 0.028, 0],
				size: [0.016, 0.034, 0.014],
				light: 'steady',
				mirror: true
			});
		}
		for (const [y, reach] of [
			[0.955, 0.026],
			[0.905, 0.032],
			[0.85, 0.03]
		]) {
			const inner = jaw(y)[1];
			parts.push(
				spike('trim', [inner + 0.016, y - 0.012, 0], [inner - reach, y + 0.02, 0], 0.016, 0.012, {
					mirror: true
				})
			);
		}
		// Spines along the top and bottom of each jaw.
		for (const s of [-1, 1])
			for (let i = 0; i < 5; i++) {
				const y = 0.56 - i * 0.1;
				const [, l, r, low, high] = jaw(y);
				const top = s > 0 ? high : low;
				const x = (l + r) / 2;
				box('plating', x, y, top + s * 0.008, 0.05, 0.07, 0.016, 0.004);
				box(i % 2 ? 'crates' : 'nozzles', x, y, top + s * 0.017, 0.022, 0.05, 0.005);
				ribs(k, 'trim', x, [y - 0.024, y + 0.024], top + s * 0.019, 0.034, 0.005, 4, 0.004, true);
			}
		for (const z of [-0.018, 0, 0.018]) portholes(k, 0.243, [0.1, 0.24], z, 14, 0.007);

		// The throat, where the jaws' power comes together.
		k.hull(
			[
				[0.4, 0.034, 0.03],
				[0.32, 0.07, 0.07],
				[0.2, 0.1, 0.1]
			],
			0,
			'plating',
			14
		);
		parts.push(
			{ ring: 0.036, tube: [0.012, 0.03], at: [0, 0.405, 0], color: 'trim' },
			{ ring: 0.022, tube: [0.006, 0.02], at: [0, 0.41, 0], color: 'windows', light: 'steady' }
		);
		for (const z of [-0.03, 0.03]) link([0.018, 0.36, z * 0.6], [0.106, 0.45, z], 0.008, 'trim');

		k.hull([
			[0.22, 0.1, 0.1],
			[0.06, 0.15, 0.118],
			[-0.24, 0.18, 0.124],
			[-0.62, 0.17, 0.13],
			[-0.8, 0.14, 0.108],
			[-0.87, 0.1, 0.08]
		]);
		// Shoulders with the service bays let into their sides.
		const shoulder: Section[] = [
			[0.2, 0.18, 0.255, -0.05, 0.056],
			[0.13, 0.16, 0.322, -0.066, 0.076],
			[-0.13, 0.15, 0.345, -0.07, 0.08],
			[-0.26, 0.15, 0.3, -0.062, 0.07]
		];
		parts.push(
			...husk('plating', shoulder),
			...armored(['hull', 'hull', 'plating'], shoulder.slice(0, 2), 2, 0.004),
			...armored(['hull'], shoulder.slice(2), 2, 0.004)
		);
		box('nozzles', 0.337, 0, 0.004, 0.022, 0.21, 0.094);
		for (const z of [-0.048, 0.056]) box('hull', 0.34, 0, z, 0.032, 0.24, 0.012, 0.003);
		for (const y of [-0.115, 0.115]) box('hull', 0.34, y, 0.004, 0.034, 0.016, 0.112, 0.003);
		for (let i = -2; i <= 2; i++) {
			box('trim', 0.35, i * 0.044, 0.004, 0.012, 0.006, 0.092);
			for (const z of [-0.02, 0.012])
				box('plating', 0.348, 0.02 + i * 0.044, z, 0.012, 0.03, 0.006, 0, true);
			parts.push({
				color: 'windows',
				at: [0.35, 0.022 + i * 0.04, 0.04],
				size: [0.008, 0.026, 0.006],
				light: 'steady',
				mirror: true
			});
		}
		box('crates', 0.25, 0.004, 0.084, 0.11, 0.022, 0.006);
		k.grille(0.235, -0.16, 0.08, 0.09, 0.1);
		clutter(k, 311, [0.2, 0.31], [-0.12, -0.03], 0.08, 0.016, 10);

		// Drives in armored boxes, with blades that sweep forward.
		k.hull(
			[
				[-0.3, 0.05, 0.05, 0.01],
				[-0.38, 0.096, 0.1, 0.01],
				[-0.64, 0.11, 0.116, 0.01],
				[-0.82, 0.096, 0.092, 0.01]
			],
			0.268,
			'hull',
			12
		);
		for (const y of [-0.42, -0.53, -0.64])
			parts.push(
				...husk(y === -0.53 ? 'plating' : 'hull', [
					[y + 0.05, 0.34, 0.386, -0.05, 0.062],
					[y - 0.045, 0.34, 0.398, -0.062, 0.076]
				])
			);
		box('crates', 0.398, -0.53, 0.007, 0.006, 0.05, 0.07);
		k.grille(0.268, -0.55, 0.128, 0.12, 0.2);
		k.foil([0.36, -0.4, 0], [0.51, -0.3, -0.012], 0.26, 0.12, 0.016);
		parts.push(
			spike('trim', [0.508, -0.34, -0.012], [0.514, -0.16, -0.012], 0.007, 0.007, MIRROR),
			slab(
				'hull',
				[
					[-0.5, 0.11],
					[-0.62, 0.25],
					[-0.76, 0.25],
					[-0.8, 0.1]
				],
				0.33,
				0.018,
				{ ...MIRROR, lean: 0.35, foot: 0.11 }
			),
			slab(
				'crates',
				[
					[-0.602, 0.23],
					[-0.62, 0.252],
					[-0.762, 0.252],
					[-0.766, 0.23]
				],
				0.33,
				0.021,
				{ ...MIRROR, lean: 0.35, foot: 0.11 }
			)
		);

		// The citadel, with its bridge looking out between the jaws.
		parts.push(
			solid(
				'plating',
				[
					[-0.11, -0.12, 0.118],
					[0.11, -0.12, 0.118],
					[0.12, -0.6, 0.122],
					[-0.12, -0.6, 0.122]
				],
				[
					[-0.08, -0.17, 0.142],
					[0.08, -0.17, 0.142],
					[0.095, -0.57, 0.146],
					[-0.095, -0.57, 0.146]
				]
			)
		);
		const roof = house(k, -0.24, 0.142, [0.13, 0.22, 0.086], 3, 0.0075, { seed: 41 });
		parts.push(
			mast([0.03, -0.4, roof], 0.1, MIRROR),
			mast([0, -0.42, roof], 0.15),
			beam('trim', [-0.05, -0.38, roof + 0.05], [0.05, -0.38, roof + 0.05], 0.004)
		);
		box('trim', 0, -0.35, roof + 0.014, 0.09, 0.018, 0.02, 0.004);
		box('plating', 0, -0.35, roof + 0.006, 0.03, 0.04, 0.012);
		k.grille(0, -0.52, 0.15, 0.13, 0.09);
		for (const y of [-0.68, -0.74, -0.8]) box('plating', 0, y, 0.112, 0.16, 0.022, 0.03, 0.006);

		belly(k, [-0.72, 0.1], 0.13, -0.122, 0.04, 317);
		clutter(k, 319, [0.2, 0.31], [-0.2, 0.12], -0.07, 0.016, 14, -1);
		clutter(k, 323, [0.22, 0.32], [-0.76, -0.4], -0.104, 0.017, 14, -1);
		for (const y of [0.02, 0.14, 0.26])
			link([0.05, y, -0.09], [0.13, y + 0.03, -0.098], 0.008, 'trim');

		// Long guns outside each jaw, and short ones tucked under them.
		box('plating', 0.196, 0.7, 0, 0.034, 0.26, 0.036, 0.007);
		box('trim', 0.196, 0.86, 0, 0.018, 0.12, 0.018, 0.004);
		box('plating', 0.196, 0.945, 0, 0.026, 0.05, 0.026, 0.005);
		box('crates', 0.196, 0.79, 0, 0.037, 0.018, 0.039);
		ribs(k, 'nozzles', 0.196, [0.6, 0.77], 0, 0.037, 0.039, 6, 0.006, true);
		battery(0.196, 0.99, 0, 0.012);
		box('plating', 0.232, 0.56, -0.026, 0.028, 0.2, 0.028, 0.005);
		battery(0.232, 0.72, -0.026, 0.011);
		station(0.146, 0.71, 0.079, 0.026);
		station(0.279, 0.075, 0.1, 0.032);
		station(0.268, -0.73, 0.136);
		return k.finish(
			engine,
			[
				[0.268, -0.8, 0.01, 0.086],
				[0, -0.84, 0, 0.05]
			],
			[
				[0.232, 0.44, 0.03, 0.013],
				[0.392, -0.66, 0, 0.015, true]
			],
			[0.508, -0.3, -0.01]
		);
	},
	true
);
