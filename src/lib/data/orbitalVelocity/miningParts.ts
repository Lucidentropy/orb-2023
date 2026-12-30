import type { ModelPart, ShipColors } from '$lib/types/orbitalVelocity';
import { dice } from './hullForms';
import { ribs, type Kit, type Span } from './kitParts';
import { block } from './shipParts';
import { beam, solid, type More, type Paint, type Point } from './solidParts';
import { panes } from './structures';

const TURN = Math.PI * 2;

export const DUSTY: Partial<ShipColors> = {
	hull: [0.36, 0.33, 0.27],
	trim: [0.42, 0.4, 0.36],
	plating: [0.115, 0.115, 0.12],
	crates: [0.42, 0.145, 0.035],
	otherCrates: [0.17, 0.145, 0.12]
};

const ORES: Paint[] = ['otherCrates', 'trim', 'nozzles'];

function lump(color: Paint, [x, y, z]: Point, r: number, random: () => number, more: More = {}) {
	const turn = random() * TURN;
	const ring = (size: number, height: number): Point[] =>
		Array.from({ length: 6 }, (_, i) => {
			const angle = turn + (i / 6) * TURN;
			const far = r * size * (0.75 + random() * 0.4);
			return [x + Math.cos(angle) * far, y + Math.sin(angle) * far, z + height];
		});
	return solid(color, ring(1, -r * 0.5), ring(0.55, r * (0.45 + random() * 0.45)), {
		surface: 'rough',
		...more
	});
}

export function heap(
	seed: number,
	[left, right]: Span,
	[aft, fore]: Span,
	z: number,
	rise: number,
	size: number,
	count: number
): ModelPart[] {
	const random = dice(seed);
	const main = ORES[seed % ORES.length];
	return Array.from({ length: count }, (_, i) => {
		const [u, v] = [random(), random()];
		const high = (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2);
		const r = size * (0.55 + random() * 0.75);
		return lump(
			random() < 0.8 ? main : ORES[Math.floor(random() * ORES.length)],
			[
				left + r * 0.7 + (right - left - r * 1.4) * u,
				aft + r * 0.7 + (fore - aft - r * 1.4) * v,
				z + rise * high
			],
			r,
			random,
			{ closeUp: i % 3 === 2 }
		);
	});
}

export function bins(
	k: Kit,
	seed: number,
	[inner, outer]: Span,
	[aft, fore]: Span,
	[floor, top]: Span,
	wall: number,
	size: number,
	fill: Span = [1, 1]
): void {
	const [x, y] = [(inner + outer) / 2, (aft + fore) / 2];
	const [w, l, h] = [outer - inner, fore - aft, top - floor];
	const z = floor + h / 2;
	k.box('nozzles', x, y, floor + h * 0.2, w - wall, l - wall, h * 0.4);
	for (const [at, paint] of [
		[inner, 'plating'],
		[outer, 'crates']
	] as [number, Paint][])
		k.box(paint, at, y, z, wall, l, h);
	for (const at of [aft, fore]) k.box('crates', x, at, z, w, wall, h);
	for (const at of [inner, outer])
		k.box('trim', at, y, top, wall * 1.7, l + wall * 1.7, wall * 0.7);
	for (const at of [aft, fore]) k.box('trim', x, at, top, w, wall * 1.7, wall * 0.7);
	ribs(k, 'plating', outer + wall * 0.7, [aft, fore], z, wall, h * 0.96, 4, wall * 0.9);
	const area = (w * l) / (size * size);
	for (const [n, side] of [1, -1].entries())
		if (!fill[n])
			k.parts.push(
				...[0.2, 0.4, 0.6, 0.8].map((share) =>
					block(
						'plating',
						[x * side, aft + l * share, floor + h * 0.42],
						[w - wall, wall * 0.8, h * 0.05],
						{ closeUp: true }
					)
				)
			);
		else
			k.parts.push(
				...heap(
					seed + n * 7,
					side > 0 ? [inner + wall, outer - wall] : [wall - outer, -inner - wall],
					[aft + wall, fore - wall],
					floor + h * (0.1 + 0.45 * fill[n]),
					h * (0.1 + 0.4 * fill[n]),
					size,
					Math.round(area * 0.85 * (0.4 + 0.6 * fill[n]))
				)
			);
}

export function roller(
	[y, z]: Span,
	half: number,
	r: number,
	rows: number,
	teeth = 8
): ModelPart[] {
	const ring = (x: number, size: number): Point[] =>
		Array.from({ length: 12 }, (_, i) => {
			const angle = (i / 12) * TURN;
			return [x, y + Math.cos(angle) * size, z + Math.sin(angle) * size];
		});
	return [
		solid('plating', ring(-half, r), ring(half, r)),
		...[-1, 1].map((side) =>
			solid('trim', ring(side * half, r * 1.25), ring(side * (half + r * 0.35), r * 1.25))
		),
		...Array.from({ length: rows * teeth }, (_, i) => {
			const row = Math.floor(i / teeth);
			const x = -half + (2 * half * (row + 0.5)) / rows;
			const angle = (((i % teeth) + (row % 2) / 2) / teeth) * TURN;
			const at = (size: number): Point => [
				x,
				y + Math.cos(angle) * r * size,
				z + Math.sin(angle) * r * size
			];
			return beam('trim', at(0.9), at(1.5), (half / rows) * 0.6, (half / rows) * 0.2);
		})
	];
}

export function conveyor(
	k: Kit,
	seed: number,
	[aft, fore]: Span,
	z: number,
	half: number,
	size: number,
	loaded = true
): void {
	const [y, l] = [(aft + fore) / 2, fore - aft];
	k.box('plating', 0, y, z - half * 0.5, half * 2.1, l, half * 0.8);
	k.box('nozzles', 0, y, z, half * 1.7, l, half * 0.3);
	k.box('trim', half, y, z + half * 0.15, half * 0.2, l, half * 0.5);
	ribs(
		k,
		'hull',
		half * 1.15,
		[aft, fore],
		z - half * 0.2,
		half * 0.2,
		half * 1.1,
		14,
		half * 0.25
	);
	if (loaded)
		k.parts.push(
			...heap(
				seed,
				[-half * 0.8, half * 0.8],
				[aft, fore],
				z + half * 0.25,
				0,
				size,
				Math.round((half * l) / size ** 2 / 1.6)
			)
		);
}

/** What lies on a conveyor that runs: a slat and some of its load for each of `count` stretches, from the front. */
export function beltStretches(
	seed: number,
	[aft, fore]: Span,
	z: number,
	half: number,
	size: number,
	count: number,
	loaded: boolean
): { parts: ModelPart[] }[] {
	const long = (fore - aft) / count;
	return Array.from({ length: count }, (_, i) => {
		const front = fore - i * long;
		const slat = block('trim', [0, front - long / 2, z + half * 0.18], [half * 1.6, long * 0.16, half * 0.16]);
		const across: Span = [-half * 0.8, half * 0.8];
		const lumps = Math.max(1, Math.round((half * long) / size ** 2 / 1.6));
		return {
			parts: loaded
				? [slat, ...heap(seed + i, across, [front - long, front], z + half * 0.25, 0, size, lumps)]
				: [slat]
		};
	});
}

export function lookout(
	[x, y, z]: Point,
	[w, l, h]: Point,
	decks: number,
	pane: number,
	seed: number
): ModelPart[] {
	const tall = h / decks;
	return Array.from({ length: decks }, (_, i): ModelPart[] => {
		const last = i === decks - 1;
		const [wide, long] = last ? [w * 1.25, l] : [w, l * 0.92];
		const foot = z + tall * i;
		const [right, left] = [x + wide / 2, x - wide / 2];
		const [front, back] = [y + long / 2, y - long / 2];
		const from = foot + tall * 0.24;
		const rise: Point = [0, 0, tall * 0.5];
		const fit = (length: number) => Math.max(2, Math.round(length / (pane * 1.3)));
		const look = { dark: last ? 0 : 0.35, color: last ? 'glass' : 'windows' } as const;
		return [
			block('hull', [x, y, foot + tall / 2], [wide, long, tall]),
			block('plating', [x, y, foot + tall], [wide * 1.06, long * 1.04, tall * 0.14]),
			...panes([right, front, from], [left, front, from], rise, [fit(wide), 1], { seed, ...look }),
			...panes([right, back, from], [right, front, from], rise, [fit(long), 1], {
				seed: seed + i + 1,
				...look
			}),
			...panes([left, front, from], [left, back, from], rise, [fit(long), 1], {
				seed: seed + i + 5,
				...look
			})
		];
	}).flat();
}

export function hazard(k: Kit, x: number, [aft, fore]: Span, z: number, w: number, count: number) {
	k.box('nozzles', x, (aft + fore) / 2, z, w, fore - aft, w * 0.14);
	ribs(k, 'crates', x, [aft, fore], z + w * 0.05, w, w * 0.16, count, (fore - aft) / count / 2);
}
