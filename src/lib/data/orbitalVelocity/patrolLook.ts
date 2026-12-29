import type { ModelPart, ShipColors } from '$lib/types/orbitalVelocity';
import { form, LIT, steps } from './hullForms';
import type { Span } from './kitParts';
import { block, MIRROR } from './shipParts';
import { blend, type More, type Paint } from './solidParts';

/** What the patrol captain's ships share: dark blue fittings, red for the thin stripe and pale blue lights. */
export const PATROL_PAINT: Partial<ShipColors> = {
	plating: [0.05, 0.062, 0.095],
	glass: [0.008, 0.03, 0.06],
	windows: [0.4, 0.8, 1],
	crates: [0.02, 0.045, 0.13],
	otherCrates: [0.5, 0.03, 0.02]
};

type Panel = (
	color: Paint,
	ys: Span,
	face: number,
	across: Span,
	lift: number,
	more?: More
) => ModelPart;

/** The broad stripe and the thin red one behind it, leaning back over some faces of a flat-sided hull. */
export const patrolStripes = (
	panel: Panel,
	fore: number,
	wide: number,
	faces: { face: number; lean: Span }[],
	lift = 0.005,
	more: More = MIRROR
): ModelPart[] =>
	faces.flatMap(({ face, lean }) =>
		steps(5)
			.slice(1)
			.flatMap((share) => {
				const at = fore - blend(lean[0], lean[1], share - 0.1);
				const across: Span = [share - 0.2, share];
				return [
					panel('faction', [at - wide, at], face, across, lift, more),
					panel('otherCrates', [at - wide * 1.42, at - wide * 1.2], face, across, lift, more)
				];
			})
	);

/** The same stripes around a curved hull, from its keel over its back. */
export const patrolHoops = (
	hull: ReturnType<typeof form>,
	fore: number,
	wide: number,
	lean: number,
	lift = 0.006
): ModelPart[] =>
	steps(14)
		.slice(1)
		.flatMap((share) => {
			const [right, left] = [blend(-50, 90, share - 1 / 14), blend(-50, 90, share)];
			const at = fore - lean * (1 - share);
			return [
				hull.patch('faction', [at - wide, at], [right, left], lift, MIRROR),
				hull.patch('otherCrates', [at - wide * 1.42, at - wide * 1.2], [right, left], lift, MIRROR)
			];
		});

/** A light bar across a roof at height `z`. */
export const lightBar = (y: number, z: number, wide: number): ModelPart[] => [
	block('plating', [0, y, z + wide * 0.05], [wide, wide * 0.42, wide * 0.1], {
		bevel: wide * 0.03
	}),
	block(
		'otherCrates',
		[-wide * 0.25, y, z + wide * 0.16],
		[wide * 0.45, wide * 0.23, wide * 0.14],
		{
			bevel: wide * 0.035,
			light: 'blink'
		}
	),
	block('faction', [wide * 0.25, y, z + wide * 0.16], [wide * 0.45, wide * 0.23, wide * 0.14], {
		bevel: wide * 0.035,
		light: 'blink'
	}),
	block('trim', [0, y, z + wide * 0.16], [wide * 0.05, wide * 0.28, wide * 0.18])
];

/** Dark panes around the front of a curved bridge between frames, with a thin light under them. */
export function wraparound(
	deck: ReturnType<typeof form>,
	[aft, fore]: Span,
	[low, high]: Span,
	panes: number,
	size = 0.004
): ModelPart[] {
	const pitch = (180 - low * 2) / panes;
	return [
		deck.patch('glass', [aft, fore], [low, 180 - low], size, { gloss: 1 }),
		...steps(panes).map((share) => {
			const angle = blend(low, 180 - low, share);
			return deck.plate(
				'plating',
				[aft, fore],
				[angle - pitch * 0.07, angle + pitch * 0.07],
				size * 1.7
			);
		}),
		deck.plate('plating', [aft - size, aft + size], [low, 180 - low], size * 1.9),
		deck.patch('windows', [aft, fore], [low - (high - low) * 0.12, low], size * 1.2, {
			...LIT,
			...MIRROR
		})
	];
}
