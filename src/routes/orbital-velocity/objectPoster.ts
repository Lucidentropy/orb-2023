import { planetLook } from '$lib/data/orbitalVelocity/lookTuning';
import { GROUP_SCIENCE, OBJECT_SCIENCE } from '$lib/data/orbitalVelocity/objectScience';
import {
	OBJECT_GROUPS,
	objectLine,
	type ObjectGroup
} from '$lib/data/orbitalVelocity/spaceObjects';
import { isBlackHole } from '$lib/data/orbitalVelocity/phenomena';
import { randomSky } from '$lib/data/orbitalVelocity/systems/generate';
import { randomLook } from '$lib/orbitalVelocity/randomLook';
import type { Planet, StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
import { nextFrame } from './pause';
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
	wrapText,
	type Poster
} from './poster';
import { SpaceBackdrop } from './spaceBackdrop';
import { Stage } from './stage';
import { SystemScene } from './systemScene';

/** Width of the poster's contents, and the space between panels and between sections. */
const WIDTH = 3600;
const GAP = 90;
const BETWEEN = 110;
/** Width of the text beside a figure, of the text under one, and of a section's opening words. */
const COLUMN = 560;
const CARD = 300;
const INTRO = 2000;
/** How many generated versions each kind of planet gets, and how large they are against the first. */
const VARIANTS = 2;
const SMALLER = 0.5;
/** How far a panel can sit below the top of its row, so the rows don't look ruled. */
const STAGGER = 70;
/** Room around a figure for glows, jets and flares that reach past its size. */
const BLEED = 1.2;
/** Far enough apart that nothing in one scene lights, shades or overlaps another. */
const APART = 5000;
/** Milliseconds for everything in a scene to fade in once it's made. */
const FADE = 1000;
const STILL = { x: 0, y: 0 };

const FONTS = {
	figure: `20px ${DISPLAY}`,
	name: `600 44px ${NAME}`,
	text: `24px ${DISPLAY}`,
	number: `22px ${DISPLAY}`,
	quote: `italic 22px ${DISPLAY}`,
	fact: `19px ${DISPLAY}`,
	intro: `28px ${DISPLAY}`
};

/** One thing drawn on the poster: an object in one of the scenes, at a size against its own. */
interface Piece {
	scene: number;
	object: SystemObject | { x: number; y: number };
	/** Its middle on the poster, its size there, and how much it's shrunk. */
	x: number;
	y: number;
	width: number;
	height: number;
	size: number;
}

interface Line {
	text: string;
	font: string;
	color: string;
	height: number;
}

interface Panel {
	/** Text beside the figure, or under it. */
	beside: boolean;
	figure: { width: number; height: number };
	pieces: Omit<Piece, 'x' | 'y'>[];
	/** Where each piece is in the figure, from its top left corner. */
	at: [number, number][];
	lines: Line[];
	width: number;
	height: number;
}

/** Made when first needed, as there is no document on the server. */
let measure: CanvasRenderingContext2D | null = null;

function linesOf(text: string, font: string, color: string, across: number, height: number) {
	measure ??= document.createElement('canvas').getContext('2d')!;
	measure.font = font;
	measure.letterSpacing = '0.5px';
	return wrapText(measure, text, across).map((line) => ({ text: line, font, color, height }));
}

const total = (lines: Line[]) => lines.reduce((sum, { height }) => sum + height, 0);

/** The same number from 0 to 1 every time for the same panel. */
const settle = (n: number) => (Math.sin(n * 91.7 + 3.1) * 43758.5453) % 1;

/**
 * How a picture goes onto the sky. Phenomena bend the light behind them, which is black here, so
 * their pictures fade out at the edges, and glowing ones are laid on like light. A black hole keeps
 * the dark around it.
 */
export function blending(object: Piece['object']): 'glow' | 'dark' | null {
	if (!('kind' in object)) return null;
	if (object.kind === 'phenomenon') return isBlackHole(object) ? 'dark' : 'glow';
	return object.kind === 'station' && object.gateway ? 'glow' : null;
}

/** Fades a picture out toward its edges, starting this share of the way there. */
export function feather(
	ctx: CanvasRenderingContext2D,
	width: number,
	height: number,
	from = 0.6
): void {
	ctx.save();
	ctx.globalCompositeOperation = 'destination-in';
	ctx.translate(width / 2, height / 2);
	ctx.scale(width / 2, height / 2);
	const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
	fade.addColorStop(from, 'black');
	fade.addColorStop(1, 'transparent');
	ctx.fillStyle = fade;
	ctx.fillRect(-1, -1, 2, 2);
	ctx.restore();
}

/**
 * Draws one of every planet, station, phenomenon and asteroid, with what each is in real life, as an
 * old science poster, and returns it as a PNG. Planets get versions made the way the game makes new
 * ones. Everything is drawn from scratch on a canvas of its own, while `progress` hears how far along it is.
 */
export async function drawObjectPoster(progress: (share: number) => void): Promise<Blob> {
	const { slots, system } = objectLine(true);
	const canvas = document.createElement('canvas');
	const stage = Stage.create(canvas, true);
	if (!stage) throw new Error('No WebGL 2');
	const scenes: StarSystem[] = [];
	const scene = (objects: SystemObject[], asteroids: StarSystem['asteroids'] = null) =>
		scenes.push({ ...system, id: `poster-${scenes.length}`, objects, asteroids }) - 1;

	// Spread out, so that no picture catches the edge of the next object along.
	slots.forEach(({ shown }, i) => (shown.x = i * APART));
	const others = scene(
		slots.flatMap(({ shown }) => ('kind' in shown && shown.kind !== 'planet' ? [shown] : [])),
		system.asteroids
	);
	let figure = 0;
	const panels = new Map<ObjectGroup, Panel[]>();
	for (const slot of slots) {
		const { group, id, shown } = slot;
		const science = OBJECT_SCIENCE[group]?.[id];
		const beside = !!science && group !== 'asteroids';
		const lines: Line[] = [];
		const across = beside ? COLUMN : Math.max(CARD, slot.width);
		lines.push({ text: `FIG. ${++figure}`, font: FONTS.figure, color: GOLD, height: 30 });
		lines.push({ text: slot.name, font: FONTS.name, color: PAPER, height: 52 });
		if (science) {
			lines.push(...linesOf(science.text, FONTS.text, PAPER, across, 32));
			lines.push({ text: '', font: '', color: '', height: 10 });
			for (const number of science.numbers)
				lines.push(...linesOf(`—  ${number}`, FONTS.number, ROLE, across, 30));
			lines.push({ text: '', font: '', color: '', height: 10 });
		}
		lines.push(...linesOf(`“${slot.description}”`, FONTS.quote, MUTED, across, 30));
		for (const [label, value] of slot.facts)
			lines.push(...linesOf(`${label}: ${value}`, FONTS.fact, MUTED, across, 27));

		let pieces: Panel['pieces'];
		let at: Panel['at'];
		let size: Panel['figure'];
		const whole = { width: slot.width * BLEED, height: slot.height * BLEED, size: 1 };
		if ('kind' in shown && shown.kind === 'planet') {
			const variants = Array.from({ length: VARIANTS }, (_, n): Planet => {
				const variant: Planet = structuredClone(shown);
				Object.assign(variant, randomLook(planetLook(shown)), {
					id: `${shown.id}-${n}`,
					x: APART * (n + 1)
				});
				return variant;
			});
			const index = scene([{ ...shown, x: 0 }, ...variants]);
			const objects = scenes[index].objects;
			const small = { width: whole.width * SMALLER, height: whole.height * SMALLER };
			const width = Math.max(whole.width, small.width * VARIANTS);
			pieces = objects.map((object, n) => ({
				scene: index,
				object,
				...(n ? { ...small, size: SMALLER } : whole)
			}));
			at = [
				[width / 2, whole.height / 2],
				...variants.map((_, n): [number, number] => [
					width / 2 + (n - (VARIANTS - 1) / 2) * small.width,
					whole.height + small.height / 2 - 20
				])
			];
			size = { width, height: whole.height + small.height - 20 };
		} else {
			pieces = [{ scene: others, object: shown, ...whole }];
			at = [[whole.width / 2, whole.height / 2]];
			size = { width: whole.width, height: whole.height };
		}
		const text = total(lines);
		panels.set(group, [
			...(panels.get(group) ?? []),
			{
				beside,
				figure: size,
				pieces,
				at,
				lines,
				width: beside ? size.width + 40 + COLUMN : Math.max(size.width, across),
				height: beside ? Math.max(size.height, text) : size.height + 20 + text
			}
		]);
	}

	/** Lays the panels out in loose rows under a heading for each group. */
	const placed: { panel: Panel; x: number; y: number; flip: boolean }[] = [];
	const headings: { group: ObjectGroup; y: number; intro: Line[] }[] = [];
	let y = 0;
	let count = 0;
	for (const [group, list] of panels) {
		const intro = linesOf(GROUP_SCIENCE[group], FONTS.intro, PAPER, INTRO, 38);
		headings.push({ group, y, intro });
		y += 80 + total(intro) + 50;
		const rows: Panel[][] = [[]];
		let used = 0;
		for (const panel of list) {
			if (used && used + GAP + panel.width > WIDTH) {
				rows.push([]);
				used = 0;
			}
			rows.at(-1)!.push(panel);
			used += (used ? GAP : 0) + panel.width;
		}
		for (const row of rows) {
			const spare = (WIDTH - row.reduce((sum, { width }) => sum + width, 0)) / (row.length + 1);
			let x = Math.min(spare, GAP * 2);
			const gap =
				row.length > 1
					? (WIDTH - x * 2 - row.reduce((s, { width }) => s + width, 0)) / (row.length - 1)
					: 0;
			let tallest = 0;
			for (const panel of row) {
				const drop = settle(++count) * STAGGER;
				placed.push({ panel, x, y: y + drop, flip: count % 2 === 0 });
				tallest = Math.max(tallest, panel.height + drop);
				x += panel.width + gap;
			}
			y += tallest + GAP;
		}
		y += BETWEEN;
	}

	const pieces: Piece[] = placed.flatMap(({ panel, x, y, flip }) => {
		const left =
			panel.beside && flip
				? x + COLUMN + 40
				: panel.beside
					? x
					: x + (panel.width - panel.figure.width) / 2;
		return panel.pieces.map((piece, n) => ({
			...piece,
			x: left + panel.at[n][0],
			y: y + panel.at[n][1]
		}));
	});

	// The sky behind everything, generated like a system's.
	const backdrop = new SpaceBackdrop(stage, randomSky(Math.random));
	await backdrop.start(2048, nextFrame, 3840);
	await new Promise((resolve) => setTimeout(resolve, 1300));
	const sheet: Poster = await startPoster(WIDTH, y - BETWEEN - GAP, (ctx) =>
		stage.print(ctx, () => backdrop.draw(0, 0, ctx.canvas.width, ctx.canvas.height, STILL))
	);
	backdrop.dispose();
	const { ctx, scale, write, rule } = sheet;
	sheet.frame('ORBITAL VELOCITY', 'PLANETS, STARS AND OTHER THINGS IN SPACE');

	ctx.save();
	ctx.translate(SIDE, HEAD);
	ctx.shadowBlur = 5 * scale;
	ctx.shadowColor = 'black';
	for (const { group, y, intro } of headings) {
		rule(0, y, WIDTH, 3, GOLD);
		write(OBJECT_GROUPS[group].toUpperCase(), 0, y + 56, `46px ${DISPLAY}`, PAPER, 'left', 6);
		intro.forEach((line, n) =>
			write(line.text, 0, y + 110 + n * 38, line.font, MUTED, 'left', 0.5)
		);
	}
	for (const { panel, x, y, flip } of placed) {
		const { figure, lines, beside } = panel;
		const textLeft = !beside
			? x + (panel.width - Math.max(figure.width, CARD)) / 2
			: flip
				? x
				: x + figure.width + 40;
		const figureLeft =
			beside && flip ? x + COLUMN + 40 : beside ? x : x + (panel.width - figure.width) / 2;
		let top = beside ? y + Math.max(0, (figure.height - total(lines)) / 2) : y + figure.height + 20;
		const across = beside ? COLUMN : Math.max(CARD, figure.width);
		const align = beside ? 'left' : 'center';
		const textX = beside ? textLeft : textLeft + across / 2;
		for (const [n, line] of lines.entries()) {
			top += line.height;
			if (line.text)
				write(line.text, textX, top - 8, line.font, line.color, align, n === 0 ? 4 : 0.5);
			if (beside && n === 1) {
				// A leader line from the name to the figure, as on a printed chart.
				const toward = flip ? figureLeft + figure.width * 0.2 : figureLeft + figure.width * 0.8;
				const from = flip ? textLeft + COLUMN + 10 : textLeft - 10;
				const level = top - 22;
				ctx.shadowColor = 'transparent';
				rule(Math.min(from, toward), level, Math.abs(toward - from), 2, '#e0a63e99');
				ctx.beginPath();
				ctx.arc(toward, level + 1, 6, 0, Math.PI * 2);
				ctx.fillStyle = GOLD;
				ctx.fill();
				ctx.shadowColor = 'black';
			}
		}
	}
	ctx.restore();

	// Each scene is made, drawn onto the poster and let go of in turn, so only one is in memory.
	const picture = document.createElement('canvas');
	for (const [index, made] of scenes.entries()) {
		const own = pieces.filter((piece) => piece.scene === index);
		if (!own.length) continue;
		const scene = new SystemScene(stage, made, 1024, nextFrame);
		const largest = Math.max(...own.map(({ width, size }) => (width / BLEED / 2) * size));
		scene.sharpenAll(largest * sheet.finer(largest * 2));
		while (!scene.ready) await nextFrame();
		await new Promise((resolve) => setTimeout(resolve, FADE));
		for (const piece of own) {
			const drawn = sheet.finer(Math.max(piece.width, piece.height));
			picture.width = Math.ceil(piece.width * drawn);
			picture.height = Math.ceil(piece.height * drawn);
			const own2d = picture.getContext('2d')!;
			own2d.setTransform(drawn, 0, 0, drawn, 0, 0);
			const { object } = piece;
			const [w, h] = [piece.width / piece.size, piece.height / piece.size];
			stage.print(own2d, () => {
				stage.zoom(piece.size);
				scene.draw(object.x, object.y, w, h, STILL, 1, false);
			});
			const blend = blending(object);
			if (blend) feather(own2d, piece.width, piece.height);
			ctx.globalCompositeOperation = blend === 'glow' ? 'screen' : 'source-over';
			ctx.drawImage(
				picture,
				SIDE + piece.x - piece.width / 2,
				HEAD + piece.y - piece.height / 2,
				piece.width,
				piece.height
			);
			ctx.globalCompositeOperation = 'source-over';
			await breathe();
		}
		scene.dispose();
		progress((index + 1) / scenes.length);
	}
	stage.dispose();

	sheet.footer(`${figure} figures`, 'Not to scale');
	return sheet.png();
}
