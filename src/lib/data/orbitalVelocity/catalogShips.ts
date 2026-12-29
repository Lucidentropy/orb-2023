import { dinghyBoat } from './dinghy';
import { chandlerDrives } from './hallamRefit';
import { belly, clutter, funnel, lit, longGun, portholes, ribs, type Kit } from './kitParts';
import { blastWall, fieldBays, landingPad } from './landingPads';
import { blade, form, tailFin } from './hullForms';
import { lightBar, PATROL_PAINT, patrolHoops, wraparound } from './patrolLook';
import { CARGO, manifest, onSide, stow, taken } from './loads';
import { towerDeck } from './escorts';
import { mast, MIRROR, slab, type ShipDesign } from './shipParts';
import { beam, blend, solid, type Paint, type Point } from './solidParts';
import { flightDeck, island } from './sund';

import { design } from './catalogKit';
export { jitney } from './jitney';
export { handcart } from './handcart';
export { doorstop } from './doorstop';
export { azimuth } from './azimuth';
export { zenith } from './zenith';
export { picket } from './picket';
export { sledge } from './sledge';
export { bailiff } from './bailiff';
export { transit } from './transit';
export { sextant } from './sextant';

export const dinghy: ShipDesign = {
	...design(
		'dinghy',
		'Dinghy',
		'sund',
		1,
		'Bells',
		'A lifeboat for six, with a week of air and one small drive. Most ships carry a few and hope never to count them.',
		(k, e) => {
			dinghyBoat(k);
			return k.finish(e, [[0, -0.8, 0, 0.1]], [], [0.47, -0.42, 0.06]);
		}
	),
	notSold: true
};

/** The Chandler's stripes: a band around its bow and a leaning one on each side, broad and then thin. */
function chandlerStripes({ parts }: Kit) {
	const around = (color: Paint, aft: number, fore: number) => {
		const ring = (y: number): Point[] => {
			const share = (y - 0.7) / 0.06;
			const [w, h] = [
				Math.min(0.28, blend(0.28, 0.26, share)) + 0.009,
				Math.min(0.18, blend(0.18, 0.17, share)) + 0.009
			];
			return [
				[-w * 0.64, y, h],
				[w * 0.64, y, h],
				[w, y, h * 0.38],
				[w, y, -h * 0.49],
				[w * 0.71, y, -h],
				[-w * 0.71, y, -h],
				[-w, y, -h * 0.49],
				[-w, y, h * 0.38]
			];
		};
		parts.push(solid(color, ring(aft), ring(fore)));
	};
	around('faction', 0.712, 0.758);
	around('otherCrates', 0.69, 0.7);
	const leaning = (color: Paint, aft: number, fore: number) => {
		const loop = (x: number): Point[] => [
			[x, fore + 0.03, 0.1],
			[x, fore - 0.03, -0.06],
			[x, aft - 0.03, -0.06],
			[x, aft + 0.03, 0.1]
		];
		parts.push(solid(color, loop(0.309), loop(0.313), MIRROR));
	};
	leaning('faction', 0.33, 0.4);
	leaning('otherCrates', 0.295, 0.312);
}

export const chandler = design(
	'chandler',
	'Chandler',
	'hallam',
	4,
	'Drums',
	'A merchantman with a gun tub on each corner. It sells to captains whose routes are profitable because nobody else will fly them.',
	(k, e) => {
		const { parts, hull, panel, box, link, grille, battery, station, finish } = k;
		hull(
			[
				[0.96, 0.1, 0.07],
				[0.88, 0.2, 0.13],
				[0.76, 0.26, 0.17],
				[0.7, 0.28, 0.18],
				[-0.44, 0.28, 0.18],
				[-0.5, 0.3, 0.2],
				[-0.76, 0.3, 0.2],
				[-0.86, 0.22, 0.14]
			],
			0,
			'hull',
			24
		);
		// Four holds under hatch covers, with a rail down each side and a derrick over the second.
		for (let i = 0; i < 4; i++) {
			const y = 0.54 - i * 0.25;
			const color = i % 2 ? 'crates' : 'hull';
			box('plating', 0, y, 0.185, 0.34, 0.22, 0.02, 0.006);
			box(color, 0, y, 0.2, 0.3, 0.19, 0.022, 0.008);
			ribs(k, 'nozzles', 0, [y - 0.08, y + 0.08], 0.213, 0.3, 0.006, 5, 0.008, true);
			box('trim', 0.08, y, 0.216, 0.02, 0.17, 0.006, 0, true);
			grille(0.22, y, 0.19, 0.06, 0.12);
		}
		link([0.175, 0.66, 0.2], [0.175, -0.34, 0.2], 0.008, 'trim');
		box('plating', 0, 0.74, 0.185, 0.2, 0.1, 0.04, 0.01);
		parts.push(
			...island(-0.62, 0.2, [0.4, 0.24, 0.16]),
			mast([0, -0.68, 0.36], 0.18),
			mast([0.12, -0.6, 0.36], 0.08, MIRROR),
			mast([0, 0.415, 0.2], 0.2),
			beam('trim', [0, 0.415, 0.4], [0, 0.62, 0.28], 0.008, 0.005)
		);
		funnel(k, 0.1, -0.8, 0.2, 0.08, 0.07, 0.12);
		chandlerStripes(k);
		parts.push(
			...wraparound(towerDeck(-0.62, 0.2, [0.4, 0.24, 0.16]), [-0.575, -0.54], [16, 60], 11),
			...lightBar(-0.61, 0.352, 0.13)
		);
		// Gun tubs on sponsons, braced from below.
		for (const y of [0.58, -0.3]) {
			box('plating', 0.31, y, 0.06, 0.14, 0.18, 0.16, 0.025);
			box('hull', 0.31, y, 0.135, 0.16, 0.2, 0.02, 0.006);
			link([0.26, y, -0.14], [0.36, y, -0.02], 0.016, 'trim');
			box('crates', 0.31, y, 0.012, 0.146, 0.186, 0.02);
			ribs(k, 'nozzles', 0.383, [y - 0.07, y + 0.07], 0.06, 0.006, 0.12, 5, 0.012, true);
			station(0.32, y, 0.172, 0.045);
		}
		panel(
			'plating',
			[
				[0.27, 0.46],
				[0.31, 0.46],
				[0.31, -0.18],
				[0.27, -0.18]
			],
			-0.06,
			0.1
		);
		portholes(k, 0.312, [-0.14, 0.24], 0.06, 10, 0.012);
		portholes(k, 0.312, [-0.14, 0.24], 0.01, 10, 0.012);
		belly(k, [-0.74, 0.7], 0.24, -0.16, 0.06, 97);
		chandlerDrives(k);
		battery(0.09, 0.98, 0, 0.016);
		return finish(
			e,
			[
				[0.255, -0.885, 0, 0.088],
				[0, -0.88, 0.05, 0.042],
				[0, -0.88, -0.055, 0.042]
			],
			[
				[0.16, 0.84, -0.04, 0.018],
				[0.31, 0.3, -0.03, 0.014, true]
			],
			[0.4, -0.76, 0.05]
		);
	}
);

chandler.model.colors = { ...chandler.model.colors, ...PATROL_PAINT };

export const warden = design(
	'warden',
	'Warden',
	'corran',
	4,
	'Slots',
	'A frigate: the smallest ship a navy will send somewhere alone. It escorts convoys, shows the flag and holds a system until something bigger arrives.',
	(k, e) => {
		const { parts, shell, panel, box, pod, link, grille, battery, station, finish } = k;
		const h = shell(
			[
				[0.99, 0.025, 0.025, 0.035],
				[0.92, 0.055, 0.045, 0.06],
				[0.78, 0.09, 0.07, 0.085],
				[0.5, 0.13, 0.095, 0.105],
				[0.1, 0.16, 0.11, 0.115],
				[-0.4, 0.17, 0.115, 0.115],
				[-0.7, 0.16, 0.105],
				[-0.86, 0.11, 0.075]
			],
			0,
			0,
			0.28
		);
		parts.push(
			...h.windows(26, [-0.6, 0.66], [22, 26], MIRROR),
			...h.windows(18, [-0.4, 0.56], [9, 13], MIRROR),
			...island(-0.1, 0.11, [0.17, 0.26, 0.12]),
			...island(0.2, 0.105, [0.1, 0.12, 0.06]),
			mast([0, -0.16, 0.235], 0.18),
			mast([0.045, -0.04, 0.235], 0.09, MIRROR),
			...patrolHoops(h, 0.8, 0.06, 0.07, 0.009),
			h.hoop('plating', [0.6, 0.615], 0.009),
			h.hoop('plating', [0.93, 0.945], 0.006),
			...wraparound(
				towerDeck(-0.1, 0.11, [0.17, 0.26, 0.12]),
				[-0.052, -0.012],
				[18, 60],
				9,
				0.003
			),
			...wraparound(towerDeck(0.2, 0.105, [0.1, 0.12, 0.06]), [0.222, 0.24], [18, 60], 5, 0.002),
			...lightBar(-0.105, 0.223, 0.085)
		);
		// The armor belt, and a weather deck over it for the secondary guns.
		panel(
			'plating',
			[
				[0.09, 0.6],
				[0.25, 0.32],
				[0.27, -0.52],
				[0.09, -0.64]
			],
			-0.06,
			0.02,
			0.92
		);
		panel(
			'hull',
			[
				[0.12, 0.48],
				[0.235, 0.29],
				[0.25, -0.48],
				[0.12, -0.56]
			],
			0.02,
			0.03
		);
		portholes(k, 0.262, [-0.48, 0.28], -0.01, 22, 0.01);
		ribs(k, 'trim', 0.19, [-0.46, 0.26], 0.032, 0.1, 0.004, 16, 0.006, true);
		ribs(k, 'nozzles', 0.266, [-0.5, 0.3], -0.035, 0.008, 0.04, 12, 0.03, true);
		pod(0.32, -0.86, 0, 0.08, 0.48, 'hull');
		for (const [color, y, l] of [
			['faction', -0.52, 0.045],
			['otherCrates', -0.558, 0.01]
		] as const) {
			box(color, 0.32, y, 0.08, 0.103, l, 0.008);
			box(color, 0.402, y, -0.004, 0.008, l, 0.07);
		}
		for (const y of [-0.46, -0.62]) link([0.16, y + 0.03, 0], [0.32, y, 0], 0.032, 'hull');
		funnel(k, 0, -0.42, 0.115, 0.09, 0.12, 0.09);
		grille(0.07, -0.62, 0.11, 0.07, 0.12);
		box('plating', 0, 0.42, 0.1, 0.1, 0.12, 0.03, 0.01);
		box('plating', 0, -0.58, 0.108, 0.1, 0.1, 0.03, 0.01);
		clutter(k, 101, [0.02, 0.1], [-0.3, 0.12], 0.115, 0.018, 12);
		belly(k, [-0.7, 0.6], 0.12, -0.1, 0.045, 103);
		battery(0.04, 0.97, -0.03, 0.011);
		battery(0.11, 0.78, -0.04, 0.012);
		station(0, 0.42, 0.128, 0.03);
		station(0, -0.58, 0.136, 0.03);
		station(0.185, 0.06, 0.044, 0.026);
		return finish(
			e,
			[
				[0.32, -0.86, 0, 0.06],
				[0, -0.86, 0, 0.07]
			],
			[
				[0.11, 0.8, -0.04, 0.014],
				[0.28, 0.1, -0.02, 0.011, true],
				[0.4, -0.6, 0, 0.011, true]
			],
			[0.4, -0.5, 0]
		);
	}
);

warden.model.colors = { ...warden.model.colors, ...PATROL_PAINT };

const droverDesign = design(
	'drover',
	'Drover',
	'vey',
	5,
	'Drums',
	'A fast freighter with twelve sealed canisters slung along its sides. It carries half a bulk load and arrives a week sooner.',
	(k, e, length, details) => {
		const { parts, box, battery, station, finish } = k;
		// One smooth fuselage, pale above and graphite below, with a long tapered nose.
		const h = form([
			[1, 0.006, 0.004, -0.014, -0.024, 1],
			[0.96, 0.034, 0.022, -0.01, -0.036, 0.92],
			[0.86, 0.072, 0.052, -0.004, -0.064, 0.86],
			[0.68, 0.104, 0.078, 0, -0.088, 0.8],
			[0.36, 0.12, 0.092, 0, -0.096, 0.76],
			[-0.3, 0.13, 0.096, 0, -0.1, 0.74],
			[-0.62, 0.148, 0.104, 0, -0.1, 0.74],
			[-0.84, 0.122, 0.086, 0, -0.082, 0.78],
			[-0.88, 0.104, 0.072, 0, -0.068, 0.82]
		]);
		parts.push(
			...h.body('hull'),
			h.patch('trim', [-0.88, 0.97], [-168, -12], 0.002),
			h.patch('accent', [-0.8, 0.9], [-9, -7], 0.0035),
			h.seam(0.6),
			...[-0.2, 0.2].map((y) => h.seam(y, [-180, 180])),
			...flightDeck(h, 0.93, length),
			// One unbroken band of tinted glass down each side, with cabin lights behind it.
			h.patch('glass', [-0.42, 0.84], [14, 26], 0.004, { ...MIRROR, gloss: 1 }),
			...h.windows(30, [-0.36, 0.8], [17, 23], MIRROR)
		);
		// A dorsal fairing that sweeps up into the fin.
		const spine = form([
			[0.24, 0.01, 0.092, 0.07, 0.07, 1],
			[0.06, 0.05, 0.118, 0.07, 0.07, 0.9],
			[-0.5, 0.06, 0.13, 0.07, 0.07, 0.86],
			[-0.82, 0.04, 0.11, 0.07, 0.07, 0.9]
		]);
		parts.push(...spine.body('hull'), spine.patch('trim', [-0.7, 0.04], [82, 98], 0.002));
		parts.push(
			...tailFin(0.25, { rear: -0.84, front: -0.5, z: 0.12, sweep: 0.14, thick: 0.014, seed: 29 })
		);
		// Swept wings, plain but for a marked tip.
		const wing = blade({
			front: [
				[0.14, -0.43, 0.02],
				[0.62, -0.72, 0.02]
			],
			back: [
				[0.14, -0.8, 0.02],
				[0.62, -0.87, 0.02]
			],
			thick: [0.036, 0.01]
		});
		parts.push(
			wing.body('hull'),
			wing.body('faction', [0.88, 1], 0.002),
			wing.body('trim', [0, 0.06], 0.002)
		);
		// A faired sponson down each side, holding six capsules in a row.
		const sponson = form(
			[
				[0.56, 0.012, 0.004, -0.024, -0.04, 1],
				[0.5, 0.05, 0.02, -0.024, -0.064, 0.9],
				[-0.5, 0.05, 0.02, -0.024, -0.064, 0.9],
				[-0.58, 0.02, 0.006, -0.024, -0.04, 1]
			],
			0.17
		);
		parts.push(...sponson.body('trim'), sponson.patch('accent', [-0.46, 0.48], [-6, 6], 0.003));
		const load = manifest(details, 12, { own: 0.5 });
		box('plating', 0.24, -0.43, 0.05, 0.05, 0.05, 0.09, 0.006);
		for (let i = 0; i < 6; i++) {
			const y = 0.42 - i * 0.17;
			for (const end of [-0.05, 0.05]) {
				box('trim', 0.23, y + end, -0.04, 0.08, 0.014, 0.016, 0.003);
				box('accent', 0.272, y + end, -0.034, 0.006, 0.014, 0.016, 0, true);
			}
			const can = form(
				[
					[y + 0.076, 0.016, 0.054, 0.016, -0.02, 0.8],
					[y + 0.058, 0.05, 0.088, 0.016, -0.056, 0.8],
					[y - 0.058, 0.05, 0.088, 0.016, -0.056, 0.8],
					[y - 0.076, 0.016, 0.054, 0.016, -0.02, 0.8]
				],
				0.24
			);
			for (const [n, side] of [1, -1].entries()) {
				const slot = load[i * 2 + n];
				if (!slot.aboard) continue;
				parts.push(
					...(slot.kind === 'own'
						? onSide(
								[
									...can.body(details.seed ? slot.paint : 'crates'),
									can.hoop('trim', [y + 0.04, y + 0.046], 0.0025),
									can.hoop('trim', [y - 0.046, y - 0.04], 0.0025),
									can.patch('windows', [y - 0.03, y + 0.03], [-4, 4], 0.003, { light: 'steady' })
								],
								side
							)
						: stow(slot, [0.24 * side, y, 0.022], [0.104, 0.15, 0.124]))
				);
			}
		}
		// Smooth engine nacelles with a lit ring around each intake.
		const nacelle = form(
			[
				[-0.42, 0.024, 0.044, 0.02, -0.004, 1],
				[-0.48, 0.062, 0.078, 0.02, -0.038, 0.95],
				[-0.8, 0.068, 0.084, 0.02, -0.044, 0.95],
				[-0.87, 0.056, 0.072, 0.02, -0.032, 1]
			],
			0.37
		);
		parts.push(
			...nacelle.body('hull'),
			nacelle.patch('trim', [-0.87, -0.46], [-160, -20], 0.002),
			nacelle.hoop('accent', [-0.52, -0.508], 0.003),
			nacelle.hoop('trim', [-0.84, -0.82], 0.004)
		);
		box('windows', 0, 0.1, -0.098, 0.02, 0.5, 0.004, 0, true);
		battery(0, 0.997, -0.04, 0.01);
		station(0, 0.34, 0.11, 0.026);
		station(0, -0.2, 0.15, 0.026);
		station(0.24, -0.43, 0.104, 0.026);
		return finish(
			e,
			[
				[0.37, -0.86, 0.02, 0.055],
				[0, -0.86, 0, 0.075]
			],
			[
				[0.09, 0.84, -0.03, 0.012],
				[0.32, -0.2, -0.02, 0.011, true]
			],
			[0.62, -0.8, 0.02]
		);
	},
	CARGO
);

/** Vey's flagship freighter wears gloss paint in pearl and graphite rather than the yard's plating. */
export const drover = {
	...droverDesign,
	model: {
		...droverDesign.model,
		finish: 2,
		colors: {
			...droverDesign.model.colors,
			hull: [0.8, 0.8, 0.79],
			trim: [0.17, 0.18, 0.2],
			plating: [0.1, 0.105, 0.115],
			crates: [0.5, 0.52, 0.55],
			glass: [0.01, 0.025, 0.04]
		}
	}
} satisfies ShipDesign;

export const mortar = design(
	'mortar',
	'Mortar',
	'harrow',
	5,
	'Spikes',
	'What the Shoals Cooperative sends when talking to a station hasn’t worked. It has six long guns in two stepped galleries, and enough armor to stay in front of a station until they have finished with it.',
	(k, e) => {
		const { parts, hull, panel, box, pod, link, grille, station, finish } = k;
		hull(
			[
				[0.94, 0.1, 0.06],
				[0.88, 0.17, 0.095],
				[0.74, 0.25, 0.14],
				[0.5, 0.29, 0.165],
				[0.44, 0.32, 0.185],
				[0.08, 0.33, 0.19],
				[0.02, 0.36, 0.21],
				[-0.5, 0.37, 0.21],
				[-0.56, 0.34, 0.19],
				[-0.76, 0.32, 0.18],
				[-0.86, 0.25, 0.14]
			],
			0,
			'hull',
			24
		);
		// Three layers of plate over the bow, each set back from the one below.
		for (const [i, inset] of [0, 0.03, 0.06].entries()) {
			panel(
				i === 1 ? 'hull' : 'plating',
				[
					[0.04, 0.9 - inset * 2],
					[0.24 - inset, 0.7 - inset],
					[0.29 - inset, 0.14 + inset],
					[0.04, 0.2 + inset]
				],
				0.1 + i * 0.03,
				0.2 + i * 0.016,
				0.9
			);
		}
		ribs(k, 'nozzles', 0.12, [0.3, 0.6], 0.236, 0.12, 0.008, 8, 0.012, true);
		panel(
			'crates',
			[
				[0.06, 0.7],
				[0.14, 0.64],
				[0.14, 0.61],
				[0.06, 0.67]
			],
			0.232,
			0.237
		);
		// The gun decks: a sponson each side with a gallery of windows along its edge.
		panel(
			'hull',
			[
				[0.27, 0.56],
				[0.62, 0.14],
				[0.62, -0.42],
				[0.27, -0.62]
			],
			-0.11,
			0.02,
			0.9
		);
		panel(
			'plating',
			[
				[0.3, 0.44],
				[0.58, 0.1],
				[0.58, -0.38],
				[0.3, -0.52]
			],
			0.02,
			0.032
		);
		portholes(k, 0.612, [-0.38, 0.1], -0.02, 18, 0.011);
		portholes(k, 0.612, [-0.38, 0.1], -0.06, 18, 0.011);
		ribs(k, 'nozzles', 0.45, [-0.44, -0.04], 0.036, 0.22, 0.008, 12, 0.012, true);
		for (const [x, y, z] of [
			[0.37, 0.82, 0.075],
			[0.455, 0.62, 0.07],
			[0.54, 0.42, 0.065]
		])
			longGun(k, x, y, z, 0.6, 0.021, x - 0.07);
		// Magazines behind the guns, and the hoists that feed them.
		for (const y of [-0.12, -0.3]) {
			box('plating', 0.44, y, 0.06, 0.2, 0.14, 0.06, 0.012);
			box('crates', 0.44, y, 0.094, 0.12, 0.08, 0.008);
			link([0.3, y, 0.1], [0.4, y, 0.08], 0.012, 'trim');
		}
		parts.push(
			...island(-0.3, 0.21, [0.22, 0.26, 0.13]),
			...island(0.14, 0.19, [0.12, 0.12, 0.06]),
			mast([0, -0.36, 0.34], 0.15),
			mast([0.06, -0.24, 0.34], 0.08, MIRROR)
		);
		for (const y of [-0.56, -0.68]) funnel(k, 0.13, y, 0.19, 0.085, 0.085, 0.1);
		grille(0.26, -0.62, 0.185, 0.08, 0.16);
		clutter(k, 113, [0.02, 0.3], [-0.5, -0.06], 0.21, 0.022, 22);
		clutter(k, 117, [0.02, 0.2], [-0.84, -0.74], 0.17, 0.022, 8);
		// Skirts hung along the flanks.
		for (const y of [0.3, 0.02, -0.26, -0.54])
			parts.push(
				slab(
					y === 0.02 ? 'hull' : 'plating',
					[
						[y + 0.12, -0.17],
						[y + 0.12, 0],
						[y - 0.12, 0],
						[y - 0.12, -0.17]
					],
					0.635,
					0.014,
					MIRROR
				)
			);
		pod(0.42, -0.86, -0.03, 0.085, 0.36, 'plating');
		link([0.3, -0.7, -0.03], [0.42, -0.7, -0.03], 0.04, 'hull');
		belly(k, [-0.78, 0.74], 0.3, -0.17, 0.075, 127);
		// Recoil spades under the sponsons, and a magazine hatch on each.
		for (const y of [0.2, -0.3]) {
			box('plating', 0.46, y, -0.135, 0.22, 0.2, 0.05, 0.012);
			box('nozzles', 0.46, y, -0.165, 0.16, 0.14, 0.014);
			ribs(k, 'trim', 0.46, [y - 0.08, y + 0.08], -0.165, 0.2, 0.016, 5, 0.008, true);
		}
		clutter(k, 131, [0.3, 0.58], [-0.5, 0.36], -0.11, 0.022, 18, -1);
		station(0, 0.5, 0.25, 0.036);
		station(0.17, -0.06, 0.218, 0.032);
		station(0, -0.8, 0.165, 0.032);
		return finish(
			e,
			[
				[0.42, -0.86, -0.03, 0.06],
				[0.13, -0.86, 0, 0.09]
			],
			[
				[0.19, 0.88, -0.05, 0.016],
				[0.63, -0.1, -0.05, 0.013, true],
				[0.5, -0.7, -0.03, 0.013, true]
			],
			[0.63, -0.3, 0]
		);
	}
);

const caravanDesign = design(
	'caravan',
	'Caravan',
	'hallam',
	5,
	'Slots',
	'A freighter with three landing pads on its roof and room below for a dozen fighters. Convoys club together to hire one rather than pay for an escort each.',
	(k, e, _length, details) => {
		const { parts, hull, panel, box, link, grille, battery, station, finish } = k;
		hull(
			[
				[0.97, 0.07, 0.05],
				[0.92, 0.14, 0.09],
				[0.82, 0.2, 0.125],
				[0.6, 0.24, 0.14],
				[-0.56, 0.24, 0.14],
				[-0.62, 0.26, 0.16],
				[-0.8, 0.25, 0.15],
				[-0.87, 0.19, 0.11]
			],
			0,
			'hull',
			24
		);
		// The flight deck: three pads that ride down into the hangar, with blast walls between them.
		box('plating', 0, 0.09, 0.148, 0.44, 1.2, 0.03, 0.01);
		box('hull', 0, 0.09, 0.158, 0.4, 1.16, 0.014, 0.004);
		for (const y of [0.52, 0.17, -0.18]) landingPad(k, y, 0.162, 0.136);
		for (const y of [0.35, 0, -0.35]) {
			blastWall(k, y, 0.164, 0.2, 0.03);
			box('plating', 0.17, y, 0.168, 0.09, 0.09, 0.012, 0.004);
			box('crates', 0.17, y + 0.052, 0.166, 0.09, 0.006, 0.004, 0, true);
		}
		for (const y of [0.6, 0.44, 0.25, 0.09, -0.1, -0.26]) {
			box('nozzles', 0.178, y, 0.168, 0.05, 0.05, 0.006);
			ribs(k, 'trim', 0.178, [y - 0.02, y + 0.02], 0.172, 0.044, 0.004, 4, 0.004, true);
			parts.push(lit(0.148, y, 0.168, 0.005, 0.03, 0.004));
		}
		link([0.212, 0.68, 0.172], [0.212, -0.5, 0.172], 0.004, 'trim');
		ribs(k, 'trim', 0.212, [-0.5, 0.68], 0.168, 0.006, 0.012, 32, 0.004, true);
		// Rows of small fighter bays along both sides behind forcefields, under the hangar's cabins.
		box('plating', 0.262, 0.08, 0.108, 0.07, 1.06, 0.02, 0.006);
		fieldBays(k, 0.244, [0.08, 0.016], [11, 2], [0.078, 0.04], 0.03);
		portholes(k, 0.297, [-0.42, 0.58], 0.108, 60, 0.006);
		clutter(k, 139, [0.25, 0.29], [-0.4, 0.56], 0.118, 0.014, 20);
		// Freight cells slung below the hangar, reaching out past its sides.
		const cells = manifest(details, 16, { own: 0.4 });
		box('plating', 0.25, 0, -0.118, 0.12, 1.3, 0.014, 0.004);
		for (let i = 0; i < 8; i++) {
			const y = 0.56 - i * 0.16;
			for (const end of [-0.074, 0.074])
				box('trim', 0.27, y + end, -0.12, 0.15, 0.01, 0.024, 0.002);
			for (const [n, side] of [1, -1].entries()) {
				const slot = cells[i * 2 + n];
				if (!slot.aboard) continue;
				const color = details.seed
					? slot.paint
					: (['crates', 'otherCrates', 'trim'] as const)[i % 3];
				const cell = taken(parts, () => {
					box(color, 0.262, y, -0.17, 0.15, 0.132, 0.09, 0.012);
					box('plating', 0.262, y, -0.17, 0.156, 0.014, 0.096, 0, true);
					box('nozzles', 0.34, y, -0.17, 0.006, 0.1, 0.06, 0, true);
					box('trim', 0.32, y, -0.123, 0.018, 0.09, 0.006, 0, true);
				});
				parts.push(
					...(slot.kind === 'own'
						? onSide(cell, side)
						: stow(slot, [0.262 * side, y, -0.172], [0.15, 0.134, 0.096]))
				);
			}
		}
		if (details.seed) {
			const pads = details.seed % 3 ? [-0.18, 0.17] : [-0.18];
			const deck = manifest(details, pads.length * 6, { own: 0 });
			for (const [i, slot] of deck.entries()) {
				const [column, row] = [(i % 3) - 1, Math.floor((i % 6) / 3)];
				if (slot.aboard)
					parts.push(
						...stow(
							slot,
							[column * 0.074, pads[Math.floor(i / 6)] + (row - 0.5) * 0.1, 0.21],
							[0.064, 0.092, 0.062]
						)
					);
			}
		}
		box('plating', 0, -0.03, -0.17, 0.2, 1.3, 0.1, 0.02);
		ribs(k, 'nozzles', 0, [-0.66, 0.6], -0.225, 0.19, 0.016, 16, 0.014);
		link([0.06, 0.6, -0.235], [0.06, -0.66, -0.235], 0.01, 'trim');
		clutter(k, 137, [0.01, 0.08], [-0.6, 0.56], -0.22, 0.02, 20, -1);
		parts.push(
			...island(-0.6, 0.165, [0.22, 0.2, 0.14]),
			...island(-0.42, 0.165, [0.1, 0.08, 0.06]),
			mast([0, -0.66, 0.305], 0.16),
			mast([0.07, -0.56, 0.305], 0.08, MIRROR)
		);
		panel(
			'plating',
			[
				[0.04, 0.84],
				[0.16, 0.72],
				[0.16, 0.66],
				[0.04, 0.72]
			],
			0.12,
			0.15,
			0.9
		);
		funnel(k, 0.14, -0.76, 0.15, 0.07, 0.07, 0.1);
		grille(0.14, -0.66, 0.166, 0.06, 0.08);
		for (const y of [0.35, 0, -0.35]) station(0.17, y, 0.196, 0.026);
		battery(0, 0.99, 0, 0.012);
		return finish(
			e,
			[[0.12, -0.87, 0, 0.075]],
			[
				[0.13, 0.88, -0.04, 0.014],
				[0.25, 0.64, -0.06, 0.011, true],
				[0.26, -0.66, -0.08, 0.011, true]
			],
			[0.26, -0.72, 0.05]
		);
	},
	CARGO
);

/** The Caravan's glass is the blue of its bays' forcefields. */
export const caravan = {
	...caravanDesign,
	faction: 'gold',
	model: {
		...caravanDesign.model,
		colors: { ...caravanDesign.model.colors, glass: [0.05, 0.3, 0.85] }
	}
} satisfies ShipDesign;

export const crucible = design(
	'crucible',
	'Crucible',
	'harrow',
	6,
	'Spikes',
	'An armored cruiser with a hull on each side to take the first hits. Harrow forges one a year, and Strata buys it.',
	(k, e) => {
		const { parts, hull, panel, box, link, grille, battery, station, finish } = k;
		hull(
			[
				[0.975, 0.035, 0.03],
				[0.9, 0.075, 0.055],
				[0.74, 0.115, 0.08],
				[0.5, 0.14, 0.095],
				[0.46, 0.155, 0.105],
				[0.02, 0.165, 0.11],
				[-0.02, 0.19, 0.125],
				[-0.52, 0.2, 0.125],
				[-0.58, 0.18, 0.11],
				[-0.86, 0.15, 0.09]
			],
			0,
			'hull',
			20
		);
		hull(
			[
				[0.58, 0.02, 0.02],
				[0.5, 0.045, 0.04],
				[0.34, 0.07, 0.06],
				[0.3, 0.08, 0.068],
				[-0.42, 0.09, 0.072],
				[-0.48, 0.08, 0.062],
				[-0.82, 0.075, 0.058]
			],
			0.31,
			'plating',
			14
		);
		// Decks between the hulls, on three pairs of struts with windows along their edges.
		panel(
			'hull',
			[
				[0.12, 0.34],
				[0.3, 0.24],
				[0.3, -0.64],
				[0.12, -0.64]
			],
			-0.035,
			0.03
		);
		panel(
			'plating',
			[
				[0.16, 0.26],
				[0.27, 0.2],
				[0.27, -0.6],
				[0.16, -0.6]
			],
			0.03,
			0.037
		);
		for (const y of [0.18, -0.2, -0.56]) {
			box('plating', 0.22, y, 0, 0.2, 0.08, 0.1, 0.015);
			link([0.15, y, -0.06], [0.31, y, -0.05], 0.014, 'trim');
		}
		ribs(k, 'nozzles', 0.215, [-0.56, 0.18], 0.04, 0.1, 0.005, 26, 0.008, true);
		portholes(k, 0.392, [-0.4, 0.28], 0.02, 34, 0.007);
		portholes(k, 0.392, [-0.4, 0.28], -0.02, 34, 0.007);
		portholes(k, 0.172, [0.06, 0.44], 0.03, 20, 0.007);
		// Slabs laid over the bow and the side hulls.
		for (const [i, inset] of [0, 0.02].entries())
			panel(
				i ? 'hull' : 'plating',
				[
					[0.02, 0.86 - inset * 2],
					[0.1 - inset, 0.72 - inset],
					[0.13 - inset, 0.5 + inset],
					[0.02, 0.52 + inset]
				],
				0.06 + i * 0.02,
				0.1 + i * 0.012,
				0.9
			);
		panel(
			'hull',
			[
				[0.27, 0.3],
				[0.35, 0.3],
				[0.35, -0.4],
				[0.27, -0.4]
			],
			0.066,
			0.08,
			0.9
		);
		ribs(k, 'nozzles', 0.31, [-0.38, 0.28], 0.082, 0.07, 0.005, 20, 0.008, true);
		parts.push(
			...island(0.3, 0.105, [0.1, 0.12, 0.06]),
			...island(-0.26, 0.125, [0.18, 0.22, 0.14]),
			...island(-0.44, 0.125, [0.12, 0.1, 0.07]),
			mast([0, -0.3, 0.265], 0.14),
			mast([0.05, -0.2, 0.265], 0.07, MIRROR)
		);
		for (const y of [-0.62, -0.72]) funnel(k, 0.07, y, 0.105, 0.05, 0.06, 0.07);
		grille(0.215, -0.4, 0.04, 0.06, 0.1);
		grille(0.215, 0, 0.04, 0.06, 0.1);
		clutter(k, 139, [0.01, 0.15], [-0.2, 0], 0.125, 0.014, 14);
		clutter(k, 149, [0.01, 0.12], [0.06, 0.24], 0.11, 0.014, 12);
		clutter(k, 151, [0.16, 0.27], [-0.6, 0.2], 0.037, 0.012, 26);
		// Skirts along the outer hulls.
		for (let i = 0; i < 6; i++)
			parts.push(
				slab(
					i % 2 ? 'hull' : 'plating',
					[
						[0.26 - i * 0.12, -0.07],
						[0.26 - i * 0.12, 0.02],
						[0.15 - i * 0.12, 0.02],
						[0.15 - i * 0.12, -0.07]
					],
					0.404,
					0.008,
					MIRROR
				)
			);
		belly(k, [-0.8, 0.78], 0.15, -0.1, 0.045, 157);
		// Under the side hulls and the decks.
		box('hull', 0.31, -0.06, -0.085, 0.07, 0.7, 0.03, 0.01);
		ribs(k, 'nozzles', 0.31, [-0.4, 0.28], -0.09, 0.1, 0.03, 14, 0.008);
		link([0.34, 0.3, -0.1], [0.34, -0.44, -0.1], 0.006, 'trim');
		clutter(k, 163, [0.14, 0.28], [-0.6, 0.26], -0.035, 0.014, 26, -1);
		battery(0.025, 0.99, 0, 0.008);
		battery(0.09, 0.84, -0.02, 0.009);
		battery(0.31, 0.6, 0, 0.01);
		station(0, 0.6, 0.128, 0.02);
		station(0, 0.14, 0.123, 0.022);
		station(0, -0.82, 0.105, 0.022);
		for (const y of [0.1, -0.1, -0.5]) station(0.215, y, 0.052, 0.02);
		station(0.31, -0.2, 0.094, 0.02);
		return finish(
			e,
			[
				[0.31, -0.82, 0, 0.05],
				[0.1, -0.86, 0, 0.07]
			],
			[
				[0.09, 0.84, -0.04, 0.01],
				[0.4, 0.2, 0, 0.009, true],
				[0.4, -0.6, 0, 0.009, true]
			],
			[0.4, -0.4, 0]
		);
	}
);
