import { design, type Kit } from './catalogKit';
import { hose, steps } from './hullForms';
import { block, MIRROR } from './shipParts';
import { add, cross, minus, unit, type More, type Paint, type Point } from './solidParts';

/** Spots along something round, each with how thick it is there. */
type Joints = [Point, number][];

/** Something round through some joints, with this many folds of cloth between them, or none if it's hard. */
function round({ parts }: Kit, color: Paint, joints: Joints, folds = 0, more: More = {}) {
	const at = (share: number) => {
		const spot = Math.max(0, Math.min(1, share)) * (joints.length - 1);
		const i = Math.min(joints.length - 2, Math.floor(spot));
		const [[a, from], [b, to]] = [joints[i], joints[i + 1]];
		return { middle: add(a, minus(b, a), spot - i), r: from + (to - from) * (spot - i) };
	};
	const whole = minus(joints.at(-1)![0], joints[0][0]);
	const across: Point = Math.abs(whole[2]) > Math.abs(whole[0]) ? [0, 1, 0] : [0, 0, 1];
	const count = folds ? folds * 4 : joints.length - 1;
	const ring = (share: number, open: boolean) => {
		const along = unit(minus(at(share + 0.06).middle, at(share - 0.06).middle));
		const side = unit(cross(across, along));
		const up = cross(along, side);
		const { middle, r } = at(share);
		const fold = folds ? 0.9 + 0.1 * Math.abs(Math.sin(share * folds * Math.PI)) : 1;
		const size = open ? r * fold : 0.001;
		return Array.from({ length: 17 }, (_, n) => {
			const angle = ((n % 16) / 16) * Math.PI * 2;
			return add(add(middle, side, Math.cos(angle) * size), up, Math.sin(angle) * size);
		});
	};
	const rings = steps(count).map((share) => ring(share, true));
	parts.push({
		color,
		skin: [ring(0, false), ...rings, ring(1, false)],
		...(folds ? { surface: 'rough' as const } : {}),
		...more
	});
}

/** A ball, or part of one from `low` to `high`, as shares of its radius up from its middle. */
const ball = ([x, y, z]: Point, r: number, low = -1, high = 1): Joints =>
	steps(10).map((share) => {
		const up = low + (high - low) * share;
		return [[x, y, z + up * r], Math.max(0.001, r * Math.sqrt(1 - up * up))];
	});

/** The Onesie: someone in a spacesuit, standing up with both arms straight out. */
function suit(k: Kit) {
	const { parts, box } = k;

	round(
		k,
		'hull',
		[
			[[0, 0, -0.16], 0.15],
			[[0, 0, -0.06], 0.19],
			[[0, 0, 0.12], 0.19],
			[[0, 0, 0.34], 0.215],
			[[0, 0, 0.46], 0.19],
			[[0, 0, 0.53], 0.13]
		],
		5
	);
	round(k, 'trim', [
		[[0, 0, 0.02], 0.2],
		[[0, 0, 0.06], 0.2]
	]);
	// The control box on the chest.
	box('crates', 0, 0.215, 0.27, 0.2, 0.07, 0.15, 0.015);
	box('plating', 0, 0.252, 0.29, 0.15, 0.01, 0.06);
	box('windows', 0.045, 0.255, 0.22, 0.03, 0.012, 0.025);

	// The helmet, with a gold visor in front.
	round(k, 'trim', [
		[[0, 0, 0.51], 0.15],
		[[0, 0, 0.555], 0.15]
	]);
	round(k, 'hull', ball([0, 0, 0.7], 0.185));
	round(k, 'glass', ball([0, 0.052, 0.705], 0.158, -0.85, 0.85), 0, { gloss: 1 });
	box('plating', 0.18, -0.01, 0.7, 0.04, 0.09, 0.09, 0.012);
	box('windows', 0.185, 0.045, 0.74, 0.03, 0.03, 0.03);

	for (const s of [-1, 1]) {
		round(
			k,
			'hull',
			[
				[[s * 0.12, 0, 0.42], 0.115],
				[[s * 0.3, 0, 0.42], 0.105],
				[[s * 0.52, 0, 0.42], 0.09],
				[[s * 0.76, 0, 0.42], 0.075]
			],
			7
		);
		round(k, 'accent', [
			[[s * 0.4, 0, 0.42], 0.108],
			[[s * 0.45, 0, 0.42], 0.105]
		]);
		round(k, 'trim', [
			[[s * 0.75, 0, 0.42], 0.084],
			[[s * 0.785, 0, 0.42], 0.084]
		]);
		round(
			k,
			'hull',
			[
				[[s * 0.095, 0, -0.08], 0.115],
				[[s * 0.11, 0, -0.26], 0.118],
				[[s * 0.125, 0, -0.5], 0.095],
				[[s * 0.135, 0, -0.8], 0.085]
			],
			8
		);
		round(k, 'accent', [
			[[s * 0.115, 0, -0.33], 0.122],
			[[s * 0.118, 0, -0.38], 0.119]
		]);
		round(k, 'trim', [
			[[s * 0.135, 0, -0.77], 0.094],
			[[s * 0.135, 0, -0.81], 0.094]
		]);
	}
	parts.push(
		block('plating', [0.845, 0, 0.42], [0.12, 0.11, 0.075], { ...MIRROR, bevel: 0.025 }),
		block('plating', [0.82, 0.07, 0.42], [0.04, 0.08, 0.04], { ...MIRROR, bevel: 0.012 }),
		block('plating', [0.135, 0.03, -0.86], [0.16, 0.25, 0.12], { ...MIRROR, bevel: 0.035 }),
		block('nozzles', [0.135, 0.03, -0.925], [0.17, 0.265, 0.03], { ...MIRROR, bevel: 0.008 })
	);

	// The pack: air bottles, a radiator on the back and a hose over each shoulder.
	box('trim', 0, -0.26, 0.28, 0.36, 0.17, 0.46, 0.035);
	box('hull', 0, -0.35, 0.34, 0.3, 0.04, 0.3, 0.012);
	for (let i = 0; i < 5; i++) box('nozzles', 0, -0.372, 0.36 + i * 0.03, 0.2, 0.01, 0.014);
	box('crates', 0, -0.372, 0.3, 0.24, 0.012, 0.035);
	for (const s of [-1, 1]) {
		round(k, 'otherCrates', [
			[[s * 0.2, -0.26, 0.1], 0.03],
			[[s * 0.2, -0.26, 0.13], 0.05],
			[[s * 0.2, -0.26, 0.43], 0.05],
			[[s * 0.2, -0.26, 0.46], 0.03]
		]);
	}
	parts.push(
		hose(
			'plating',
			[
				[0.1, -0.22, 0.49],
				[0.13, -0.15, 0.56],
				[0.12, -0.06, 0.55]
			],
			0.018,
			MIRROR
		)
	);
}

export const onesie = design(
	'onesie',
	'Onesie',
	'sund',
	1,
	'Bells',
	'A spacesuit with two small jets on the back. It seats one, standing. There is no hull, no hold and no bathroom, and the manual says to stay away from gravel.',
	(k, engine) => {
		suit(k);
		const shape = k.finish(engine, [[0.09, -0.35, 0.13, 0.036]], [], [0.19, -0.26, 0.5]);
		return { ...shape, upright: true };
	}
);
