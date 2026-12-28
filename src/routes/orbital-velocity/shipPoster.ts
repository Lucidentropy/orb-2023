import { metersLong } from '$lib/data/orbitalVelocity/humanHeight';
import { SHIP_MAKERS } from '$lib/data/orbitalVelocity/makers';
import type { ShipClass } from '$lib/types/orbitalVelocity';
import {
	breathe,
	DISPLAY,
	GOLD,
	HEAD,
	MUTED,
	NAME,
	PAPER,
	ROLE,
	SIDE,
	startPoster,
	wrapText
} from './poster';

/** How much wider than on screen the poster's rows are, to make up for the room its captions take. */
export const POSTER_WIDER = 1.3;

/** The least width of a caption, and the space added beside and under every ship. */
const CAPTION = 310;
const ASIDE = 16;
const UNDER = 120;

interface Reach {
	left: number;
	right: number;
	top: number;
	bottom: number;
}

interface PosterShip {
	ship: ShipClass;
	name: string;
	/** The role it was designed for, or empty. */
	purpose: string;
	/** What it is to the ship it’s shown under, such as an escort, or empty. */
	role: string;
	/** How far its picture reaches from its middle. */
	reach: Reach;
	x: number;
	y: number;
}

interface Poster {
	width: number;
	height: number;
	/** Length of a square of the grid, and how many there are between the brighter lines. */
	square: number;
	bright: number;
	groups: { name: string; lengths: string; x: number; y: number; width: number }[];
	ships: PosterShip[];
	/** Draws a ship onto a canvas of its own, at this scale. */
	print: (canvas: HTMLCanvasElement, index: number, scale: number) => void;
	/** Fills a canvas with the sky, or leaves it empty if there is none. */
	sky: (ctx: CanvasRenderingContext2D) => void;
}

/** The room a ship and its caption take on the poster. */
export function posterRoom({ left, right, top, bottom }: Reach): Reach {
	const aside = Math.max(0, CAPTION - left - right) / 2 + ASIDE;
	return { left: left + aside, right: right + aside, top, bottom: bottom + UNDER };
}

const count = (value: number, noun: string) => `${value} ${noun}${value === 1 ? '' : 's'}`;
const number = (value: number) => Math.round(value).toLocaleString('en-US');

function captionOf({ ship, role }: PosterShip): string[] {
	const { stats, specs } = ship;
	const arms = [
		specs.guns && count(specs.guns, 'gun'),
		specs.turrets && count(specs.turrets, 'turret'),
		specs.secondaries && `${specs.secondaries} secondar${specs.secondaries === 1 ? 'y' : 'ies'}`
	].filter(Boolean);
	return [
		role || SHIP_MAKERS[ship.maker].name,
		`Length ${metersLong(ship)}  ·  Speed ${number(stats.maxSpeed)} m/s`,
		`Shield ${number(specs.shield)}  ·  Hull ${number(specs.health)}`,
		[...(arms.length ? arms : ['Unarmed']), `${number(specs.cargo)} t cargo`].join('  ·  ')
	];
}

/** Draws every ship on the sheet as an old printed poster, and returns it as a PNG. */
export async function drawPoster(poster: Poster): Promise<Blob> {
	const sheet = await startPoster(poster.width, poster.height, poster.sky);
	const { ctx, scale, write, rule } = sheet;

	const { square, bright } = poster;
	const [gridLeft, gridTop] = [SIDE - 40, HEAD - 50];
	const [gridWidth, gridHeight] = [poster.width + 80, poster.height + 100];
	const line = (i: number) => (i % bright ? '#efe2c014' : '#efe2c030');
	for (let i = 0; i * square <= gridWidth; i++)
		rule(gridLeft + i * square, gridTop, 1, gridHeight, line(i));
	for (let i = 0; i * square <= gridHeight; i++)
		rule(gridLeft, gridTop + i * square, gridWidth, 1, line(i));
	sheet.frame('ORBITAL VELOCITY', 'THE SHIPS, ALL AT THE SAME SCALE');

	/** Breaks a purpose that's too long for a caption into lines. */
	const wrap = (text: string) => {
		ctx.font = `22px ${DISPLAY}`;
		ctx.letterSpacing = '0.5px';
		return wrapText(ctx, text, CAPTION);
	};

	ctx.save();
	ctx.translate(SIDE, HEAD);
	ctx.shadowBlur = 5 * scale;
	ctx.shadowColor = 'black';
	for (const { name, lengths, x, y, width: across } of poster.groups) {
		rule(x, y, across, 3, GOLD);
		write(name.toUpperCase(), x, y + 44, `38px ${DISPLAY}`, PAPER, 'left', 5);
		const after = ctx.measureText(name.toUpperCase()).width + 16;
		write(lengths, x + after, y + 44, `24px ${DISPLAY}`, MUTED, 'left', 1);
	}
	const picture = document.createElement('canvas');
	for (const [i, placed] of poster.ships.entries()) {
		const { x, y, reach, name, ship } = placed;
		const drawn = sheet.finer(Math.max(reach.left + reach.right, reach.top + reach.bottom));
		poster.print(picture, i, drawn);
		const [w, h] = [picture.width / drawn, picture.height / drawn];
		ctx.shadowColor = 'transparent';
		ctx.drawImage(picture, x - reach.left, y - reach.top, w, h);
		ctx.shadowColor = 'black';
		const center = x + (reach.right - reach.left) / 2;
		const under = y + reach.bottom;
		write(name, center, under + 34, `600 30px ${NAME}`, ship.special ? GOLD : PAPER, 'center', 1);
		const role = wrap(placed.purpose);
		role.forEach((text, n) =>
			write(text, center, under + 60 + n * 24, `22px ${DISPLAY}`, ROLE, 'center', 0.5)
		);
		const facts = under + 60 + role.length * 24;
		captionOf(placed).forEach((text, n) =>
			write(text, center, facts + n * 22, `20px ${DISPLAY}`, n ? PAPER : MUTED, 'center', 0.5)
		);
		await breathe();
	}
	ctx.restore();

	sheet.footer(`${poster.ships.length} ships`, `Each square is ${square} across`);
	return sheet.png();
}
