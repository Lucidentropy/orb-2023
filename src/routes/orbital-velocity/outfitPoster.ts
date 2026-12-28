import { outfitGuide, type GuideEntry } from '$lib/data/orbitalVelocity/outfitGuide';
import { outfitIcon } from '$lib/data/orbitalVelocity/outfitIcons';
import { damageRate, rangeOf } from '$lib/data/orbitalVelocity/weapons';
import { toHex } from '$lib/orbitalVelocity/colors';
import { OutfitRange } from './outfitRange';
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
import { Stage } from './stage';

const COLUMNS = 13;
const COLUMN = 400;
const GAP = 40;
const WIDTH = COLUMNS * COLUMN + (COLUMNS - 1) * GAP;
/** Space over each group for its heading, under each card, and between groups. */
const HEADING = 100;
const UNDER = 44;
const BETWEEN = 40;
/** Height of the picture of a weapon firing, and the size of the drawing of anything else. */
const PICTURE = 250;
const ICON = 80;
/** Share of a picture that fades out at each edge. */
const EDGE = 0.12;
/** The facts there's room for on a card. */
const FACTS = ['Price', 'Space'];
/** Plain, so the PNG stays small enough to keep the text sharp. */
const SKY = '#070b14';

const FONTS = {
	name: `600 34px ${NAME}`,
	text: `24px ${DISPLAY}`,
	number: `22px ${DISPLAY}`,
	fact: `21px ${DISPLAY}`
};

interface Line {
	text: string;
	font: string;
	color: string;
	height: number;
}

const number = (value: number) =>
	value.toLocaleString('en-US', { maximumFractionDigits: value < 10 ? 1 : 0 });

function linesOf(measure: CanvasRenderingContext2D, entry: GuideEntry): Line[] {
	const { outfit, weapon, facts, tags } = entry;
	const wrapped = (text: string, font: string, color: string, height: number) => {
		measure.font = font;
		measure.letterSpacing = '0.5px';
		return wrapText(measure, text, COLUMN).map((line) => ({ text: line, font, color, height }));
	};
	const rate = weapon && damageRate(weapon);
	const strong = rate && (rate.shield || rate.hull);
	return [
		...wrapped(outfit.name, FONTS.name, PAPER, 38),
		...wrapped(outfit.description, FONTS.text, PAPER, 30),
		{ text: '', font: '', color: '', height: 8 },
		...(strong
			? wrapped(
					`Shield ${number(rate.shield)}/s  ·  Hull ${number(rate.hull)}/s  ·  Range ${number(rangeOf(weapon))} m`,
					FONTS.number,
					ROLE,
					28
				)
			: []),
		...wrapped(tags.map(({ label }) => label).join('  ·  '), FONTS.fact, GOLD, 26),
		...wrapped(
			facts
				.filter(([label]) => FACTS.includes(label))
				.map(([, value]) => (value === 'None' ? 'Takes no space' : value))
				.join('  ·  '),
			FONTS.fact,
			MUTED,
			25
		)
	];
}

function paintSky(ctx: CanvasRenderingContext2D) {
	const { width, height } = ctx.canvas;
	ctx.fillStyle = SKY;
	ctx.fillRect(0, 0, width, height);
	ctx.fillStyle = PAPER;
	for (let i = 0; i < 900; i++) {
		ctx.globalAlpha = 0.1 + Math.random() * 0.35;
		const size = Math.random() < 0.15 ? 3 : 2;
		ctx.fillRect(Math.random() * width, Math.random() * height, size, size);
	}
	ctx.globalAlpha = 1;
}

/** Fades a picture out at its edges, so a bright shot doesn't end in a straight line. */
function softenEdges(pen: CanvasRenderingContext2D) {
	pen.globalCompositeOperation = 'destination-in';
	for (const [x, y] of [
		[COLUMN, 0],
		[0, PICTURE]
	]) {
		const fade = pen.createLinearGradient(0, 0, x, y);
		fade.addColorStop(0, 'transparent');
		fade.addColorStop(EDGE, 'black');
		fade.addColorStop(1 - EDGE, 'black');
		fade.addColorStop(1, 'transparent');
		pen.fillStyle = fade;
		pen.fillRect(0, 0, COLUMN, PICTURE);
	}
	pen.globalCompositeOperation = 'source-over';
}

/**
 * Draws everything a ship can be fitted with as an old printed catalog, every weapon caught as it
 * fires, and returns it as a PNG. `progress` hears how far along it is.
 */
export async function drawOutfitPoster(progress: (share: number) => void): Promise<Blob> {
	const measure = document.createElement('canvas').getContext('2d')!;
	await Promise.all([
		document.fonts.load("600 36px 'Rajdhani'"),
		document.fonts.load("23px 'Ropa Sans'")
	]).catch(() => {});

	const cards: { entry: GuideEntry; lines: Line[]; x: number; y: number }[] = [];
	const headings: { name: string; count: number; y: number }[] = [];
	let y = 0;
	for (const { name, entries } of outfitGuide()) {
		headings.push({ name, count: entries.length, y });
		// Each card goes in the column that's shortest so far.
		const columns = Array.from({ length: COLUMNS }, () => y + HEADING);
		for (const entry of entries) {
			const lines = linesOf(measure, entry);
			const column = columns.indexOf(Math.min(...columns));
			cards.push({ entry, lines, x: column * (COLUMN + GAP), y: columns[column] });
			columns[column] +=
				(entry.weapon ? PICTURE : ICON) +
				lines.reduce((sum, { height }) => sum + height, 0) +
				UNDER;
		}
		y = Math.max(...columns) + BETWEEN;
	}

	const stage = Stage.create(document.createElement('canvas'), true);
	if (!stage) throw new Error('No WebGL 2');
	const range = new OutfitRange(stage);
	try {
		await range.start();
		const sheet = await startPoster(WIDTH, y - BETWEEN - UNDER, (ctx) => paintSky(ctx));
		const { ctx, scale, write, rule } = sheet;
		sheet.frame('ORBITAL VELOCITY', 'EVERYTHING A SHIP CAN BE FITTED WITH');
		ctx.save();
		ctx.translate(SIDE, HEAD);
		for (const { name, count, y } of headings) {
			rule(0, y, WIDTH, 3, GOLD);
			write(name.toUpperCase(), 0, y + 60, `50px ${DISPLAY}`, PAPER, 'left', 6);
			write(String(count), WIDTH, y + 60, `50px ${DISPLAY}`, GOLD, 'right', 2);
		}
		const picture = document.createElement('canvas');
		const drawn = sheet.finer(COLUMN);
		picture.width = Math.round(COLUMN * drawn);
		picture.height = Math.round(PICTURE * drawn);
		const pen = picture.getContext('2d')!;
		for (const [at, { entry, lines, x, y }] of cards.entries()) {
			const { outfit, weapon } = entry;
			let top = y;
			if (weapon) {
				range.pose(outfit, COLUMN, PICTURE);
				pen.setTransform(drawn, 0, 0, drawn, 0, 0);
				stage.print(pen, () => {
					// Light only adds to something solid.
					stage.fill([0, 0, 0], 1);
					range.paint(PAPER, null, null);
				});
				softenEdges(pen);
				ctx.globalCompositeOperation = 'screen';
				ctx.drawImage(picture, x, y, COLUMN, PICTURE);
				ctx.globalCompositeOperation = 'source-over';
				rule(x, y + PICTURE + 2, COLUMN, 2, toHex(weapon.color));
				top += PICTURE;
			} else {
				ctx.save();
				ctx.translate(x, y + 6);
				ctx.scale((ICON - 16) / 24, (ICON - 16) / 24);
				ctx.fillStyle = ROLE;
				ctx.fill(new Path2D(outfitIcon(outfit)), 'evenodd');
				ctx.restore();
				top += ICON;
			}
			ctx.shadowBlur = 5 * scale;
			ctx.shadowColor = 'black';
			for (const { text, font, color, height } of lines) {
				top += height;
				if (text) write(text, x, top - 4, font, color, 'left', 0.5);
			}
			ctx.shadowColor = 'transparent';
			progress((at + 1) / cards.length);
			await breathe();
		}
		ctx.restore();
		sheet.footer(`${cards.length} items`, 'Not to scale');
		return await sheet.png();
	} finally {
		range.dispose();
		stage.dispose();
	}
}
