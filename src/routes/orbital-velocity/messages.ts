import type { Box } from './edgeMarkers';
import { drawBox, type HudPalette } from './hud';
import { nameColor, type Known, type Mention } from './names';
import { drawWire } from './wireframe';

/**
 * What kind of event it is: `quick` for answers to a key, `normal` for news, and
 * `alert` for trouble with the own ship or somebody coming for it.
 */
export type EventWeight = 'quick' | 'normal' | 'alert';

/** Milliseconds each kind shows for, and how much of that it spends fading. */
const LASTS: Record<EventWeight, { ms: number; fade: number }> = {
	quick: { ms: 2500, fade: 400 },
	normal: { ms: 4500, fade: 800 },
	alert: { ms: 6000, fade: 800 }
};
/** The least time to read each character in, on top of a moment to notice the line. */
const READ_MS = 45;
const NOTICE_MS = 1000;
const MOST_EVENTS = 8;
const RADIO = { ms: 5000, fade: 800 };
const MOST_CALLS = 3;

const PAD = 16;
const ROW = 22;
const PORTRAIT = 52;
/** The width boxes have where there's room for it. */
const EVENTS_WIDTH = 560;
const RADIO_WIDTH = 360;
/**
 * Room for the buttons that answer and ignore a hail, stacked beside the text or in a row under it,
 * and the narrowest box that has them beside it.
 */
const ANSWER = { width: 136, stack: 60, row: 36, beside: 440 };

interface EventPlace {
	left: number;
	right: number;
	top: number;
	middle: number;
	most?: number;
}

/** Where a message is on screen, and the ship it came from. */
interface SpokenPlace {
	speaker: string;
	x: number;
	y: number;
	width: number;
	height: number;
}

/** The ship whose message is at a point of the view. */
const speakerAt = (places: SpokenPlace[], x: number, y: number) =>
	places.find(
		(place) =>
			x >= place.x && x <= place.x + place.width && y >= place.y && y <= place.y + place.height
	)?.speaker ?? null;

interface GameEvent {
	text: string;
	/** The ship that's calling, for a line that can be clicked to target it. */
	speaker?: string;
	weight: EventWeight;
	/** The names in it that have a color of their own. */
	names: Mention[];
	from: number;
	until: number;
}

export interface RadioCall {
	/** The ID of the ship that said it. */
	speaker: string;
	name: string;
	/** Whose ship it is, when that gives their name a color. */
	known?: Known;
	text: string;
	/** Their faction's color, where the pilot can tell. */
	color?: string;
	hostile: boolean;
	/** A line drawing of their ship, for when there's no helmet to show. */
	portrait?: () => Float32Array | null;
	helmet?: Head;
}

type TimedCall = RadioCall & { until: number };

/** The helmet of someone who's talking: undefined until it's ready, and null if it can't be drawn. */
export type Head = () => HTMLCanvasElement | null | undefined;

/** What shows of something that ends at `until`, 0 to 1. */
const shows = (until: number, now: number, fade: number, calm: boolean) =>
	calm ? 1 : Math.max(0, Math.min(1, (until - now) / fade));

const readingTime = (text: string) => NOTICE_MS + text.length * READ_MS;

/** Cuts text into lines no wider than `width` in the canvas's current font. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
	const lines: string[] = [];
	let line = '';
	for (const word of text.split(' ')) {
		const longer = line ? `${line} ${word}` : word;
		if (line && ctx.measureText(longer).width > width) {
			lines.push(line);
			line = word;
		} else line = longer;
	}
	return line ? [...lines, line] : lines;
}

/** Writes a line that starts at character `start` of a text, with the names in that text in their colors. */
function drawNamed(
	ctx: CanvasRenderingContext2D,
	line: string,
	start: number,
	names: Mention[],
	x: number,
	y: number,
	usual: string,
	palette: HudPalette
): void {
	let [left, at] = [x, 0];
	const write = (to: number, color: string) => {
		const part = line.slice(at, to);
		ctx.fillStyle = color;
		ctx.fillText(part, left, y);
		left += ctx.measureText(part).width;
		at = to;
	};
	for (const { from, to, known } of names) {
		const [begin, end] = [from - start, to - start].map((place) =>
			Math.max(at, Math.min(line.length, place))
		);
		if (begin === end) continue;
		write(begin, usual);
		write(end, nameColor(palette, known) ?? usual);
	}
	write(line.length, usual);
}

/** What has just happened, newest last, for the box at the top of the view. */
export class EventLog {
	/** Where the box was last drawn, if it was. */
	area: Box | null = null;
	private events: GameEvent[] = [];
	private places: SpokenPlace[] = [];

	speakerAt(x: number, y: number): string | null {
		return speakerAt(this.places, x, y);
	}

	add(text: string, weight: EventWeight = 'normal', speaker?: string, names: Mention[] = []): void {
		const from = performance.now();
		const until = from + Math.max(LASTS[weight].ms, readingTime(text));
		// Something said again moves to the end instead of filling the box.
		this.events = this.events.filter((event) => event.text !== text);
		this.events.push({ text, speaker, weight, names, from, until });
		while (this.events.length > MOST_EVENTS) {
			// Answers to keys go first, so they don't push out news.
			const quick = this.events.findIndex((event) => event.weight === 'quick');
			this.events.splice(Math.max(quick, 0), 1);
		}
	}

	/** Draws the last `most` events between `left` and `right`, in the `middle` if the box fits there. */
	draw(
		ctx: CanvasRenderingContext2D,
		{ left, right, top, middle, most = MOST_EVENTS }: EventPlace,
		palette: HudPalette,
		calm: boolean
	): void {
		const now = performance.now();
		this.events = this.events.filter(({ until }) => until > now);
		this.places = [];
		this.area = null;
		const width = Math.min(EVENTS_WIDTH, right - left);
		if (!this.events.length || width < 120) return;
		const x = Math.max(left, Math.min(middle - width / 2, right - width));
		ctx.save();
		ctx.font = `17px ${palette.letters}`;
		ctx.textAlign = 'left';
		const rows = this.events.slice(-most).flatMap(({ text, speaker, weight, names, until }) => {
			const alpha = shows(until, now, LASTS[weight].fade, calm);
			let next = 0;
			return wrap(ctx, text, width - PAD * 2).map((line) => {
				const start = next;
				next += line.length + 1;
				return { line, start, speaker, weight, names, alpha };
			});
		});
		ctx.globalAlpha = Math.max(...rows.map(({ alpha }) => alpha));
		this.area = { x, y: top, width, height: rows.length * ROW + 20 };
		drawBox(ctx, this.area, this.area.height, palette);
		const colors = { quick: palette.highlight, normal: palette.ink, alert: palette.low };
		rows.forEach(({ line, start, speaker, weight, names, alpha }, row) => {
			const y = top + 10 + row * ROW;
			if (speaker) this.places.push({ speaker, x, y, width, height: ROW });
			ctx.globalAlpha = alpha;
			ctx.fillStyle = colors[weight];
			if (weight === 'alert') ctx.fillRect(x + 6, y + 3, 2, ROW - 5);
			drawNamed(ctx, line, start, names, x + PAD, y + 17, colors[weight], palette);
		});
		ctx.restore();
	}
}

/** What ships say over the radio, for the box at the bottom of the view. */
export class Radio {
	/** Where the box was last drawn, if it was. */
	area: Box | null = null;
	/** The right end and the middle of where the buttons for a hail go, while there is one. */
	answer: { x: number; y: number; beside: boolean } | null = null;
	private calls: TimedCall[] = [];
	private hailing: TimedCall | null = null;
	private places: SpokenPlace[] = [];

	speakerAt(x: number, y: number): string | null {
		return speakerAt(this.places, x, y);
	}

	add(call: RadioCall): void {
		const until = performance.now() + Math.max(RADIO.ms, readingTime(call.text));
		this.calls = [...this.calls.slice(1 - MOST_CALLS), { ...call, until }];
	}

	/** Has a ship hail the pilot, under everything else, until it's answered or `ms` have gone by. */
	hail(call: RadioCall, ms: number): void {
		this.hailing = { ...call, until: performance.now() + ms };
	}

	/** The ship that's waiting for an answer. */
	get caller(): string | null {
		const { hailing } = this;
		return hailing && hailing.until > performance.now() ? hailing.speaker : null;
	}

	endHail(): void {
		this.hailing = null;
	}

	clear(): void {
		this.calls = [];
		this.hailing = null;
		this.places = [];
	}

	/** Draws the box above `bottom` between `left` and `right`, in the `middle` if it fits there. */
	draw(
		ctx: CanvasRenderingContext2D,
		{
			left,
			right,
			middle,
			bottom
		}: { left: number; right: number; middle: number; bottom: number },
		palette: HudPalette,
		calm: boolean
	): void {
		const now = performance.now();
		this.calls = this.calls.filter(({ until }) => until > now);
		this.places = [];
		this.area = null;
		this.answer = null;
		if (!this.caller) this.hailing = null;
		const { hailing } = this;
		const calls = hailing ? [...this.calls.slice(1 - MOST_CALLS), hailing] : this.calls;
		if (!calls.length) return;
		const width = Math.min(RADIO_WIDTH + (hailing ? ANSWER.width : 0), right - left);
		const beside = width >= ANSWER.beside;
		const x = Math.max(left, Math.min(middle - width / 2, right - width));
		ctx.save();
		ctx.font = `17px ${palette.letters}`;
		ctx.textAlign = 'left';
		const blocks = calls.map((call) => {
			const hails = call === hailing;
			const indent = call.portrait || call.helmet ? PORTRAIT + 10 : 0;
			const room = width - PAD * 2 - indent - (hails && beside ? ANSWER.width : 0);
			const lines = wrap(ctx, call.text, room);
			const under = hails && !beside ? ANSWER.row + 6 : 0;
			const stack = hails && beside ? ANSWER.stack : 0;
			const height = Math.max((lines.length + 1) * ROW, indent && PORTRAIT, stack) + under;
			const alpha = shows(call.until, now, RADIO.fade, calm);
			return { ...call, hails, indent, room, lines, height, alpha };
		});
		const gap = 6;
		const height = blocks.reduce((sum, block) => sum + block.height + gap, 14);
		let y = bottom - height;
		ctx.globalAlpha = Math.max(...blocks.map(({ alpha }) => alpha));
		this.area = { x, y, width, height };
		drawBox(ctx, this.area, height, palette);
		y += 10;
		for (const block of blocks) {
			const { speaker, portrait, helmet, hails, indent, room, lines, height, alpha } = block;
			const name = hails ? `${block.name} is hailing you` : block.name;
			// With the edges of the box, so a click there doesn't go through to space.
			this.places.push({ speaker, x, y: y - 10, width, height: height + gap + 14 });
			const calmColor = nameColor(palette, block.known) ?? block.color ?? palette.highlight;
			const color = block.hostile ? palette.low : calmColor;
			ctx.globalAlpha = alpha;
			const face = helmet?.();
			if (face) {
				ctx.imageSmoothingEnabled = false;
				ctx.drawImage(face, Math.round(x + PAD), Math.round(y), PORTRAIT, PORTRAIT);
			}
			const wire = helmet && face !== null ? null : portrait?.();
			ctx.strokeStyle = color;
			if (wire) drawWire(ctx, wire, x + PAD + PORTRAIT / 2, y + PORTRAIT / 2, PORTRAIT / 2, 0);
			ctx.fillStyle = color;
			ctx.fillText(name, x + PAD + indent, y + 17, room);
			ctx.fillStyle = palette.ink;
			lines.forEach((line, row) => ctx.fillText(line, x + PAD + indent, y + 17 + (row + 1) * ROW));
			if (hails)
				this.answer = {
					x: Math.round(x + width - 10),
					y: Math.round(beside ? y + height / 2 : y + height - ANSWER.row / 2),
					beside
				};
			y += height + gap;
		}
		ctx.restore();
	}
}
