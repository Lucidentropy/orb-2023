import type { Box } from './edgeMarkers';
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
/** Room for the button that answers a hail, and the narrowest box that has it beside the text. */
const ANSWER = { width: 136, height: 36, beside: 340 };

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
	from: number;
	until: number;
}

export interface RadioCall {
	/** The ID of the ship that said it. */
	speaker: string;
	name: string;
	text: string;
	/** Their faction's color, where the pilot can tell. */
	color?: string;
	hostile: boolean;
	/** A line drawing of their ship, for when there's no helmet to show. */
	portrait?: () => Float32Array | null;
	helmet?: Head;
}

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

/** What has just happened, newest last, for the box at the top of the view. */
export class EventLog {
	/** Where the box was last drawn, if it was. */
	area: Box | null = null;
	/** The right end and the middle of where the button that answers a hail goes, while there is one. */
	answer: { x: number; y: number } | null = null;
	private hailing: (GameEvent & { speaker: string; helmet?: Head }) | null = null;
	private events: GameEvent[] = [];
	private places: SpokenPlace[] = [];

	speakerAt(x: number, y: number): string | null {
		return speakerAt(this.places, x, y);
	}

	add(text: string, weight: EventWeight = 'normal', speaker?: string): void {
		const from = performance.now();
		const until = from + Math.max(LASTS[weight].ms, readingTime(text));
		// Something said again moves to the end instead of filling the box.
		this.events = this.events.filter((event) => event.text !== text);
		this.events.push({ text, speaker, weight, from, until });
		while (this.events.length > MOST_EVENTS) {
			// Answers to keys go first, so they don't push out news.
			const quick = this.events.findIndex((event) => event.weight === 'quick');
			this.events.splice(Math.max(quick, 0), 1);
		}
	}

	/** Says that a ship is hailing, under everything else, until it's answered or `ms` have gone by. */
	hail(text: string, speaker: string, ms: number, helmet?: Head): void {
		const from = performance.now();
		this.hailing = { text, speaker, helmet, weight: 'normal', from, until: from + ms };
	}

	/** The ship that's waiting for an answer. */
	get caller(): string | null {
		const { hailing } = this;
		return hailing && hailing.until > performance.now() ? hailing.speaker : null;
	}

	endHail(): void {
		this.hailing = null;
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
		this.answer = null;
		if (!this.caller) this.hailing = null;
		const { hailing } = this;
		const width = Math.min(EVENTS_WIDTH, right - left);
		if ((!this.events.length && !hailing) || width < 120) return;
		const x = Math.max(left, Math.min(middle - width / 2, right - width));
		ctx.save();
		ctx.font = `17px ${palette.letters}`;
		ctx.textAlign = 'left';
		const rows = this.events.slice(-most).flatMap(({ text, speaker, weight, until }) => {
			const alpha = shows(until, now, LASTS[weight].fade, calm);
			return wrap(ctx, text, width - PAD * 2).map((line) => ({ line, speaker, weight, alpha }));
		});
		const beside = width >= ANSWER.beside;
		const face = hailing?.helmet?.();
		const indent = hailing?.helmet && face !== null ? PORTRAIT + 10 : 0;
		const asks = hailing
			? wrap(ctx, hailing.text, width - PAD * 2 - indent - (beside ? ANSWER.width : 0))
			: [];
		const said = Math.max(asks.length * ROW, indent && PORTRAIT);
		let asking = 0;
		if (hailing) asking = beside ? Math.max(said, ANSWER.height) : said + ANSWER.height + 6;
		const hailAlpha = hailing ? shows(hailing.until, now, LASTS.normal.fade, calm) : 0;
		ctx.globalAlpha = Math.max(hailAlpha, ...rows.map(({ alpha }) => alpha));
		this.area = { x, y: top, width, height: rows.length * ROW + asking + 20 };
		drawBox(ctx, this.area, this.area.height, palette);
		const colors = { quick: palette.highlight, normal: palette.ink, alert: palette.low };
		rows.forEach(({ line, speaker, weight, alpha }, row) => {
			const y = top + 10 + row * ROW;
			if (speaker) this.places.push({ speaker, x, y, width, height: ROW });
			ctx.globalAlpha = alpha;
			ctx.fillStyle = colors[weight];
			if (weight === 'alert') ctx.fillRect(x + 6, y + 3, 2, ROW - 5);
			ctx.fillText(line, x + PAD, y + 17);
		});
		if (hailing) {
			const y = top + 10 + rows.length * ROW;
			const middleOf = y + (beside ? asking : said) / 2;
			const first = middleOf - (asks.length * ROW) / 2;
			this.places.push({ speaker: hailing.speaker, x, y, width, height: asking });
			ctx.globalAlpha = hailAlpha;
			if (face) ctx.drawImage(face, x + PAD, middleOf - PORTRAIT / 2, PORTRAIT, PORTRAIT);
			ctx.fillStyle = palette.ink;
			asks.forEach((line, row) => ctx.fillText(line, x + PAD + indent, first + row * ROW + 17));
			this.answer = {
				x: Math.round(x + width - 10),
				y: Math.round(beside ? y + asking / 2 : y + asking - ANSWER.height / 2)
			};
		}
		ctx.restore();
	}
}

/** What ships say over the radio, for the box at the bottom center of the view. */
export class Radio {
	/** Where the box was last drawn, if it was. */
	area: Box | null = null;
	private calls: (RadioCall & { until: number })[] = [];
	private places: SpokenPlace[] = [];

	speakerAt(x: number, y: number): string | null {
		return speakerAt(this.places, x, y);
	}

	add(call: RadioCall): void {
		const until = performance.now() + Math.max(RADIO.ms, readingTime(call.text));
		this.calls = [...this.calls.slice(1 - MOST_CALLS), { ...call, until }];
	}

	clear(): void {
		this.calls = [];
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
		if (!this.calls.length) return;
		const width = Math.min(RADIO_WIDTH, right - left);
		const x = Math.max(left, Math.min(middle - width / 2, right - width));
		ctx.save();
		ctx.font = `17px ${palette.letters}`;
		ctx.textAlign = 'left';
		const blocks = this.calls.map((call) => {
			const indent = call.portrait || call.helmet ? PORTRAIT + 10 : 0;
			const lines = wrap(ctx, call.text, width - PAD * 2 - indent);
			const height = Math.max((lines.length + 1) * ROW, indent && PORTRAIT);
			return { ...call, indent, lines, height, alpha: shows(call.until, now, RADIO.fade, calm) };
		});
		const gap = 6;
		const height = blocks.reduce((sum, block) => sum + block.height + gap, 14);
		let y = bottom - height;
		ctx.globalAlpha = Math.max(...blocks.map(({ alpha }) => alpha));
		this.area = { x, y, width, height };
		drawBox(ctx, this.area, height, palette);
		y += 10;
		for (const block of blocks) {
			const { speaker, name, portrait, helmet, indent, lines, height, alpha } = block;
			// With the edges of the box, so a click there doesn't go through to space.
			this.places.push({ speaker, x, y: y - 10, width, height: height + gap + 14 });
			const color = block.hostile ? palette.low : (block.color ?? palette.highlight);
			ctx.globalAlpha = alpha;
			const face = helmet?.();
			if (face) ctx.drawImage(face, x + PAD, y, PORTRAIT, PORTRAIT);
			const wire = helmet && face !== null ? null : portrait?.();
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
