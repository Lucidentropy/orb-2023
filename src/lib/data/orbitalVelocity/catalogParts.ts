import type { ModelPart } from '$lib/types/orbitalVelocity';
import { prismHull, type Station } from './prismHull';
import type { Kit } from './catalogKit';
import { block } from './shipParts';
import type { Paint } from './solidParts';

const GLOSS = { gloss: 1 } as const;

/**
 * A cockpit of flat framed panes for `seats` side by side, at its real size on a ship `length`
 * long. `y` is the foot of the windscreen and `deck` the hull top it sits on. With `bubble` the
 * roof is glass too, for fighters.
 */
export function cockpit(
	y: number,
	deck: number,
	length: number,
	{
		seats = 1,
		bubble = false,
		frame = 'plating'
	}: { seats?: number; bubble?: boolean; frame?: Paint } = {}
): ModelPart[] {
	const u = 4 / length;
	const w = (seats > 1 ? 0.95 + seats * 0.55 : 0.95) * u;
	const low = deck - 1.2 * u;
	const rows: Station[] = [
		[y + 0.4 * u, w * 0.5, deck + 0.12 * u, low, 0.45],
		[y - 1.6 * u, w, deck + 1.25 * u, low, 0.4],
		[y - 3.4 * u, w, deck + 1.3 * u, low, 0.4],
		[y - 5.2 * u, w * 0.72, deck + 0.8 * u, low, 0.45],
		[y - 7 * u, w * 0.3, deck + 0.1 * u, low, 0.5]
	];
	const cab = prismHull(rows);
	const screen: [number, number] = [y - 1.6 * u, y + 0.3 * u];
	const side: [number, number] = [y - 3.3 * u, y - 0.2 * u];
	const parts: ModelPart[] = [
		...cab.body('hull'),
		cab.panel(frame, [y - 7 * u, y + 0.4 * u], 3, [0, 1], 0.002),
		cab.panel(frame, [y - 7 * u, y + 0.4 * u], 5, [0, 1], 0.002)
	];
	const glass = (span: [number, number], face: number, across: [number, number] = [0.08, 0.92]) =>
		parts.push(cab.panel('glass', span, face, across, 0.003, GLOSS));
	glass(screen, 0);
	for (const face of [1, 7]) glass(screen, face);
	for (const face of [2, 6]) glass(side, face, [0.12, 0.86]);
	for (const face of [1, 7]) glass([y - 3.3 * u, y - 1.75 * u], face);
	if (bubble) {
		glass([y - 4.9 * u, y - 1.75 * u], 0);
		for (const face of [1, 7]) glass([y - 4.9 * u, y - 3.5 * u], face);
	} else {
		parts.push(
			cab.panel(frame, [y - 5 * u, y - 1.75 * u], 0, [0.1, 0.9], 0.004),
			cab.panel('nozzles', [y - 4.2 * u, y - 2.6 * u], 0, [0.3, 0.7], 0.006)
		);
	}
	// Frames between the panes.
	const mullion = (span: [number, number], face: number, at: number) =>
		parts.push(cab.panel(frame, span, face, [at - 0.035, at + 0.035], 0.005));
	mullion(screen, 0, 0.5);
	if (seats > 2) for (const at of [0.25, 0.75]) mullion(screen, 0, at);
	parts.push(
		cab.panel(frame, [y - 1.68 * u, y - 1.52 * u], 0, [0, 1], 0.005),
		cab.panel(frame, [y - 1.68 * u, y - 1.52 * u], 1, [0, 1], 0.005),
		cab.panel(frame, [y - 1.68 * u, y - 1.52 * u], 7, [0, 1], 0.005),
		cab.panel(frame, [y - 1.68 * u, y - 1.52 * u], 2, [0, 1], 0.005),
		cab.panel(frame, [y - 1.68 * u, y - 1.52 * u], 6, [0, 1], 0.005)
	);
	for (const face of [2, 6]) {
		const posts = seats > 1 ? 2 : 1;
		for (let i = 1; i <= posts; i++) {
			const t = y - 0.2 * u - (3.1 * u * i) / (posts + 1);
			parts.push(cab.panel(frame, [t - 0.08 * u, t + 0.08 * u], face, [0, 1], 0.005));
		}
	}
	// The seat backs and headrests, seen through the glass.
	for (let i = 0; i < seats; i++) {
		const x = seats > 1 ? ((i - (seats - 1) / 2) * (w * 1.6)) / seats : 0;
		parts.push(
			block('nozzles', [x, y - 3.1 * u, deck + 0.55 * u], [0.6 * u, 0.25 * u, 0.9 * u], {
				closeUp: true
			}),
			block('trim', [x, y - 3.2 * u, deck + 1.05 * u], [0.32 * u, 0.2 * u, 0.25 * u], {
				closeUp: true
			})
		);
	}
	return parts;
}

/** A cargo container `w` by `l` by `h` around a spot, with corrugated sides, end doors and corner castings. */
export function container(
	k: Kit,
	color: Paint,
	[x, y, z]: [number, number, number],
	[w, l, h]: [number, number, number]
): void {
	const mirror = !!x;
	const add = (
		paint: Paint,
		at: [number, number, number],
		size: [number, number, number],
		closeUp = true
	) => k.parts.push(block(paint, at, size, { mirror, closeUp }));
	k.box(color, x, y, z, w, l, h, Math.min(w, h) * 0.02);
	const ribs = Math.max(4, Math.round(l / 0.024));
	for (let i = 0; i < ribs; i++) {
		const at = y - l / 2 + (l * (i + 0.5)) / ribs;
		add(color, [x, at, z], [w * 1.02, (l / ribs) * 0.45, h * 0.9]);
		add(color, [x, at, z], [w * 0.9, (l / ribs) * 0.45, h * 1.02]);
	}
	for (const end of [-1, 1]) {
		const at = y + (end * l) / 2;
		add('plating', [x, at, z], [w * 1.04, l * 0.03, h * 1.04], false);
		for (const off of [-0.18, 0.18])
			add('trim', [x + off * w, at + end * l * 0.02, z], [w * 0.03, l * 0.01, h * 0.86]);
		for (const sx of [-0.5, 0.5])
			for (const sz of [-0.5, 0.5])
				add('nozzles', [x + sx * w, at, z + sz * h], [w * 0.1, l * 0.05, h * 0.1]);
	}
}
