import type { ModelPart } from '$lib/types/orbitalVelocity';
import { capitalDrive } from './capitalParts';
import {
	barrel,
	blade,
	cab,
	dressed,
	dice,
	drum,
	form,
	hose,
	lamps,
	LIT,
	near,
	nearBoth,
	steps,
	type Form,
	tailFin
} from './hullForms';
import {
	block,
	engineType,
	FINS,
	GLASS,
	MIRROR,
	pair,
	retroDrive,
	WINGS,
	type ShipDesign
} from './shipParts';
import { beam, blend, solid, type More, type Paint, type Point } from './solidParts';

export const CLIPPER: ShipDesign = {
	id: 'clipper',
	name: 'Clipper',
	maker: 'vey',
	tier: 4,
	description: 'A long, slim trader that outruns most of what it can’t fight.',
	model: {
		colors: { hull: [0.5, 0.5, 0.48], trim: [0.2, 0.22, 0.26] },
		details: {
			engine: engineType('Spikes'),
			wings: WINGS,
			holds: { label: 'Cargo hold length', min: 0.5, max: 1.2, step: 0.05, start: 1 },
			fins: FINS
		},
		build: ({ engine, wings, holds, fins }) => {
			const x = 0.5 * wings;
			const hull = form([
				[0.99, 0.008, -0.044, -0.052, -0.06],
				[0.92, 0.03, -0.018, -0.044, -0.072, 0.95],
				[0.76, 0.066, 0.03, -0.025, -0.092, 0.88],
				[0.55, 0.098, 0.074, -0.01, -0.108, 0.8],
				[0.3, 0.124, 0.106, 0, -0.118, 0.74],
				[0, 0.138, 0.122, 0, -0.122, 0.7],
				[-0.35, 0.14, 0.124, 0, -0.12, 0.7],
				[-0.6, 0.126, 0.112, 0, -0.106, 0.75],
				[-0.74, 0.098, 0.088, 0, -0.08, 0.85]
			]);
			// Long blisters on both sides that hold the cargo.
			const long = 0.38 * holds;
			const hold = form(
				[
					[long + 0.04, 0.02, 0.012, -0.02, -0.05],
					[long - 0.08, 0.058, 0.05, -0.02, -0.088, 0.78],
					[0.05, 0.082, 0.074, -0.02, -0.11, 0.66],
					[-long + 0.1, 0.082, 0.074, -0.02, -0.11, 0.66],
					[-long - 0.02, 0.066, 0.058, -0.02, -0.092, 0.75],
					[-long - 0.08, 0.034, 0.03, -0.02, -0.066]
				],
				0.148
			);
			const nacelle = drum(
				[x, -0.05],
				[
					[-0.26, 0.002],
					[-0.31, 0.024],
					[-0.4, 0.05],
					[-0.52, 0.071],
					[-0.68, 0.077],
					[-0.8, 0.07],
					[-0.87, 0.058]
				]
			);
			const out = (share: number) => 0.1 + (x - 0.1) * share;
			const main = capitalDrive(engine, [
				[x, -0.86, -0.05, 0.065],
				[0.07, -0.74, 0, 0.055]
			]);
			return {
				parts: [
					// Struts that sweep out and back to the engines.
					...dressed(
						{
							front: [
								[0.1, -0.06, 0.006],
								[out(0.35), -0.32, -0.006],
								[out(0.7), -0.47, -0.028],
								[x, -0.52, -0.05]
							],
							back: [
								[0.1, -0.7, 0.006],
								[out(0.35), -0.71, -0.006],
								[out(0.7), -0.75, -0.028],
								[x, -0.8, -0.05]
							],
							thick: [0.034, 0.018]
						},
						{ marked: 0, seed: 81, flap: [0.2, 0.7] }
					),
					...hull.body('hull'),
					...hull.plates(83, [-0.68, 0.3], [12, 70], [8, 2], MIRROR),
					hull.patch('plating', [0.3, 0.97], [208, 332], 0.003),
					hull.hoop('plating', [0.91, 0.985], 0.003),
					hull.hoop('accent', [0.4, 0.44], 0.006),
					hull.hoop('trim', [0.34, 0.36], 0.005),
					hull.patch('accent', [0.48, 0.88], [4, 12], 0.003, MIRROR),
					hull.seam(0.7, [0, 180]),
					hull.hoop('trim', [-0.71, -0.68], 0.006),
					...cab(
						hull,
						[
							[0.75, 52, 0.02, 0.044],
							[0.62, 42, 0.03, 0.108],
							[0.48, 38, 0.035, 0.13],
							[0.35, 42, 0.04, 0.132]
						],
						{ edge: 0.006, open: 1 }
					),
					// The spine, with a lit gallery along each side of it.
					...form([
						[0.38, 0.046, 0.13, 0.05, 0, 0.85],
						[0.25, 0.058, 0.15, 0.05, 0, 0.74],
						[-0.1, 0.06, 0.156, 0.05, 0, 0.7],
						[-0.45, 0.052, 0.148, 0.05, 0, 0.74],
						[-0.66, 0.02, 0.112, 0.05, 0]
					]).body('trim'),
					...hull.windows(9, [0.08, 0.32], [38, 46], MIRROR),
					hull.plate('plating', [0.02, 0.14], [70, 110], 0.04),
					...hull.louvre(6, [-0.6, -0.36], [28, 52], MIRROR),
					...hull.works(85, 14, [-0.62, 0.05], [56, 66], 0.022, MIRROR),
					...hold.body('plating'),
					...[0.72, 0.36, 0, -0.36, -0.72].map((share) =>
						hold.hoop('trim', [share * long - 0.011, share * long + 0.011], 0.007)
					),
					...hold.plates(87, [-long + 0.02, long - 0.12], [-50, 70], [4, 3]),
					// Loading doors.
					...[0.18, -0.18].map((share) =>
						hold.plate(
							'hull',
							[share * long - long * 0.13, share * long + long * 0.13],
							[-16, 34],
							0.011
						)
					),
					hose(
						'trim',
						[
							[0.11, -0.44, 0.06],
							[0.2, -0.5, 0.06],
							[out(0.6), -0.58, 0.03],
							[x - 0.05, -0.6, -0.02]
						],
						0.008
					),
					...nacelle.body('hull'),
					nacelle.patch('plating', [-0.36, -0.262], [0, 360], 0.002),
					nacelle.hoop('faction', [-0.5, -0.44], 0.004),
					nacelle.hoop('trim', [-0.84, -0.79], 0.007),
					nacelle.hoop('accent', [-0.6, -0.57], 0.005),
					...nacelle.plates(89, [-0.77, -0.62], [-90, 270], [1, 7]),
					nacelle.plate('plating', [-0.76, -0.63], [72, 108], 0.012),
					...tailFin(0.28 * fins, {
						z: 0.115,
						rear: -0.76,
						front: -0.3,
						thick: 0.016,
						sweep: 0.2,
						seed: 90
					}),
					...main.nozzles,
					...lamps(x + 0.076, -0.6, -0.05, 0.6)
				],
				engines: main.engines,
				hardpoints: {
					guns: pair(0.1, 0.5, -0.07),
					turrets: [
						[0, 0.24, 0.146],
						[0, -0.16, 0.155]
					]
				}
			};
		}
	}
};

export const BLOCKADE_RUNNER: ShipDesign = {
	id: 'blockade-runner',
	name: 'Blockade runner',
	maker: 'nightjar',
	tier: 4,
	description:
		'Gunmetal, rated for cargo, and never where the patrol was told. Four engines for leaving early.',
	model: {
		colors: {
			hull: [0.11, 0.118, 0.128],
			plating: [0.075, 0.08, 0.088],
			trim: [0.16, 0.165, 0.172],
			nozzles: [0.035, 0.036, 0.04],
			windows: [1, 0.72, 0.18]
		},
		details: {
			engine: engineType('Drums'),
			wings: { label: 'Wingspan', min: 0.8, max: 1.3, step: 0.05, start: 1 },
			belly: { label: 'Hull width', min: 0.7, max: 1.4, step: 0.05, start: 1 },
			barrels: { label: 'Barrel length', min: 0.5, max: 1.3, step: 0.05, start: 1 }
		},
		build: ({ engine, wings, belly, barrels }) => {
			const thick = 0.85 + 0.15 * belly;
			const tip = 0.56 * wings;
			// Nightjar turns its hulls on a lathe, so this is all smooth curves.
			const slice = ([y, r]: number[]) => [y, r * thick, r * 0.9, 0, -r * 0.9, 0.96];
			const hull = form(
				[
					[0.985, 0.006],
					[0.95, 0.034],
					[0.89, 0.062],
					[0.8, 0.09],
					[0.7, 0.114],
					[0.56, 0.136],
					[0.3, 0.152],
					[-0.1, 0.158],
					[-0.45, 0.153],
					[-0.65, 0.138],
					[-0.76, 0.11],
					[-0.81, 0.074]
				].map(slice)
			);
			const top = (y: number) => hull.on(y, 90)[2];
			const pod = ([x, z]: [number, number], back: number, seed: number): ModelPart[] => {
				const body = drum(
					[x, z],
					[
						[back + 0.33, 0.012],
						[back + 0.315, 0.034],
						[back + 0.27, 0.06],
						[back + 0.2, 0.079],
						[back + 0.06, 0.083],
						[back, 0.072]
					]
				);
				return [
					...body.body('plating'),
					body.patch('nozzles', [back + 0.275, back + 0.322], [0, 360], 0.002),
					body.hoop('trim', [back + 0.012, back + 0.035], 0.006),
					body.hoop('trim', [back + 0.105, back + 0.118], 0.004),
					body.hoop('faction', [back + 0.15, back + 0.18], 0.003),
					...body.plates(seed, [back + 0.04, back + 0.1], [-90, 270], [1, 7]),
					body.plate('hull', [back + 0.04, back + 0.14], [64, 116], 0.008),
					...body.louvre(3, [back + 0.19, back + 0.25], [70, 110])
				];
			};
			const main = capitalDrive(engine, [
				[0.2, -0.66, 0.15, 0.072],
				[tip, -0.62, -0.015, 0.072]
			]);
			const out = (share: number) => 0.1 + (tip - 0.1) * share;
			return {
				parts: [
					...hull.body('hull'),
					...hull.plates(101, [-0.7, 0.62], [-32, 66], [11, 4], MIRROR),
					hull.patch('nozzles', [0.9, 0.984], [0, 360], 0.002),
					hull.hoop('trim', [0.876, 0.89], 0.004),
					...[-0.62, -0.42, -0.08, 0.26, 0.5].map((y) =>
						hull.hoop('trim', [y - 0.006, y + 0.006], 0.008)
					),
					hull.hoop('faction', [0.53, 0.55], 0.008),
					// The crescent of glass over the nose, lit from inside.
					hull.plate('trim', [0.74, 0.83], [14, 166], 0.006),
					...steps(4).map((share) => {
						const middle = 26 + share * 128;
						return hull.patch('windows', [0.764, 0.803], [middle - 13, middle + 13], 0.009, LIT);
					}),
					// The brow over it.
					...form([
						[0.79, 0.03, top(0.79) + 0.008, 0.03, 0],
						[0.72, 0.062, top(0.72) + 0.018, 0.03, 0, 0.8],
						[0.6, 0.07, top(0.6) + 0.016, 0.03, 0, 0.75],
						[0.42, 0.04, top(0.42) + 0.004, 0.03, 0]
					]).body('plating'),
					// Sensors under the chin.
					hull.plate('plating', [0.6, 0.78], [246, 294], 0.012),
					hull.patch('glass', [0.7, 0.76], [256, 284], 0.016, GLASS),
					// A raised spine with radiators, a dorsal hatch and plumbing.
					...form([
						[0.1, 0.014, top(0.1) + 0.002, 0.05, 0],
						[0.02, 0.044, top(0.02) + 0.02, 0.05, 0, 0.75],
						[-0.4, 0.046, top(-0.4) + 0.022, 0.05, 0, 0.72],
						[-0.56, 0.016, top(-0.56) + 0.004, 0.05, 0]
					]).body('trim'),
					...hull.louvre(5, [-0.4, -0.12], [48, 70], MIRROR),
					hull.plate('plating', [0.29, 0.44], [66, 114], 0.012),
					hull.plate('trim', [0.33, 0.4], [80, 100], 0.02),
					...hull.works(103, 18, [-0.58, 0.24], [36, 47], 0.024, MIRROR),
					hose(
						'trim',
						[-0.56, -0.4, -0.1, 0.2, 0.3].map((y, i) => hull.on(y, 28, i % 4 ? 0.012 : 0.002)),
						0.007
					),
					hose(
						'plating',
						[-0.52, -0.36, -0.1, 0.12, 0.22].map((y, i) => hull.on(y, 23, i % 4 ? 0.012 : 0.002)),
						0.007
					),
					// Doors to the hold, flush enough to miss if you aren't looking.
					hull.plate('hull', [-0.02, 0.2], [-24, 14], 0.01, MIRROR),
					hull.plate('hull', [-0.34, -0.12], [-24, 14], 0.01, MIRROR),
					...hull.windows(5, [0.3, 0.46], [10, 16], MIRROR),
					// Low, swept-back wings with an engine on each tip.
					...dressed(
						{
							front: [
								[0.1, 0.3, -0.03],
								[out(0.25), 0, -0.028],
								[out(0.65), -0.24, -0.022],
								[tip, -0.34, -0.018]
							],
							back: [
								[0.1, -0.52, -0.03],
								[out(0.25), -0.52, -0.028],
								[out(0.65), -0.55, -0.022],
								[tip, -0.58, -0.018]
							],
							thick: [0.03, 0.017]
						},
						{ marked: 0.2, seed: 105, color: 'plating' }
					),
					// Arched struts up to the pair of engines over the back.
					blade({
						front: [
							[0.09, -0.3, 0.09],
							[0.15, -0.38, 0.125],
							[0.2, -0.42, 0.14]
						],
						back: [
							[0.09, -0.62, 0.09],
							[0.15, -0.6, 0.125],
							[0.2, -0.6, 0.14]
						],
						thick: [0.024, 0.022]
					}).body('plating'),
					...pod([0.2, 0.15], -0.66, 107),
					...pod([tip, -0.015], -0.62, 109),
					...main.nozzles,
					// Long guns slung along both sides of the nose.
					...drum(
						[0.15, -0.07],
						[
							[0.42, 0.012],
							[0.38, 0.024],
							[0.2, 0.031],
							[0, 0.028],
							[-0.06, 0.01]
						]
					).body('plating'),
					block('plating', [0.12, 0.2, -0.05], [0.05, 0.3, 0.02], MIRROR),
					...barrel([0.15, 0.36, -0.07], 0.5 * barrels, 0.034),
					...lamps(tip + 0.08, -0.46, -0.015, 0.6)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(0.15, 0.62, -0.07), ...pair(tip, -0.28, -0.02)],
					turrets: [
						[0, 0.18, top(0.18)],
						[0, -0.3, top(-0.3) + 0.02],
						[0, -0.64, top(-0.64)]
					]
				}
			};
		}
	}
};

/**
 * The liner's sun deck: teak, pools and gardens under a glass roof as wide as the ship, held up by
 * thin ribs. It rests on the hull between two distances along it.
 */
function sunDeck(hull: Form, [from, to]: [number, number]): ModelPart[] {
	const bays = Math.max(5, Math.round((to - from) / 0.105));
	/** The roof's corners from the sill to the ridge at one place, `tall` of its full height. */
	const arch = (y: number, tall: number): Point[] => {
		const [x, , z] = hull.on(y, 40, 0.004);
		return [
			[x, y, z],
			[x * (0.62 + 0.24 * tall), y, z + 0.075 * tall],
			[x * (0.3 + 0.16 * tall), y, z + 0.112 * tall + 0.03 * (1 - tall)],
			[0, y, z + 0.124 * tall + 0.036 * (1 - tall)]
		];
	};
	const rows = [
		arch(from - 0.05, 0.08),
		...steps(bays).map((at) => arch(blend(from, to, at), 1)),
		arch(to + 0.055, 0.08)
	];
	const random = dice(131);
	const spot = (y: number, angle: number, lift: number) => hull.on(y, angle, lift);
	/** Something small standing on the deck, narrowing toward its top. */
	const stand = (
		color: Paint,
		y: number,
		angle: number,
		[wide, high]: [number, number],
		foot = 0,
		more: More = {}
	): ModelPart => {
		const [x, , z] = spot(y, angle, 0.005);
		const ring = (r: number, up: number) =>
			steps(6)
				.slice(1)
				.map((at): Point => {
					const turn = at * Math.PI * 2;
					return [x + Math.cos(turn) * r, y + Math.sin(turn) * r, z + up];
				});
		return solid(color, ring(wide, foot), ring(wide * 0.35, foot + high), more);
	};
	const pools = [0.2, 0.5, 0.8].map((at) => blend(from, to, at));
	const long = (to - from) * 0.075;
	const count = Math.round((to - from) / 0.034);
	return [
		hull.patch('crates', [from - 0.03, to + 0.03], [43, 137], 0.004),
		// A path down each side, and gardens along the glass.
		...[52, 122].flatMap((angle) => [
			hull.patch('otherCrates', [from, to], [angle - 7 + (angle > 90 ? 13 : 0), angle], 0.0055)
		]),
		...pools.flatMap((y, i) => [
			hull.plate('hull', [y - long, y + long], [74, 106], 0.008),
			hull.patch('glass', [y - long * 0.86, y + long * 0.86], [77, 103], 0.0095, LIT),
			// A bar at the end of each pool, under a round awning.
			stand(i % 2 ? 'faction' : 'accent', y + long * 1.45, 90, [0.02, 0.008], 0.014),
			stand('hull', y + long * 1.45, 90, [0.008, 0.016])
		]),
		...steps(count).flatMap((at): ModelPart[] => {
			const y = blend(from + 0.01, to - 0.01, at);
			const size = 0.008 + random() * 0.005;
			return [50, 130].flatMap((angle) => [
				stand('otherCrates', y + random() * 0.012, angle, [size, size * 2.4]),
				...(random() < 0.4 ? [stand('windows', y + 0.017, angle + 7, [0.0025, 0.01], 0, LIT)] : [])
			]);
		}),
		// Sunbeds beside the pools.
		...pools.flatMap((y) =>
			steps(5).map((at) =>
				hull.plate(
					at * 5 === 2 ? 'faction' : 'hull',
					[y + (at - 0.5) * long * 1.7 - 0.003, y + (at - 0.5) * long * 1.7 + 0.003],
					[62, 69],
					0.009,
					nearBoth
				)
			)
		),
		hull.plate('hull', [from - 0.05, to + 0.055], [36, 41], 0.011, MIRROR),
		...rows.flatMap((row, i): ModelPart[] => {
			const next = rows[i + 1];
			return [0, 1, 2].flatMap((k): ModelPart[] => [
				beam('hull', row[k], row[k + 1], 0.005, undefined, MIRROR),
				...(next
					? [
							{
								color: 'glass' as const,
								skin: [
									[row[k], row[k + 1]],
									[next[k], next[k + 1]]
								],
								clear: true,
								mirror: true
							},
							...(k < 2 ? [beam('hull', row[k + 1], next[k + 1], 0.0035, undefined, MIRROR)] : [])
						]
					: [])
			]);
		})
	];
}

export const LINER: ShipDesign = {
	id: 'liner',
	name: 'Liner',
	maker: 'vey',
	tier: 4,
	description: 'Three decks, a pool, and a glass roof over the good seats. Fly it gently.',
	model: {
		colors: {
			hull: [0.62, 0.62, 0.6],
			plating: [0.3, 0.31, 0.33],
			trim: [0.16, 0.17, 0.19],
			glass: [0.015, 0.11, 0.15],
			crates: [0.42, 0.24, 0.12],
			otherCrates: [0.05, 0.2, 0.05]
		},
		details: {
			engine: engineType('Slots'),
			wings: WINGS,
			dome: { label: 'Glass roof length', min: 0.5, max: 1.25, step: 0.05, start: 1 },
			fins: FINS
		},
		build: ({ engine, wings, dome, fins }) => {
			const hull = form([
				[0.97, 0.012, -0.05, -0.06, -0.07],
				[0.9, 0.05, -0.014, -0.05, -0.09, 0.92],
				[0.76, 0.1, 0.042, -0.03, -0.118, 0.82],
				[0.55, 0.148, 0.096, -0.014, -0.138, 0.72],
				[0.3, 0.18, 0.132, 0, -0.148, 0.66],
				[-0.1, 0.194, 0.15, 0, -0.152, 0.62],
				[-0.45, 0.19, 0.15, 0, -0.148, 0.62],
				[-0.64, 0.172, 0.136, 0, -0.13, 0.68],
				[-0.75, 0.14, 0.11, 0, -0.1, 0.8]
			]);
			const pod = form(
				[
					[-0.24, 0.01, -0.016, -0.03, -0.044],
					[-0.32, 0.045, 0.02, -0.03, -0.078, 0.9],
					[-0.5, 0.08, 0.054, -0.03, -0.112, 0.76],
					[-0.74, 0.088, 0.062, -0.03, -0.118, 0.72],
					[-0.86, 0.074, 0.046, -0.03, -0.1, 0.8]
				],
				0.27
			);
			const [from, to] = [0.06 - 0.44 * dome, 0.06 + 0.44 * dome];
			const main = capitalDrive(engine, [
				[0.28, -0.88, -0.03, 0.055],
				[0, -0.74, 0.01, 0.075]
			]);
			const slowing = retroDrive([
				[0.055, 0.84, -0.098, 0.011],
				[0.182, 0.32, -0.05, 0.014, true]
			]);
			const span = 0.62 * wings;
			const out = (at: number) => 0.14 + (span - 0.14) * at;
			const vane = 0.36 * wings;
			return {
				parts: [
					...dressed(
						{
							front: [
								[0.14, -0.26, -0.035],
								[out(0.3), -0.52, -0.038],
								[out(0.65), -0.7, -0.044],
								[span, -0.82, -0.05]
							],
							back: [
								[0.14, -0.78, -0.035],
								[out(0.3), -0.82, -0.038],
								[out(0.65), -0.88, -0.044],
								[span, -0.97, -0.05]
							],
							thick: [0.032, 0.01]
						},
						{ marked: 0.2, seed: 111 }
					),
					...dressed(
						{
							front: [
								[0.12, 0.56, -0.016],
								[(0.12 + vane) / 2, 0.42, -0.02],
								[vane, 0.27, -0.024]
							],
							back: [
								[0.12, 0.24, -0.016],
								[(0.12 + vane) / 2, 0.22, -0.02],
								[vane, 0.17, -0.024]
							],
							thick: [0.018, 0.007]
						},
						{ marked: 0.3, flap: null, seed: 113 }
					),
					...hull.body('hull'),
					hull.patch('plating', [-0.6, 0.94], [212, 328], 0.003),
					hull.hoop('accent', [0.655, 0.675], 0.004),
					hull.hoop('trim', [-0.68, -0.65], 0.006),
					...[-0.52, -0.28, -0.04, 0.2, 0.7].map((y) => hull.seam(y, [-28, 208])),
					// Three decks of cabins, with a promenade between them.
					...hull.windows(34, [-0.6, 0.44], [30, 35], MIRROR),
					...hull.windows(34, [-0.6, 0.44], [15, 20], MIRROR),
					...hull.windows(26, [-0.6, 0.2], [-13, -8], MIRROR),
					hull.patch('faction', [-0.62, 0.78], [3, 8], 0.004, MIRROR),
					hull.plate('hull', [-0.62, 0.46], [23, 26], 0.012, MIRROR),
					// Boat bays under the lowest deck.
					...steps(6).map((at) =>
						hull.plate('plating', [-0.5 + at * 0.6, -0.43 + at * 0.6], [-34, -21], 0.009, {
							...MIRROR,
							...near
						})
					),
					// The bridge: a band of glass that wraps around the bow.
					hull.plate('plating', [0.69, 0.76], [20, 160], 0.008),
					...steps(6).map((at) =>
						hull.patch('glass', [0.7, 0.75], [26 + at * 113, 41 + at * 113], 0.0105, GLASS)
					),
					...hull.windows(14, [0.52, 0.68], [32, 36], MIRROR),
					...sunDeck(hull, [from, to]),
					// The machinery deck behind it.
					...form([
						[from - 0.07, 0.07, 0.17, 0.09, 0, 0.7],
						[from - 0.09, 0.1, 0.182, 0.09, 0, 0.6],
						[-0.63, 0.09, 0.176, 0.09, 0, 0.62],
						[-0.7, 0.05, 0.14, 0.09, 0, 0.75]
					]).body('plating'),
					...hull.louvre(4, [-0.62, -0.56], [66, 114]).map((part) => ({
						...part,
						skin: part.skin.map((row) => row.map(([a, b, c]): Point => [a, b, c + 0.036]))
					})),
					...hull.works(115, 12, [-0.68, -0.58], [46, 58], 0.02, MIRROR),
					...pod.body('hull'),
					pod.patch('plating', [-0.32, -0.245], [0, 360], 0.002),
					pod.hoop('trim', [-0.84, -0.8], 0.007),
					pod.hoop('accent', [-0.6, -0.57], 0.005),
					...pod.plates(117, [-0.78, -0.62], [-40, 200], [1, 5]),
					pod.plate('plating', [-0.76, -0.63], [70, 110], 0.012),
					...tailFin(0.34 * fins, {
						z: 0.15,
						rear: -0.88,
						front: -0.63,
						sweep: 0.2,
						thick: 0.018,
						seed: 119
					}),
					...main.nozzles,
					...slowing.nozzles,
					...lamps(span + 0.006, -0.86, -0.05, 0.55)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: pair(0.12, 0.62, 0.03),
					turrets: pair(0.27, -0.54, pod.on(-0.54, 90)[2])
				}
			};
		}
	}
};
