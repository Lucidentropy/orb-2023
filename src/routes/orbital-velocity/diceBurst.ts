import { ROOM, type DieFrame } from '$lib/orbitalVelocity/diceRoll';

/** A die on the page, or a piece of one. */
export interface ShownDie extends DieFrame {
	/** Which of the three dice it is, for its symbols. */
	kind: number;
	/** Its width, against a whole die's. */
	size?: number;
	/** From 0 to 1, how much it glows. */
	heat?: number;
	/** From 0 to 1, how bright the beam is that it's in. */
	beam?: number;
	/** From 0 to 1, how much of it is still here. */
	here?: number;
	portal?: Portal;
}

/** An oval hole in the page, which only what's in it can be seen through. */
export interface Portal {
	at: [number, number];
	/** The way its short side points. */
	way: [number, number];
	/** From 0 to 1, how far it's open. */
	open: number;
}

/** How many frames a die swells before it bursts, and how many its pieces fly for. */
const SWELLS = 32;
const FLIES = 60;
/** How many frames a beam takes to open or close, and to take a die away. */
const OPENS = 14;
const TAKES = 50;
/** How many frames a portal takes to open or close, a die to tip over its edge, and to fall. */
const YAWNS = 22;
const TIPS = 42;
const FALLS = 34;
/** How far from a die a portal opens, with its near edge under the die, and where the die tips. */
const BESIDE = 1.35;
const LIP = 0.5;
const STEP = 1 / 60;
const GRAVITY = 22;
/** The pieces are what's left of a die cut in this many each way. */
const CUTS = 3;

type Vec = DieFrame['at'];

const spread = (size: number) => (Math.random() - 0.5) * size;

/** A direction turned around two axes, which is enough to make a piece tumble. */
function tumbled([x, y, z]: Vec, around: number, over: number): Vec {
	const [a, b] = [
		x * Math.cos(around) - y * Math.sin(around),
		x * Math.sin(around) + y * Math.cos(around)
	];
	return [a, b * Math.cos(over) - z * Math.sin(over), b * Math.sin(over) + z * Math.cos(over)];
}

/** One of the dice swelling up and bursting into pieces, while the others lie there. */
export function burst(dice: ShownDie[], index: number): ShownDie[][] {
	const die = dice[index];
	const others = dice.filter((_, other) => other !== index);
	const swelling = Array.from({ length: SWELLS }, (_, frame): ShownDie[] => {
		const far = (frame + 1) / SWELLS;
		const shake = 0.08 * far;
		const at: Vec = [die.at[0] + spread(shake), die.at[1] + spread(shake), die.at[2] + far * 0.1];
		return [...others, { ...die, at, size: 1 + 0.25 * far * far, heat: far * far }];
	});

	const cuts = Array.from({ length: CUTS }, (_, cut) => (cut - (CUTS - 1) / 2) / CUTS);
	const pieces = cuts.flatMap((x) =>
		cuts.flatMap((y) =>
			cuts.map((z) => {
				const out = [0, 1, 2].map(
					(axis) => die.turn[0][axis] * x + die.turn[1][axis] * y + die.turn[2][axis] * z
				);
				return {
					at: die.at.map((part, axis) => part + out[axis]) as Vec,
					speed: [out[0] * 22 + spread(4), out[1] * 14 + spread(3), out[2] * 12 + 5 + spread(4)],
					spin: [spread(0.5), spread(0.5)],
					size: (0.7 + Math.random() * 0.5) / CUTS
				};
			})
		)
	);
	const flying = Array.from({ length: FLIES }, (_, frame): ShownDie[] => {
		const left = 1 - frame / FLIES;
		return [
			...others,
			...pieces.map((piece): ShownDie => {
				piece.speed[2] -= GRAVITY * STEP;
				piece.at = piece.at.map((part, axis) => part + piece.speed[axis] * STEP) as Vec;
				const floor = piece.size / 2;
				if (piece.at[2] < floor) {
					piece.at[2] = floor;
					piece.speed = [
						piece.speed[0] * 0.7,
						piece.speed[1] * 0.7,
						Math.abs(piece.speed[2]) * 0.4
					];
				}
				const [around, over] = piece.spin.map((turn) => turn * frame);
				return {
					kind: die.kind,
					at: piece.at,
					turn: die.turn.map((way) => tumbled(way, around, over)) as DieFrame['turn'],
					size: piece.size * Math.min(1, left * 2),
					heat: left * left
				};
			})
		];
	});
	return [...swelling, ...flying, others];
}

/** One of the dice taken away by a beam of light, while the others lie there. */
export function beamUp(dice: ShownDie[], index: number): ShownDie[][] {
	const die = dice[index];
	const others = dice.filter((_, other) => other !== index);
	const beaming = Array.from({ length: OPENS * 2 + TAKES }, (_, frame): ShownDie[] => {
		const taken = Math.max(0, Math.min(1, (frame - OPENS) / TAKES));
		const beam = Math.min(1, (frame + 1) / OPENS, (OPENS * 2 + TAKES - frame) / OPENS);
		const at: Vec = [die.at[0], die.at[1], die.at[2] + 1.8 * taken * taken];
		return [...others, { ...die, at, beam, here: 1 - taken }];
	});
	return [...beaming, others];
}

/** The way from a die with the most room for a portal between the others. */
function roomiest(die: ShownDie, others: ShownDie[]): Portal['way'] {
	const ways = Array.from({ length: 16 }, (_, step): Portal['way'] => {
		const angle = (step / 16) * Math.PI * 2;
		return [Math.cos(angle), Math.sin(angle)];
	});
	const room = ([x, y]: Portal['way']) => {
		const [across, down] = [die.at[0] + x * BESIDE, die.at[1] + y * BESIDE];
		const outside =
			Math.max(0, 1 - across, across - ROOM.width + 0.8) + Math.max(0, down - 0.8, -1.8 - down);
		const near = others.map(({ at }) => Math.hypot(at[0] - across, at[1] - down));
		return Math.min(1.7, ...near) - outside * 0.6;
	};
	return ways.reduce((best, way) => (room(way) > room(best) ? way : best));
}

/** A direction turned over an edge, towards `way`. */
function tipped([x, y, z]: Vec, way: Portal['way'], angle: number): Vec {
	const along = x * way[0] + y * way[1];
	const further = along * Math.cos(angle) + z * Math.sin(angle) - along;
	return [
		x + way[0] * further,
		y + way[1] * further,
		z * Math.cos(angle) - along * Math.sin(angle)
	];
}

/** One of the dice tipping into a portal that opens next to it, while the others lie there. */
export function dropIn(dice: ShownDie[], index: number): ShownDie[][] {
	const die = dice[index];
	const others = dice.filter((_, other) => other !== index);
	const way = roomiest(die, others);
	const at: Portal['at'] = [die.at[0] + way[0] * BESIDE, die.at[1] + way[1] * BESIDE];
	const length = YAWNS * 2 + TIPS + FALLS;
	const dropping = Array.from({ length }, (_, frame): ShownDie[] => {
		const opened = Math.min(1, (frame + 1) / YAWNS, (length - frame) / YAWNS);
		const portal: Portal = { at, way, open: 1 - (1 - opened) ** 3 };
		const tip = Math.max(0, Math.min(1, (frame - YAWNS) / TIPS));
		const fallen = Math.max(0, frame - YAWNS - TIPS) * STEP;
		const angle = 1.3 * tip ** 2.4 + 4 * fallen;
		const [x, y, z] = tipped([-way[0] * LIP, -way[1] * LIP, die.at[2]], way, Math.min(angle, 1.3));
		const out = LIP + fallen * 1.6;
		return [
			...others,
			{
				...die,
				at: [
					die.at[0] + way[0] * out + x,
					die.at[1] + way[1] * out + y,
					z - fallen * 1.5 - (GRAVITY / 2) * fallen * fallen
				],
				turn: die.turn.map((axis) => tipped(axis, way, angle)) as DieFrame['turn'],
				here: frame < YAWNS + TIPS + FALLS ? 1 : 0,
				portal
			}
		];
	});
	return [...dropping, others];
}
