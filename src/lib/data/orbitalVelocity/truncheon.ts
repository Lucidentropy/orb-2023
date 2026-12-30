import { design } from './catalogKit';
import { barrel, blade, LIT } from './hullForms';
import { clutter, type Span } from './kitParts';
import { framesOf, platedHull, smoothed } from './platedHull';
import { PATROL_PAINT } from './patrolLook';
import { block, mast, MIRROR, type ShipDesign } from './shipParts';
import { beam, blend, fineBoth, solid, type More, type Paint, type Point } from './solidParts';
import type { Section } from './structures';

type Plated = ReturnType<typeof platedHull>;

/** Frames of y, half width, top and underside, from the bow back. */
const hullOf = (rows: number[][], step?: number): Section[] =>
	smoothed(
		rows.map(([y, w, top, bottom]) => [y, -w, w, bottom, top]),
		step
	);

/** A hunched hull: the bow drops to a low point and the stern thins out to a boom. */
const HULL = hullOf([
	[0.98, 0.014, -0.24, -0.29],
	[0.9, 0.05, -0.12, -0.28],
	[0.74, 0.09, -0.01, -0.245],
	[0.52, 0.12, 0.075, -0.185],
	[0.26, 0.135, 0.11, -0.13],
	[-0.12, 0.125, 0.11, -0.095],
	[-0.5, 0.095, 0.09, -0.06],
	[-0.78, 0.055, 0.06, -0.02],
	[-0.97, 0.022, 0.035, 0.005]
]);
/** The sensor block on its back, steep in front and sloping away behind. */
const BLOCK = hullOf(
	[
		[0.3, 0.05, 0.2, 0.08],
		[0.25, 0.066, 0.24, 0.08],
		[0.04, 0.066, 0.235, 0.08],
		[-0.36, 0.05, 0.17, 0.08],
		[-0.66, 0.026, 0.095, 0.05]
	],
	0.04
);
/** Where the frames between the panes of the cockpit meet its top, from the bow back. */
const BOWS = [0.905, 0.845, 0.78, 0.71, 0.635, 0.555];

/** How far back a line across the hull has swept by the time it reaches a spot on one of its faces. */
const swept = (face: number, u: number) =>
	face === 3 ? 0.018 + 0.05 * u : face ? 0.006 * (face - 1 + u) + 0.003 : 0;
/** How far down the side the glass reaches: well below the shoulder at the bow, and nowhere aft. */
const sill = (y: number) => Math.min(0.5, Math.max(0.04, ((y - 0.54) / 0.24) * 0.5));

/** A flat piece on one face through four corners, each a distance along the hull and a share across. */
function quad(
	hull: Plated,
	color: Paint,
	face: number,
	corners: Span[],
	lift: number,
	more: More = MIRROR
) {
	const loop = (h: number) => corners.map(([y, u]) => hull.spot(y, face, u, h));
	return solid(color, loop(-0.001), loop(lift), more);
}

/** A stripe over the back and down both sides, leaning back toward the keel. */
const stripe = (hull: Plated, color: Paint, [aft, fore]: Span, lift: number) =>
	[0, 1, 2, 3].flatMap((face) => {
		const cuts = face === 3 ? [0, 0.25, 0.5, 0.75, 1] : [face ? 0 : 0.5, 1];
		return cuts.slice(1).map((r, i) => {
			const l = cuts[i];
			const [a, b] = [swept(face, l), swept(face, r)];
			return quad(
				hull,
				color,
				face,
				[
					[fore - a, l],
					[fore - b, r],
					[aft - b, r],
					[aft - a, l]
				],
				lift
			);
		});
	});

/** The glasshouse over the bow: dark panes between raked frames, with a thin light along the sill. */
function glasshouse(hull: Plated) {
	const across = (face: number, y: number): Span => [face ? 0 : 0.5, face === 3 ? sill(y) : 1];
	const strip = (
		color: Paint,
		face: number,
		[aft, fore]: Span,
		lift: number,
		more: More,
		[from, to]: Span = [0, 1]
	) => {
		const corner = (y: number, share: number): Span => {
			const [l, r] = across(face, y);
			const u = blend(l, r, share);
			return [y - swept(face, u), u];
		};
		return quad(
			hull,
			color,
			face,
			[corner(fore, from), corner(fore, to), corner(aft, to), corner(aft, from)],
			lift,
			{ ...MIRROR, ...more }
		);
	};
	return [0, 1, 2, 3].flatMap((face) => [
		...BOWS.slice(1).flatMap((aft, i) => {
			const fore = BOWS[i];
			return [
				strip('nozzles', face, [aft, fore], 0.004, {}),
				strip('glass', face, [aft + 0.004, fore - 0.004], 0.006, { gloss: 1 }),
				...(face === 3
					? [
							strip('plating', face, [aft, fore], 0.0085, {}, [0.86, 1.08]),
							strip('windows', face, [aft + 0.004, fore - 0.004], 0.0095, LIT, [0.93, 0.99])
						]
					: []),
				...(face ? [] : [strip('plating', face, [aft, fore], 0.009, {}, [0, 0.07])]),
				...(face === 1 ? [strip('plating', face, [aft, fore], 0.0085, {}, [0, 0.14])] : [])
			];
		}),
		...BOWS.map((y, i) => {
			const half = i % 5 ? 0.0035 : 0.007;
			return strip('plating', face, [y - half, y + half], 0.0085, {});
		})
	]);
}

export const TRUNCHEON: ShipDesign = design(
	'truncheon',
	'Truncheon',
	'corran',
	3,
	'Drums',
	'Built to pull over smugglers, then bought by the smugglers. Both sides agree that it handles beautifully and that the seats are terrible.',
	(k, e) => {
		const { parts, box, link, battery, station, finish } = k;
		const hull = platedHull(HULL, 0.36, false);
		const half = platedHull(HULL, 0.36);
		const tower = platedHull(BLOCK, 0.3, false);
		const flank = platedHull(BLOCK, 0.3);
		const near = { closeUp: true };

		parts.push(
			...hull.body('hull'),
			...tower.body('hull'),
			...hull.tiles(401, [-0.72, 0.53], { 0: 3, 6: 3 }, 'hull', 0.05),
			...half.tiles(409, [-0.95, 0.53], { 1: 1, 2: 1, 3: 3, 4: 1, 5: 1 }, 'hull', 0.05),
			...hull.tiles(419, [0.53, 0.96], { 6: 2 }, 'hull', 0.05),
			...half.tiles(421, [0.53, 0.96], { 4: 1, 5: 1 }, 'hull', 0.05),
			...half.tiles(431, [0.9, 0.97], { 1: 1, 2: 1, 3: 2 }, 'hull', 0.035)
		);
		for (const y of [0.1, -0.24, -0.54])
			parts.push(
				hull.band('plating', [y - 0.006, y + 0.006], 0.0045),
				hull.band('trim', [y + 0.009, y + 0.012], 0.0035, near)
			);
		parts.push(...glasshouse(half));

		// The patrol stripes, one broad and one narrow, across the shoulders.
		parts.push(
			...stripe(half, 'faction', [0.4, 0.475], 0.0055),
			...stripe(half, 'otherCrates', [0.37, 0.386], 0.0055)
		);

		// The jaw under the glass, left as open machinery.
		parts.push(
			half.plate('nozzles', [0.55, 0.72], 3, [0.58, 0.98], 0.004),
			half.plate('nozzles', [0.72, 0.88], 3, [0.64, 0.98], 0.004)
		);
		for (let i = 0; i < 19; i++) {
			const y = 0.56 + i * 0.0172;
			const major = i % 3 === 0;
			parts.push(
				quad(
					half,
					major ? 'trim' : 'plating',
					3,
					[
						[y + 0.018, 0.65],
						[y, 0.95],
						[y - (major ? 0.008 : 0.004), 0.95],
						[y + (major ? 0.01 : 0.014), 0.65]
					],
					major ? 0.013 : 0.008,
					major ? MIRROR : fineBoth
				)
			);
		}
		for (const u of [0.74, 0.86])
			for (let i = 0; i < 6; i++)
				parts.push(
					beam(
						'nozzles',
						half.spot(0.56 + i * 0.053, 3, u, 0.012),
						half.spot(0.613 + i * 0.053, 3, u, 0.012),
						0.0028,
						0.0028,
						fineBoth
					)
				);

		// An equipment bay on each side, and a row of raked windows for the crew behind it.
		parts.push(half.plate('plating', [-0.04, 0.09], 3, [0.18, 0.76], 0.006));
		for (let i = 0; i < 12; i++) {
			const y = -0.028 + i * 0.0095;
			parts.push(half.plate('nozzles', [y, y + 0.005], 3, [0.26, 0.68], 0.009, near));
		}
		parts.push(
			half.plate('plating', [0.115, 0.235], 3, [0.18, 0.76], 0.006),
			half.plate('hull', [0.125, 0.225], 3, [0.24, 0.7], 0.009),
			...[0.135, 0.175, 0.215].map((y) =>
				half.plate('trim', [y - 0.003, y + 0.003], 3, [0.3, 0.64], 0.0105, near)
			)
		);
		const raked = (color: Paint, [aft, fore]: Span, [l, r]: Span, lift: number, more: More = {}) =>
			quad(
				half,
				color,
				3,
				[
					[fore + 0.018 * (0.5 - l), l],
					[fore + 0.018 * (0.5 - r), r],
					[aft + 0.018 * (0.5 - r), r],
					[aft + 0.018 * (0.5 - l), l]
				],
				lift,
				{ ...MIRROR, ...more }
			);
		for (let i = 0; i < 9; i++) {
			const aft = -0.44 + i * 0.034;
			parts.push(
				raked('plating', [aft, aft + 0.034], [0.1, 0.52], 0.0055),
				raked('nozzles', [aft + 0.003, aft + 0.031], [0.15, 0.47], 0.007),
				raked('glass', [aft + 0.005, aft + 0.029], [0.18, 0.44], 0.008, { gloss: 1 }),
				raked('windows', [aft + 0.005, aft + 0.029], [0.36, 0.44], 0.009, LIT)
			);
		}

		// The boom at the stern, ringed and ribbed along its back.
		for (let i = 0; i < 8; i++) {
			const y = -0.93 + i * 0.027;
			parts.push(hull.band(i % 2 ? 'plating' : 'trim', [y, y + 0.008], 0.004));
		}
		parts.push(
			hull.plate('plating', [-0.52, 0.5], 6, [0.3, 0.7], 0.008),
			block('otherCrates', [0, -0.975, 0.02], [0.014, 0.012, 0.014], {
				round: true,
				light: 'blink'
			})
		);

		// The block: solid armor with radar panels on its flanks, vents behind them and a light bar on top.
		parts.push(
			...tower.tiles(433, [-0.6, 0.24], { 0: 2 }, 'hull', 0.045),
			...flank.tiles(439, [-0.6, 0.29], { 1: 1, 2: 1, 3: 2 }, 'hull', 0.045)
		);
		parts.push(flank.plate('plating', [0.05, 0.225], 3, [0.08, 0.6], 0.005));
		for (let row = 0; row < 2; row++)
			for (let i = 0; i < 6; i++) {
				const [y, u] = [0.058 + i * 0.027, 0.13 + row * 0.225];
				parts.push(
					flank.plate('nozzles', [y, y + 0.024], 3, [u, u + 0.195], 0.0065, near),
					flank.plate('hull', [y + 0.005, y + 0.019], 3, [u + 0.04, u + 0.155], 0.008, near)
				);
			}
		parts.push(flank.plate('nozzles', [-0.32, -0.03], 3, [0.12, 0.62], 0.004));
		for (let i = 0; i < 15; i++) {
			const y = -0.312 + i * 0.0188;
			parts.push(flank.plate('plating', [y, y + 0.01], 3, [0.12, 0.62], 0.008));
		}
		for (const y of [0.24, 0.02, -0.34])
			parts.push(tower.band('plating', [y - 0.005, y + 0.005], 0.004));
		// Its sloping front is solid too, with louvres below it.
		parts.push(
			flank.plate('hull', [0.248, 0.296], 0, [0.53, 0.98], 0.006),
			block('plating', [0, 0.301, 0.148], [0.074, 0.008, 0.07], { bevel: 0.004 }),
			...Array.from({ length: 5 }, (_, i) =>
				block('hull', [0, 0.306, 0.122 + i * 0.013], [0.066, 0.006, 0.007], near)
			)
		);
		const roof = 0.238;
		box('plating', 0, 0.14, roof + 0.004, 0.112, 0.05, 0.012, 0.004);
		parts.push(
			block('otherCrates', [-0.028, 0.14, roof + 0.017], [0.05, 0.026, 0.016], {
				bevel: 0.004,
				light: 'blink'
			}),
			block('faction', [0.028, 0.14, roof + 0.017], [0.05, 0.026, 0.016], {
				bevel: 0.004,
				light: 'blink'
			}),
			block('trim', [0, 0.14, roof + 0.017], [0.006, 0.032, 0.02]),
			mast([0, -0.12, 0.21], 0.09),
			mast([0.022, -0.16, 0.2], 0.05, { ...MIRROR, ...near }),
			beam('plating', [0, -0.12, 0.27], [0, -0.17, 0.262], 0.004, 0.003)
		);
		// Searchlights on the deck ahead of it.
		box('plating', 0.034, 0.33, 0.112, 0.034, 0.05, 0.03, 0.008);
		parts.push(
			block('windows', [0.034, 0.3555, 0.115], [0.022, 0.004, 0.018], { ...MIRROR, ...LIT })
		);

		// Narrow wings: a deep root, a joint, and a blade that sweeps back and droops.
		const inner = blade({
			front: [
				[0.06, -0.24, 0.0],
				[0.3, -0.46, -0.035]
			],
			back: [
				[0.06, -0.655, 0.0],
				[0.3, -0.7, -0.035]
			],
			thick: [0.03, 0.02]
		});
		const outer = blade({
			front: [
				[0.31, -0.475, -0.037],
				[0.43, -0.625, -0.094],
				[0.54, -0.77, -0.15]
			],
			back: [
				[0.31, -0.7, -0.037],
				[0.43, -0.795, -0.094],
				[0.54, -0.9, -0.15]
			],
			thick: [0.021, 0.008]
		});
		const joint: Point[] = [
			[0.294, -0.715, -0.034],
			[0.294, -0.44, -0.034],
			[0.326, -0.478, -0.045],
			[0.326, -0.726, -0.045]
		];
		parts.push(
			inner.body('hull'),
			outer.body('hull'),
			outer.body('faction', [0.84, 1], 0.002),
			...inner.flap([0.26, 0.88], 0.76),
			...outer.flap([0.08, 0.72], 0.76),
			...inner.plates(443, [0.2, 0.94], [0.14, 0.7], [4, 3]),
			...outer.plates(449, [0.05, 0.8], [0.14, 0.7], [5, 2]),
			...[1, -1].flatMap((side) => [
				inner.plate('crates', [0.16, 0.94], [0.0, 0.11], 0.004, side),
				outer.plate('crates', [0.03, 0.82], [0.0, 0.13], 0.004, side),
				outer.patch('otherCrates', [0.79, 0.815], [0.15, 0.97], 0.007, side),
				outer.plate('plating', [0.2, 0.42], [0.3, 0.54], 0.007, side)
			]),
			solid(
				'plating',
				joint.map(([x, y, z]): Point => [x, y, z - 0.021]),
				joint.map(([x, y, z]): Point => [x, y, z + 0.025]),
				MIRROR
			)
		);
		for (let i = 0; i < 6; i++)
			box('trim', 0.31, -0.68 + i * 0.038, -0.013, 0.022, 0.014, 0.006, 0.002, true);

		// Drives under the wing roots, and gun pods slung low beside the bow.
		const pod = (x: number, y: number, z: number, w: number, l: number, seed: number) => {
			const rows = [
				[y + l, 0.6],
				[y + l * 0.93, 0.86],
				[y + l * 0.78, 1],
				[y + l * 0.19, 1],
				[y, 0.88]
			].map(([at, share]) => [at, w * share, w * share, z]);
			const shell = platedHull(smoothed(framesOf(rows, x), 0.025), 0.5);
			const around = { 1: 1, 2: 1, 3: 2, 4: 1, 5: 1, 6: 1, 8: 1, 9: 1, 10: 1, 11: 1 };
			const [aft, fore] = [y + l * 0.3, y + l * 0.62];
			parts.push(
				...shell.body('hull'),
				...shell.tiles(seed, [y + 0.01, y + l * 0.92], { 0: 1, ...around }, 'hull', 0.035),
				shell.band('plating', [y + l * 0.12, y + l * 0.17], 0.004),
				shell.band('crates', [y + l * 0.8, y + l * 0.86], 0.004),
				shell.plate('nozzles', [aft, fore], 0, [0.1, 0.9], 0.004),
				...Array.from({ length: 8 }, (_, i) => {
					const at = blend(aft, fore, (i + 0.2) / 8);
					return shell.plate('plating', [at, at + 0.007], 0, [0.1, 0.9], 0.009, near);
				})
			);
		};
		pod(0.165, -0.68, -0.055, 0.058, 0.34, 457);
		pod(0.185, 0.14, -0.12, 0.052, 0.3, 461);
		for (const y of [0.22, 0.34]) link([0.1, y, -0.06], [0.18, y, -0.11], 0.026, 'plating');
		parts.push(...barrel([0.185, 0.42, -0.12], 0.075, 0.04));
		clutter(k, 307, [0.03, 0.08], [-0.44, -0.16], -0.078, 0.014, 10, -1);

		battery(0.185, 0.56, -0.12, 0.02);
		battery(0.052, 0.82, -0.283, 0.014);
		station(0, -0.44, 0.174, 0.034);
		return finish(
			e,
			[
				[0.165, -0.68, -0.055, 0.046],
				[0.055, -0.62, -0.075, 0.026]
			],
			[[0.118, 0.52, -0.06, 0.014]],
			[0.54, -0.84, -0.15]
		);
	}
);

TRUNCHEON.model.colors = {
	...TRUNCHEON.model.colors,
	...PATROL_PAINT
};
