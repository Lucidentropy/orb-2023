import { drawBrackets } from './targeting';
import { drawWire } from './wireframe';

/** Everything the instruments are drawn in, read from the tokens in gameUi.css. */
export interface HudPalette {
	letters: string;
	highlight: string;
	/** The radar's rim. */
	muted: string;
	/** Names and numbers. */
	ink: string;
	panel: string;
	/** Behind the radar's dots. */
	well: string;
	line: string;
	/** Around words drawn straight over space. */
	outline: string;
	shield: string;
	hull: string;
	fuel: string;
	afterburner: string;
	/** The charge that energy weapons fire on. */
	power: string;
	/** A bar that's nearly empty. */
	low: string;
	radarShip: string;
	radarObject: string;
	radarPlayer: string;
}

const TOKENS: Record<keyof HudPalette, [string, string]> = {
	letters: ['--font-display', 'sans-serif'],
	highlight: ['--orb-highlight', '#66ccff'],
	muted: ['--orb-border-strong', 'rgb(102 204 255 / 0.8)'],
	ink: ['--game-ink', '#fff'],
	panel: ['--game-hud-panel', 'rgb(2 8 15 / 0.72)'],
	well: ['--game-well', 'rgb(0 0 0 / 0.55)'],
	line: ['--game-hud-line', 'rgb(102 204 255 / 0.18)'],
	outline: ['--game-hud-outline', 'rgb(0 0 0 / 0.75)'],
	shield: ['--game-shield', '#4da3ff'],
	hull: ['--game-hull', '#ffb04d'],
	fuel: ['--game-fuel', '#7ee08a'],
	afterburner: ['--game-afterburner', '#ff6a3d'],
	power: ['--game-power', '#c79bff'],
	low: ['--orb-danger', '#e05a5a'],
	radarShip: ['--game-radar-ship', '#a9bccf'],
	radarObject: ['--game-radar-object', '#6d8fb8'],
	radarPlayer: ['--game-radar-player', '#5dffb0']
};

/**
 * Reads the palette from anything inside .game-ui. A canvas can't follow a token that's made from
 * another, so each color is worked out on an element first.
 */
export function readHudPalette(element: Element): HudPalette {
	const probe = element.ownerDocument.createElement('span');
	element.parentElement?.append(probe);
	const style = getComputedStyle(probe);
	const palette = {} as HudPalette;
	for (const [key, [token, fallback]] of Object.entries(TOKENS)) {
		if (key === 'letters') {
			palette.letters = style.getPropertyValue(token).trim() || fallback;
			continue;
		}
		probe.style.color = `var(${token}, ${fallback})`;
		palette[key as keyof HudPalette] = style.color;
	}
	probe.remove();
	return palette;
}

const PAD = 10;
const ROW = 27;
const PICTURE = 84;
/** A bar is cut into this many blocks. */
const BLOCKS = 20;
/** Below this share, a bar that warns turns red. */
const LOW = 0.25;

export interface HudBar {
	label: string;
	value: number;
	most: number;
	color: string;
	/** Shown in place of the number. */
	note?: string;
	/** Turns red when it's nearly empty. */
	warns?: boolean;
}

export interface HudTarget {
	name: string;
	detail: string;
	distance: number;
	wire: Float32Array | null;
	/** How much shield and hull it has left, 0 to 1, for a ship that has been in a fight. */
	condition?: { shield: number; hull: number } | null;
	/** It's shooting at the player. */
	hostile?: boolean;
}

/** Where the ship is headed. */
export interface HudCourse {
	destination: string;
	jumps: number;
	/** The next system on the way, where that isn't the destination. */
	next: string | null;
	/** What's left to do before the next jump. */
	status: string;
}

interface Place {
	x: number;
	y: number;
	width: number;
}

/** The box every instrument sits in, with the bright corner that windows have. */
export function drawBox(
	ctx: CanvasRenderingContext2D,
	{ x, y, width }: Place,
	height: number,
	{ panel, line, highlight }: HudPalette
) {
	ctx.fillStyle = panel;
	ctx.fillRect(x, y, width, height);
	ctx.lineWidth = 1;
	ctx.strokeStyle = line;
	ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
	ctx.lineWidth = 2;
	ctx.strokeStyle = highlight;
	ctx.beginPath();
	ctx.moveTo(x + 1, y + 9);
	ctx.lineTo(x + 1, y + 1);
	ctx.lineTo(x + 9, y + 1);
	ctx.stroke();
}

/** The small capitals that name an instrument or a bar. */
function caption(
	ctx: CanvasRenderingContext2D,
	text: string,
	x: number,
	y: number,
	{ highlight, letters }: HudPalette
) {
	ctx.save();
	ctx.font = `12px ${letters}`;
	ctx.letterSpacing = '1.5px';
	ctx.textAlign = 'left';
	ctx.globalAlpha = 0.75;
	ctx.fillStyle = highlight;
	ctx.fillText(text.toUpperCase(), x, y);
	ctx.restore();
}

/** A bar for each thing the pilot has to keep an eye on. Returns how tall it is. */
export function drawBars(
	ctx: CanvasRenderingContext2D,
	bars: HudBar[],
	place: Place,
	palette: HudPalette
): number {
	const { x, y, width } = place;
	const height = bars.length * ROW + 9;
	const inner = width - PAD * 2;
	ctx.save();
	drawBox(ctx, place, height, palette);
	bars.forEach(({ label, value, most, color, note, warns }, i) => {
		const top = y + 6 + i * ROW;
		const share = most ? Math.min(1, Math.max(0, value / most)) : 0;
		const low = !!warns && share < LOW;
		caption(ctx, label, x + PAD, top + 12, palette);
		ctx.font = `14px ${palette.letters}`;
		ctx.textAlign = 'right';
		ctx.fillStyle = low ? palette.low : palette.ink;
		ctx.fillText(note ?? `${Math.round(value)}`, x + width - PAD, top + 12);
		ctx.globalAlpha = 0.1;
		ctx.fillStyle = palette.ink;
		ctx.fillRect(x + PAD, top + 17, inner, 5);
		ctx.globalAlpha = 1;
		ctx.fillStyle = low ? palette.low : color;
		ctx.fillRect(x + PAD, top + 17, inner * share, 5);
		// The gaps between blocks show the box again, whatever is behind it.
		ctx.fillStyle = palette.panel;
		for (let block = 1; block < BLOCKS; block++) {
			const gap = x + PAD + Math.round((inner * block) / BLOCKS);
			ctx.clearRect(gap, top + 17, 1, 5);
			ctx.fillRect(gap, top + 17, 1, 5);
		}
	});
	ctx.restore();
	return height;
}

const COURSE_ROW = 17;

/** The hyperspace computer: where the course ends and how many jumps are left. Returns how tall it is. */
export function drawCourse(
	ctx: CanvasRenderingContext2D,
	course: HudCourse | null,
	place: Place,
	palette: HudPalette
): number {
	const { x, y, width } = place;
	const { highlight, letters, ink } = palette;
	const height = COURSE_ROW * 4 + 12;
	const line = (text: string, row: number, color: string, size = 14) => {
		ctx.fillStyle = color;
		ctx.font = `${size}px ${letters}`;
		ctx.fillText(text, x + PAD, y + 2 + row * COURSE_ROW, width - PAD * 2);
	};
	ctx.save();
	drawBox(ctx, place, height, palette);
	caption(ctx, 'Hyperspace', x + PAD, y + 2 + COURSE_ROW, palette);
	ctx.textAlign = 'left';
	if (course) {
		const { destination, jumps, next, status } = course;
		ctx.textAlign = 'right';
		ctx.fillStyle = ink;
		ctx.font = `14px ${letters}`;
		ctx.fillText(`${jumps} ${jumps === 1 ? 'jump' : 'jumps'}`, x + width - PAD, y + 2 + COURSE_ROW);
		ctx.textAlign = 'left';
		line(destination, 2.15, ink, 17);
		line(next ? `Next: ${next}` : 'Straight there', 3.2, highlight);
		line(status, 4.2, highlight);
	} else {
		line('No course set', 2.15, ink, 17);
		line('M for the map', 3.2, highlight);
	}
	ctx.restore();
	return height;
}

/**
 * What's targeted, as a turning wireframe with its name and distance. Returns how tall it is.
 * Where there's less than `room` below `place`, the wireframe is left out.
 */
export function drawTarget(
	ctx: CanvasRenderingContext2D,
	target: HudTarget | null,
	place: Place,
	palette: HudPalette,
	seconds: number,
	room: number
): number {
	const { x, y, width } = place;
	const { highlight, letters, ink } = palette;
	const top = y + COURSE_ROW + 4;
	const extra = target?.condition ? 20 : 0;
	const full = PICTURE + COURSE_ROW + 56 + extra;
	const picture = full <= room ? PICTURE : 0;
	const height = target ? full - PICTURE + picture : COURSE_ROW * 2 + 18;
	const middle = x + width / 2;
	ctx.save();
	drawBox(ctx, place, height, palette);
	caption(ctx, 'Target', x + PAD, y + 2 + COURSE_ROW, palette);
	if (!target) {
		ctx.textAlign = 'left';
		ctx.fillStyle = highlight;
		ctx.font = `14px ${letters}`;
		ctx.fillText('Tab to pick one', x + PAD, y + 4 + COURSE_ROW * 2.1, width - PAD * 2);
		ctx.restore();
		return height;
	}
	const { name, detail, distance, wire, condition, hostile } = target;
	ctx.textAlign = 'right';
	ctx.fillStyle = ink;
	ctx.font = `14px ${letters}`;
	ctx.fillText(
		`${Math.round(distance).toLocaleString('en-US')}`,
		x + width - PAD,
		y + 2 + COURSE_ROW
	);
	if (picture) {
		ctx.strokeStyle = hostile ? palette.low : highlight;
		ctx.lineWidth = 1.5;
		drawBrackets(ctx, middle, top + 6 + PICTURE / 2, PICTURE / 2, 8);
		ctx.strokeStyle = highlight;
		if (wire) drawWire(ctx, wire, middle, top + 6 + PICTURE / 2, PICTURE / 2 - 6, seconds);
	}
	ctx.textAlign = 'center';
	ctx.fillStyle = ink;
	ctx.font = `17px ${letters}`;
	ctx.fillText(name, middle, top + picture + 25, width - PAD * 2);
	ctx.fillStyle = hostile ? palette.low : highlight;
	ctx.font = `14px ${letters}`;
	ctx.fillText(
		hostile ? `${detail} · Hostile` : detail,
		middle,
		top + picture + 42,
		width - PAD * 2
	);
	if (condition) {
		// Its shield over its hull, as two thin bars.
		const wide = width - PAD * 2;
		const rows: [number, string][] = [
			[condition.shield, palette.shield],
			[condition.hull, palette.hull]
		];
		rows.forEach(([share, color], row) => {
			const y = top + picture + 50 + row * 7;
			ctx.fillStyle = palette.well;
			ctx.fillRect(x + PAD, y, wide, 4);
			ctx.fillStyle = color;
			ctx.fillRect(x + PAD, y, wide * Math.max(0, Math.min(1, share)), 4);
		});
	}
	ctx.restore();
	return height;
}
