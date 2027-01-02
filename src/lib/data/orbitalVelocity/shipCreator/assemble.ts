import type { ModelPart } from '$lib/types/orbitalVelocity';
import { between, type Random } from '$lib/orbitalVelocity/random';
import { director } from '../capitalParts';
import { lookout, roller } from '../miningParts';
import { tilesOver } from '../platedHull';
import { radiator } from '../explorerParts';
import { longGun } from '../kitParts';
import { block, fin, mast, MIRROR, ROUND } from '../shipParts';
import type { Point } from '../solidParts';
import { yard } from '../sund';
import { bays, rod, transom } from '../workboatParts';
import { cab } from './cabs';
import { dress, fittingSize, twins } from './dress';
import { flanks, trifles } from './flanks';
import { frameParts, layersOn, raisedHalf, raisedOn } from './frames';
import { gear, gutters, type Patch } from './gear';
import { group, groupsFor } from './groups';
import { masses } from './masses';
import { sideRows, type Hull } from './hull';
import { isOpen, OPEN_BAY, sectionsFor, skinFor, type Section, type Span } from './sections';
import { shipRandom, type ShipPlan } from './settings';
import { airfoils } from './wings';

const FLAT = { rounding: 0 } as const;

/** Where decks and machinery can stand: behind the cockpit, clear of the drives. */
function deckSpan(plan: ShipPlan): Span {
	if (isOpen(plan)) return [-0.74, OPEN_BAY[0] - 0.03];
	const fore = { fork: 0.3, catamaran: 0.42 }[plan.hull as 'fork' | 'catamaran'] ?? 0.5;
	return [-0.73, plan.meters < 30 ? fore - 0.16 : fore - 0.02];
}

interface Deck {
	parts: ModelPart[];
	/** The height of the topmost deck at a place along the ship. */
	top: (y: number) => number;
	half: (y: number) => number;
	range: Span;
	/** Where the lowest deck ends toward the bow. */
	front?: number;
}

/** Raised decks with walls of their own, each set in from the one under it. */
function decks(plan: ShipPlan, body: Hull, random: Random): Deck {
	const range = deckSpan(plan);
	const lift = raisedOn(plan, body);
	const inset = plan.hull === 'layered' ? 0.44 : 0.72;
	const base: Deck = {
		parts: [],
		range,
		top: (y) => body.at(y)[2] + lift,
		half: (y) => Math.min(body.at(y)[1] * inset, 0.34, raisedHalf(plan, body))
	};
	const tiers = { flush: 0, stepped: 1, tall: 2 }[plan.deck];
	const size = fittingSize(plan);
	let deck = base;
	for (let tier = 0; tier < tiers; tier++) {
		const [aft, fore] = deck.range;
		const long = fore - aft;
		const from = aft + long * (tier ? between(random, [0.06, 0.2]) : 0.03);
		const to = fore - long * (tier ? between(random, [0.3, 0.5]) : between(random, [0.08, 0.34]));
		const high =
			between(random, [0.045, 0.07]) * Math.min(1.1, body.depth) * (plan.meters < 70 ? 0.7 : 1);
		const slope = Math.min(0.05, long * 0.1);
		const under = deck;
		const levels = [to, to - slope, (from + to) / 2, from + slope * 0.4, from];
		const roof = Math.max(...levels.map((y) => under.top(y))) + high;
		const skin = skinFor(
			{ ...plan, ...FLAT },
			levels.map((y, i) => [
				y,
				under.half(y) * [0.72, 0.86, 0.88, 0.86, 0.8][i],
				i ? roof : roof - high * 0.65,
				Math.min(...levels.map((at) => under.top(at))) - 0.03,
				0.34
			])
		);
		const wall: Span = [from + slope, to - slope * 1.4];
		const count = Math.max(1, Math.round((wall[1] - wall[0]) / (plan.meters < 250 ? 0.1 : 0.07)));
		const kinds =
			plan.role === 'transport' || tier
				? (['windows', 'windows', 'vent'] as const)
				: (['vent', 'windows', 'pipes', 'locker'] as const);
		const [, , top, bottom] = skin.at(wall[0]);
		const shown = (under.top(wall[0]) - bottom) / (top - bottom);
		const lane: Span = [0.06, Math.max(0.3, 0.94 - shown)];
		const tiles = tilesOver((...panel) => skin.panel(...panel));
		const edge: Span = [from + slope * 0.6, to - slope * 1.2];
		const middle = (from + to) / 2;
		const halves: Span[] = [
			[edge[0], middle - 0.004],
			[middle + 0.004, edge[1]]
		];
		const parts = [
			...(plan.detail > 18
				? halves.flatMap((half, i) =>
						tiles(tier * 7 + i + 2, half, { 0: 5, 1: 1, 7: 1 }, 'hull', 0.055)
					)
				: []),
			...[0, 1].flatMap((side) =>
				halves.map((half) => skin.panel('trim', half, 0, side ? [0.975, 1] : [0, 0.025], 0.011))
			),
			...skin.ribs('nozzles', 5, [from + 0.004, from + slope * 0.34], 0, [0.2, 0.8], 0.004, 0.004),
			...skin.body(tier ? 'hull' : random() < 0.4 ? 'plating' : 'hull'),
			skin.band('trim', [to - slope - 0.014, to - slope], 0.004),
			...twins(bays(skin, random, wall, count, 2, lane, size * 0.8, kinds)),
			skin.panel('glass', [to - slope * 0.85, to - slope * 0.25], 0, [0.12, 0.88], 0.006, {
				gloss: 0.9
			}),
			...[0.37, 0.62].map((share) =>
				skin.panel('hull', [to - slope * 0.85, to - slope * 0.25], 0, [share, share + 0.02], 0.009)
			)
		];
		deck = {
			parts: [...deck.parts, ...parts],
			range: [from + 0.01, to - slope - 0.02],
			front: deck.front ?? to,
			top: () => roof,
			half: (y) => skin.at(y)[1] * 0.84
		};
	}
	return deck;
}

/** Flat places for machinery along the top, each leveled off where the hull slopes under it. */
function patches(plan: ShipPlan, deck: Deck, body: Hull): { places: Patch[]; feet: ModelPart[] } {
	const places: Patch[] = [];
	const feet: ModelPart[] = [];
	const pitch = plan.meters < 30 ? 0.27 : plan.meters < 150 ? 0.21 : 0.17;
	const clear = plan.turrets > 1 ? 0.74 : 0.92;
	const base = {
		half: (y: number) => Math.min(body.at(y)[1] * 0.72, raisedHalf(plan, body)),
		top: (y: number) => body.at(y)[2] + raisedOn(plan, body)
	};
	const lay = ([aft, fore]: Span, half: Deck['half'], top: Deck['top']) => {
		const count = Math.max(1, Math.round((fore - aft) / pitch));
		const long = (fore - aft) / count;
		if (long < 0.075) return;
		for (let i = 0; i < count; i++) {
			const y = aft + long * (i + 0.5);
			const ends = [y - long * 0.45, y, y + long * 0.45];
			const wide = Math.min(...ends.map(half)) * 2 * clear;
			if (wide < 0.055) continue;
			const [low, high] = [Math.min(...ends.map(top)), Math.max(...ends.map(top))];
			if (high - low > 0.012)
				feet.push(
					block(
						'plating',
						[0, y, (low + high) / 2 - 0.008],
						[wide * 1.04, long * 0.94, high - low + 0.016],
						{ bevel: 0.006 }
					)
				);
			places.push({
				y,
				z: high,
				wide: Math.min(wide, Math.max(long * 1.5, wide * 0.62)),
				long: long * 0.9,
				edge: high - low > 0.012 ? 0 : wide / clear / 2
			});
		}
	};
	lay(deck.range, deck.half, deck.top);
	const [, fore] = deckSpan(plan);
	if (deck.front !== undefined && fore - deck.front > 0.12)
		lay([deck.front + 0.015, fore], base.half, base.top);
	return { places, feet };
}

/** Takes neighboring places and joins them into the larger sites that whole groups of parts need. */
function joined(plan: ShipPlan, places: Patch[], random: Random): Patch[] {
	const sites: Patch[] = [];
	const most = plan.meters < 30 ? 1 : plan.meters < 150 ? 2 : plan.meters < 600 ? 3 : 4;
	const share = plan.meters < 30 ? 0.5 : 0.7;
	const wanted = Math.min(most, Math.max(1, Math.round(places.length * share * 0.6)));
	while (sites.length < wanted) {
		const fits = places
			.map((place, i) => ({ i, place, after: places[i + 1] }))
			.filter(({ place }) => place.wide > 0.1)
			.map((one) => ({
				...one,
				pair:
					!!one.after &&
					Math.abs(one.after.z - one.place.z) < 0.014 &&
					one.place.y - one.after.y < (one.place.long + one.after.long) * 0.62 &&
					Math.min(one.after.wide, one.place.wide) > 0.1
			}));
		const pairs = fits.filter(({ pair }) => pair);
		const from = pairs.length && random() < 0.85 ? pairs : fits;
		if (!from.length) break;
		const { i, place, after, pair } = from[Math.floor(random() * from.length)];
		if (pair) {
			const [fore, aft] = [place.y + place.long / 2, after.y - after.long / 2];
			sites.push({
				y: (fore + aft) / 2,
				z: Math.max(place.z, after.z),
				wide: Math.min(place.wide, after.wide),
				long: fore - aft
			});
			places.splice(i, 2);
		} else {
			sites.push(place);
			places.splice(i, 1);
		}
	}
	return sites;
}

/** A block of decks with panes on every side, and masts on its roof. */
function tower(plan: ShipPlan, { y, z, wide, long }: Patch, random: Random): ModelPart[] {
	const floors = plan.meters < 250 ? 2 : plan.meters < 700 ? 3 : 4;
	const [w, l] = [Math.min(wide * 0.7, 0.2), Math.min(long * 0.72, 0.15)];
	const high = Math.min(0.05 * floors, w * 1.05);
	const roof = z + high;
	return [
		block('plating', [0, y - l * 0.1, z + high * 0.1], [w * 1.3, l * 1.25, high * 0.26], {
			bevel: 0.01
		}),
		block('hull', [0, y - l * 0.62, z + high * 0.36], [w * 0.74, l * 0.5, high * 0.74], {
			bevel: 0.01
		}),
		...lookout([0, y, z], [w, l, high], floors, high / floors / 3.2, 1 + Math.floor(random() * 90)),
		...director(0, y - l * 0.1, roof + 0.008, w * 0.15),
		mast([w * 0.38, y - l * 0.3, roof], high * 0.9, { mirror: false }),
		mast([-w * 0.38, y - l * 0.34, roof], high * 0.55, { mirror: false })
	];
}

function radiators(plan: ShipPlan, body: Hull): ModelPart[] {
	const random = shipRandom(plan.seeds.hull, 'radiator panels');
	const spread = between(random, [0.24, 0.38]) * body.breadth * (plan.span / 100);
	const up = between(random, [-0.05, 0.12]) * body.depth;
	const count = plan.meters < 70 ? 1 : random() < 0.5 ? 2 : 3;
	const podded = plan.mount === 'pylons' || plan.mount === 'shoulders';
	const from = podded ? -0.2 : -0.56;
	const to = plan.hull === 'ring' ? (podded ? 0.66 : -0.14) : podded ? 0.42 : 0.24;
	const [aft, fore] = plan.hull === 'ring' && podded ? [0.2, to] : [from, to];
	const long = (fore - aft) / count;
	const widest = Math.max(
		...Array.from({ length: 9 }, (_, i) => body.at(aft + ((fore - aft) * i) / 8)[1])
	);
	return Array.from({ length: count }, (_, i) => {
		const [a, b] = [aft + long * (i + 0.1), aft + long * (i + 0.9)];
		const y = (a + b) / 2;
		const [, half, top, bottom] = body.at(y);
		const z = (top + bottom) / 2;
		const root = (plan.hull === 'hammer' ? half : widest) + 0.045;
		const tip = root + spread;
		const corner = (x: number, at: number): Point => [x, at, z + (up * (x - root)) / spread];
		return [
			...radiator(
				[
					corner(root, a),
					corner(root, b),
					corner(tip, b - long * 0.1),
					corner(tip, a + long * 0.1)
				],
				0.011,
				11
			),
			...[a + long * 0.2, b - long * 0.2].map((at) =>
				rod('trim', [half * 0.5, at, z], [root, at, z], 0.011, MIRROR)
			),
			block('plating', [half, y, z], [0.07, long * 0.55, 0.06], { ...MIRROR, bevel: 0.01 }),
			block('crates', [tip, y, z + up], [0.012, long * 0.56, 0.02], MIRROR)
		];
	}).flat();
}

/** Tools at the bow: rollers that chew rock on miners, and guns along the cheeks of warships. */
function bowGear(plan: ShipPlan, body: Hull): ModelPart[] {
	const random = shipRandom(plan.seeds.detail, 'bow');
	const side = sideRows(plan, body);
	const split = plan.hull === 'fork' || plan.hull === 'catamaran';
	if (plan.role === 'mining' && (split || random() < 0.7)) {
		const y = split ? 0.86 : body.rows[0][0] + 0.035;
		const [, half, top, bottom] = body.at(split ? 0.5 : 0.95);
		const z = (top + bottom) / 2 - (split ? 0 : 0.03);
		const r = Math.min(0.05, (top - bottom) * 0.2);
		const wide = split && side ? side.x - 0.03 : half * 1.05;
		const rollers = split ? [y, y - r * 3.4, y - r * 6.8] : [y + r * 1.2];
		return [
			...rollers.flatMap((at) =>
				roller([at, z], wide, r, Math.max(5, Math.round(wide / 0.026)), 7)
			),
			...[-1, 1].flatMap((end) =>
				split
					? []
					: [
							block('crates', [end * (wide + r * 0.5), y - 0.055, z], [r * 0.7, 0.2, r * 1.5], {
								bevel: r * 0.2,
								mirror: false
							}),
							rod(
								'trim',
								[end * (wide + r * 0.2), y - 0.1, z + r * 1.8],
								[end * (wide + r * 0.5), y + r, z + r * 0.6],
								r * 0.2,
								{ mirror: false }
							)
						]
			)
		];
	}
	if (plan.role !== 'combat' || random() > 0.75) return [];
	const k = yard();
	const at = plan.hull === 'hammer' ? 0.86 : 0.42;
	const [, half, top, bottom] = body.at(at - 0.1);
	const r = Math.min(0.017, half * 0.07) * (plan.meters < 30 ? 1 : 0.85);
	const length = plan.hull === 'hammer' ? 0.3 : 0.42;
	longGun(
		k,
		half + r * 1.6,
		at + length * 0.55,
		bottom + (top - bottom) * 0.36,
		length,
		r,
		half * 0.8
	);
	return k.parts;
}

function tail(plan: ShipPlan, body: Hull): ModelPart[] {
	const random = shipRandom(plan.seeds.hull, 'tail');
	const chance = plan.meters < 70 ? 0.45 : plan.role === 'combat' ? 0.3 : 0.12;
	if (isOpen(plan) || random() > chance) return [];
	const pair = random() < 0.55;
	const [, half, top] = body.at(-0.58);
	const x = pair ? half * 0.66 : 0;
	const high = between(random, [0.12, 0.2]) * body.depth * (plan.meters < 70 ? 1 : 0.75);
	return [
		...fin(high, {
			x,
			z: top + layersOn(plan, body) - 0.03,
			rear: -0.74,
			front: -0.46,
			thick: 0.026,
			lean: pair ? high * 0.35 : 0
		}),
		...fin(high * 0.3, {
			x,
			z: top + layersOn(plan, body) - 0.02,
			rear: -0.76,
			front: -0.42,
			thick: 0.04,
			lean: 0,
			color: 'plating'
		})
	];
}

/** Two rails that carry the turrets where an open frame has no hull to stand them on. */
function rails(plan: ShipPlan, body: Hull): ModelPart[] {
	if (!isOpen(plan) || plan.turrets < 2) return [];
	const [aft, fore] = OPEN_BAY;
	const [x, , z] = body.hull.spot(0, 0, 0.89, 0);
	const posts = Array.from({ length: 5 }, (_, i) => aft + ((fore - aft) * (i + 0.5)) / 5);
	return [
		block('plating', [x, (aft + fore) / 2, z - 0.006], [0.034, fore - aft + 0.03, 0.018], MIRROR),
		...posts.map((y) => block('trim', [x, y, z - 0.07], [0.014, 0.018, 0.13], MIRROR))
	];
}

/** Puts a ship together from lengths of hull, decks, machinery and what its frame carries. */
export function assemble(plan: ShipPlan, body: Hull): ModelPart[] {
	const { sections, joints } = sectionsFor(plan, body);
	const random = shipRandom(plan.seeds.hull, 'decks');
	const fitting = shipRandom(plan.seeds.detail, 'deck machinery');
	const deck = decks(plan, body, random);
	const { places, feet } = patches(plan, deck, body);
	const built = masses(plan, body);
	const parts: ModelPart[] = [
		...sections.flatMap((part: Section, i) => dress(plan, part, i)),
		...joints,
		...frameParts(plan, body),
		...built.parts,
		...deck.parts,
		...feet,
		...rails(plan, body)
	];
	if (plan.cockpit === 'tower') {
		const want = { combat: -0.12, survey: 0.1, transport: 0.2, freight: -0.55, mining: -0.5 }[
			plan.role
		];
		const roomy = places.filter(({ wide }) => wide > 0.1);
		const spot = (roomy.length ? roomy : places).sort(
			(a, b) => Math.abs(a.y - want) - Math.abs(b.y - want)
		)[0];
		if (spot) {
			places.splice(places.indexOf(spot), 1);
			parts.push(...tower(plan, spot, random));
		}
	} else {
		parts.push(...cab(plan, body));
	}
	places.sort((a, b) => b.y - a.y);
	if (plan.detail > 30) {
		const inside = plan.turrets > 1 ? 0.7 : 1;
		for (const place of places) {
			const edge = (place.edge ?? 0) * inside;
			if (edge - place.wide / 2 > 0.03)
				parts.push(...gutters(place, [place.wide / 2 + 0.006, edge], fitting, fittingSize(plan)));
		}
		const kinds = groupsFor(plan, fitting);
		for (const site of joined(plan, places, fitting))
			parts.push(
				...group(kinds.shift()!, { ...site, plan, random: fitting, m: fittingSize(plan) })
			);
		const pods = plan.mount === 'pylons' || plan.mount === 'shoulders';
		const winged = plan.wings !== 'none';
		const clear: Span[] = [
			...(pods ? [[-0.95, -0.28] as Span] : []),
			...(winged ? [[-0.6, plan.wings === 'panels' ? 0.44 : 0.16] as Span] : []),
			...(built.kinds.includes('saddles') ? [[-0.22, 0.46] as Span] : []),
			...(built.kinds.includes('haunches') ? [[-0.76, -0.46] as Span] : []),
			...(built.kinds.includes('cheeks') ? [[0.46, 0.76] as Span] : []),
			...(plan.hull === 'ring' ? [[-0.16, 0.22] as Span] : [])
		];
		parts.push(...flanks(plan, sections, clear), ...trifles(plan, sections));
	}
	if (plan.detail > 8) parts.push(...gear(plan, places, fitting, fittingSize(plan)));
	parts.push(...bowGear(plan, body), ...tail(plan, body));
	const [stern, half, top, bottom] = body.at(-1);
	const [middle, tall] = [(top + bottom) / 2, (top - bottom) * 0.435];
	parts.push(
		...transom(
			skinFor({ ...plan, ...FLAT }, [
				[stern + 0.03, half * 0.9, middle + tall, middle - tall, 0.3],
				[stern - 0.02, half * 0.9, middle + tall, middle - tall, 0.3]
			]),
			1 + Math.floor(fitting() * 99)
		)
	);
	parts.push(...(plan.wings === 'panels' ? radiators(plan, body) : airfoils(plan, body)));
	const side = sideRows(plan, body);
	if (plan.hull === 'booms' && side) {
		const [, , top, bottom] = body.at(-0.48);
		parts.push(
			block('plating', [0, -0.48, (top + bottom) / 2], [side.x * 2, 0.16, 0.075 * body.depth], {
				bevel: 0.014
			}),
			block(
				'hull',
				[0, -0.48, (top + bottom) / 2 + 0.02],
				[side.x * 1.9, 0.1, 0.075 * body.depth],
				{ bevel: 0.014 }
			)
		);
	}
	const lamp = plan.meters < 70 ? 1 : 0.6;
	for (const [face, color] of [
		[2, 'rightLight'],
		[6, 'leftLight']
	] as const)
		parts.push(
			block(
				color,
				body.hull.spot(0.66, face, 0.34, 0.005),
				[0.014 * lamp, 0.041 * lamp, 0.014 * lamp],
				{ light: 'steady' }
			)
		);
	return parts;
}

export function turretMounts(
	plan: ShipPlan,
	body: Hull
): { parts: ModelPart[]; turrets: Point[]; size: number } {
	const pairs = Math.floor(plan.turrets / 2);
	const lift = layersOn(plan, body);
	const size = Math.min(plan.meters < 30 ? 0.069 : 0.05, 0.095 / Math.sqrt(Math.max(1, pairs) / 2));
	const turrets: Point[] = [];
	for (let i = 0; i < pairs; i++) {
		const y = pairs === 1 ? -0.39 : -0.64 + i * (1.02 / (pairs - 1));
		const [x, , z] = body.hull.spot(y, 0, 0.89, 0.004);
		const inner = lift ? x * 0.62 : x;
		for (const side of [1, -1]) turrets.push([inner * side, y, z + lift + size * 0.3]);
	}
	if (plan.turrets % 2) {
		const y = isOpen(plan) ? 0.64 : 0.53;
		const [, , z] = body.hull.spot(y, 0, 0.5, 0.004);
		turrets.push([0, y, z + size * 0.3]);
	}
	const parts = turrets.map(([x, y, z]) =>
		block('plating', [x, y, z - size * 0.31], [size * 1.7, size * 1.62, size * 0.64], ROUND)
	);
	return { parts, turrets, size };
}
