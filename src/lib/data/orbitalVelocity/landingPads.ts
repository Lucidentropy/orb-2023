import { lit, ribs, type Kit } from './kitParts';
import { block, MIRROR } from './shipParts';
import { solid, type Point } from './solidParts';
import { disc } from './structures';

/**
 * An eight-sided landing pad on the middle line of a deck at `z`: a raised apron, a ring of lights, a
 * target with four clamps around it, and the seams of the lift it rides down on.
 */
export function landingPad(k: Kit, y: number, z: number, r: number) {
	const at: [number, number] = [0, y];
	const flat = { sides: 8, turn: 0.5 };
	k.parts.push(
		...disc('plating', at, r, [z - 0.004, z + 0.012], { ...flat, top: 0.94 }),
		...disc('hull', at, r * 0.93, [z + 0.01, z + 0.016], { ...flat, inner: 0.86 }),
		...disc('nozzles', at, r * 0.8, [z + 0.01, z + 0.014], flat),
		...disc('crates', at, r * 0.68, [z + 0.012, z + 0.0155], { ...flat, inner: 0.93 }),
		...disc('plating', at, r * 0.62, [z + 0.012, z + 0.016], flat),
		...disc('trim', at, r * 0.34, [z + 0.014, z + 0.0172], { sides: 20, inner: 0.84 }),
		...disc('trim', at, r * 0.07, [z + 0.014, z + 0.0172], { sides: 8 })
	);
	for (let i = 0; i < 24; i++) {
		const a = ((i + 0.5) / 24) * Math.PI * 2;
		const edge =
			(r * 0.865 * Math.cos(Math.PI / 8)) /
			Math.cos(((a + Math.PI / 8) % (Math.PI / 4)) - Math.PI / 8);
		k.parts.push(
			block(
				'windows',
				[Math.cos(a) * edge, y + Math.sin(a) * edge, z + 0.017],
				[r * 0.045, r * 0.045, 0.004],
				{
					light: 'steady'
				}
			)
		);
	}
	for (const s of [-1, 1]) {
		// Clamps that swing in over a ship's feet.
		k.box('hull', r * 0.46, y + s * r * 0.46, z + 0.02, r * 0.15, r * 0.15, 0.012, 0.003);
		k.link(
			[r * 0.44, y + s * r * 0.44, z + 0.027],
			[r * 0.3, y + s * r * 0.3, z + 0.02],
			r * 0.026,
			'trim'
		);
		k.box('crates', r * 0.46, y + s * r * 0.46, z + 0.027, r * 0.06, r * 0.06, 0.004, 0, true);
		k.box('nozzles', 0, y + s * r * 0.45, z + 0.0162, r * 0.6, r * 0.018, 0.002, 0, true);
		k.box('trim', 0, y + s * r * 0.5, z + 0.017, r * 0.05, r * 0.13, 0.003, 0, true);
	}
	k.box('trim', r * 0.5, y, z + 0.017, r * 0.13, r * 0.05, 0.003, 0, true);
}

/** A wall across a deck that leans back to throw a ship's exhaust upward, on struts. */
export function blastWall(k: Kit, y: number, z: number, wide: number, high: number) {
	const face = (dy: number): Point[] => [
		[-wide / 2, y + dy, z],
		[wide / 2, y + dy, z],
		[wide * 0.46, y + dy - high * 0.6, z + high],
		[-wide * 0.46, y + dy - high * 0.6, z + high]
	];
	k.parts.push(solid('plating', face(-0.008), face(0)));
	for (let i = 0; i < 5; i++)
		k.box(
			'trim',
			0,
			y - high * 0.12 * (i + 0.6),
			z + high * 0.2 * (i + 0.6),
			wide * 0.88,
			0.003,
			0.004,
			0,
			true
		);
	for (const share of [0.12, 0.38])
		k.link(
			[wide * share, y - high * 0.5, z + high * 0.7],
			[wide * share, y - high * 1.3, z],
			0.004,
			'hull'
		);
	k.box('crates', 0, y - high * 0.62, z + high, wide * 0.9, 0.006, 0.006);
}

/**
 * A launch bay in the side of a hull whose flat side is at `x`: a lit cave with ribs, two launch rails
 * reaching out of it and guide lights along them. `out` is how far its frame stands out.
 */
export function launchBay(
	k: Kit,
	x: number,
	y: number,
	z: number,
	[l, h]: [number, number],
	out: number
) {
	const face = x + out;
	k.box('nozzles', x + 0.002, y, z, 0.008, l, h);
	k.box('hull', x + out / 2, y, z + h * 0.6, out, l * 1.14, h * 0.24, 0.005);
	k.box('hull', x + out / 2, y, z - h * 0.58, out, l * 1.14, h * 0.18, 0.005);
	for (const s of [-1, 1]) {
		k.box('hull', x + out / 2, y + s * l * 0.535, z, out, l * 0.08, h * 1.36, 0.005);
		k.box('crates', face + 0.001, y + s * l * 0.535, z, 0.004, l * 0.03, h * 0.9);
	}
	// The far wall, with doors to the hangar behind it, and lights in the roof.
	for (let i = 0; i < 4; i++) {
		const at = y + l * (i - 1.5) * 0.25;
		k.box('plating', x + 0.008, at, z - h * 0.1, 0.006, l * 0.19, h * 0.7);
		k.box('trim', x + 0.012, at, z - h * 0.1, 0.004, l * 0.012, h * 0.7, 0, true);
		k.parts.push(lit(x + 0.012, at, z + h * 0.34, 0.006, l * 0.16, h * 0.07));
		k.box(
			'trim',
			x + out * 0.5,
			y + l * (i - 1.5) * 0.31,
			z + h * 0.42,
			out,
			l * 0.02,
			h * 0.12,
			0,
			true
		);
	}
	ribs(
		k,
		'crates',
		face + 0.001,
		[y - l * 0.5, y + l * 0.5],
		z - h * 0.58,
		0.004,
		h * 0.12,
		9,
		l * 0.05,
		true
	);
	for (const s of [-1, 1]) {
		const rail = y + s * l * 0.24;
		for (const off of [-0.06, 0.06])
			k.parts.push(
				block(
					'trim',
					[x + out * 0.75, rail + l * off, z - h * 0.42],
					[out * 1.6, l * 0.014, h * 0.08],
					MIRROR
				)
			);
		for (let i = 0; i < 4; i++)
			k.parts.push(lit(x + out * (0.2 + i * 0.4), rail, z - h * 0.44, 0.004, l * 0.02, h * 0.05));
	}
}

/**
 * A wall of small bays in a flat side at `x`, `rows` high and `columns` long around (`y`, `z`), each
 * a lit cave closed by a see-through forcefield in the glass color, with glowing emitters along its
 * edges.
 */
export function fieldBays(
	k: Kit,
	x: number,
	[y, z]: [number, number],
	[columns, rows]: [number, number],
	[l, h]: [number, number],
	out: number
) {
	const [pitch, rise] = [l * 1.13, h * 1.26];
	const [long, tall] = [pitch * columns, rise * rows];
	const glow = { light: 'steady', mirror: true } as const;
	k.box('plating', x - 0.004, y, z, 0.012, long + 0.02, tall + 0.016, 0.004);
	for (let row = 0; row <= rows; row++) {
		const at = z - tall / 2 + row * rise;
		k.box('hull', x + out / 2, y, at, out, long + 0.012, rise - h, 0.002);
		k.parts.push(block('glass', [x + out * 0.86, y, at], [out * 0.3, long, (rise - h) * 0.5], glow));
	}
	for (let column = 0; column <= columns; column++)
		k.box('hull', x + out / 2, y - long / 2 + column * pitch, z, out, pitch - l, tall, 0.002);
	for (let column = 0; column < columns; column++) {
		const at = y - long / 2 + (column + 0.5) * pitch;
		for (let row = 0; row < rows; row++) {
			const level = z - tall / 2 + (row + 0.5) * rise;
			k.parts.push(block('glass', [x + 0.002, at, level], [0.004, l, h], glow));
			k.box('nozzles', x + 0.005, at, level - h * 0.14, 0.003, l * 0.5, h * 0.64, 0, true);
			k.parts.push(
				lit(x + 0.008, at, level + h * 0.4, 0.004, l * 0.8, h * 0.06),
				block('glass', [x + out * 0.7, at, level], [0.003, l, h], { clear: true, mirror: true })
			);
			if ((column + row) % 3 === 0)
				k.box('crates', x + out + 0.001, at - l * 0.62, level, 0.003, l * 0.08, h * 0.3, 0, true);
		}
	}
}
