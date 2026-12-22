import { frameKit } from './facetShips';
import { engineType, type ShipDesign } from './shipParts';
import { canopy } from './kitParts';
import { add, between, beam, solid, type Paint, type Point } from './solidParts';

export const turn = 2 * Math.PI;
type Slice = [y: number, radius: number];
type RGB = [number, number, number];

// Sections run nose first. Build the distant hull from one continuous skin.
// Short panel runs stop at every change of slope and at every paint seam.
function fittings(length: number) {
	const kit = frameKit(length);
	const { parts } = kit;
	function drum(
		rows: Slice[],
		x = 0,
		z = 0,
		paint: Paint = 'hull',
		pitch = 0.095,
		facets = 24,
		squash = 1,
		vertical = false
	) {
		// Turn the frame around x for a saucer. Its axis is now height
		// and the last offset places its center along the ship.
		const polar = (y: number, r: number, a: number): Point => {
			const across = x + r * Math.cos(a);
			const side = squash * r * Math.sin(a);
			return vertical ? [across, z - side, y] : [across, y, z + side];
		};
		const loop = ([y, r]: Slice) =>
			Array.from({ length: facets + 1 }, (_, i) => polar(y, r, (turn * (i % facets)) / facets));
		const first = rows[0],
			last = rows[rows.length - 1];
		const mirror = !!x;
		parts.push({
			color: paint,
			mirror,
			skin: [loop([first[0], 0]), loop(first), ...rows.map(loop), loop(last), loop([last[0], 0])]
		});
		for (let n = 1; n < rows.length; n++) {
			const [front, r0] = rows[n - 1],
				[back, r1] = rows[n];
			const count = Math.ceil((front - back) / pitch);
			for (let i = 0; i < count; i++)
				for (let j = 0; j < facets; j++) {
					const key = (j * 19 + i * 7 + n * 13) % 31;
					const depth = Math.min(0.003, (r0 + r1) * 0.019);
					function at(a: number, b: number, lift: number) {
						const t = (i + a) / count,
							y = front + (back - front) * t,
							r = r0 + (r1 - r0) * t + lift * depth;
						return between(
							polar(y, r, (j * turn) / facets),
							polar(y, r, ((j + 1) * turn) / facets),
							b
						);
					}
					function pad(
						c: Paint,
						a: number,
						b: number,
						l: number,
						r: number,
						low: number,
						high: number
					) {
						const corners = (h: number) => [at(a, l, h), at(b, l, h), at(b, r, h), at(a, r, h)];
						parts.push(solid(c, corners(low), corners(high), { mirror, closeUp: true }));
					}
					pad(key === 8 && paint === 'hull' ? 'trim' : paint, 0.022, 0.977, 0.034, 0.966, -0.35, 1);
					if (key % 6 === 1) {
						pad('plating', 0.11, 0.87, 0.17, 0.83, 1, 1.8);
						for (let k = 0; k < 4; k++)
							pad('nozzles', 0.17 + k * 0.17, 0.24 + k * 0.17, 0.23, 0.77, 1.8, 2.1);
					} else if (key % 5 === 0) {
						pad('plating', 0.21, 0.69, 0.17, 0.71, 1, 1.6);
						pad(paint, 0.25, 0.65, 0.21, 0.67, 1.6, 2);
						pad('trim', 0.32, 0.39, 0.26, 0.46, 2, 2.5);
					} else if (key % 3 === 1) pad('plating', 0.73, 0.79, 0.2, 0.52, 1, 1.3);
				}
		}
	}
	// Longitudinal races, with paired pipes crossing each removable section.
	function conduit(
		x: number,
		z: number,
		a: number,
		back: number,
		front: number,
		r: number,
		spacing = 0.06
	) {
		const p = (y: number, v: number, h: number): Point => [
			x + h * Math.cos(a) - v * Math.sin(a),
			y,
			z + h * Math.sin(a) + v * Math.cos(a)
		];
		const mirror = !!x;
		const w = Math.min(0.013, r * 0.11);
		parts.push(beam('plating', p(back, 0, r), p(front, 0, r), w * 1.7, w * 1.7, { mirror }, 0.58));
		for (const side of [-1, 1])
			parts.push(
				beam(
					side > 0 ? 'trim' : 'hull',
					p(back, side * w * 0.57, r + w * 0.74),
					p(front, side * w * 0.57, r + w * 0.74),
					w * 0.33,
					w * 0.33,
					{ mirror, closeUp: true }
				)
			);
		for (let y = back + 0.018; y < front; y += spacing)
			parts.push(
				beam(
					'trim',
					p(y, -w * 1.3, r + w * 0.73),
					p(y, w * 1.3, r + w * 0.73),
					w * 0.31,
					w * 0.31,
					{ mirror, closeUp: true }
				)
			);
	}
	function bridge(y: number, z: number) {
		const u = 2 / length;
		canopy(kit, y, z, Math.min(0.09, 4 * u), Math.min(0.109, 5.2 * u), Math.min(0.034, 1.45 * u));
	}
	// Build radial arms in a plane perpendicular to the ship's spine.
	function arm(a: number, y: number, r: number, sweep: number, w: number) {
		const tip: Point = [r * Math.cos(a), y + sweep, r * Math.sin(a)];
		const base: Point = [0, y, 0];
		parts.push(
			beam('hull', base, tip, w, w * 0.67),
			beam('plating', [0, y - 0.086, 0], tip, w * 0.41, w * 0.33)
		);
		const side: Point = [-Math.sin(a), 0, Math.cos(a)];
		for (let i = 1; i < 13; i++) {
			const p = between(base, tip, i / 13);
			parts.push(
				beam(
					i % 4 ? 'trim' : 'plating',
					add(p, side, -w * 0.76),
					add(p, side, w * 0.76),
					0.007,
					0.007,
					{ closeUp: true }
				)
			);
		}
	}
	return { ...kit, drum, bridge, conduit, arm };
}
export function special(
	id: ShipDesign['id'],
	name: string,
	length: number,
	maker: ShipDesign['maker'],
	tier: number,
	description: string,
	hull: RGB,
	crates: RGB,
	otherCrates: RGB,
	build: (
		k: ReturnType<typeof fittings>,
		engine: number
	) => ReturnType<ReturnType<typeof fittings>['finish']>,
	trim: RGB = [0.74, 0.731, 0.683]
): ShipDesign {
	return {
		id,
		name,
		maker,
		tier,
		special: true,
		description,
		model: {
			colors: {
				hull,
				crates,
				otherCrates,
				plating: [0.126, 0.135, 0.156],
				nozzles: [0.034, 0.042, 0.053],
				trim,
				glass: [0.011, 0.039, 0.058],
				windows: [0.63, 0.86, 1]
			},
			details: { engine: engineType('Drums') },
			build: ({ engine }) => build(fittings(length), engine)
		}
	};
}
