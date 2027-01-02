import type { PartHealth } from '$lib/orbitalVelocity/combat';
import {
	BREAKS,
	freshStrain,
	STRAIN_ZONES,
	type ShieldStrain
} from '$lib/orbitalVelocity/shieldStrain';
import { distanceText, speedText } from '$lib/orbitalVelocity/units';
import type { RadarRange } from '$lib/types/orbitalVelocity';
import { keyName } from './controls.svelte';
import { flightName, pad } from './gamepad.svelte';
import { garbleText, writeApart, type Garbling } from './garble';
import { nameColor, type Known } from './names';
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
	course: string;
	/** A ship without power. */
	disabled: string;
	radarShip: string;
	radarObject: string;
	radarPlayer: string;
	/** The name of a special captain. */
	captain: string;
	elite: string;
	/** The command grid's lines, and where its artillery can fire. */
	grid: string;
	gridArc: string;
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
	course: ['--game-course', '#34d399'],
	disabled: ['--game-disabled', '#9b9da1'],
	radarShip: ['--game-radar-ship', '#a9bccf'],
	radarObject: ['--game-radar-object', '#6d8fb8'],
	radarPlayer: ['--game-radar-player', '#1fffe0'],
	captain: ['--game-captain', '#9d9bff'],
	elite: ['--game-elite', '#ff86cf'],
	grid: ['--game-grid', '#38e1ff'],
	gridArc: ['--game-grid-arc', '#ffc24d']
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
	/** Whose ship it is, when that gives its name a color. */
	known?: Known;
	detail: string;
	/** Left out for a ship that's lost in thick gas. */
	distance: number | null;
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
	/** For a ship, its outline from above, which takes the place of the wireframe. */
	shape?: Float32Array | null;
	/** How hot each zone of its shield is. */
	strain?: ShieldStrain | null;
	/** Which way the pilot is from it: to its right, then toward its nose. */
	side?: [number, number];
	/** Two facts at most, a line each. */
	facts?: HudFact[];
}

export interface HudFact {
	label: string;
	value: string;
	mood?: 'bad' | 'warning' | 'job';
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
	/** The next system's name can't be made out, as there's no jumping to it just now. */
	garbling?: Garbling | null;
}

/** The instruments, from top to bottom. */
export type HudPart =
	| 'system'
	| 'radar'
	| 'pilots'
	| 'range'
	| 'ping'
	| 'bars'
	| 'course'
	| 'target'
	| 'own'
	| 'music'
	| 'performance'
	| 'pilot';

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

const barsHeight = (count: number) => count * ROW + 9;

/** A bar for each thing the pilot has to keep an eye on. Returns how tall it is. */
export function drawBars(
	ctx: CanvasRenderingContext2D,
	bars: HudBar[],
	place: Place,
	palette: HudPalette
): number {
	const { x, y, width } = place;
	const height = barsHeight(bars.length);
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

/** The rows of the status panel: the pilot with their credits, the radio and how the game runs. */
const PILOT_ROW = 46;
const RADIO_ROW = 23;
const PERFORMANCE_ROW = 22;
const STATUS_HEIGHT = PILOT_ROW + RADIO_ROW + PERFORMANCE_ROW;
/** The most of the panel's first line that the pilot count takes up. */
const COUNT_WIDTH = 54;

export interface HudStatus {
	/** Who is flying. */
	name: string;
	credits: { shown: number; gained: boolean; glow: number };
	/** How many pilots are in the system, or what's wrong with the connection. */
	pilots: { text: string; state: 'online' | 'connecting' | 'offline' } | null;
	radio: { status: string; title: string; elapsed: number; duration: number };
	fps: number;
	latency: number | null;
}

/** The start of a text, with an ellipsis where it's too long for its room. */
function shorten(ctx: CanvasRenderingContext2D, text: string, room: number): string {
	const wide = ctx.measureText(text).width;
	if (wide <= room) return text;
	let end = Math.ceil((text.length * room) / wide);
	while (end > 1 && ctx.measureText(`${text.slice(0, end).trimEnd()}…`).width > room) end--;
	return `${text.slice(0, end).trimEnd()}…`;
}

function drawNote(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
	ctx.fillStyle = color;
	ctx.strokeStyle = color;
	ctx.lineWidth = 1.2;
	ctx.beginPath();
	ctx.ellipse(x + 2.5, y, 2.5, 1.9, -0.3, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	ctx.moveTo(x + 4.6, y - 0.5);
	ctx.lineTo(x + 4.6, y - 9);
	ctx.quadraticCurveTo(x + 5.2, y - 6.5, x + 8, y - 5.5);
	ctx.stroke();
}

/**
 * The pilot, what they have to spend, who else is around, the radio and how the game runs, in one
 * box at the end of the column. Returns how tall it is and where its parts are.
 */
export function drawStatus(
	ctx: CanvasRenderingContext2D,
	{ name, credits, pilots, radio, fps, latency }: HudStatus,
	place: Place,
	palette: HudPalette
): { height: number; boxes: HudBox[] } {
	const { x, y, width } = place;
	const { letters, ink, highlight } = palette;
	const left = x + PAD;
	const right = x + width - PAD;
	const inner = width - PAD * 2;
	const radioTop = y + PILOT_ROW;
	const performanceTop = radioTop + RADIO_ROW;
	const boxes: HudBox[] = [
		{ part: 'pilot', x, y, width, height: PILOT_ROW },
		{ part: 'music', x, y: radioTop, width, height: RADIO_ROW },
		{ part: 'performance', x, y: performanceTop, width, height: PERFORMANCE_ROW }
	];
	ctx.save();
	drawBox(ctx, place, STATUS_HEIGHT, palette);
	ctx.fillStyle = palette.line;
	ctx.fillRect(left, radioTop, inner, 1);
	ctx.fillRect(left, performanceTop, inner, 1);

	let nameRoom = inner;
	if (pilots) {
		ctx.font = `12px ${letters}`;
		ctx.textAlign = 'right';
		const counted = Math.min(COUNT_WIDTH - 9, ctx.measureText(pilots.text).width);
		ctx.fillStyle = pilots.state === 'offline' ? palette.low : ink;
		ctx.fillText(pilots.text, right, y + 17, counted);
		const lights = { online: palette.gain, connecting: palette.warning, offline: palette.low };
		ctx.fillStyle = lights[pilots.state];
		ctx.beginPath();
		ctx.arc(right - counted - 6, y + 13, 2, 0, Math.PI * 2);
		ctx.fill();
		nameRoom -= counted + 14;
		boxes.push({
			part: 'pilots',
			x: right - counted - 12,
			y: y + 2,
			width: counted + 12 + PAD,
			height: 21
		});
	}
	ctx.textAlign = 'left';
	ctx.font = `14px ${letters}`;
	ctx.fillStyle = highlight;
	ctx.fillText(shorten(ctx, name, nameRoom), left, y + 17);

	const amount = Math.round(credits.shown).toLocaleString('en-US');
	ctx.font = `19px ${letters}`;
	const wide = Math.min(inner - 16, ctx.measureText(amount).width);
	const write = (color: string) => {
		ctx.fillStyle = color;
		ctx.fillText(amount, left, y + 38, wide);
	};
	write(ink);
	if (credits.glow) {
		ctx.globalAlpha = credits.glow;
		write(credits.gained ? palette.gain : palette.low);
	}
	ctx.globalAlpha = 0.75;
	ctx.font = `12px ${letters}`;
	ctx.fillStyle = highlight;
	ctx.fillText('cr', left + wide + 4, y + 38);

	const playing = radio.status === 'Playing';
	ctx.globalAlpha = playing ? 1 : 0.75;
	drawNote(ctx, left, radioTop + 16, highlight);
	ctx.globalAlpha = 1;
	const seconds = `${Math.floor(radio.elapsed % 60)}`.padStart(2, '0');
	const state = playing ? `${Math.floor(radio.elapsed / 60)}:${seconds}` : radio.status;
	const stateRoom = inner - 62;
	ctx.fillStyle = ink;
	ctx.textAlign = 'right';
	ctx.fillText(state, right, radioTop + 16, playing ? inner : stateRoom);
	const titleRoom = inner - 12 - ctx.measureText(state).width - 6;
	ctx.textAlign = 'left';
	if (playing) ctx.fillText(shorten(ctx, radio.title, titleRoom), left + 12, radioTop + 16);
	else caption(ctx, 'Radio', left + 12, radioTop + 16, palette);
	if (radio.duration) {
		ctx.fillStyle = highlight;
		const share = Math.min(1, radio.elapsed / radio.duration);
		ctx.fillRect(left, performanceTop - 0.5, inner * share, 2);
	}

	ctx.fillStyle = ink;
	ctx.fillText(`${fps || '–'} FPS`, left, performanceTop + 15, inner / 2);
	ctx.textAlign = 'right';
	ctx.fillText(latency === null ? '–' : `${latency} ms`, right, performanceTop + 15, inner / 2);
	ctx.restore();
	return { height: STATUS_HEIGHT, boxes };
}

/** The size of the round buttons in the radar's corners as a share of its own, and the room around them that makes them easier to hit. */
const CORNER = 0.07;
const CORNER_ROOM = 3;

/** Where a round button in one of the radar's bottom corners is. */
function cornerOf(radar: Place, size: number, side: 'left' | 'right') {
	const radius = size * CORNER;
	const out = size / 2 - radius - 3;
	const x = radar.x + radar.width - size / 2 + (side === 'left' ? -out : out);
	const y = radar.y + size - radius - 3;
	const half = radius + CORNER_ROOM;
	return {
		x,
		y,
		radius,
		box: { x: x - half, y: y - half, width: half * 2, height: half * 2 }
	};
}

/**
 * The button in the radar's bottom left corner for how far it looks: a speedometer when that goes by
 * speed, arrows inward for close and outward for wide. Returns where it is.
 */
export function drawRange(
	ctx: CanvasRenderingContext2D,
	range: RadarRange,
	radar: Place,
	size: number,
	{ highlight, well, ink }: HudPalette
): Omit<HudBox, 'part'> {
	const { x, y, radius, box } = cornerOf(radar, size, 'left');
	ctx.save();
	ctx.translate(x, y);
	ctx.lineWidth = 2;
	ctx.fillStyle = well;
	ctx.strokeStyle = highlight;
	ctx.beginPath();
	ctx.arc(0, 0, radius, 0, Math.PI * 2);
	ctx.fill();
	ctx.stroke();
	ctx.scale(radius / 10, radius / 10);
	ctx.lineWidth = 1.5;
	ctx.lineCap = ctx.lineJoin = 'round';
	ctx.strokeStyle = ink;
	ctx.beginPath();
	if (range === 'auto') {
		ctx.arc(0, 1.5, 5.5, Math.PI * 0.9, Math.PI * 2.1);
		ctx.moveTo(0, 1.5);
		ctx.lineTo(2.6, -1.4);
	} else {
		const [tip, back] = range === 'wide' ? [5, 1.2] : [1.2, 5];
		const bend = range === 'wide' ? 1.6 : 4.6;
		for (const side of [-1, 1]) {
			ctx.moveTo(side * back, -side * back);
			ctx.lineTo(side * tip, -side * tip);
			ctx.moveTo(side * bend, -side * tip);
			ctx.lineTo(side * tip, -side * tip);
			ctx.lineTo(side * tip, -side * bend);
		}
	}
	ctx.stroke();
	ctx.restore();
	return box;
}

const COURSE_ROW = 17;
/** The course's box without the line for fuel. */
const COURSE_HEIGHT = 59;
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

/** Where the course ends, how many jumps are left and the fuel for them. Returns how tall it is. */
export function drawCourse(
	ctx: CanvasRenderingContext2D,
	course: HudCourse | null,
	fuel: HudMeter | null,
	place: Place,
	palette: HudPalette
): number {
	const { x, y, width } = place;
	const { highlight, letters, ink } = palette;
	const inner = width - PAD * 2;
	const height = COURSE_HEIGHT + linesHeight(fuel ? 1 : 0);
	const line = (text: string, baseline: number, color: string, size = 12, room = inner) => {
		ctx.fillStyle = color;
		ctx.font = `${size}px ${letters}`;
		ctx.fillText(text, x + PAD, y + baseline, room);
	};
	ctx.save();
	drawBox(ctx, place, height, palette);
	ctx.textAlign = 'left';
	if (course) {
		const { destination, jumps, next, status, mood, garbling } = course;
		const lost = (text: string, baseline: number, size: number, room = inner) => {
			ctx.font = `${size}px ${letters}`;
			const shown = garbleText(text, garbling!);
			writeApart(ctx, shown, x + PAD, y + baseline, 1.5, ink, room);
		};
		ctx.textAlign = 'right';
		ctx.fillStyle = ink;
		ctx.font = `14px ${letters}`;
		const count = `${jumps} ${jumps === 1 ? 'jump' : 'jumps'}`;
		ctx.fillText(count, x + width - PAD, y + 20);
		const beside = inner - ctx.measureText(count).width - 6;
		ctx.textAlign = 'left';
		if (garbling && !next) lost(destination, 20, 17, beside);
		else line(destination, 20, ink, 17, beside);
		drawRoute(ctx, jumps, x + PAD, y + 28, inner, palette);
		if (garbling && next) lost(`Next: ${next}`, 42, 12);
		else line(next ? `Next: ${next}` : 'Straight there', 42, highlight);
		line(
			status,
			54,
			mood === 'ready' ? palette.gain : mood === 'stuck' ? palette.low : highlight
		);
	} else {
		line('No course set', 24, ink, 17);
		line(mapHint(), 44, highlight, 14);
	}
	if (fuel) drawMeters(ctx, [fuel], { x, y: y + COURSE_HEIGHT, width }, palette);
	ctx.restore();
	return height;
}

/** A box with a ship or place in it, without its picture. */
const SUBJECT_HEIGHT = COURSE_ROW + 76;
/** A line at the bottom of a ship's box, and the space around all of them. */
const LINE_ROW = 16;
const LINES_PAD = 4;
/** How many facts the target's box has room for. */
const FACTS = 2;
const linesHeight = (count: number) => count && count * LINE_ROW + LINES_PAD;
/** The line in the target's box for who it belongs to. */
const OWNER_ROW = 16;
/** The height of a line from the scanners, over the picture of the target. */
const SCAN_ROW = 14;
/** The smallest a picture is worth drawing, and how tall it gets before the column grows. */
const LEAST_PICTURE = 44;
const GOOD_PICTURE = 56;
/** The own ship has room beside its name as well, so it can do with less. */
const LEAST_OWN_PICTURE = 30;
export const HUD_NAME_HEIGHT = 28;

/** The system the pilot is in, over the radar. Returns how tall it is. */
export function drawSystemName(
	ctx: CanvasRenderingContext2D,
	name: string,
	place: Place,
	palette: HudPalette,
	/** The sector it's in, beside its name. */
	sector?: { name: string; color: string }
): number {
	const { x, y, width } = place;
	ctx.save();
	drawBox(ctx, place, HUD_NAME_HEIGHT, palette);
	ctx.textAlign = sector ? 'left' : 'center';
	ctx.fillStyle = palette.ink;
	ctx.font = `17px ${palette.letters}`;
	const room = width - PAD * 2;
	ctx.fillText(name, sector ? x + PAD : x + width / 2, y + 19, sector ? room * 0.45 : room);
	if (sector) {
		ctx.textAlign = 'right';
		ctx.fillStyle = sector.color;
		ctx.font = `13px ${palette.letters}`;
		ctx.fillText(sector.name, x + width - PAD, y + 18, room * 0.52);
	}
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
	/** Whether the target's facts fit. */
	facts: boolean;
}

/**
 * Fits the column into `room` pixels from top to bottom at up to `wanted` times its size. The
 * pictures shrink first, then the scale, then the target's facts go, then its picture, then the own
 * ship's. Last, `bars` take the place of the own ship's box, which has `meters` lines under its name,
 * and of the line for fuel in the course's box.
 */
export function layoutHud(
	wanted: number,
	room: number,
	radar: number,
	{ bars, meters }: { bars: number; meters: number },
	{ gap, seam, own, facts }: { gap: number; seam: number; own: boolean; facts: boolean }
): HudLayout {
	const instruments = HUD_NAME_HEIGHT + radar + STATUS_HEIGHT + COURSE_HEIGHT;
	const above = gap * 2 + instruments + seam * 5;
	const boxes = own ? 2 : 1;
	const fixed =
		above +
		boxes * SUBJECT_HEIGHT +
		OWNER_ROW +
		(facts ? linesHeight(FACTS) : 0) +
		(own ? linesHeight(meters) + linesHeight(1) : barsHeight(bars));
	const scale = Math.max(1, Math.min(wanted, room / (fixed + boxes * GOOD_PICTURE)));
	const spare = room / scale - fixed;
	if (facts && spare < boxes * LEAST_PICTURE)
		return layoutHud(wanted, room, radar, { bars, meters }, { gap, seam, own, facts: false });
	if (own && spare < 0)
		return layoutHud(wanted, room, radar, { bars, meters }, { gap, seam, own: false, facts });
	if (spare < 0) return { scale: Math.max(1, room) / fixed, picture: 0, ownPicture: 0, own, facts };
	const picture = Math.min(PICTURE, spare / boxes);
	if (picture >= LEAST_PICTURE - 0.5) return { scale, picture, ownPicture: picture, own, facts };
	const ownPicture = own && spare >= LEAST_OWN_PICTURE ? Math.min(PICTURE, spare) : 0;
	return { scale, picture: 0, ownPicture, own, facts };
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
/** The most half the width of the shield around a ship is, which leaves room for the numbers beside it. */
const RING = 33;
/** The least room that a ship and its shield are drawn in. */
const LEAST_RING = 40;

/** A gauge at either side of a ship's picture. */
interface SideGauge {
	label: string;
	value: string;
	share: number;
	color: string;
}

/** The shield on the left of a ship's picture and the hull on its right, with their names and numbers. */
function drawSides(
	ctx: CanvasRenderingContext2D,
	sides: [SideGauge, SideGauge],
	{ x, y, width }: Place,
	room: number,
	palette: HudPalette
) {
	const wide = width - PAD * 2;
	const named = wide > 100;
	const from = named ? 32 : 17;
	ctx.save();
	sides.forEach(({ label, value, share, color }, side) => {
		const edge = side ? x + width - PAD : x + PAD;
		ctx.textAlign = side ? 'right' : 'left';
		ctx.fillStyle = share < LOW ? palette.low : color;
		if (named) {
			ctx.font = `12px ${palette.letters}`;
			ctx.fillText(label, edge, y + 10);
		}
		ctx.font = `14px ${palette.letters}`;
		ctx.fillText(value, edge, y + (named ? 25 : 11), wide / 2 - RING + 4);
		if (room - from < 12) return;
		const left = side ? edge - GAUGE : edge;
		drawGauge(ctx, share, ctx.fillStyle, left, y + from, GAUGE, room - from, palette);
	});
	ctx.restore();
}

/** Lines at the bottom of a box, with their names on the left and `draw` for what's on the right. */
function drawLines<Line extends { label: string }>(
	ctx: CanvasRenderingContext2D,
	lines: Line[],
	{ x, y, width }: Place,
	palette: HudPalette,
	draw: (line: Line, baseline: number) => void
) {
	if (!lines.length) return;
	ctx.fillStyle = palette.line;
	ctx.fillRect(x + PAD, y, width - PAD * 2, 1);
	lines.forEach((line, row) => {
		const baseline = y + LINES_PAD + 10 + row * LINE_ROW;
		caption(ctx, line.label, x + PAD, baseline, palette);
		draw(line, baseline);
	});
}

/** Points at a ship's shield from the side that the pilot is on. */
function drawSide(
	ctx: CanvasRenderingContext2D,
	[right, ahead]: [number, number],
	x: number,
	y: number,
	wide: number,
	tall: number
) {
	const away = (Math.abs(right) ** SQUARE + Math.abs(ahead) ** SQUARE) ** (1 / SQUARE);
	if (!away) return;
	ctx.save();
	ctx.translate(x + (right / away) * (wide + 4), y - (ahead / away) * (tall + 4));
	ctx.rotate(Math.atan2(-ahead, right));
	ctx.beginPath();
	ctx.moveTo(-1, 0);
	ctx.lineTo(6, -4);
	ctx.lineTo(6, 4);
	ctx.fill();
	ctx.restore();
}

/** A line of facts broken in two where it doesn't fit in `width`. */
function broken(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
	if (ctx.measureText(text).width <= width) return [text];
	const parts = text.split(' · ');
	let first = parts.length - 1;
	while (first > 1 && ctx.measureText(parts.slice(0, first).join(' · ')).width > width) first--;
	return [parts.slice(0, first), parts.slice(first)]
		.map((part) => part.join(' · '))
		.filter(Boolean);
}

/**
 * What's targeted, with its distance. A ship is seen from above, nose up, inside its shield, with a
 * mark on the side the pilot is on. Anything else is a turning wireframe. Returns how tall it is,
 * which is the same with no target, so what's under it stays put. The picture is `picture` tall, or
 * left out at 0. `roomy` leaves room for facts.
 */
export function drawTarget(
	ctx: CanvasRenderingContext2D,
	target: HudTarget | null,
	place: Place,
	palette: HudPalette,
	seconds: number,
	picture: number,
	roomy: boolean
): number {
	const { x, y, width } = place;
	const { highlight, letters, ink } = palette;
	const height = SUBJECT_HEIGHT + OWNER_ROW + picture + (roomy ? linesHeight(FACTS) : 0);
	const middle = x + width / 2;
	const inner = width - PAD * 2;
	ctx.save();
	drawBox(ctx, place, height, palette);
	caption(ctx, 'Target', x + PAD, y + 2 + COURSE_ROW, palette);
	if (!target) {
		ctx.textAlign = 'center';
		ctx.fillStyle = highlight;
		ctx.font = `14px ${letters}`;
		ctx.fillText(nextHint(), middle, y + height / 2 + 12, inner);
		ctx.restore();
		return height;
	}
	const { name, owner, detail, distance, wire, condition, tone, hostile, disabled } = target;
	const { scans = [], shape, strain, side } = target;
	const facts = roomy ? (target.facts ?? []).slice(0, FACTS) : [];
	const state = disabled ?? (hostile ? 'Hostile' : null);
	const mood = disabled ? palette.disabled : hostile ? palette.low : (tone ?? highlight);
	const top = y + COURSE_ROW + 7;
	const heat = condition?.heat ?? 0;
	const hot = heat > HIGH ? palette.low : palette.heat;
	ctx.textAlign = 'right';
	ctx.fillStyle = ink;
	ctx.font = `14px ${letters}`;
	if (distance !== null) ctx.fillText(distanceText(distance), x + width - PAD, y + 2 + COURSE_ROW);
	ctx.textAlign = 'center';
	const told = [detail, ...(picture ? [] : scans), ...(state ? [state] : [])].join(' · ');
	const details = facts.length < FACTS && roomy ? broken(ctx, told, inner) : [told];
	const under =
		20 + (owner ? OWNER_ROW : 0) + details.length * OWNER_ROW + linesHeight(facts.length) + 11;
	const bottom = y + height - under;
	const tall = picture && bottom - top;
	if (picture) {
		const listed = scans.length * SCAN_ROW;
		ctx.fillStyle = ink;
		ctx.font = `12px ${letters}`;
		scans.forEach((line, row) =>
			ctx.fillText(line, middle, bottom - listed + 12 + row * SCAN_ROW, inner)
		);
		const space = tall - listed;
		const room = space / 2 - 3;
		const center = top + room + 3;
		if (condition && !tone && 'shape' in target) {
			const { shield, hull } = condition;
			const percent = (share: number) => `${Math.round(share * 100)}%`;
			drawSides(
				ctx,
				[
					{ label: 'SHIELD', value: percent(shield), share: shield, color: palette.shield },
					{ label: 'HULL', value: percent(hull), share: hull, color: palette.hull }
				],
				{ x, y: top, width },
				space,
				palette
			);
		}
		if ('shape' in target) {
			if (space >= LEAST_RING) {
				const long = room - 6;
				const wide = Math.min(RING - 2, long * 0.8, inner / 2 - GAUGE - BESIDE - 6);
				const worn = condition?.hull ?? 1;
				const hurt = worn < FAILING ? palette.low : worn < DAMAGED ? palette.warning : highlight;
				const color = disabled ? palette.disabled : hurt;
				if (shape)
					drawTopView(
						ctx,
						shape,
						middle,
						center,
						wide * 1.45,
						long * 1.6,
						[color, color, color],
						false
					);
				if (!disabled)
					drawZones(
						ctx,
						strain ?? UNSTRAINED,
						condition?.shield ?? 1,
						middle,
						center,
						wide,
						long,
						palette
					);
				ctx.fillStyle = ink;
				if (side && !disabled) drawSide(ctx, side, middle, center, wide, long);
			}
		} else if (room > 12) {
			const size = Math.min(room - 3, inner / 2 - GAUGE - BESIDE);
			ctx.strokeStyle = tone ?? highlight;
			if (wire) drawWire(ctx, wire, middle, center, size, seconds);
			ctx.strokeStyle = mood;
			ctx.lineWidth = 1.5;
			drawLock(ctx, middle, center, inner / 2 - GAUGE - BESIDE, room, 7);
		}
		if (heat) {
			const lit = (space - 32) * Math.min(1, heat);
			ctx.fillStyle = hot;
			ctx.fillRect(x + width - PAD + 2, top + space - lit, 2, lit);
		}
	}
	let line = bottom + 20;
	ctx.textAlign = 'center';
	ctx.fillStyle = disabled ? palette.disabled : (nameColor(palette, target.known) ?? ink);
	ctx.font = `17px ${letters}`;
	ctx.fillText(name, middle, line, inner);
	ctx.fillStyle = disabled ? palette.disabled : ink;
	ctx.font = `14px ${letters}`;
	if (owner) ctx.fillText(owner, middle, (line += OWNER_ROW + 1), inner);
	ctx.fillStyle = mood;
	for (const text of details) ctx.fillText(text, middle, (line += OWNER_ROW), inner);
	if (!picture && condition) {
		const { shield, hull } = condition;
		[
			[shield, palette.shield],
			[hull, palette.hull]
		].forEach(([share, color], row) => {
			ctx.fillStyle = palette.well;
			ctx.fillRect(x + PAD, top + 1 + row * 5, inner, 3);
			ctx.fillStyle = color as string;
			ctx.fillRect(x + PAD, top + 1 + row * 5, inner * Math.max(0, Math.min(1, +share)), 3);
		});
		if (heat) {
			ctx.fillStyle = hot;
			ctx.fillRect(x + PAD, top + 11, inner * Math.min(1, heat), 2);
		}
	}
	const lines = { x, y: y + height - linesHeight(facts.length) - 5, width };
	drawLines(ctx, facts, lines, palette, ({ value, mood }, baseline) => {
		ctx.textAlign = 'right';
		ctx.font = `12px ${letters}`;
		ctx.fillStyle =
			mood === 'bad'
				? palette.low
				: mood === 'warning'
					? palette.warning
					: mood === 'job'
						? palette.job
						: ink;
		ctx.fillText(value, x + width - PAD, baseline, inner - 48);
	});
	ctx.restore();
	return height;
}

/** A line in the own ship's box, with a short bar. */
export interface HudMeter {
	label: string;
	/** How full it is, 0 to 1. */
	share: number;
	/** The bar has a block for each of these, such as a jump's worth of fuel. */
	blocks?: number;
	color: string;
	note: string;
	/** It's shown in red. */
	alarm?: boolean;
}

/** The own ship as its box shows it. */
export interface HudOwnShip {
	name: string;
	/** Its class, or what's wrong with it. */
	detail: string;
	/** How bad what `detail` says is. */
	trouble?: 'bad' | 'warning';
	speed: number;
	shape: Float32Array | null;
	/** The shield and hull it has left, and how much of a full one each is, 0 to 1. */
	condition: { shield: number; hull: number };
	left: { shield: number; hull: number };
	/** What else it runs on. */
	meters: HudMeter[];
	onEnergy: boolean;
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
/** How square the shield around a ship is, where 2 is an ellipse. */
const SQUARE = 2.6;
/** A shield under this share shows as gone, though it's already recharging. */
const SHIELD_GONE = 0.005;
/** The heat a zone turns amber at, and orange. */
const ZONE_WARM = 0.15;
const ZONE_HOT = 0.55;
/** The space between two zones, as a share of half the shield's length. */
const ZONE_GAP = 0.035;
const UNSTRAINED = freshStrain(1);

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
 * The shield around a ship, a line for each zone. A zone goes from blue to amber to orange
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

/** Where the bar of a meter starts, how wide it is, and the most blocks it's cut into. */
const METER_FROM = 50;
const METER = 36;
const MOST_BLOCKS = 10;

function drawMeters(
	ctx: CanvasRenderingContext2D,
	meters: HudMeter[],
	place: Place,
	palette: HudPalette
) {
	const { x, width } = place;
	drawLines(ctx, meters, place, palette, (meter, baseline) => {
		const { share, color, note, alarm, blocks = MOST_BLOCKS } = meter;
		const count = Math.max(1, Math.min(MOST_BLOCKS, blocks));
		const from = x + PAD + METER_FROM;
		const block = METER / count;
		const lit = Math.max(0, Math.min(1, share)) * METER;
		for (let i = 0; i < count; i++) {
			const wide = block - 1;
			ctx.fillStyle = palette.ink;
			ctx.globalAlpha = 0.1;
			ctx.fillRect(from + i * block, baseline - 7, wide, 5);
			ctx.globalAlpha = 1;
			ctx.fillStyle = alarm ? palette.low : color;
			const full = Math.max(0, Math.min(wide, lit - i * block));
			ctx.fillRect(from + i * block, baseline - 7, full, 5);
		}
		ctx.textAlign = 'right';
		ctx.font = `14px ${palette.letters}`;
		ctx.fillStyle = alarm ? palette.low : palette.ink;
		ctx.fillText(note, x + width - PAD, baseline, width - PAD * 2 - METER_FROM - METER - 3);
	});
}

/**
 * The button in the radar's bottom right corner for a ping: waves going out, in a ring that fills up
 * again after each one. Returns where it is.
 */
export function drawPing(
	ctx: CanvasRenderingContext2D,
	ready: number,
	radar: Place,
	size: number,
	{ power, well, ink }: HudPalette
): Omit<HudBox, 'part'> {
	const { x, y, radius, box } = cornerOf(radar, size, 'right');
	ctx.save();
	ctx.translate(x, y);
	ctx.lineWidth = 2;
	ctx.fillStyle = well;
	ctx.strokeStyle = power;
	ctx.beginPath();
	ctx.arc(0, 0, radius, 0, Math.PI * 2);
	ctx.fill();
	ctx.globalAlpha = 0.25;
	ctx.stroke();
	ctx.globalAlpha = 1;
	ctx.beginPath();
	ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI * (2 * Math.min(1, ready) - 0.5));
	ctx.stroke();
	ctx.globalAlpha = ready >= 1 ? 1 : 0.4;
	ctx.scale(radius / 10, radius / 10);
	ctx.lineWidth = 1.4;
	ctx.lineCap = 'round';
	ctx.fillStyle = ctx.strokeStyle = ink;
	ctx.beginPath();
	ctx.arc(0, 0, 1.5, 0, Math.PI * 2);
	ctx.fill();
	ctx.beginPath();
	for (const middle of [0, Math.PI])
		for (const out of [3.6, 6.2]) {
			ctx.moveTo(Math.cos(middle - 0.75) * out, Math.sin(middle - 0.75) * out);
			ctx.arc(0, 0, out, middle - 0.75, middle + 0.75);
		}
	ctx.stroke();
	ctx.restore();
	return box;
}

/**
 * The own ship from above, nose up or `flipped`, with how fast it's going. The stern takes its color from the
 * engines and steering, the middle from the shield generator and internals, the bow from the weapons,
 * and all of it from the hull. Around it are the zones of its shield, with gauges for all of the
 * shield on the left and the hull on the right, and a line for each of its meters at the bottom.
 * Returns how tall it is.
 */
export function drawOwnShip(
	ctx: CanvasRenderingContext2D,
	ship: HudOwnShip,
	place: Place,
	palette: HudPalette,
	picture: number
): number {
	const { name, detail, trouble, speed, shape, condition, strain, parts, flipped, disabled } = ship;
	const { left, meters, onEnergy } = ship;
	const { shield, hull } = condition;
	const { x, y, width } = place;
	const { highlight, letters, ink, low } = palette;
	const extra = linesHeight(meters.length);
	const height = SUBJECT_HEIGHT + picture + extra;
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
	ctx.fillText(speedText(speed), x + width - PAD, y + 2 + COURSE_ROW);
	const tall = room / 2 - 3;
	const wide = Math.min(RING, tall * 0.8);
	const center = top + room / 2 + 1;
	const colors: [string, string, string] = [
		colorOf(parts.engines, parts.steering),
		colorOf(parts.generator, parts.internals),
		colorOf(parts.weapons)
	];
	if (picture) {
		if (shape) drawTopView(ctx, shape, middle, center, wide * 1.45, tall * 1.6, colors, flipped);
		const turn = flipped ? -1 : 1;
		if (!disabled)
			drawZones(ctx, strain, shield, middle, center, wide * turn, tall * turn, palette);
	}
	drawSides(
		ctx,
		[
			{
				label: onEnergy ? 'ENERGY' : 'SHIELD',
				value: short(left.shield),
				share: shield,
				color: palette.shield
			},
			{ label: 'HULL', value: short(left.hull), share: hull, color: palette.hull }
		],
		{ x, y: top, width },
		room,
		palette
	);
	ctx.textAlign = 'center';
	ctx.fillStyle = disabled ? palette.disabled : ink;
	ctx.font = `17px ${letters}`;
	ctx.fillText(name, middle, y + height - extra - 25, inner);
	const alarm = trouble === 'warning' ? palette.warning : low;
	ctx.fillStyle = disabled ? palette.disabled : trouble ? alarm : highlight;
	ctx.font = `14px ${letters}`;
	ctx.fillText(detail, middle, y + height - extra - 9, inner);
	drawMeters(ctx, meters, { x, y: y + height - extra - 3, width }, palette);
	ctx.restore();
	return height;
}

/** A number in the few characters there are beside a picture: 850, 12.4k. */
const short = (value: number) =>
	value < 10000 ? `${Math.round(value)}` : `${(value / 1000).toFixed(1)}k`;

function mapHint(): string {
	const key = pad.active ? flightName('view') : keyName('map');
	return key ? `${key} for the map` : 'Click for the map';
}

function nextHint(): string {
	if (pad.active) return `${flightName('x')} for the next one`;
	const key = keyName('next');
	return key ? `Click or ${key} to pick one` : 'Click to pick one';
}
