import type { PartHealth } from '$lib/orbitalVelocity/combat';
import { drawSideWire, drawWire } from './wireframe';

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
	heat: string;
	/** A bar that's nearly empty, or credits going down. */
	low: string;
	/** Credits going up. */
	gain: string;
	/** Something damaged, but still working. */
	warning: string;
	/** Where a mission wants the pilot next. */
	job: string;
	/** A ship without power. */
	disabled: string;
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
	heat: ['--game-heat', '#ff9440'],
	low: ['--orb-danger', '#e05a5a'],
	gain: ['--orb-success', '#63d363'],
	warning: ['--orb-warning', '#ffc44d'],
	job: ['--game-job', '#ffe14d'],
	disabled: ['--game-disabled', '#9b9da1'],
	radarShip: ['--game-radar-ship', '#a9bccf'],
	radarObject: ['--game-radar-object', '#6d8fb8'],
	radarPlayer: ['--game-radar-player', '#1fffe0']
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
/** Below this share a bar that warns when empty turns red, and above this one a bar that warns when full. */
const LOW = 0.25;
const HIGH = 0.85;

export interface HudBar {
	label: string;
	value: number;
	most: number;
	color: string;
	/** Shown in place of the number. */
	note?: string;
	/** Which end is bad: it turns red when it's nearly empty, or nearly full. */
	warns?: 'empty' | 'full';
}

export interface HudTarget {
	name: string;
	detail: string;
	distance: number;
	wire: Float32Array | null;
	/** Who it flies for, or who runs it. Empty for a place nobody does. */
	owner: string;
	/** How much shield and hull it has left and how hot it is, 0 to 1, for a ship that has been in a fight. */
	condition?: { shield: number; hull: number; heat?: number } | null;
	/** The color it's shown in, for stars. */
	tone?: string;
	/** It's shooting at the player. */
	hostile?: boolean;
	/** What's wrong with a ship that has lost power, which turns it gray. */
	disabled?: string;
	/** What the scanners found out about it, a line each. */
	scans?: string[];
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

/** The instruments, from top to bottom. */
export type HudPart =
	| 'system'
	| 'radar'
	| 'bars'
	| 'course'
	| 'target'
	| 'own'
	| 'music'
	| 'credits';

/** Where an instrument was drawn. */
export interface HudBox {
	part: HudPart;
	x: number;
	y: number;
	width: number;
	height: number;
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
		const low = (warns === 'empty' && share < LOW) || (warns === 'full' && share > HIGH);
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

const SHORT_HEIGHT = 25;

export function drawMusic(
	ctx: CanvasRenderingContext2D,
	{ status, elapsed, duration }: { status: string; elapsed: number; duration: number },
	place: Place,
	palette: HudPalette
): number {
	const { x, y, width } = place;
	ctx.save();
	drawBox(ctx, place, SHORT_HEIGHT, palette);
	caption(ctx, 'Music', x + PAD, y + 17, palette);
	ctx.textAlign = 'right';
	ctx.font = `14px ${palette.letters}`;
	ctx.fillStyle = palette.ink;
	const clock = `${Math.floor(elapsed / 60)}:${String(Math.floor(elapsed % 60)).padStart(2, '0')}`;
	ctx.fillText(status === 'Playing' ? `▶ ${clock}` : status, x + width - PAD, y + 17, width - 68);
	if (duration) {
		ctx.fillStyle = palette.highlight;
		ctx.fillRect(x + 1, y + SHORT_HEIGHT - 3, (width - 2) * (elapsed / duration), 2);
	}
	ctx.restore();
	return SHORT_HEIGHT;
}

/** What the pilot has to spend. Returns how tall it is. */
export function drawCredits(
	ctx: CanvasRenderingContext2D,
	{ shown, gained, glow }: { shown: number; gained: boolean; glow: number },
	place: Place,
	palette: HudPalette
): number {
	const { x, y, width } = place;
	ctx.save();
	drawBox(ctx, place, SHORT_HEIGHT, palette);
	caption(ctx, 'Credits', x + PAD, y + 17, palette);
	ctx.textAlign = 'right';
	ctx.font = `14px ${palette.letters}`;
	const write = (color: string) => {
		ctx.fillStyle = color;
		ctx.fillText(
			Math.round(shown).toLocaleString('en-US'),
			x + width - PAD,
			y + 17,
			width - PAD * 2 - 62
		);
	};
	write(palette.ink);
	if (glow) {
		ctx.globalAlpha = glow;
		write(gained ? palette.gain : palette.low);
	}
	ctx.restore();
	return SHORT_HEIGHT;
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

/** A box with a ship or place in it, without its wireframe. */
const SUBJECT_HEIGHT = COURSE_ROW + 76;
/** The line in the target's box for who it belongs to. */
const OWNER_ROW = 16;
/** The height of a line from the scanners, over the picture of the target. */
const SCAN_ROW = 16;
/** The smallest a wireframe is worth drawing. */
const LEAST_PICTURE = 44;
/** The own ship is seen from its side, so it can do with less. */
const LEAST_OWN_PICTURE = 30;
export const HUD_NAME_HEIGHT = 28;

/** The system the pilot is in, over the radar. Returns how tall it is. */
export function drawSystemName(
	ctx: CanvasRenderingContext2D,
	name: string,
	place: Place,
	palette: HudPalette
): number {
	const { x, y, width } = place;
	ctx.save();
	drawBox(ctx, place, HUD_NAME_HEIGHT, palette);
	ctx.textAlign = 'center';
	ctx.fillStyle = palette.ink;
	ctx.font = `17px ${palette.letters}`;
	ctx.fillText(name, x + width / 2, y + 19, width - PAD * 2);
	ctx.restore();
	return HUD_NAME_HEIGHT;
}

/** How the instrument column fits the view. */
export interface HudLayout {
	scale: number;
	/** How tall the target's wireframe is, or 0 where there's no room for it. */
	picture: number;
	/** The same for the own ship's, which stays longer. */
	ownPicture: number;
	/** Whether the own ship's box fits. */
	own: boolean;
}

/**
 * Fits the column into `room` pixels from top to bottom at up to `wanted` times its size. The
 * wireframes shrink first, then the scale, then the target's wireframe goes, then the own ship's, and
 * the own ship's box last.
 */
export function layoutHud(
	wanted: number,
	room: number,
	radar: number,
	bars: number,
	{ gap, seam, own }: { gap: number; seam: number; own: boolean }
): HudLayout {
	const instruments =
		HUD_NAME_HEIGHT + radar + bars * ROW + 9 + SHORT_HEIGHT * 2 + COURSE_ROW * 4 + 12;
	const above = gap * 2 + instruments + seam * 6;
	const boxes = own ? 2 : 1;
	const fixed = above + boxes * SUBJECT_HEIGHT + OWNER_ROW + (boxes - 1) * seam;
	const scale = Math.max(1, Math.min(wanted, room / (fixed + boxes * LEAST_PICTURE)));
	const spare = room / scale - fixed;
	if (own && spare < 0) return layoutHud(wanted, room, radar, bars, { gap, seam, own: false });
	if (spare < 0) return { scale: Math.max(1, room) / fixed, picture: 0, ownPicture: 0, own };
	const picture = Math.min(PICTURE, spare / boxes);
	if (picture >= LEAST_PICTURE - 0.5) return { scale, picture, ownPicture: picture, own };
	const ownPicture = own && spare >= LEAST_OWN_PICTURE ? Math.min(PICTURE, spare) : 0;
	return { scale, picture: 0, ownPicture, own };
}

/** A box with a picture of a ship or place, and its name and what there is to know under it. */
function drawSubject(
	ctx: CanvasRenderingContext2D,
	title: string,
	corner: string,
	{
		name,
		detail,
		owner,
		condition,
		tone,
		hostile,
		disabled
	}: Omit<HudTarget, 'distance' | 'wire' | 'owner'> & { owner?: string },
	place: Place,
	palette: HudPalette,
	picture: number,
	/** Draws the picture around a point, starting in the color of the ship's state. */
	paint: (x: number, y: number) => void
): number {
	const { x, y, width } = place;
	const { highlight, letters, ink, low } = palette;
	const top = y + COURSE_ROW + 4;
	const more = owner === undefined ? 0 : OWNER_ROW;
	const height = SUBJECT_HEIGHT + picture + more;
	const middle = x + width / 2;
	const mood = disabled ? palette.disabled : hostile ? low : (tone ?? highlight);
	ctx.save();
	drawBox(ctx, place, height, palette);
	caption(ctx, title, x + PAD, y + 2 + COURSE_ROW, palette);
	ctx.textAlign = 'right';
	ctx.fillStyle = ink;
	ctx.font = `14px ${letters}`;
	ctx.fillText(corner, x + width - PAD, y + 2 + COURSE_ROW);
	if (picture) {
		ctx.strokeStyle = mood;
		ctx.lineWidth = 1.5;
		paint(middle, top + 6 + picture / 2);
	}
	ctx.textAlign = 'center';
	ctx.fillStyle = disabled ? palette.disabled : ink;
	ctx.font = `17px ${letters}`;
	ctx.fillText(name, middle, top + picture + 25, width - PAD * 2);
	ctx.font = `14px ${letters}`;
	if (owner) ctx.fillText(owner, middle, top + picture + 42, width - PAD * 2);
	ctx.fillStyle = mood;
	ctx.fillText(detail, middle, top + picture + 42 + more, width - PAD * 2);
	if (condition) {
		// Its shield over its hull as two thin bars, and how hot it is as a thinner one under them.
		const wide = width - PAD * 2;
		const rows: [number, string][] = [
			[condition.shield, palette.shield],
			[condition.hull, palette.hull]
		];
		rows.forEach(([share, color], row) => {
			const y = top + picture + 50 + more + row * 7;
			ctx.fillStyle = palette.well;
			ctx.fillRect(x + PAD, y, wide, 4);
			ctx.fillStyle = color;
			ctx.fillRect(x + PAD, y, wide * Math.max(0, Math.min(1, share)), 4);
		});
		if (condition.heat) {
			ctx.fillStyle = condition.heat > HIGH ? palette.low : palette.heat;
			ctx.fillRect(x + PAD, top + picture + 63 + more, wide * Math.min(1, condition.heat), 2);
		}
	}
	ctx.restore();
	return height;
}

/**
 * What's targeted, with its distance. Returns how tall it is, which is the same with no target, so
 * what's under it stays put. The wireframe is `picture` tall, or left out at 0.
 */
export function drawTarget(
	ctx: CanvasRenderingContext2D,
	target: HudTarget | null,
	place: Place,
	palette: HudPalette,
	seconds: number,
	picture: number
): number {
	if (target) {
		const { distance, detail, hostile, disabled, wire, tone, scans = [] } = target;
		const state = disabled ?? (hostile ? 'Hostile' : null);
		const told = picture ? [detail] : [detail, ...scans];
		const listed = picture ? scans.length * SCAN_ROW : 0;
		return drawSubject(
			ctx,
			'Target',
			Math.round(distance).toLocaleString('en-US'),
			{ ...target, detail: [...told, ...(state ? [state] : [])].join(' · ') },
			place,
			palette,
			picture,
			(x, y) => {
				ctx.strokeStyle = disabled ? palette.disabled : (tone ?? palette.highlight);
				const size = (picture - listed) / 2 - (listed ? 2 : 6);
				if (wire && size > 10) drawWire(ctx, wire, x, y + listed / 2, size, seconds);
				if (!listed) return;
				ctx.textAlign = 'center';
				ctx.fillStyle = palette.ink;
				ctx.font = `14px ${palette.letters}`;
				scans.forEach((line, row) =>
					ctx.fillText(line, x, y - picture / 2 + 10 + row * SCAN_ROW, place.width - PAD * 2)
				);
			}
		);
	}
	const { x, y, width } = place;
	const height = SUBJECT_HEIGHT + OWNER_ROW + picture;
	ctx.save();
	drawBox(ctx, place, height, palette);
	caption(ctx, 'Target', x + PAD, y + 2 + COURSE_ROW, palette);
	ctx.textAlign = 'center';
	ctx.fillStyle = palette.highlight;
	ctx.font = `14px ${palette.letters}`;
	ctx.fillText('Click or Tab to pick one', x + width / 2, y + height / 2 + 12, width - PAD * 2);
	ctx.restore();
	return height;
}

/** The own ship as its box shows it. */
export interface HudOwnShip {
	name: string;
	/** Its class, or what's wrong with it. */
	detail: string;
	/** `detail` says something is wrong. */
	trouble: boolean;
	speed: number;
	wire: Float32Array | null;
	condition: { shield: number; hull: number };
	parts: PartHealth;
	/** It has no power. */
	disabled?: string;
}

/** Under these shares a section of the ship shows as damaged, and as failing. */
const DAMAGED = 0.85;
const FAILING = 0.4;

/**
 * The own ship from its side, with how fast it's going. The stern takes its color from the engines
 * and steering, the middle from the shield generator and internals, the bow from the weapons, and all
 * of it from the hull. The ring is the shield, broken and red once it's down. Returns how tall it is.
 */
export function drawOwnShip(
	ctx: CanvasRenderingContext2D,
	ship: HudOwnShip,
	place: Place,
	palette: HudPalette,
	picture: number
): number {
	const { name, detail, trouble, speed, wire, condition, parts, disabled } = ship;
	const { shield, hull } = condition;
	const colorOf = (...working: number[]) => {
		const least = Math.min(hull, ...working);
		if (disabled) return palette.disabled;
		if (least < FAILING) return palette.low;
		return least < DAMAGED ? palette.warning : palette.highlight;
	};
	return drawSubject(
		ctx,
		'Your ship',
		`${Math.round(speed).toLocaleString('en-US')} px/s`,
		{ name, detail, condition, hostile: trouble, disabled },
		place,
		palette,
		picture,
		(x, y) => {
			const [wide, tall] = [place.width / 2 - 8, picture / 2];
			if (wire)
				drawSideWire(ctx, wire, x, y, wide * 1.5, tall * 1.3, [
					colorOf(parts.engines, parts.steering),
					colorOf(parts.generator, parts.internals),
					colorOf(parts.weapons)
				]);
			if (disabled) return;
			ctx.save();
			ctx.strokeStyle = shield > 0 ? palette.shield : palette.low;
			ctx.globalAlpha = shield > 0 ? 0.25 + shield * 0.75 : 0.7;
			if (shield <= 0) ctx.setLineDash([3, 7]);
			ctx.beginPath();
			ctx.ellipse(x, y, wide, tall, 0, 0, Math.PI * 2);
			ctx.stroke();
			ctx.restore();
		}
	);
}
