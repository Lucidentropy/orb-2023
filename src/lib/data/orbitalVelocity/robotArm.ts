import type { ArmGroup, ModelPart, ShipArm } from '$lib/types/orbitalVelocity';
import { near } from './hullForms';
import { onSide } from './loads';
import { block } from './shipParts';
import { add, beam, between, minus, solid, unit, type Paint, type Point } from './solidParts';

const TURN = Math.PI * 2;

export const ARM_GROUPS: ArmGroup[] = [
	'base',
	'upper',
	'upperRam',
	'fore',
	'foreRam',
	'hand',
	'claw',
	'load'
];

/** A joint of an arm, its pin lying across the ship. */
export function knuckle([x, y, z]: Point, half: number, r: number, paint: Paint = 'plating'): ModelPart[] {
	const ring = (at: number, size: number): Point[] =>
		Array.from({ length: 10 }, (_, i) => {
			const angle = (i / 10) * TURN;
			return [at, y + Math.cos(angle) * size, z + Math.sin(angle) * size];
		});
	return [
		solid(paint, ring(x - half, r), ring(x + half, r)),
		solid('trim', ring(x + half, r * 0.62), ring(x + half * 1.22, r * 0.55), near),
		solid('trim', ring(x - half * 1.22, r * 0.55), ring(x - half, r * 0.62), near)
	];
}

function turntable([x, y, z]: Point, r: number, high: number): ModelPart[] {
	const ring = (size: number, at: number): Point[] =>
		Array.from({ length: 12 }, (_, i) => {
			const angle = (i / 12) * TURN;
			return [x + Math.cos(angle) * size, y + Math.sin(angle) * size, at];
		});
	return [
		solid('nozzles', ring(r * 1.25, z), ring(r * 1.2, z + high * 0.3)),
		solid('trim', ring(r * 1.08, z + high * 0.3), ring(r * 1.02, z + high * 0.45)),
		solid('crates', ring(r, z + high * 0.45), ring(r * 0.72, z + high))
	];
}

/** A bent sheet of hull with a rib still on it, for the claw to carry off. */
function torn(at: Point, size: number): ModelPart[] {
	const corner = (x: number, y: number, z: number): Point => add(at, [x * size, y * size, z * size]);
	const top = [corner(-2.6, -1.7, -0.4), corner(2.2, -2.1, 0.5), corner(2.9, 1.4, -0.3), corner(-1.8, 2.2, 0.6)];
	return [
		solid('hull', top.map((one) => add(one, [0, 0, -size * 0.35])), top),
		beam('trim', corner(-2.9, -0.4, -0.5), corner(3.2, 0.3, 0.2), size * 0.34),
		beam('nozzles', corner(0.6, -2.7, 0), corner(0.2, 2.8, -0.4), size * 0.24, size * 0.14, near),
		block('faction', corner(-0.7, 0.9, 0.35), [size * 1.5, size * 0.7, size * 0.3], near)
	];
}

/**
 * A robot arm like the ones that build cars, at rest: from its foot by way of two joints to what it
 * has hold of. Both its lengths have a ram inside that slides out. `drop` is where it puts what it took.
 */
export function robotArm(
	foot: Point,
	elbow: Point,
	wrist: Point,
	tip: Point,
	size: number,
	{
		drop = tip,
		ready,
		side = 1,
		paint = 'crates',
		torch = false
	}: { drop?: Point; ready?: Point; side?: number; paint?: Paint; torch?: boolean } = {}
): ShipArm {
	const shoulder: Point = [foot[0], foot[1], foot[2] + size * 3.1];
	const upper = (share: number, lift = 0): Point => add(between(shoulder, elbow, share), [0, 0, lift]);
	const fore = (share: number, lift = 0): Point => add(between(elbow, wrist, share), [0, 0, lift]);
	const ahead = unit(minus(tip, wrist));
	const along = (far: number, out = 0, lift = 0): Point =>
		add(add(wrist, ahead, far * size), [out * size, 0, lift * size]);
	const parts: Record<ArmGroup, ModelPart[]> = {
		base: [
			...turntable(foot, size * 1.7, size * 2.2),
			...knuckle(shoulder, size * 1.25, size * 1.15),
			block('windows', add(shoulder, [0, -size * 1.3, size * 0.9]), [size * 0.5, size * 0.3, size * 0.4], {
				light: 'blink',
				...near
			})
		],
		upper: [
			beam(paint, upper(0.04), upper(0.84), size * 0.95, size * 0.8),
			beam('plating', upper(0.8), upper(0.86), size * 0.98, size * 0.98),
			beam('nozzles', upper(0.2, size * 0.8), upper(0.76, size * 0.7), size * 0.26, size * 0.22, near),
			beam('trim', upper(0.02, -size * 1.1), upper(0.55, -size * 0.75), size * 0.34, size * 0.2),
			beam('nozzles', upper(0.1, size * 1.5), upper(0.8, size * 1.35), size * 0.14, size * 0.14, near)
		],
		upperRam: [
			beam('trim', upper(0.08), upper(0.98), size * 0.58, size * 0.58),
			beam('nozzles', upper(0.12, size * 0.42), upper(0.94, size * 0.42), size * 0.2, size * 0.2, near)
		],
		fore: [
			...knuckle(elbow, size * 1.05, size * 0.98),
			beam(paint, fore(0.03), fore(0.84), size * 0.74, size * 0.6),
			beam('plating', fore(0.78), fore(0.86), size * 0.78, size * 0.78),
			beam('plating', fore(0.38), fore(0.46), size * 0.8, size * 0.78, near),
			beam('nozzles', fore(0, size * 1.05), fore(0.8, size * 0.78), size * 0.13, size * 0.13, near),
			beam('trim', fore(0.06, size * 0.75), fore(0.4, size * 0.62), size * 0.2, size * 0.13, near)
		],
		foreRam: [
			beam('trim', fore(0.08), fore(0.98), size * 0.42, size * 0.42),
			beam('nozzles', fore(0.12, size * 0.3), fore(0.94, size * 0.3), size * 0.15, size * 0.15, near)
		],
		hand: [
			...knuckle(wrist, size * 0.62, size * 0.62, 'nozzles'),
			beam('trim', along(0), along(1.2), size * 0.5, size * 0.62),
			beam('nozzles', along(1.2), along(1.45), size * 0.95, size * 0.95)
		],
		claw: [
			[1, 0],
			[-0.5, 0.86],
			[-0.5, -0.86]
		].flatMap(([out, lift]) => [
			beam('trim', along(1.4, out * 0.6, lift * 0.6), along(2.5, out * 1.35, lift * 1.35), size * 0.3),
			beam(paint, along(2.5, out * 1.35, lift * 1.35), along(3.9, out * 0.3, lift * 0.3), size * 0.3, size * 0.1)
		]),
		load: torn(along(4.1), size)
	};
	if (torch) {
		parts.claw = [
			beam('plating', along(1.3), along(2.6), size * 1.05, size * 0.85),
			beam('trim', along(2.6), along(3.4), size * 0.6, size * 0.5),
			beam('nozzles', along(3.4), along(3.8), size * 0.66, size * 0.36),
			beam('nozzles', along(0.4, 0, 1.1), along(2.4, 0, 0.9), size * 0.22, size * 0.22, near),
			block('windows', along(3.8), [size * 0.4, size * 0.4, size * 0.4], { light: 'steady' })
		];
		parts.load = [];
	}
	const across = ([x, y, z]: Point): Point => [x * side, y, z];
	const end = along(3.9);
	const raised = add(end, minus(end, shoulder), 0.25);
	return {
		joints: [across(shoulder), across(elbow), across(wrist), across(end)],
		ready: across(ready ?? raised),
		drop: across(drop),
		...(torch && { torch }),
		parts: ARM_GROUPS.map((group) => onSide(parts[group], side))
	};
}

/** The arm on a turret mount, folded up, in the units weapons are made in. */
export const MOUNTED_ARM: ShipArm = robotArm(
	[0, 0, 0.1],
	[0, -3.1, 3.1],
	[0, 1.2, 2.8],
	[0, 2.2, 1.8],
	0.42,
	{ drop: [0, 1.6, 1.2] }
);
