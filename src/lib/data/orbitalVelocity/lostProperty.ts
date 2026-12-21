import { near } from './hullForms';
import { clutter, type Kit } from './kitParts';
import { engineType, mast, type ShipDesign } from './shipParts';
import { beam, solid, type Paint, type Point } from './solidParts';
import { panes } from './structures';
import { yard } from './sund';

/** The size of a cell in the honeycomb, and where its columns run either side of the spine. */
const CELL = 0.092;
const COLUMNS = [0.128, 0.266];
const ROWS = 8;
const TOP = 0.66;

/** Six corners of a cell around its middle. */
const corners = ([x, y]: [number, number], z: number, r: number): Point[] =>
	Array.from({ length: 6 }, (_, i) => {
		const a = (i / 6) * Math.PI * 2;
		return [x + Math.cos(a) * r, y + Math.sin(a) * r, z];
	});

/** A shallow dome of flat facets, up from `z` or down if `way` is -1. */
function cupola(k: Kit, middle: [number, number], z: number, r: number, way: number, glass: Paint) {
	const ring = (size: number, lift: number, count = 12): Point[] =>
		Array.from({ length: count }, (_, i) => {
			const a = ((i + 0.5) / count) * Math.PI * 2;
			return [middle[0] + Math.cos(a) * size, middle[1] + Math.sin(a) * size, z + lift * way];
		});
	const rings = [
		ring(r, 0),
		ring(r * 0.94, r * 0.22),
		ring(r * 0.74, r * 0.4),
		ring(r * 0.42, r * 0.52),
		ring(r * 0.1, r * 0.56)
	];
	const mirror = { mirror: true };
	k.parts.push(solid('plating', ring(r * 1.06, -0.004), ring(r * 1.06, 0.012), mirror));
	for (let i = 1; i < rings.length; i++) {
		const [low, high] = way > 0 ? [rings[i - 1], rings[i]] : [rings[i], rings[i - 1]];
		k.parts.push(solid(glass, low, high, { ...mirror, gloss: 1, closeUp: way < 0 && i > 1 }));
	}
	for (let i = 0; i < 12; i += 2)
		if (way > 0)
			k.parts.push(beam('trim', rings[0][i], rings[3][i], 0.0028, 0.0028, { ...mirror, ...near }));
	k.parts.push(solid('trim', rings[3], rings[4], { ...mirror, closeUp: way < 0 }));
}

export const lost_property: ShipDesign = {
	id: 'lost-property',
	name: 'Lost Property',
	maker: 'tessaly',
	tier: 7,
	special: true,
	description:
		'A chain of small towns. Some of the outer districts have lost track of which star they left.',
	model: {
		colors: {
			hull: [0.56, 0.57, 0.56],
			trim: [0.72, 0.73, 0.72],
			plating: [0.26, 0.27, 0.28],
			nozzles: [0.03, 0.03, 0.035],
			glass: [0.17, 0.22, 0.26],
			crates: [0.5, 0.3, 0.14],
			otherCrates: [0.16, 0.3, 0.2],
			windows: [1, 0.84, 0.52]
		},
		details: { engine: engineType('Drums') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, link, station, battery, finish } = k;

			// The spine: a long box of decks, lit all along, with pipes and plant on its back.
			box('hull', 0, 0.02, 0, 0.1, 1.72, 0.08, 0.012);
			box('plating', 0, 0.02, 0.042, 0.07, 1.68, 0.008, 0.003);
			for (let i = 0; i < 24; i++) box('trim', 0, 0.82 - i * 0.07, 0, 0.106, 0.014, 0.086, 0.004);
			parts.push(
				...panes([0.051, 0.8, -0.025], [0.051, -0.78, -0.025], [0, 0, 0.05], [80, 3], {
					seed: 15,
					dark: 0.4,
					mirror: true
				})
			);
			clutter(k, 1540, [0.01, 0.04], [-0.8, 0.84], 0.046, 0.012, 60, 1);
			clutter(k, 1541, [0.01, 0.04], [-0.8, 0.84], -0.04, 0.012, 40, -1);
			for (const x of [0.02]) link([x, 0.86, 0.05], [x, -0.82, 0.05], 0.005, 'trim');

			// The honeycomb: a flat frame of six-sided cells either side, with a town domed over each,
			// above and below.
			const pitch = Math.sqrt(3) * CELL;
			let n = 0;
			COLUMNS.forEach((x, column) => {
				for (let row = 0; row < ROWS; row++) {
					const y = TOP - row * pitch - (column % 2) * pitch * 0.5;
					const middle: [number, number] = [x, y];
					const edge = corners(middle, 0, CELL);
					const deck = corners(middle, 0, CELL * 0.86);
					parts.push(
						solid(
							'plating',
							corners(middle, -0.008, CELL * 0.86),
							corners(middle, 0.008, CELL * 0.86),
							{ mirror: true }
						),
						...edge.map((corner, i) =>
							beam('trim', corner, edge[(i + 1) % 6], 0.007, 0.007, { mirror: true })
						)
					);
					for (let i = 0; i < 6; i += 2)
						parts.push(beam('hull', deck[i], [x, y, 0], 0.004, 0.004, { mirror: true, ...near }));
					const garden = (n * 7) % 5 === 0;
					cupola(k, middle, 0.008, CELL * 0.74, 1, garden ? 'otherCrates' : 'glass');
					cupola(k, middle, -0.008, CELL * 0.66, -1, 'glass');
					parts.push(
						...panes(
							[x - 0.03, y - CELL * 0.86 - 0.001, -0.007],
							[x + 0.03, y - CELL * 0.86 - 0.001, -0.007],
							[0, 0, 0.014],
							[5, 1],
							{ seed: n, gap: 0.3, mirror: true }
						)
					);
					n++;
				}
			});
			// Tubes out from the spine to the first column, between every row.
			for (let row = 0; row < ROWS; row++) {
				const y = TOP - row * pitch;
				link([0.05, y, 0], [COLUMNS[0] - CELL, y, 0], 0.012, 'hull');
				link(
					[0.05, y - pitch / 2, 0.02],
					[COLUMNS[0] - CELL * 0.5, y - pitch / 2, 0.02],
					0.006,
					'trim'
				);
			}

			// The bow: a bridge block with a tower.
			box('hull', 0, 0.9, 0, 0.16, 0.1, 0.1, 0.016);
			box('plating', 0, 0.9, 0.06, 0.09, 0.06, 0.03, 0.006);
			parts.push(
				...panes([-0.07, 0.951, -0.02], [0.07, 0.951, -0.02], [0, 0, 0.04], [14, 2], {
					seed: 3,
					dark: 0.1
				}),
				mast([0, 0.88, 0.075], 0.07)
			);

			// The stern: a drive block wider than the spine.
			box('hull', 0, -0.8, 0, 0.26, 0.12, 0.1, 0.02);
			box('plating', 0, -0.86, 0, 0.28, 0.02, 0.12, 0.006);
			box('trim', 0.1, -0.76, 0.05, 0.06, 0.08, 0.02, 0.004);

			battery(0.03, 0.96, -0.02, 0.01);
			for (let i = 0; i < 8; i++) station(0.03, 0.7 - i * 0.2, 0.05, 0.016);
			return finish(
				engine,
				[
					[0, -0.88, 0, 0.045],
					[0.09, -0.88, 0, 0.04]
				],
				[[0.06, 0.92, -0.04, 0.012]],
				[COLUMNS[1] + CELL, 0, 0]
			);
		}
	}
};
