import { BARTENDER, CARD_SHIP, GUEST, GUEST_LEGS } from '$lib/data/orbitalVelocity/barSprites';
import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import { thingsIn } from '$lib/data/orbitalVelocity/barThings';
import type { BarLook, BarSpot, BarStand, BarTalker, BarThing } from '$lib/types/ovBars';
import {
	chance,
	openRoom,
	paintBanner,
	paintDoorway,
	paintShelves,
	paintSign,
	paintTrim,
	paintView,
	paintWall,
	steam,
	STEEL,
	whole,
	type Area,
	type Mover,
	type Room
} from './barFittings';
import { box, INK, light, mix, sheet, stamp, threshold, WHITE, type Rgb } from './barPixels';
import { REACH, REACTIONS } from './barReactions';
import { PAINT_THING, THING_SIZES } from './barThings';

export interface PaintedBar {
	still: HTMLCanvasElement;
	movers: Mover[];
	/** Where everything is that can be clicked. */
	spots: Record<BarSpot, Area>;
	/** What else there is to look at here. */
	things: { id: BarThing; area: Area }[];
	/** Has a thing react to a click. */
	react: (id: BarThing) => void;
	/** Where other players can stand or sit, by their feet. */
	stands: Record<BarStand, [x: number, y: number][]>;
	talkers: BarTalker[];
	/** Where the long table at the front ends. */
	tableEnd: number;
}

/** The smallest picture that holds the whole room. */
export const ROOM = { width: 500, height: 240 };

/** How high the walls are, and how far the sign sticks out over them. */
const WALL = 84;
const RISE = 27;
/** How far the lights along the top of the walls reach over them. */
const TRIM = 6;
/** Where the room's back corner is, in a picture this wide. */
const cornerIn = (width: number) => ({
	x: 200 + Math.max(0, Math.floor((width - ROOM.width) / 2)),
	y: 80
});

/** How far the dark to the left of the room reaches, this far down a picture this wide. */
export function darkUntil(width: number, down: number): number {
	const { x, y } = cornerIn(width);
	return x - 2 * (down - y + WALL + TRIM);
}

/** How long the counter is, how far from the wall, and how high. */
const COUNTER = { from: 26, to: 186, back: 44, front: 56, high: 18 };
const BOOTH = { from: 40, to: 118 };
const SHELLS: Rgb[] = [
	[226, 224, 236],
	[214, 122, 60],
	[92, 110, 150],
	[196, 60, 84],
	[96, 170, 140],
	[222, 186, 84],
	[140, 100, 190]
];
const SUITS: Rgb[] = [
	[70, 84, 120],
	[110, 78, 60],
	[60, 60, 82],
	[92, 50, 84]
];
const FRIEND: Rgb = [111, 216, 255];
const FOE: Rgb = [255, 106, 134];

type Paint = { color: Rgb; shines?: boolean } | null;
/** What color a surface has at a place on it. */
type Surface = (u: number, v: number) => Paint;

/**
 * The whole bar from above, with its back corner in the middle: the booth and a window on the left
 * wall, the bar along the right one, and a doorway past the end of it. On the floor `x` goes along
 * the right wall and `y` along the left one.
 */
export function paintBar(
	look: BarLook,
	name: string,
	seed: string,
	width: number,
	height: number
): PaintedBar {
	const random = seededRandom(hashText(`bar-scene:${seed}`));
	const room = openRoom(look, random, { width, height, ceiling: 0 });
	const { colors, lights, movers } = room;
	const { neon, second, lamp } = colors;
	const [, low, base] = colors.wall;
	const corner = cornerIn(width);
	const long = { x: Math.max(300, width - corner.x + 2), y: corner.x + 4 };
	const paint = new ImageData(width, height);
	const glow = new ImageData(width, height);
	const wet = new Uint8Array(width * height);

	const at = (x: number, y: number, z = 0): [number, number] => [
		Math.round(corner.x + x - y),
		Math.floor(corner.y + (x + y) / 2 - z)
	];
	const put = (x: number, y: number, color: Rgb, shines = false, alpha = 1) => {
		if (x < 0 || y < 0 || x >= width || y >= height) return;
		const to = (y * width + x) * 4;
		const { data } = shines ? glow : paint;
		if (alpha < 1 && data[to + 3]) {
			const under: Rgb = [data[to], data[to + 1], data[to + 2]];
			data.set(mix(under, color, alpha), to);
		} else data.set([...color, alpha * 255], to);
		if (!shines) glow.data[to + 3] = 0;
		wet[y * width + x] = 0;
	};
	const shine = (x: number, y: number, reach: number, color: Rgb, power: number, haze?: number) =>
		lights.push({ x, y, reach, color, power, haze });
	const lay = (x: number, y: number, what: Paint) =>
		what && put(x, y, what.color, what.shines ?? false);

	/** What's reacting to a click, by the tick it started at, or null until the next one. */
	const reacting = new Map<BarThing, number | null>();
	/** Moves something that can be clicked: by itself, or how it reacts. */
	const lively = (id: BarThing, usual: Mover, react: Mover) =>
		movers.push((ctx, tick) => {
			const from = reacting.get(id);
			const since = from === undefined ? Infinity : tick - (from ?? tick);
			if (from === null) reacting.set(id, tick);
			const { length, alone } = REACTIONS[id];
			if (since >= length) reacting.delete(id);
			if (since >= length || !alone) usual(ctx, tick);
			if (since < length) react(ctx, since);
		});

	/** Something painted flat, stood up where `place` puts each of its pixels. */
	const hang = (flat: Room, place: (u: number, v: number) => [number, number], id?: BarThing) => {
		const [own, lit] = [flat.paint, flat.glow].map(
			(ctx) => ctx.getImageData(0, 0, flat.width, flat.height).data
		);
		for (let v = 0; v < flat.height; v++)
			for (let u = 0; u < flat.width; u++) {
				const from = (v * flat.width + u) * 4;
				const [x, y] = place(u, v);
				if (own[from + 3]) put(x, y, [own[from], own[from + 1], own[from + 2]]);
				if (lit[from + 3])
					put(x, y, [lit[from], lit[from + 1], lit[from + 2]], true, lit[from + 3] / 255);
			}
		for (const { x, y, ...rest } of flat.lights) {
			const [u, v] = place(x, y);
			lights.push({ ...rest, x: u, y: v });
		}
		const reach = id ? REACH : 0;
		const [wide, high] = [flat.width + reach * 2, flat.height + reach * 2];
		const moving = sheet(wide, high);
		moving.ctx.translate(reach, reach);
		const drawn =
			(draw: Mover): Mover =>
			(ctx, tick) => {
				moving.ctx.clearRect(-reach, -reach, wide, high);
				draw(moving.ctx, tick);
				for (let u = 0; u < wide; u++) {
					const [x, y] = place(u - reach, -reach);
					if (x >= 0 && x < width) ctx.drawImage(moving.canvas, u, 0, 1, high, x, y, 1, high);
				}
			};
		const usual = drawn((ctx, tick) => {
			for (const move of flat.movers) move(ctx, tick);
		});
		if (id)
			lively(
				id,
				usual,
				drawn((ctx, tick) => REACTIONS[id].draw(ctx, tick, colors))
			);
		else movers.push(usual);
	};

	const stand = (flat: Room, side: 'left' | 'right') =>
		hang(flat, (u, v) =>
			side === 'right'
				? at(u, 0, flat.height - 1 - v)
				: at(0, flat.width - 1 - u, flat.height - 1 - v)
		);

	const top = (x0: number, y0: number, wide: number, deep: number, z: number, of: Surface) => {
		const [left] = at(x0, y0 + deep);
		const [right] = at(x0 + wide, y0);
		for (let u = left; u <= right; u++)
			for (let v = at(x0, y0, z)[1]; v <= at(x0 + wide, y0 + deep, z)[1]; v++) {
				const across = (u - corner.x) / 2;
				const down = v - corner.y + z;
				const [x, y] = [down + across - x0, down - across - y0];
				if (x >= 0 && y >= 0 && x < wide && y < deep) lay(u, v, of(Math.floor(x), Math.floor(y)));
			}
	};
	/** A box on the floor. Its left and right sides are the ones that can be seen. */
	const block = (
		{
			x,
			y,
			z = 0,
			wide,
			deep,
			high
		}: Record<'x' | 'y' | 'wide' | 'deep' | 'high', number> & {
			z?: number;
		},
		color: Rgb,
		faces: { top?: Surface; left?: Surface; right?: Surface } = {}
	) => {
		for (let u = 0; u < wide; u++)
			for (let v = 0; v < high; v++) {
				const [a, b] = at(x + u, y + deep, z + v);
				lay(a, b, faces.left?.(u, v) ?? { color: mix(color, INK, v === high - 1 ? 0 : 0.3) });
			}
		for (let u = 0; u < deep; u++)
			for (let v = 0; v < high; v++) {
				const [a, b] = at(x + wide, y + u, z + v);
				lay(a, b, faces.right?.(u, v) ?? { color: mix(color, INK, v === high - 1 ? 0.2 : 0.52) });
			}
		top(
			x,
			y,
			wide,
			deep,
			z + high,
			(u, v) => faces.top?.(u, v) ?? { color: mix(color, WHITE, 0.12) }
		);
	};
	const stamped = (
		rows: readonly string[],
		inks: Record<string, Rgb>,
		x: number,
		y: number,
		flipped = false
	) =>
		rows.forEach((row, down) =>
			[...row].forEach((letter, across) => {
				if (letter in inks)
					put(x + (flipped ? row.length - 1 - across : across), y + down, inks[letter]);
			})
		);
	const guest = (x: number, y: number, z: number, { away = false, standing = false } = {}) => {
		const shell = SHELLS[whole(random, 0, SHELLS.length - 1)];
		const suit = SUITS[whole(random, 0, SUITS.length - 1)];
		const visor = chance(random, 0.5) ? neon : second;
		const rows = standing ? GUEST : GUEST.slice(0, GUEST_LEGS);
		const flipped = chance(random, 0.5);
		const [u, v] = at(x, y, z);
		const inks = {
			k: INK,
			S: mix(shell, WHITE, 0.45),
			s: shell,
			t: mix(shell, INK, 0.45),
			v: away ? mix(shell, INK, 0.12) : mix(visor, INK, 0.3),
			V: away ? shell : WHITE,
			C: mix(suit, WHITE, 0.3),
			c: suit,
			d: mix(suit, INK, 0.45)
		};
		stamped(rows, inks, u - 6, v - rows.length, flipped);
		if (!away)
			for (let line = -2; line < 3; line++) put(u + line, v - rows.length + 4, visor, true);
		else for (let line = 0; line < 4; line++) put(u, v - 4 + line, visor, true);
		return { x: u, y: v - rows.length };
	};

	const things: PaintedBar['things'] = [];
	/** Puts something against a wall, or as far from it as `off`, with its front to the room. */
	const furnish = (id: BarThing, side: 'left' | 'right', along: number, z = 0, off = 0) => {
		const { width: wide, height: high, deep } = THING_SIZES[id];
		const flat = openRoom(look, random, { width: wide, height: high, ceiling: 0 });
		PAINT_THING[id](flat);
		const right = side === 'right';
		if (deep)
			block(
				right
					? { x: along, y: off, z, wide, deep, high }
					: { x: off, y: along, z, wide: deep, deep: wide, high },
				id === 'crates' ? mix(colors.lamp, [70, 52, 36], 0.75) : mix(STEEL, INK, 0.55)
			);
		const place = (u: number, v: number) =>
			right
				? at(along + u, off + deep, z + high - 1 - v)
				: at(off + deep, along + wide - 1 - u, z + high - 1 - v);
		hang(flat, place, id);
		const [a, b] = [place(0, 0), place(wide - 1, 0)];
		const x = Math.min(a[0], b[0]) - (right ? 0 : deep);
		const y = Math.min(a[1], b[1]) - Math.ceil(deep / 2);
		things.push({
			id,
			area: {
				x,
				y,
				width: wide + deep,
				height: Math.max(a[1], b[1]) + high - y
			}
		});
	};
	const has = thingsIn(seed);

	top(0, 0, long.x + 100, long.y + 60, 0, (x, y) => {
		const seam = x % 24 === 0 || y % 24 === 0;
		if (seam && (x % 72 === 0 || y % 72 === 0))
			return threshold(x, y) < 0.6
				? { color: mix(neon, INK, 0.45), shines: true }
				: { color: mix(neon, INK, 0.7) };
		if (seam) return { color: mix(low, INK, 0.7) };
		const plate = (Math.floor(x / 24) * 7 + Math.floor(y / 24) * 3) % 5;
		const stud = (x % 24 === 3 || x % 24 === 21) && (y % 24 === 3 || y % 24 === 21);
		return { color: stud ? base : mix(low, INK, 0.34 + plate * 0.05 + threshold(x, y) * 0.1) };
	});
	wet.fill(0);
	for (let pixel = 0; pixel < wet.length; pixel++) wet[pixel] = paint.data[pixel * 4 + 3] ? 1 : 0;

	const flatWall = (wide: number) => {
		const flat = openRoom(look, random, { width: wide, height: WALL + RISE, ceiling: RISE });
		paintWall(flat, look.wall);
		paintTrim(flat, RISE);
		for (const ctx of [flat.paint, flat.glow]) ctx.clearRect(0, 0, wide, RISE);
		return flat;
	};
	const leftWall = flatWall(long.y);
	const window = { x: long.y - 122, y: RISE + 14, width: 92, height: 42 };
	paintView(leftWall, look.view === 'jukebox' ? null : look.view, window);
	paintBanner(leftWall, { x: long.y - 142, y: RISE + 8, width: 13, height: 64 });
	stand(leftWall, 'left');

	const rightWall = flatWall(long.x);
	paintShelves(rightWall, {
		x: COUNTER.from + 6,
		y: RISE + 23,
		width: COUNTER.to - COUNTER.from - 14,
		height: 50
	});
	paintSign(rightWall, name, (COUNTER.from + COUNTER.to) / 2 + 2, RISE + 19);
	paintDoorway(rightWall, { x: 230, y: RISE + 34, width: 32, height: 50 });
	if (long.x > 330) paintBanner(rightWall, { x: 314, y: RISE + 8, width: 13, height: 64 });
	stand(rightWall, 'right');

	furnish(has.wall[0], 'left', 152, 50);
	furnish(has.wall[1], 'right', 192, 44);
	furnish(has.wall[2], 'right', 272, 52);
	furnish(has.back[0], 'right', COUNTER.from + 8, 0, 2);
	furnish(has.back[1], 'right', COUNTER.to - 32, 0, 2);
	furnish(has.floor[0], 'left', 136, 0, 2);
	furnish(has.floor[1], 'left', 170, 0, 2);
	furnish(has.floor[2], 'right', 274, 0, 2);

	const sofa = mix(mix(second, [120, 30, 60], 0.45), INK, 0.35);
	const piped =
		(back: number): Surface =>
		(u, v) =>
			v === back
				? { color: mix(second, WHITE, 0.25), shines: true }
				: u % 12 === 0
					? { color: INK }
					: null;
	const seats = BOOTH.to - BOOTH.from;
	block({ x: 1, y: BOOTH.from, wide: 8, deep: seats, high: 19 }, sofa, {
		right: piped(17),
		top: (u) => (u > 6 ? { color: mix(second, WHITE, 0.25), shines: true } : null)
	});
	block({ x: 9, y: BOOTH.from, wide: 10, deep: seats, high: 8 }, mix(sofa, INK, 0.2), {
		right: piped(5)
	});
	const talking: BarTalker[] = [16, 35].map((y, index) => ({
		seat: index ? 'In the booth' : 'In the corner of the booth',
		...guest(15, BOOTH.from + y, 8)
	}));
	block({ x: 32, y: BOOTH.from + 30, wide: 5, deep: 5, high: 10 }, STEEL);
	block({ x: 25, y: BOOTH.from + 12, z: 10, wide: 17, deep: 44, high: 3 }, mix(STEEL, INK, 0.5), {
		top: (u, v) =>
			u === 1 || u === 15 || v === 1 || v === 42
				? { color: mix(second, WHITE, 0.3), shines: true }
				: { color: mix(second, INK, 0.8) }
	});
	const booth = at(33, BOOTH.from + 34, 13);
	shine(booth[0], booth[1] - 8, 54, mix(second, lamp, 0.4), 1.5, 0.2);
	const talkers = at(15, BOOTH.from + 35, 34);

	const stack = { x: 197, y: 2, wide: 15, deep: 14, high: 42 };
	const panel: Surface = (u, v) =>
		v === 39 || v === 3 ? { color: mix(neon, WHITE, 0.3), shines: true } : null;
	block(stack, mix(STEEL, INK, 0.45), { left: panel, right: panel });
	const radio = at(stack.x + stack.wide, stack.y + stack.deep, 0);
	shine(radio[0], radio[1] - 16, 40, neon, 0.9, 0.12);
	movers.push((ctx, tick) => {
		for (let bar = 0; bar < 6; bar++) {
			const loud = 3 + Math.abs(Math.sin(tick * (0.21 + bar * 0.05) + bar * 1.7)) * 22;
			const [x, y] = at(stack.x + 1 + bar * 2.4, stack.y + stack.deep, 7);
			for (let v = 0; v < loud; v += 2)
				box(ctx, v > 17 ? mix(second, WHITE, 0.3) : mix(neon, WHITE, 0.2), x, y - v, 2, 1);
		}
	});

	const tender = at(104, 32);
	const metal = mix(STEEL, WHITE, 0.34);
	const keeper = sheet(BARTENDER[0].length, BARTENDER.length);
	stamp(
		keeper.ctx,
		BARTENDER,
		{
			H: mix(metal, WHITE, 0.4),
			M: metal,
			m: mix(metal, INK, 0.34),
			s: mix(metal, INK, 0.62),
			n: mix(neon, WHITE, 0.2),
			c: second,
			f: [22, 20, 40],
			k: INK,
			w: [236, 238, 246],
			v: mix(neon, INK, 0.55),
			b: second,
			l: lamp,
			a: neon
		},
		0,
		0
	);
	const [edgeX, edgeY] = at(104, COUNTER.back, COUNTER.high);
	for (let x = 0; x < BARTENDER[0].length; x++) {
		const hidden = Math.floor(edgeY + (tender[0] - 12 + x - edgeX) / 2) - (tender[1] - 36);
		keeper.ctx.clearRect(x, hidden, 1, BARTENDER.length);
	}
	shine(tender[0], tender[1] - 26, 34, lamp, 1.3, 0.1);
	const wipe: Mover = (ctx, tick) => {
		const [x, y] = [tender[0], tender[1]];
		ctx.drawImage(keeper.canvas, x - 12, y - 36);
		const turn = Math.round(Math.sin(tick * 0.045) * 1.4);
		for (const eye of [-3, 2]) {
			if (tick % 47 < 2) box(ctx, second, x + eye + turn, y - 26, 2, 1);
			else box(ctx, mix(second, WHITE, 0.55), x + eye + turn, y - 27, 2, 2);
		}
		for (const bar of [-2, 0, 2]) box(ctx, neon, x + bar, y - 24);
		const across = Math.round(Math.sin(tick * 0.28) * 2);
		box(ctx, mix(second, WHITE, 0.6), x - 10 + across, y - 10, 7, 2);
		box(ctx, [236, 238, 246], x - 9 + across, y - 12, 4, 3);
	};
	movers.push(wipe);

	const { from, to, back, front, high } = COUNTER;
	block({ x: from, y: back, wide: to - from, deep: front - back, high }, mix(STEEL, INK, 0.3), {
		left: (u, v) => {
			if (v === high - 1) return { color: mix(STEEL, WHITE, 0.4) };
			if (v === high - 3 || v === 1) return { color: mix(neon, WHITE, 0.3), shines: true };
			if (u % 16 < 2 || v < 3 || v > high - 5) return { color: INK };
			return threshold(u, v) < v / high
				? { color: mix(neon, INK, 0.45), shines: true }
				: { color: mix(neon, INK, 0.75), shines: true };
		},
		top: (u, v) => ({
			color:
				v === 10 ? mix(STEEL, WHITE, 0.5) : mix(mix(STEEL, neon, 0.2), INK, threshold(u, v) * 0.3)
		})
	});
	furnish(has.counter[0], 'right', to - 26, high, back + 7);
	for (let x = from + 12; x < to - 32; x += whole(random, 9, 18)) {
		const [u, v] = at(x, front - 5, high);
		const drink = SHELLS[whole(random, 1, SHELLS.length - 1)];
		for (let down = 0; down < 4; down++)
			for (const side of [0, 1])
				put(u + side, v - down, mix(drink, WHITE, down > 2 ? 0.7 : 0.2), true);
	}
	for (let x = from + 20; x < to; x += 30) {
		const [u, v] = at(x, front, 8);
		shine(u, v + 6, 34, neon, 0.75);
	}
	for (let x = from + 10; x < from + 112; x += whole(random, 17, 32)) {
		block({ x, y: front + 9, wide: 3, deep: 3, high: 10 }, INK);
		talking.push({ seat: 'At the bar', ...guest(x + 2, front + 11, 10, { away: true }) });
	}

	const puckLeg = { x: 60, y: 108, wide: 5, deep: 5, high: 14 };
	const puckTop = { x: 54, y: 102, z: puckLeg.high, wide: 17, deep: 17, high: 2 };
	block(puckLeg, INK);
	block(puckTop, mix(STEEL, INK, 0.5), {
		top: (u, v) =>
			u % 16 === 0 || v % 16 === 0
				? { color: mix(neon, WHITE, 0.3), shines: true }
				: { color: mix(neon, INK, 0.75) }
	});
	const lantern = at(62, 110, 16);
	shine(lantern[0], lantern[1], 44, lamp, 1.1, 0.12);
	const puckLeft = at(puckTop.x, puckTop.y + puckTop.deep)[0];
	const puckUpper = at(puckTop.x, puckTop.y, puckTop.z + puckTop.high)[1];
	const puckFoot = at(puckLeg.x + puckLeg.wide, puckLeg.y + puckLeg.deep)[1];

	/** A taller window has more floor in front, so the card table is further into it. */
	const nearer = Math.max(0, Math.floor((height - ROOM.height) * 0.45));
	const table = { x: corner.x + 194, y: corner.y + 140 + nearer };
	const disc = (
		rx: number,
		ry: number,
		y: number,
		of: (edge: number, u: number, v: number) => Paint
	) => {
		for (let v = -ry; v <= ry; v++)
			for (let u = -rx; u <= rx; u++) {
				const edge = (u / rx) ** 2 + (v / ry) ** 2;
				if (edge < 1) lay(table.x + u, y + v, of(edge, u, v));
			}
	};
	/** The middle of the table on the floor. */
	const deal = { x: 249 + nearer, y: 55 + nearer };
	/** Where the four chairs are from there, in the order they're taken. The first of each pair is behind the table. */
	const CHAIRS = [
		[-38, 0],
		[38, 0],
		[0, -38],
		[0, 38]
	];
	const chair = ([x, y]: number[]) => {
		const [u, v] = [deal.x + x, deal.y + y];
		const color = mix(second, INK, 0.35);
		const back = () =>
			block(
				{
					x: u + Math.sign(x) * 6 - (x ? 1 : 5),
					y: v + Math.sign(y) * 6 - (y ? 1 : 5),
					z: 9,
					wide: x ? 2 : 10,
					deep: y ? 2 : 10,
					high: 10
				},
				color
			);
		if (x + y < 0) back();
		block({ x: u - 1, y: v - 1, wide: 3, deep: 3, high: 7 }, INK);
		block({ x: u - 5, y: v - 5, z: 7, wide: 10, deep: 10, high: 2 }, color);
		if (x + y > 0) back();
	};
	/** A card lying at a place from the middle of the table: face up in a color, or its back. */
	const card = (x: number, y: number, face?: Rgb, { turned = false, z = 12 } = {}) => {
		const [wide, deep] = turned ? [7, 10] : [10, 7];
		top(deal.x + x, deal.y + y, wide, deep, z, (u, v) => {
			const rim = u === 0 || v === 0 || u === wide - 1 || v === deep - 1;
			if (!face) return { color: mix(second, rim ? WHITE : INK, rim ? 0.5 : 0.3), shines: true };
			const picture = u > 1 && v > 1 && u < wide - 2 && v < deep - 2;
			return { color: picture ? face : mix(WHITE, INK, rim ? 0.3 : 0.08), shines: true };
		});
	};
	chair(CHAIRS[0]);
	chair(CHAIRS[2]);
	for (let up = 0; up < 12; up++) {
		if (up < 9) disc(9, 5, table.y + 11 - up, () => ({ color: mix(STEEL, INK, 0.7) }));
		else
			disc(43, 21, table.y + 11 - up, (edge) => {
				if (up < 11) return { color: mix(STEEL, INK, 0.45) };
				if (edge > 0.9) return { color: mix(neon, WHITE, 0.25), shines: true };
				return { color: mix(mix(neon, colors.wall[1], 0.5), INK, 0.55) };
			});
	}
	for (const hand of [-14, -6, 2]) card(-25, hand);
	for (const [index, hand] of [-17, -9, -1, 7].entries())
		card(15 + (index % 2), hand, [FRIEND, lamp, neon, FRIEND][index]);
	card(-10, -10, FOE);
	card(-9, 3, FOE, { turned: true });
	card(2, -9, FRIEND);
	card(3, 4, lamp, { turned: true });
	for (let pile = 0; pile < 4; pile++) card(-4, -25, undefined, { turned: true, z: 12 + pile });
	card(38, -18, FRIEND, { turned: true, z: 0 });
	card(14, -46, undefined, { z: 0 });
	chair(CHAIRS[1]);
	chair(CHAIRS[3]);
	talking.push({ seat: 'By the door', ...guest(270, 24, 0, { standing: true }) });
	shine(table.x, table.y - 8, 64, neon, 1.2, 0.14);
	movers.push((ctx, tick) => {
		const fly = (x: number, y: number, color: Rgb, flipped: boolean) =>
			CARD_SHIP.forEach((row, down) =>
				[...row].forEach((letter, across) => {
					if (letter === '#')
						box(
							ctx,
							mix(color, WHITE, down === 3 ? 0.6 : 0.2),
							x + (flipped ? row.length - 1 - across : across),
							y + down
						);
				})
			);
		const bob = (after: number) => Math.round(Math.sin(tick * 0.08 + after) * 2);
		fly(table.x - 20, table.y - 30 + bob(0), FRIEND, false);
		fly(table.x + 10, table.y - 28 + bob(4), FOE, true);
		const shot = tick % 26;
		if (shot < 8) box(ctx, WHITE, table.x - 8 + shot * 2, table.y - 27, 3, 1);
	});

	for (const [a, b] of [
		[at(0, 170, WALL), at(214, 0, WALL)],
		[at(0, 86, WALL), at(24, 0, WALL)]
	])
		for (let x = a[0]; x <= b[0]; x++) {
			const part = (x - a[0]) / (b[0] - a[0]);
			const y = Math.round(a[1] + (b[1] - a[1]) * part + 4 * 15 * part * (1 - part));
			put(x, y, INK);
			if (x % 17 === 0) {
				const color = x % 2 ? lamp : second;
				put(x, y + 1, color, true);
				put(x, y + 2, mix(color, WHITE, 0.5), true);
				shine(x, y + 2, 16, color, 0.5, 0.2);
			}
		}

	for (const [x, y, reach, color, power] of [
		[corner.x, corner.y + 56, 200, mix(lamp, neon, 0.4), 0.6],
		[corner.x - 130, corner.y + 80, 140, second, 0.5],
		[corner.x + 90, corner.y + 30, 120, lamp, 0.45],
		[corner.x + 160, corner.y + 125, 150, neon, 0.45],
		[corner.x + 250, corner.y + 110, 110, second, 0.6]
	] as [number, number, number, Rgb, number][])
		shine(x, y, reach, color, power, 0.02);
	const vent = at(150, 100);
	movers.push((ctx, tick) => {
		steam(ctx, vent[0], vent[1], tick, neon);
		const [x, y] = talkers;
		const said = Math.floor(tick / 5) % 5;
		for (let dot = 0; dot < Math.min(3, said); dot++)
			box(ctx, mix(second, WHITE, 0.7), x - 5 + dot * 4, y, 2, 2);
	});

	room.paint.putImageData(paint, 0, 0);
	room.glow.putImageData(glow, 0, 0);
	const lit = light(
		{ canvas: room.paint.canvas, ctx: room.paint },
		{ canvas: room.glow.canvas, ctx: room.glow },
		lights,
		mix([0.2, 0.18, 0.3], neon.map((part) => part / 255) as Rgb, 0.12)
	);
	const mirrored = lit.data.slice();
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) {
			const pixel = y * width + x;
			if (!paint.data[pixel * 4 + 3] && !glow.data[pixel * 4 + 3]) {
				lit.data.set([0, 0, 0, 0], pixel * 4);
				continue;
			}
			if (!wet[pixel]) continue;
			const foot = corner.y + Math.abs(x - corner.x) / 2;
			const deep = Math.round((y - foot) * 1.15);
			const from = Math.round(foot - deep) * width + x + Math.round(Math.sin(y * 1.3) * 1.2);
			if (deep < 1 || deep > WALL + RISE || from < 0) continue;
			if (0.62 * (1 - deep / 110) < threshold(x, y) * 0.8) continue;
			for (let part = 0; part < 3; part++)
				lit.data[pixel * 4 + part] = Math.min(
					255,
					lit.data[pixel * 4 + part] * 0.8 + mirrored[from * 4 + part] * 0.42
				);
		}
	room.paint.putImageData(lit, 0, 0);

	return {
		still: room.paint.canvas,
		movers,
		talkers: talking,
		tableEnd: corner.x + 121,
		stands: {
			talk: [56, 16, 35].map((y) => at(15, BOOTH.from + y, 5)),
			cards: CHAIRS.map(([x, y]) => at(deal.x + x, deal.y + y, 5)),
			dice: [at(236, 46), at(258, 26)],
			room: [
				[74, 122],
				[66, 82],
				[104, 84],
				[140, 82],
				[88, 108]
			].map(([x, y]) => at(x, y))
		},
		spots: {
			talk: { x: talkers[0] - 22, y: talkers[1] - 5, width: 48, height: 36 },
			radio: { x: radio[0] - 16, y: radio[1] - 50, width: 32, height: 52 },
			bartender: { x: tender[0] - 13, y: tender[1] - 38, width: 27, height: 32 },
			cards: { x: table.x - 46, y: table.y - 38, width: 92, height: 74 },
			puck: {
				x: puckLeft - 1,
				y: puckUpper - 1,
				width: puckTop.wide + puckTop.deep + 2,
				height: puckFoot - puckUpper + 2
			},
			dice: { x: at(230, 0)[0] - 3, y: at(230, 0, 72)[1], width: 40, height: 90 }
		},
		things,
		react: (id) => reacting.set(id, null)
	};
}
