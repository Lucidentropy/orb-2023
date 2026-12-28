import type {
	FindModelId,
	ShotBox,
	ShotLathe,
	ShotModel,
	ShotPaint
} from '$lib/types/orbitalVelocity';

type Vec3 = [number, number, number];
/** How far down from the middle of a model, and the radius there. */
type Ring = [number, number];

const turned = (paint: ShotPaint, lathe: Ring[], more: Partial<ShotLathe> = {}): ShotLathe => ({
	lathe,
	paint,
	...more
});
const box = (paint: ShotPaint, size: Vec3, at: Vec3): ShotBox => ({ box: size, at, paint });

const ball = (radius: number, down = 0, rings = 8): Ring[] =>
	Array.from({ length: rings + 1 }, (_, ring) => {
		const turn = (ring / rings) * Math.PI;
		return [down - Math.cos(turn) * radius, Math.sin(turn) * radius];
	});

/** A straight round bar from one place to another. */
function bar(paint: ShotPaint, from: Vec3, to: Vec3, radius: number, sides = 6): ShotLathe {
	const way = to.map((part, i) => part - from[i]) as Vec3;
	const length = Math.hypot(...way);
	return {
		lathe: [
			[0, radius],
			[length, radius]
		],
		paint,
		at: from,
		axis: way.map((part) => part / length) as Vec3,
		sides
	};
}

const around = (count: number, radius: number, height: number, from = 0): Vec3[] =>
	Array.from({ length: count }, (_, i) => {
		const turn = ((i + from) / count) * Math.PI * 2;
		return [Math.cos(turn) * radius, height, Math.sin(turn) * radius];
	});

/** A hoop around the length of a model, or facing the viewer with `flat`. */
const hoop = (
	paint: ShotPaint,
	radius: number,
	thick: number,
	height: number,
	count = 16,
	flat = false
) => {
	const spots = around(count, radius, height).map(
		([x, y, z]): Vec3 => (flat ? [x, z, y] : [x, y, z])
	);
	return spots.map((spot, i) => bar(paint, spot, spots[(i + 1) % count], thick));
};

const model = (parts: ShotModel['parts'], tumble = 0.16, roll = 0.3): ShotModel => ({
	centered: true,
	reach: 0.8,
	tumble,
	roll,
	parts
});

/** What hidden signals turn out to be and what rare rocks have in them, as they drift in space, and each artifact up close. */
export const FIND_MODELS: Record<FindModelId, ShotModel> = {
	relic: model([
		turned(
			'dark',
			[
				[-0.42, 0],
				[-0.36, 0.2],
				[-0.1, 0.34],
				[0.16, 0.3],
				[0.38, 0.16],
				[0.44, 0]
			],
			{ sides: 7 }
		),
		turned(
			'lamp',
			[
				[-0.14, 0.345],
				[-0.08, 0.345]
			],
			{ sides: 7 }
		),
		turned(
			'steel',
			[
				[0.02, 0.35],
				[0.08, 0.34]
			],
			{ sides: 7 }
		),
		box('steel', [0.2, 0.16, 0.2], [0.2, 0.18, 0.12]),
		box('dark', [0.22, 0.2, 0.16], [-0.2, -0.16, 0.14]),
		box('steel', [0.14, 0.2, 0.18], [-0.14, 0.2, -0.18])
	]),
	strongbox: model([
		box('dark', [0.86, 0.56, 0.56], [0, 0, 0]),
		box('steel', [0.1, 0.6, 0.6], [-0.3, 0, 0]),
		box('steel', [0.1, 0.6, 0.6], [0.3, 0, 0]),
		box('warhead', [0.24, 0.24, 0.6], [0, 0, 0]),
		box('lamp', [0.08, 0.08, 0.63], [0, 0, 0]),
		box('pale', [0.4, 0.05, 0.12], [0, 0.32, 0])
	]),
	recorder: model([
		turned('warhead', [
			[-0.34, 0.12],
			[-0.28, 0.24],
			[0.28, 0.24],
			[0.34, 0.12]
		]),
		turned('pale', [
			[-0.12, 0.25],
			[-0.04, 0.25]
		]),
		turned('pale', [
			[0.04, 0.25],
			[0.12, 0.25]
		]),
		box('dark', [0.5, 0.12, 0.34], [0, -0.3, 0]),
		bar('steel', [0, 0.3, 0], [0.12, 0.66, 0], 0.018),
		turned('lamp', ball(0.05, 0, 4), { at: [0.12, 0.66, 0] })
	]),
	'stars-card': model([
		box('pale', [0.64, 0.94, 0.04], [0, 0, 0]),
		box('dark', [0.56, 0.86, 0.06], [0, 0, 0]),
		box('warhead', [0.46, 0.42, 0.08], [0, 0.17, 0]),
		box('lamp', [0.14, 0.14, 0.1], [0, 0.17, 0]),
		box('pale', [0.4, 0.05, 0.08], [0, -0.16, 0]),
		box('steel', [0.4, 0.03, 0.08], [0, -0.26, 0]),
		box('steel', [0.4, 0.03, 0.08], [0, -0.33, 0])
	]),
	'stray-helmet': model([
		turned(
			'steel',
			[
				[-0.42, 0],
				[-0.38, 0.17],
				[-0.24, 0.32],
				[0, 0.39],
				[0.2, 0.37],
				[0.32, 0.29]
			],
			{ sides: 18 }
		),
		turned(
			'dark',
			[
				[0.3, 0.32],
				[0.38, 0.32]
			],
			{ sides: 18 }
		),
		box('dark', [0.6, 0.3, 0.2], [0, 0.02, 0.27]),
		box('lamp', [0.5, 0.2, 0.22], [0, 0.02, 0.28]),
		box('warhead', [0.09, 0.2, 0.2], [0.38, -0.02, 0]),
		box('warhead', [0.09, 0.2, 0.2], [-0.38, -0.02, 0])
	]),
	'cold-lantern': model([
		turned('steel', [
			[-0.4, 0.06],
			[-0.34, 0.2],
			[-0.26, 0.27],
			[-0.24, 0.27]
		]),
		turned('lamp', ball(0.2, 0)),
		...around(6, 0.23, 0.25).map((top) => bar('dark', top, [top[0], -0.25, top[2]], 0.018)),
		turned('steel', [
			[0.24, 0.27],
			[0.32, 0.27],
			[0.38, 0.2]
		]),
		...hoop('steel', 0.13, 0.02, 0, 12, true).map((part) => ({
			...part,
			at: [part.at![0], part.at![1] + 0.5, part.at![2]] as Vec3
		}))
	]),
	'wick-spool': model([
		turned(
			'dark',
			[
				[-0.38, 0.36],
				[-0.3, 0.36]
			],
			{ sides: 18 }
		),
		...[-0.23, -0.115, 0, 0.115, 0.23].map((down) =>
			turned(
				'warhead',
				[
					[down - 0.055, 0.21],
					[down, 0.26],
					[down + 0.055, 0.21]
				],
				{ sides: 16 }
			)
		),
		turned(
			'dark',
			[
				[0.3, 0.36],
				[0.38, 0.36]
			],
			{ sides: 18 }
		),
		turned('steel', [
			[-0.44, 0.08],
			[0.44, 0.08]
		]),
		bar('warhead', [0.24, 0.2, 0], [0.56, 0.36, 0.1], 0.024),
		turned('lamp', ball(0.045, 0, 4), { at: [0.57, 0.37, 0.1] })
	]),
	'caged-star': model([
		turned('lamp', ball(0.1)),
		...hoop('steel', 0.42, 0.022, 0),
		...hoop('steel', 0.42, 0.022, 0, 16, true),
		...hoop('dark', 0.36, 0.018, 0.21),
		...hoop('dark', 0.36, 0.018, -0.21),
		turned('steel', [
			[-0.52, 0.03],
			[-0.44, 0.09],
			[-0.4, 0.09]
		]),
		turned('steel', [
			[0.4, 0.09],
			[0.44, 0.09],
			[0.52, 0.03]
		])
	]),
	snuffer: model([
		turned(
			'steel',
			[
				[-0.18, 0.02],
				[-0.14, 0.12],
				[0.1, 0.24],
				[0.4, 0.31]
			],
			{ sides: 18 }
		),
		turned(
			'dark',
			[
				[0.36, 0.315],
				[0.42, 0.325]
			],
			{ sides: 18 }
		),
		turned(
			'warhead',
			[
				[-0.02, 0.2],
				[0.03, 0.225]
			],
			{ sides: 18 }
		),
		bar('dark', [0, 0.16, 0], [0, 0.4, 0], 0.03),
		bar('dark', [0, 0.4, 0], [0.5, 0.5, 0], 0.03),
		turned('warhead', ball(0.05, 0, 5), { at: [0.52, 0.5, 0] })
	]),
	'still-bell': model([
		turned(
			'warhead',
			[
				[-0.36, 0.05],
				[-0.33, 0.17],
				[-0.1, 0.24],
				[0.16, 0.29],
				[0.34, 0.42]
			],
			{ sides: 20 }
		),
		turned(
			'pale',
			[
				[0.1, 0.285],
				[0.14, 0.295]
			],
			{ sides: 20 }
		),
		turned(
			'dark',
			[
				[0.33, 0.43],
				[0.38, 0.43]
			],
			{ sides: 20 }
		),
		...hoop('steel', 0.09, 0.022, 0, 10, true).map((part) => ({
			...part,
			at: [part.at![0], part.at![1] + 0.44, part.at![2]] as Vec3
		}))
	]),
	'listening-horn': model([
		turned(
			'warhead',
			[
				[-0.5, 0.35],
				[-0.42, 0.23],
				[-0.3, 0.14],
				[-0.05, 0.085],
				[0.3, 0.05],
				[0.46, 0.04]
			],
			{ sides: 18 }
		),
		turned(
			'pale',
			[
				[-0.52, 0.37],
				[-0.49, 0.37]
			],
			{ sides: 18 }
		),
		turned('dark', [
			[0.02, 0.095],
			[0.07, 0.09]
		]),
		turned('dark', [
			[0.22, 0.07],
			[0.26, 0.065]
		]),
		turned('pale', [
			[0.44, 0.06],
			[0.5, 0.08]
		])
	]),
	'soft-fork': model([
		box('warhead', [0.09, 0.62, 0.09], [-0.15, 0.2, 0]),
		box('warhead', [0.09, 0.62, 0.09], [0.15, 0.2, 0]),
		box('warhead', [0.39, 0.1, 0.09], [0, -0.13, 0]),
		turned('steel', [
			[0.16, 0.045],
			[0.5, 0.04]
		]),
		turned('pale', ball(0.07, 0, 6), { at: [0, -0.52, 0] })
	]),
	'sealed-drum': model([
		turned(
			'warhead',
			[
				[-0.26, 0.38],
				[0, 0.42],
				[0.26, 0.38]
			],
			{ sides: 18 }
		),
		turned(
			'pale',
			[
				[-0.31, 0.36],
				[-0.25, 0.4]
			],
			{ sides: 18 }
		),
		turned(
			'pale',
			[
				[0.25, 0.4],
				[0.31, 0.36]
			],
			{ sides: 18 }
		),
		...around(8, 0.41, 0.26).map((top, i) => {
			const [x, , z] = around(8, 0.41, 0, 0.5)[i];
			return bar('dark', top, [x, -0.26, z], 0.016);
		}),
		turned('steel', [
			[-0.34, 0.08],
			[-0.3, 0.12]
		])
	]),
	'nothing-weight': model([
		turned(
			'steel',
			[
				[-0.2, 0.26],
				[-0.16, 0.32],
				[0.26, 0.4],
				[0.32, 0.38]
			],
			{ sides: 8 }
		),
		turned(
			'warhead',
			[
				[-0.24, 0.17],
				[-0.2, 0.17]
			],
			{ sides: 18 }
		),
		turned(
			'dark',
			[
				[-0.245, 0.1],
				[-0.2, 0.1]
			],
			{ sides: 18 }
		),
		bar('dark', [0, 0.2, 0], [0, 0.34, 0], 0.05),
		...hoop('dark', 0.11, 0.03, 0, 12, true).map((part) => ({
			...part,
			at: [part.at![0], part.at![1] + 0.44, part.at![2]] as Vec3
		}))
	]),
	'day-ring': model([
		...hoop('steel', 0.42, 0.045, 0, 24, true),
		...hoop('dark', 0.3, 0.02, 0, 24, true),
		...around(24, 0.42, 0).map(([x, , z], i) =>
			box(i < 9 ? 'lamp' : 'black', [0.045, 0.045, 0.12], [x, z, 0])
		),
		turned('warhead', ball(0.06, 0, 6))
	]),
	'plumb-bob': model([
		turned(
			'warhead',
			[
				[-0.12, 0.05],
				[-0.06, 0.2],
				[0.04, 0.23],
				[0.5, 0]
			],
			{ sides: 18 }
		),
		turned(
			'pale',
			[
				[0.02, 0.232],
				[0.06, 0.225]
			],
			{ sides: 18 }
		),
		turned('steel', [
			[-0.18, 0.06],
			[-0.12, 0.06]
		]),
		bar('dark', [0, 0.18, 0], [0, 0.54, 0], 0.014),
		box('dark', [0.24, 0.04, 0.06], [0, 0.55, 0])
	]),
	'counting-rods': model([
		box('dark', [0.9, 0.07, 0.12], [0, 0.4, 0]),
		box('dark', [0.9, 0.07, 0.12], [0, -0.4, 0]),
		...Array.from({ length: 7 }, (_, i): ShotModel['parts'][number][] => {
			const x = -0.36 + i * 0.12;
			return [
				bar('pale', [x, -0.38, 0], [x, 0.38, 0], 0.022),
				turned('warhead', ball(0.05, 0, 4), { at: [x, ((i * 37) % 11) * 0.05 - 0.25, 0] })
			];
		}).flat()
	])
};
