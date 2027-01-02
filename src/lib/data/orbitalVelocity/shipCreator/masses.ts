import type { ModelPart } from '$lib/types/orbitalVelocity';
import { between, type Random } from '$lib/orbitalVelocity/random';
import type { Station } from '../prismHull';
import { bays } from '../workboatParts';
import { fittingSize, twins } from './dress';
import type { Hull } from './hull';
import { skinFor, type Skin, type Span } from './sections';
import { shipRandom, type ShipPlan } from './settings';

type Mass = (plan: ShipPlan, body: Hull, random: Random) => ModelPart[];

/** A long block with its ends cut at a slant. */
const wedged = (
	plan: ShipPlan,
	[aft, fore]: Span,
	half: number,
	[top, bottom]: Span,
	x: number,
	slant: number,
	cut = 0.34
): Skin => {
	const z = (top + bottom) / 2;
	const tip = (y: number, share: number): Station => [
		y,
		half * share,
		z + (top - z) * 0.5,
		z + (bottom - z) * 0.72,
		cut
	];
	return skinFor(
		{ ...plan, rounding: 0 },
		[
			tip(fore, 0.5),
			[fore - slant, half, top, bottom, cut],
			[aft + slant * 0.6, half, top, bottom, cut],
			tip(aft, 0.7)
		],
		x
	);
};

const MASSES = {
	/** Holds or tanks built along both sides, with walls of their own. */
	saddles(plan, body, random) {
		const fore = between(random, [0.3, 0.44]);
		const aft = fore - between(random, [0.34, 0.5]);
		const reach = [aft, (aft + fore) / 2, fore].map((y) => body.at(y));
		const half = Math.max(...reach.map((row) => row[1]));
		const [, , top, bottom] = reach[1];
		const tall = top - bottom;
		const wide = between(random, [0.045, 0.075]) * body.breadth;
		const skin = wedged(
			plan,
			[aft, fore],
			wide,
			[top - tall * 0.24, bottom + tall * 0.08],
			half + wide * 0.35,
			0.06
		);
		const wall: Span = [aft + 0.05, fore - 0.075];
		const kinds = {
			transport: ['windows', 'door', 'windows', 'vent'],
			freight: ['shutter', 'locker', 'door'],
			survey: ['radiator', 'vent', 'windows'],
			combat: ['shutter', 'vent', 'radiator'],
			mining: ['pipes', 'shutter', 'locker']
		} as const;
		return [
			...twins(skin.body('hull')),
			skin.band('trim', [fore - 0.072, fore - 0.062], 0.004),
			skin.band('faction', [aft + 0.038, aft + 0.048], 0.004),
			...twins(
				bays(
					skin,
					random,
					wall,
					Math.max(2, Math.round((wall[1] - wall[0]) / 0.1)),
					2,
					[0.1, 0.9],
					fittingSize(plan),
					kinds[plan.role]
				)
			),
			...skin.ribs('plating', 7, wall, 1, [0.06, 0.94], 0.014, 0.008)
		];
	},
	/** A wider engine block around the stern, with buttresses. */
	haunches(plan, body) {
		const grow = 0.036 * body.breadth;
		const row = (y: number, share: number): Station => {
			const [, half, top, bottom] = body.at(y);
			const tall = top - bottom;
			return [y, half + grow * share, top - tall * 0.1, bottom + tall * 0.06, 0.36];
		};
		const skin = skinFor({ ...plan, rounding: 0 }, [
			row(-0.47, 0),
			row(-0.52, 1),
			row(-0.68, 1),
			row(-0.74, 0.5)
		]);
		const range: Span = [-0.67, -0.53];
		return [
			...skin.body('plating'),
			...[1, 2, 3, 5, 6, 7].flatMap((face) =>
				skin.ribs('hull', 3, [range[0] + 0.01, range[1] - 0.01], face, [0.06, 0.94], 0.026, 0.012)
			)
		];
	},
	/** Plates of armor standing off both sides of the bow. */
	cheeks(plan, body) {
		const [aft, fore] = [0.48, 0.74];
		const [, half, top, bottom] = body.at(aft);
		const [, slim, peak, low] = body.at(fore);
		const row = (y: number, x: number, up: number, down: number, out: number): Station => [
			y,
			x + out,
			down + (up - down) * 0.66,
			down + (up - down) * 0.2,
			0.3
		];
		const skin = skinFor({ ...plan, rounding: 0 }, [
			row(fore, slim, peak, low, 0.002),
			row(fore - 0.05, slim + (half - slim) * 0.2, peak, low, 0.02),
			row(aft + 0.03, half, top, bottom, 0.02),
			row(aft, half, top, bottom, 0.002)
		]);
		return [
			...skin.body('plating'),
			...[2, 6].map((face) =>
				skin.panel('hull', [aft + 0.045, fore - 0.065], face, [0.16, 0.84], 0.006)
			)
		];
	},
	/** A jutting lower jaw with a sensor slot. */
	chin(plan, body) {
		const tip = body.rows[0][0] - 0.03;
		const aft = tip - 0.34;
		const [, half, , bottom] = body.at(aft + 0.1);
		const [, slim, , low] = body.at(tip - 0.06);
		const deep = 0.05 * body.depth;
		const skin = skinFor({ ...plan, rounding: 0 }, [
			[tip, slim * 0.44, low + 0.02, low - deep * 0.3, 0.3],
			[tip - 0.07, slim * 0.72, low + 0.03, low - deep * 0.8, 0.3],
			[aft + 0.08, half * 0.6, bottom + 0.03, bottom - deep, 0.3],
			[aft, half * 0.46, bottom + 0.03, bottom - deep * 0.2, 0.3]
		]);
		return [
			...skin.body('plating'),
			...[2, 6].map((face) =>
				skin.panel('glass', [tip - 0.13, tip - 0.08], face, [0.2, 0.6], 0.004, { gloss: 0.9 })
			),
			...skin.ribs('nozzles', 5, [aft + 0.1, aft + 0.18], 4, [0.15, 0.85], 0.006, 0.004)
		];
	},
	/** A deep keel under the middle that makes the ship stand taller from the side. */
	keel(plan, body, random) {
		const [aft, fore] = [between(random, [-0.56, -0.4]), between(random, [0.16, 0.36])];
		const rows = [aft, 0, fore].map((y) => body.at(y));
		const half = Math.min(...rows.map((row) => row[1])) * between(random, [0.42, 0.62]);
		const bottom = Math.min(...rows.map((row) => row[3]));
		const roof = Math.max(...rows.map((row) => row[3])) + 0.02;
		const skin = wedged(
			plan,
			[aft, fore],
			half,
			[roof, bottom - between(random, [0.045, 0.08]) * body.depth],
			0,
			0.09,
			0.22
		);
		const wall: Span = [aft + 0.07, fore - 0.11];
		return [
			...skin.body('hull'),
			skin.band('trim', [fore - 0.104, fore - 0.094], 0.004),
			...[2, 6].flatMap((face) => skin.ribs('plating', 8, wall, face, [0.1, 0.9], 0.016, 0.007)),
			skin.panel('plating', wall, 4, [0.2, 0.8], 0.006)
		];
	}
} satisfies Record<string, Mass>;

type MassKind = keyof typeof MASSES;
const ALL: MassKind[] = ['saddles', 'haunches', 'cheeks', 'chin', 'keel'];
const FITS: Partial<Record<ShipPlan['hull'], MassKind[]>> = {
	spine: ['chin', 'haunches'],
	flatbed: ['chin', 'haunches'],
	manta: ['keel', 'chin'],
	layered: ['keel', 'haunches'],
	hammer: ['keel', 'haunches', 'saddles'],
	ring: ['haunches', 'chin'],
	fork: ['haunches', 'keel'],
	catamaran: ['keel'],
	booms: ['cheeks', 'chin'],
	drums: ['chin', 'keel'],
	wedge: ['haunches', 'keel', 'chin'],
	needle: ['saddles', 'haunches', 'chin', 'keel']
};

/** The large volumes built onto a hull, which give ships of one frame outlines of their own. */
export function masses(plan: ShipPlan, body: Hull): { parts: ModelPart[]; kinds: MassKind[] } {
	const random = shipRandom(plan.seeds.hull, 'masses');
	const left = [...(FITS[plan.hull] ?? ALL)];
	const count = Math.min(left.length, random() < 0.4 ? 1 : random() < 0.7 ? 2 : 3);
	const kinds = Array.from(
		{ length: count },
		() => left.splice(Math.floor(random() * left.length), 1)[0]
	);
	return { parts: kinds.flatMap((kind) => MASSES[kind](plan, body, random)), kinds };
}
