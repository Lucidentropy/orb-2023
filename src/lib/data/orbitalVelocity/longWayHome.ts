import { drum, near, steps } from './hullForms';
import { block, engineType, mast, MIRROR, type ShipDesign } from './shipParts';
import { beam, solid, type Paint, type Point } from './solidParts';
import { panes } from './structures';
import { yard } from './sund';

/** The ring is shaped like an eye: two arcs that meet in a point at the bow and the stern. */
const TIP = 0.9;
const WAIST = 0.52;
const CENTER = (WAIST * WAIST - TIP * TIP) / (2 * WAIST);
const RADIUS = WAIST - CENTER;
const SWEEP = Math.atan2(TIP, -CENTER);
/** Half the ring's width across and half its height. */
const [BAND, DEPTH] = [0.068, 0.046];
const SEGMENTS = 22;

/** A spot on the right-hand arc, `share` from the stern tip (0) to the bow tip (1), `out` from its middle line. */
function arc(share: number, out = 0, z = 0): Point {
	const angle = -SWEEP + share * 2 * SWEEP;
	return [CENTER + (RADIUS + out) * Math.cos(angle), (RADIUS + out) * Math.sin(angle), z];
}

/** One length of the ring between two shares, shrunk by `inset` and lifted by `lift`. */
function length(
	color: Paint,
	[a, b]: [number, number],
	band: number,
	[low, high]: [number, number],
	more = {}
) {
	const frame = (share: number): Point[] => [
		arc(share, -band, low),
		arc(share, band, low),
		arc(share, band, high),
		arc(share, -band, high)
	];
	return solid(color, frame(a), frame(b), { mirror: true, ...more });
}

export const long_way_home: ShipDesign = {
	id: 'long-way-home',
	name: 'Long Way Home',
	maker: 'tessaly',
	tier: 6,
	special: true,
	description:
		'An archive travels inside the green vault. The outer galleries house generations of its custodians.',
	model: {
		colors: {
			hull: [0.46, 0.51, 0.6],
			trim: [0.72, 0.75, 0.8],
			plating: [0.13, 0.16, 0.24],
			nozzles: [0.02, 0.025, 0.035],
			glass: [0.25, 0.95, 0.4],
			crates: [0.66, 0.12, 0.08],
			otherCrates: [0.16, 0.24, 0.42],
			windows: [0.75, 0.95, 1]
		},
		details: { engine: engineType('Drums') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, link, station, battery, finish } = k;

			// The ring, in hard-edged lengths with dark joints between them.
			const step = 1 / SEGMENTS;
			parts.push(length('plating', [0.004, 0.996], BAND * 0.8, [-DEPTH * 0.8, DEPTH * 0.8]));
			for (let i = 0; i < SEGMENTS; i++) {
				const [a, b] = [i * step + step * 0.06, (i + 1) * step - step * 0.06];
				const big = i % 3 === 1;
				parts.push(
					length('hull', [a, b], BAND, [-DEPTH, DEPTH]),
					length(i % 2 ? 'otherCrates' : 'trim', [a + step * 0.1, b - step * 0.1], BAND * 0.62, [
						DEPTH,
						DEPTH + 0.008
					]),
					length('otherCrates', [a + step * 0.1, b - step * 0.1], BAND * 0.62, [
						-DEPTH - 0.008,
						-DEPTH
					]),
					length('windows', [a + step * 0.12, b - step * 0.12], BAND + 0.002, [-0.006, 0.006], {
						light: 'steady'
					})
				);
				if (big)
					parts.push(
						length('hull', [a + step * 0.2, b - step * 0.2], BAND * 0.5, [DEPTH, DEPTH + 0.03]),
						length('plating', [a + step * 0.24, b - step * 0.24], BAND * 0.4, [
							DEPTH + 0.03,
							DEPTH + 0.036
						])
					);
				const fin = arc((a + b) / 2, BAND, 0);
				const tip = arc((a + b) / 2, BAND + 0.05, 0);
				if (i % 2 === 0 && i > 1 && i < SEGMENTS - 2)
					parts.push(beam('hull', fin, tip, 0.02, 0.008, { mirror: true, ...near }, 0.3));
			}
			for (let i = 1; i < SEGMENTS; i++)
				parts.push(
					length('trim', [i * step - step * 0.05, i * step + step * 0.05], BAND * 1.06, [
						-DEPTH * 1.1,
						DEPTH * 1.1
					])
				);

			// A tower at each end of the eye, standing up and down out of the ring.
			for (const [y, tall, wide] of [
				[TIP - 0.04, 0.22, 0.12],
				[-TIP + 0.07, 0.16, 0.16]
			]) {
				box('hull', 0, y, 0, wide, 0.14, tall * 2, 0.012);
				box('otherCrates', 0, y, 0, wide * 1.3, 0.1, tall * 0.5, 0.01);
				box('plating', 0, y, tall, wide * 0.7, 0.07, 0.02, 0.005);
				box('plating', 0, y, -tall, wide * 0.7, 0.07, 0.02, 0.005);
				parts.push(
					...panes(
						[-wide / 2 + 0.006, y + 0.07, -tall * 0.7],
						[wide / 2 - 0.006, y + 0.07, -tall * 0.7],
						[0, 0, tall * 1.4],
						[4, 10],
						{
							seed: Math.round(y * 100)
						}
					),
					mast([0, y, tall + 0.01], 0.08)
				);
				for (const z of [tall * 0.6, -tall * 0.6])
					box('trim', 0, y, z, wide * 1.2, 0.06, 0.012, 0.004);
			}

			// Engines: three behind the stern tower, and a pod on each rear arc.
			box('plating', 0, -TIP - 0.02, 0, 0.16, 0.06, 0.1, 0.012);
			const pod = arc(0.2, BAND + 0.03, 0);
			const rear = drum(
				[pod[0], 0],
				[
					[pod[1] + 0.1, 0.01],
					[pod[1] + 0.07, 0.035],
					[pod[1] - 0.08, 0.04],
					[pod[1] - 0.12, 0.034]
				]
			);
			parts.push(
				...rear.body('hull'),
				rear.hoop('otherCrates', [pod[1] - 0.02, pod[1] + 0.02], 0.004)
			);

			// The vault: a sphere with a green window over its top, held on four spokes.
			const vault = drum(
				[0, 0],
				steps(14).map((t): [number, number] => {
					const a = 0.02 + t * (Math.PI - 0.04);
					return [0.2 * Math.cos(a), 0.2 * Math.sin(a)];
				})
			);
			parts.push(
				...vault.body('hull'),
				vault.patch('plating', [-0.14, 0.14], [38, 142], 0.004),
				vault.patch('glass', [-0.12, 0.12], [44, 136], 0.008, { light: 'steady', gloss: 1 }),
				vault.hoop('trim', [-0.01, 0.01], 0.008),
				vault.hoop('plating', [-0.16, -0.15], 0.006),
				vault.hoop('plating', [0.15, 0.16], 0.006),
				...vault.windows(18, [-0.13, 0.13], [-28, -12], MIRROR)
			);
			for (let i = 0; i < 6; i++) {
				const y = -0.1 + i * 0.04;
				parts.push(vault.plate('trim', [y - 0.003, y + 0.003], [46, 134], 0.012, near));
			}
			const spoke = (a: Point, b: Point, mirror: boolean) =>
				parts.push(
					beam('hull', a, b, 0.03, 0.03, { mirror }, 0.6),
					beam('plating', [a[0], a[1], a[2] + 0.02], [b[0], b[1], b[2] + 0.02], 0.008, 0.008, {
						mirror,
						...near
					})
				);
			spoke([0.18, 0, 0], [WAIST - BAND, 0, 0], true);
			spoke([0, 0.18, 0], [0, TIP - 0.08, 0], false);
			spoke([0, -0.18, 0], [0, -TIP + 0.1, 0], false);
			link([0.1, 0.12, 0], arc(0.72, -BAND, 0), 0.01, 'plating');
			link([0.1, -0.12, 0], arc(0.28, -BAND, 0), 0.01, 'plating');

			for (const z of [-0.06, 0.06])
				parts.push(block('trim', [0, 0.5, z], [0.04, 0.16, 0.012], { bevel: 0.004 }));

			battery(0.03, TIP + 0.04, 0, 0.012);
			for (let i = 0; i < 8; i++) {
				const [x, y] = arc(0.12 + i * 0.11);
				station(x, y, DEPTH + 0.008, 0.022);
			}
			return finish(
				engine,
				[
					[0, -TIP - 0.05, 0, 0.05],
					[0.07, -TIP - 0.04, 0, 0.034],
					[pod[0], pod[1] - 0.12, 0, 0.03]
				],
				[[0.04, TIP + 0.02, -0.05, 0.012]],
				arc(0.5, BAND + 0.01, 0)
			);
		}
	}
};
