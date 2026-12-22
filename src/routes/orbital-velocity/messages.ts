import { drawBox, type HudPalette } from './hud';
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

interface EventPlace {
	left: number;
	right: number;
	top: number;
	middle: number;
	most?: number;
}

interface GameEvent {
	text: string;
	weight: EventWeight;
	from: number;
	until: number;
}

export interface RadioCall {
	name: string;
	text: string;
	/** Their faction's color, where the pilot can tell. */
	color?: string;
	hostile: boolean;
	/** Given for pilots worth recognizing: a line drawing of their ship. */
	portrait?: () => Float32Array | null;
}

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

/** What has just happened, newest last, for the box at the top of the view. */
export class EventLog {
	private events: GameEvent[] = [];

	add(text: string, weight: EventWeight = 'normal'): void {
		const from = performance.now();
		const until = from + Math.max(LASTS[weight].ms, readingTime(text));
		// Something said again moves to the end instead of filling the box.
		this.events = this.events.filter((event) => event.text !== text);
		this.events.push({ text, weight, from, until });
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
		const width = Math.min(EVENTS_WIDTH, right - left);
		if (!this.events.length || width < 120) return;
		const x = Math.max(left, Math.min(middle - width / 2, right - width));
		ctx.save();
		ctx.font = `17px ${palette.letters}`;
		ctx.textAlign = 'left';
		const rows = this.events.slice(-most).flatMap(({ text, weight, until }) => {
			const alpha = shows(until, now, LASTS[weight].fade, calm);
			return wrap(ctx, text, width - PAD * 2).map((line) => ({ line, weight, alpha }));
		});
		ctx.globalAlpha = Math.max(...rows.map(({ alpha }) => alpha));
		drawBox(ctx, { x, y: top, width }, rows.length * ROW + 20, palette);
		const colors = { quick: palette.highlight, normal: palette.ink, alert: palette.low };
		rows.forEach(({ line, weight, alpha }, row) => {
			const y = top + 10 + row * ROW;
			ctx.globalAlpha = alpha;
			ctx.fillStyle = colors[weight];
			if (weight === 'alert') ctx.fillRect(x + 6, y + 3, 2, ROW - 5);
			ctx.fillText(line, x + PAD, y + 17);
		});
		ctx.restore();
	}
}

/** What ships say over the radio, for the box at the bottom left of the view. */
export class Radio {
	private calls: (RadioCall & { until: number })[] = [];

	add(call: RadioCall): void {
		const until = performance.now() + Math.max(RADIO.ms, readingTime(call.text));
		this.calls = [...this.calls.slice(1 - MOST_CALLS), { ...call, until }];
	}

	clear(): void {
		this.calls = [];
	}

	/** Draws the box with its bottom left corner at (`x`, `bottom`), no wider than `room`. */
	draw(
		ctx: CanvasRenderingContext2D,
		{ x, bottom, room }: { x: number; bottom: number; room: number },
		palette: HudPalette,
		calm: boolean
	): void {
		const now = performance.now();
		this.calls = this.calls.filter(({ until }) => until > now);
		if (!this.calls.length) return;
		const width = Math.min(RADIO_WIDTH, room);
		ctx.save();
		ctx.font = `17px ${palette.letters}`;
		ctx.textAlign = 'left';
		const blocks = this.calls.map((call) => {
			const indent = call.portrait ? PORTRAIT + 10 : 0;
			const lines = wrap(ctx, call.text, width - PAD * 2 - indent);
			const height = Math.max((lines.length + 1) * ROW, call.portrait ? PORTRAIT : 0);
			return { ...call, indent, lines, height, alpha: shows(call.until, now, RADIO.fade, calm) };
		});
		const gap = 6;
		const height = blocks.reduce((sum, block) => sum + block.height + gap, 14);
		let y = bottom - height;
		ctx.globalAlpha = Math.max(...blocks.map(({ alpha }) => alpha));
		drawBox(ctx, { x, y, width }, height, palette);
		y += 10;
		for (const block of blocks) {
			const { name, portrait, indent, lines, height, alpha } = block;
			const color = block.hostile ? palette.low : (block.color ?? palette.highlight);
			ctx.globalAlpha = alpha;
			const wire = portrait?.();
			ctx.strokeStyle = color;
			if (wire) drawWire(ctx, wire, x + PAD + PORTRAIT / 2, y + PORTRAIT / 2, PORTRAIT / 2, 0);
			ctx.fillStyle = color;
			ctx.fillText(name, x + PAD + indent, y + 17, width - PAD * 2 - indent);
			ctx.fillStyle = palette.ink;
			lines.forEach((line, row) => ctx.fillText(line, x + PAD + indent, y + 17 + (row + 1) * ROW));
			y += height + gap;
		}
		ctx.restore();
	}
}
