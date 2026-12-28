import type { PartHealth } from '$lib/orbitalVelocity/combat';
import { BREAKS, STRAIN_ZONES, type ShieldStrain } from '$lib/orbitalVelocity/shieldStrain';
import { drawTopView, drawWire } from './wireframe';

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
	job: ['--game-mission', '#ffe14d'],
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
	/** Whether the ship can jump now, or can't without help. */
	mood?: 'ready' | 'stuck';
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
	| 'performance'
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
	caption(ctx, 'Radio', x + PAD, y + 17, palette);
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

/** How the game and the connection are running. Returns how tall it is. */
export function drawPerformance(
	ctx: CanvasRenderingContext2D,
	{ fps, latency }: { fps: number; latency: number | null },
	place: Place,
	palette: HudPalette
): number {
	const { x, y, width } = place;
	const most = width / 2 - PAD;
	ctx.save();
	drawBox(ctx, place, SHORT_HEIGHT, palette);
	ctx.font = `12px ${palette.letters}`;
	ctx.fillStyle = palette.ink;
	ctx.textAlign = 'left';
	ctx.fillText(`${fps || '–'} FPS`, x + PAD, y + 17, most);
	ctx.textAlign = 'right';
	ctx.fillText(latency === null ? '–' : `${latency} ms`, x + width - PAD, y + 17, most);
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
/** The most jumps that are each marked on the course's line. */
const MOST_STOPS = 14;

/** The course as a line from the ship to its destination, with a mark for each jump. */
function drawRoute(
	ctx: CanvasRenderingContext2D,
	jumps: number,
	x: number,
	y: number,
	width: number,
	{ highlight, gain }: HudPalette
) {
	const [from, to] = [x + 9, x + width - 4];
	ctx.save();
	ctx.fillStyle = highlight;
	ctx.beginPath();
	ctx.moveTo(x, y - 4);
	ctx.lineTo(x + 7, y);
	ctx.lineTo(x, y + 4);
	ctx.fill();
	ctx.fillStyle = gain;
	ctx.globalAlpha = 0.4;
	ctx.fillRect(from, y - 0.5, to - from, 1);
	ctx.globalAlpha = 1;
	if (jumps <= MOST_STOPS)
		for (let stop = 1; stop < jumps; stop++)
			ctx.fillRect(from + ((to - from) * stop) / jumps - 1.5, y - 1.5, 3, 3);
	ctx.fillRect(to - 4, y - 4, 8, 8);
	ctx.restore();
}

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
		const { destination, jumps, next, status, mood } = course;
		ctx.textAlign = 'right';
		ctx.fillStyle = ink;
		ctx.font = `14px ${letters}`;
		ctx.fillText(`${jumps} ${jumps === 1 ? 'jump' : 'jumps'}`, x + width - PAD, y + 2 + COURSE_ROW);
		ctx.textAlign = 'left';
		line(destination, 2.05, ink, 17);
		drawRoute(ctx, jumps, x + PAD, y + 45, width - PAD * 2, palette);
		line(next ? `Next: ${next}` : 'Straight there', 3.42, highlight);
		line(
			status,
			4.32,
			mood === 'ready' ? palette.gain : mood === 'stuck' ? palette.low : highlight
		);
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
/** The own ship has room beside its name as well, so it can do with less. */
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
		HUD_NAME_HEIGHT + radar + bars * ROW + 9 + SHORT_HEIGHT * 3 + COURSE_ROW * 4 + 12;
	const above = gap * 2 + instruments + seam * 7;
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

/** An upright gauge cut into blocks, filled from the bottom. */
function drawGauge(
	ctx: CanvasRenderingContext2D,
	share: number,
	color: string,
	x: number,
	y: number,
	width: number,
	height: number,
	{ well }: HudPalette
) {
	const count = Math.max(4, Math.round(height / 6));
	const block = height / count;
	const lit = Math.max(0, Math.min(1, share)) * height;
	for (let i = 0; i < count; i++) {
		const from = i * block;
		const tall = block - 1;
		const full = Math.max(0, Math.min(tall, lit - from));
		ctx.fillStyle = well;
		ctx.fillRect(x, y + height - from - tall, width, tall);
		ctx.fillStyle = color;
		ctx.fillRect(x, y + height - from - full, width, full);
	}
}

/** The corners of a box around (`x`, `y`), as the targeting system puts around things in space. */
function drawLock(
	ctx: CanvasRenderingContext2D,
	x: number,
	y: number,
	wide: number,
	tall: number,
	arm: number
) {
	ctx.beginPath();
	for (const [sx, sy] of [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1]
	]) {
		ctx.moveTo(x + sx * (wide - arm), y + sy * tall);
		ctx.lineTo(x + sx * wide, y + sy * tall);
		ctx.lineTo(x + sx * wide, y + sy * (tall - arm));
	}
	ctx.stroke();
}

/** How wide the gauges beside a picture are, and the space from them to it. */
const GAUGE = 5;
const BESIDE = 5;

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
	const { x, y, width } = place;
	const { highlight, letters, ink } = palette;
	const height = SUBJECT_HEIGHT + OWNER_ROW + picture;
	const middle = x + width / 2;
	const inner = width - PAD * 2;
	ctx.save();
	drawBox(ctx, place, height, palette);
	caption(ctx, 'Target', x + PAD, y + 2 + COURSE_ROW, palette);
	if (!target) {
		ctx.textAlign = 'center';
		ctx.fillStyle = highlight;
		ctx.font = `14px ${letters}`;
		ctx.fillText('Click or Tab to pick one', middle, y + height / 2 + 12, inner);
		ctx.restore();
		return height;
	}
	const { name, owner, detail, distance, wire, condition, tone, hostile, disabled } = target;
	const { scans = [] } = target;
	const state = disabled ?? (hostile ? 'Hostile' : null);
	const mood = disabled ? palette.disabled : hostile ? palette.low : (tone ?? highlight);
	const top = y + COURSE_ROW + 7;
	const tall = picture && picture + 12;
	const gauges: [number, string][] = condition
		? [
				[condition.shield, palette.shield],
				[condition.hull, palette.hull]
			]
		: [];
	const heat = condition?.heat ?? 0;
	const hot = heat > HIGH ? palette.low : palette.heat;
	ctx.textAlign = 'right';
	ctx.fillStyle = ink;
	ctx.font = `14px ${letters}`;
	ctx.fillText(Math.round(distance).toLocaleString('en-US'), x + width - PAD, y + 2 + COURSE_ROW);
	ctx.textAlign = 'center';
	if (picture) {
		const listed = scans.length * SCAN_ROW;
		scans.forEach((line, row) => ctx.fillText(line, middle, top + 12 + row * SCAN_ROW, inner));
		const room = (tall - listed) / 2 - 3;
		const center = top + listed + room + 3;
		if (room > 12) {
			const size = Math.min(room - 3, inner / 2 - GAUGE - BESIDE);
			ctx.strokeStyle = disabled ? palette.disabled : (tone ?? highlight);
			if (wire) drawWire(ctx, wire, middle, center, size, seconds);
			ctx.strokeStyle = mood;
			ctx.lineWidth = 1.5;
			drawLock(ctx, middle, center, inner / 2 - GAUGE - BESIDE, room, 7);
		}
		gauges.forEach(([share, color], side) =>
			drawGauge(
				ctx,
				share,
				color,
				side ? x + width - PAD - GAUGE : x + PAD,
				center - room,
				GAUGE,
				room * 2,
				palette
			)
		);
		if (heat) {
			const lit = room * 2 * Math.min(1, heat);
			ctx.fillStyle = hot;
			ctx.fillRect(x + width - PAD + 2, center + room - lit, 2, lit);
		}
	}
	ctx.fillStyle = disabled ? palette.disabled : ink;
	ctx.font = `17px ${letters}`;
	ctx.fillText(name, middle, top + tall + 20, inner);
	ctx.font = `14px ${letters}`;
	if (owner) ctx.fillText(owner, middle, top + tall + 37, inner);
	ctx.fillStyle = mood;
	const told = [detail, ...(picture ? [] : scans), ...(state ? [state] : [])];
	ctx.fillText(told.join(' · '), middle, top + tall + 53, inner);
	if (!picture) {
		gauges.forEach(([share, color], row) => {
			ctx.fillStyle = palette.well;
			ctx.fillRect(x + PAD, top + 63 + row * 7, inner, 4);
			ctx.fillStyle = color;
			ctx.fillRect(x + PAD, top + 63 + row * 7, inner * Math.max(0, Math.min(1, share)), 4);
		});
		if (heat) {
			ctx.fillStyle = hot;
			ctx.fillRect(x + PAD, top + 76, inner * Math.min(1, heat), 2);
		}
	}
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
	shape: Float32Array | null;
	condition: { shield: number; hull: number };
	/** How hot each zone of its shield is, and which have burned out. */
	strain: ShieldStrain;
	parts: PartHealth;
	/** Its nose points down instead of up. */
	flipped: boolean;
	/** It has no power. */
	disabled?: string;
}

/** Under these shares a section of the ship shows as damaged, and as failing. */
const DAMAGED = 0.85;
const FAILING = 0.4;
/** How square the shield around the own ship is, where 2 is an ellipse. */
const SQUARE = 2.6;
/** A shield under this share shows as gone, though it's already recharging. */
const SHIELD_GONE = 0.005;
/** The heat a zone turns amber at, and orange. */
const ZONE_WARM = 0.15;
const ZONE_HOT = 0.55;
/** The space between two zones, as a share of half the shield's length. */
const ZONE_GAP = 0.035;

/** The outline of each zone of a shield around a ship with its nose up, within 1 of the middle. */
const ZONE_LINES: [number, number][][] = Array.from({ length: STRAIN_ZONES }, (_, zone) => {
	const band = Math.floor(zone / 2);
	const side = zone % 2 ? 1 : -1;
	const angleAt = (y: number) => Math.sign(y) * Math.asin(Math.min(1, Math.abs(y)) ** (SQUARE / 2));
	const tip = Math.PI / 2 - 0.05;
	const from = Math.max(-tip, angleAt(band / 2 - 1 + ZONE_GAP));
	const to = Math.min(tip, angleAt(band / 2 - 0.5 - ZONE_GAP));
	return Array.from({ length: 13 }, (_, i): [number, number] => {
		const angle = from + ((to - from) * i) / 12;
		return [
			side * Math.cos(angle) ** (2 / SQUARE),
			-Math.sign(angle) * Math.abs(Math.sin(angle)) ** (2 / SQUARE)
		];
	});
});

/**
 * The shield around the own ship, a line for each zone. A zone goes from blue to amber to orange
 * as it heats up, and turns red and broken once it's burned out. All of it is red with no shield left.
 */
function drawZones(
	ctx: CanvasRenderingContext2D,
	{ heat, broken }: ShieldStrain,
	shield: number,
	x: number,
	y: number,
	wide: number,
	tall: number,
	palette: HudPalette
) {
	const down = shield < SHIELD_GONE;
	ctx.save();
	ZONE_LINES.forEach((points, zone) => {
		const hot = Math.min(1, heat[zone] / BREAKS);
		const out = broken[zone];
		const line = new Path2D();
		for (const [px, py] of points) line.lineTo(x + px * wide, y + py * tall);
		const stroke = (color: string, alpha: number, width: number) => {
			ctx.strokeStyle = color;
			ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
			ctx.lineWidth = width;
			ctx.stroke(line);
		};
		if (down) {
			ctx.setLineDash([2, 4]);
			stroke(palette.low, 0.7, 1.5);
			return;
		}
		const tone = hot > ZONE_HOT ? palette.heat : hot > ZONE_WARM ? palette.warning : palette.shield;
		if (out || hot > ZONE_WARM) {
			const glow = new Path2D(line);
			for (const [px, py] of points.toReversed())
				glow.lineTo(x + px * wide * 0.62, y + py * tall * 0.8);
			ctx.fillStyle = out ? palette.low : tone;
			ctx.globalAlpha = out ? 0.35 : hot * 0.35;
			ctx.fill(glow);
		}
		ctx.setLineDash(out ? [3, 3] : []);
		if (out) {
			stroke(palette.low, 1, 3);
			return;
		}
		stroke(tone, hot > ZONE_WARM ? 1 : 0.3 + shield * 0.7, 2.5 + hot);
	});
	ctx.restore();
}

/**
 * The own ship from above, nose up or `flipped`, with how fast it's going. The stern takes its color from the
 * engines and steering, the middle from the shield generator and internals, the bow from the weapons,
 * and all of it from the hull. Around it are the zones of its shield, with gauges for all of the
 * shield on the left and the hull on the right. Returns how tall it is.
 */
export function drawOwnShip(
	ctx: CanvasRenderingContext2D,
	ship: HudOwnShip,
	place: Place,
	palette: HudPalette,
	picture: number
): number {
	const { name, detail, trouble, speed, shape, condition, strain, parts, flipped, disabled } = ship;
	const { shield, hull } = condition;
	const { x, y, width } = place;
	const { highlight, letters, ink, low } = palette;
	const height = SUBJECT_HEIGHT + picture;
	const middle = x + width / 2;
	const inner = width - PAD * 2;
	const top = y + COURSE_ROW + 7;
	const room = picture + 27;
	const colorOf = (...working: number[]) => {
		const least = Math.min(hull, ...working);
		if (disabled) return palette.disabled;
		if (least < FAILING) return low;
		return least < DAMAGED ? palette.warning : highlight;
	};
	ctx.save();
	drawBox(ctx, place, height, palette);
	caption(ctx, 'Your ship', x + PAD, y + 2 + COURSE_ROW, palette);
	ctx.textAlign = 'right';
	ctx.fillStyle = ink;
	ctx.font = `14px ${letters}`;
	ctx.fillText(
		`${Math.round(speed).toLocaleString('en-US')} px/s`,
		x + width - PAD,
		y + 2 + COURSE_ROW
	);
	const tall = room / 2 - 2;
	const wide = Math.min(38, tall * 0.8);
	const center = top + room / 2;
	const colors: [string, string, string] = [
		colorOf(parts.engines, parts.steering),
		colorOf(parts.generator, parts.internals),
		colorOf(parts.weapons)
	];
	if (shape && picture)
		drawTopView(ctx, shape, middle, center, wide * 1.45, tall * 1.6, colors, flipped);
	const turn = flipped ? -1 : 1;
	if (!disabled) drawZones(ctx, strain, shield, middle, center, wide * turn, tall * turn, palette);
	ctx.font = `12px ${letters}`;
	for (const [share, color, left] of [
		[shield, palette.shield, true],
		[hull, palette.hull, false]
	] as const) {
		ctx.textAlign = left ? 'left' : 'right';
		const tone = share < LOW ? low : color;
		ctx.fillStyle = tone;
		const edge = left ? x + PAD : x + width - PAD;
		ctx.fillText(`${Math.round(share * 100)}%`, edge, top + 10);
		drawGauge(ctx, share, tone, left ? edge : edge - GAUGE, top + 15, GAUGE, room - 16, palette);
	}
	ctx.textAlign = 'center';
	ctx.fillStyle = disabled ? palette.disabled : ink;
	ctx.font = `17px ${letters}`;
	ctx.fillText(name, middle, y + height - 25, inner);
	ctx.fillStyle = disabled ? palette.disabled : trouble ? low : highlight;
	ctx.font = `14px ${letters}`;
	ctx.fillText(detail, middle, y + height - 9, inner);
	ctx.restore();
	return height;
}
