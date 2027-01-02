import type { GridShip } from './commandGrid.svelte';
import type { HudPalette } from './hud';
import { nameColor } from './names';

export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** How much a readout says: everything, its name and bars, or only the name. */
type Level = 'full' | 'short' | 'name';

/** A ship's readout, and where it goes in the view. */
export interface Readout extends Box {
	ship: GridShip;
	level: Level;
	lines: string[];
}

const FONT = 14;
const LINE = 16;
/** How wide and tall the bars for the shield and the hull are, and the gap between them. */
const BARS = { width: 64, height: 4, gap: 2 };
/** Pixels between a ship's marker and its readout, and around every readout. */
const ASIDE = 16;
const ROOM = 3;
/** The most readouts that say everything, how many ships make a crowd, and the most readouts there are. */
const MOST_FULL = 12;
const CROWD = 16;
const MOST = 40;

const overlaps = (one: Box, other: Box) =>
	one.x < other.x + other.width + ROOM &&
	other.x < one.x + one.width + ROOM &&
	one.y < other.y + other.height + ROOM &&
	other.y < one.y + one.height + ROOM;

const distanceText = (pixels: number) => `${Math.round(pixels).toLocaleString('en-US')} away`;

function linesOf({ info, distance }: GridShip, level: Level): string[] {
	if (!info) return [];
	if (level !== 'full') return [info.name];
	return [info.name, `${info.kind} · ${distanceText(distance)}`, info.doing].filter(Boolean);
}

/**
 * Finds room for a readout beside each ship, the ones that matter most first: the target, the one
 * under the mouse, hostile ships and then the rest. What doesn't fit says less, or is left out.
 */
export function placeReadouts(
	ships: GridShip[],
	picked: { target: string | null; under: string | null },
	view: { width: number; height: number },
	onScreen: (ship: GridShip) => [number, number],
	widthOf: (text: string) => number,
	/** What else there is in the view that they keep clear of. */
	covered: Box[] = []
): Readout[] {
	const rank = ({ id, side }: GridShip) =>
		id === picked.target || id === picked.under
			? 0
			: side === 'hostile'
				? 1
				: side === 'friendly'
					? 2
					: 3;
	const seen = ships
		.map((ship) => ({ ship, at: onScreen(ship), rank: rank(ship) }))
		.filter(({ at: [x, y] }) => x > 0 && y > 0 && x < view.width && y < view.height)
		.sort((a, b) => a.rank - b.rank || a.ship.distance - b.ship.distance);
	const taken: Box[] = [
		...covered,
		...seen.map(({ at: [x, y] }) => ({ x: x - 8, y: y - 8, width: 16, height: 16 }))
	];
	const placed: Readout[] = [];
	let full = 0;
	for (const { ship, at, rank } of seen) {
		if (placed.length >= MOST) break;
		if (!ship.info) continue;
		const levels: Level[] =
			rank < 2 && (rank === 0 || full < MOST_FULL)
				? ['full', 'short', 'name']
				: rank < 2 || seen.length < CROWD
					? ['short', 'name']
					: ['name'];
		const readout = levels
			.map((level) => fit(ship, level, at, view, taken, widthOf))
			.find((one) => one !== null);
		if (!readout) continue;
		if (readout.level === 'full') full++;
		placed.push(readout);
		taken.push(readout);
	}
	return placed;
}

function fit(
	ship: GridShip,
	level: Level,
	[x, y]: [number, number],
	view: { width: number; height: number },
	taken: Box[],
	widthOf: (text: string) => number
): Readout | null {
	const lines = linesOf(ship, level);
	const bars = level === 'name' ? 0 : BARS.height * 2 + BARS.gap + 3;
	const width = Math.max(bars ? BARS.width : 0, ...lines.map(widthOf));
	const height = lines.length * LINE + bars;
	const places: [number, number][] = [
		[x + ASIDE, y - height / 2],
		[x - ASIDE - width, y - height / 2],
		[x - width / 2, y - ASIDE - height],
		[x - width / 2, y + ASIDE]
	];
	for (const [left, top] of places) {
		const box = { x: left, y: top, width, height };
		if (left < 0 || top < 0 || left + width > view.width || top + height > view.height) continue;
		if (!taken.some((other) => overlaps(box, other))) return { ...box, ship, level, lines };
	}
	return null;
}

export class GridReadouts {
	private widths = new Map<string, number>();

	draw(
		ctx: CanvasRenderingContext2D,
		ships: GridShip[],
		picked: { target: string | null; under: string | null },
		view: { width: number; height: number },
		onScreen: (ship: GridShip) => [number, number],
		colorOf: (ship: GridShip) => string,
		palette: HudPalette,
		shown: number,
		covered: Box[]
	): void {
		ctx.font = `${FONT}px ${palette.letters}`;
		ctx.textAlign = 'left';
		ctx.globalAlpha = shown;
		if (this.widths.size > 500) this.widths.clear();
		const widthOf = (text: string) => {
			const width = this.widths.get(text) ?? ctx.measureText(text).width;
			this.widths.set(text, width);
			return width;
		};
		for (const { x, y, ship, level, lines } of placeReadouts(
			ships,
			picked,
			view,
			onScreen,
			widthOf,
			covered
		)) {
			const info = ship.info!;
			ctx.lineWidth = 3;
			ctx.strokeStyle = palette.outline;
			for (const [i, line] of lines.entries()) {
				const known = i === 0 && ship.side !== 'hostile' ? nameColor(palette, info.known) : null;
				ctx.fillStyle = i ? palette.ink : (known ?? colorOf(ship));
				ctx.strokeText(line, x, y + (i + 1) * LINE - 4);
				ctx.fillText(line, x, y + (i + 1) * LINE - 4);
			}
			if (level === 'name') continue;
			const top = y + lines.length * LINE + 2;
			for (const [i, share] of [info.shield, info.hull].entries()) {
				const at = top + i * (BARS.height + BARS.gap);
				ctx.fillStyle = palette.well;
				ctx.fillRect(x, at, BARS.width, BARS.height);
				ctx.fillStyle = i ? palette.hull : palette.shield;
				ctx.fillRect(x, at, BARS.width * Math.max(0, Math.min(1, share)), BARS.height);
			}
		}
	}
}
