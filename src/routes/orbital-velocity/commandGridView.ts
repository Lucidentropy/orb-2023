import {
	BROADSIDE,
	TOO_CLOSE,
	type Battery,
	type Side,
	type Spot
} from '$lib/orbitalVelocity/fleetCommand';
import type { ShipState } from '$lib/types/orbitalVelocity';
import type { CommandGrid, GridAim, GridShip } from './commandGrid.svelte';
import { GridReadouts, type Box } from './gridReadouts';
import type { HudPalette } from './hud';
import { WATCH_REACH, type Task } from './npcCombat';

/** Pixels in the system between two lines, and how many of those apart the bright ones are. */
const LINES = 500;
const BRIGHT_EVERY = 5;
/** Seconds of flight that the line ahead of a hostile ship shows. */
const AHEAD = 4;
/** The smallest and largest a ship's marker is, in pixels on screen from its middle to its nose. */
const MARKER: [number, number] = [7, 15];
/** Seconds the flash of a shell shows where it came down. */
const FLASH = 0.7;
/** How far the glow around a line reaches, in pixels. */
const GLOW = 10;
/** The longest an arc's picture is drawn, in real pixels. Past that it's stretched. */
const LONGEST_ARC = 1600;

/** An arc drawn ahead of time, pointing up, as blurring it on every frame is slow. */
interface ArcPicture {
	canvas: HTMLCanvasElement;
	key: string;
	/** Pixels from the battery to the end of the arc, half the picture's width, and its height. */
	far: number;
	half: number;
	height: number;
}

interface Frame {
	width: number;
	height: number;
	zoom: number;
	/** How much of the view the instruments leave free, from its top left. */
	room: { width: number; height: number };
	/** How much of the grid shows, 0 to 1, as the view pulls back. */
	shown: number;
	onScreen: (spot: Spot) => [number, number];
	palette: HudPalette;
	ship: ShipState;
	length: number;
	/** What the mouse points at, or null while it isn't over the view. */
	aim: GridAim | null;
	/** The targeted ship, and the one under the mouse. */
	target: string | null;
	under: string | null;
	seconds: number;
	calm: boolean;
}

/** Draws the command grid over the view. */
export class CommandGridView {
	private shells: { to: Spot; left: number }[] = [];
	private flashes: { at: Spot; since: number }[] = [];
	private readouts = new GridReadouts();
	private arcs = new Map<string, ArcPicture>();
	private halos = new Map<string, HTMLCanvasElement>();
	private lastZoom = 0;
	/** Whether the zoom is the same as on the last frame. */
	private still = false;

	draw(
		ctx: CanvasRenderingContext2D,
		grid: CommandGrid,
		shells: { x: number; y: number; to: Spot; left: number }[],
		frame: Frame
	): void {
		const { shown, width, height, palette } = frame;
		const blast = grid.batteries[0]?.blast ?? 0;
		this.watch(shells, frame.seconds);
		if (shown <= 0) return;
		this.still = frame.zoom === this.lastZoom;
		this.lastZoom = frame.zoom;
		ctx.save();
		ctx.lineCap = ctx.lineJoin = 'round';
		ctx.globalAlpha = shown * 0.6;
		ctx.fillStyle = palette.well;
		ctx.fillRect(0, 0, width, height);
		this.lines(ctx, frame);
		if (grid.tool !== 'broadside')
			for (const battery of grid.batteries)
				this.arc(ctx, battery, grid.tool === 'artillery', frame);
		if (grid.tool === 'broadside')
			for (const side of [1, -1] as const) this.cone(ctx, grid, side, frame);
		this.orders(ctx, grid, frame);
		for (const ship of grid.ships) this.marker(ctx, ship, frame);
		this.plots(ctx, grid, blast, frame);
		this.flying(ctx, shells, blast, frame);
		if (shown > 0.5)
			this.readouts.draw(
				ctx,
				grid.ships,
				frame,
				frame.room,
				frame.onScreen,
				(ship) => this.colorOf(ship, palette),
				palette,
				shown,
				this.besideCursor(frame)
			);
		if (frame.aim && shown > 0.9) this.cursor(ctx, frame.aim, frame);
		ctx.restore();
	}

	/** Notes the shells that have come down since the last frame, to flash there. */
	private watch(shells: { to: Spot; left: number }[], seconds: number): void {
		const flying = new Set(shells.map(({ to }) => to));
		for (const { to, left } of this.shells)
			if (!flying.has(to) && left < 0.2) this.flashes.push({ at: to, since: seconds });
		this.shells = shells.map(({ to, left }) => ({ to, left }));
		this.flashes = this.flashes.filter(({ since }) => seconds - since < FLASH);
	}

	/** A soft light of a color around a spot on screen. */
	private halo(
		ctx: CanvasRenderingContext2D,
		color: string,
		x: number,
		y: number,
		size: number
	): void {
		let halo = this.halos.get(color);
		if (!halo) {
			halo = document.createElement('canvas');
			halo.width = halo.height = 64;
			const paint = halo.getContext('2d')!;
			const light = paint.createRadialGradient(32, 32, 0, 32, 32, 32);
			light.addColorStop(0, color);
			light.addColorStop(1, 'transparent');
			paint.globalAlpha = 0.6;
			paint.fillStyle = light;
			paint.fillRect(0, 0, 64, 64);
			this.halos.set(color, halo);
		}
		ctx.drawImage(halo, x - size, y - size, size * 2, size * 2);
	}

	private ring(ctx: CanvasRenderingContext2D, at: Spot, reach: number, { onScreen }: Frame): void {
		const [x, y] = onScreen(at);
		ctx.beginPath();
		ctx.arc(x, y, Math.max(1, reach), 0, Math.PI * 2);
		ctx.stroke();
	}

	private lines(
		ctx: CanvasRenderingContext2D,
		{ width, height, zoom, shown, onScreen, palette }: Frame
	) {
		const [x0, y0] = onScreen({ x: 0, y: 0 });
		const gap = LINES * zoom;
		ctx.fillStyle = palette.grid;
		// Each line is its own rectangle, as one path across the whole view is slow to draw.
		const along = (start: number, end: number, line: (at: number) => void) => {
			for (let i = Math.ceil(-start / gap); start + i * gap < end; i++) {
				ctx.globalAlpha = shown * (i % BRIGHT_EVERY ? 0.16 : 0.42);
				line(start + i * gap - 0.5);
			}
		};
		along(x0, width, (x) => ctx.fillRect(x, 0, 1, height));
		along(y0, height, (y) => ctx.fillRect(0, y, width, 1));
	}

	/** The picture of an arc that reaches `far` pixels, drawn again only once the zoom has settled. */
	private arcPicture(
		{ arc }: Battery,
		color: string,
		full: boolean,
		far: number,
		nearShare: number,
		scale: number
	): ArcPicture {
		const name = `${color} ${full} ${arc}`;
		const key = `${Math.round(far)} ${scale}`;
		const known = this.arcs.get(name);
		if (known && (known.key === key || !this.still)) return known;
		const sharp = Math.min(scale, LONGEST_ARC / far);
		const half = far * Math.sin(Math.min(arc, Math.PI / 2)) + GLOW * 2;
		const height = far + GLOW * 4;
		const canvas = known?.canvas ?? document.createElement('canvas');
		canvas.width = Math.ceil(half * 2 * sharp);
		canvas.height = Math.ceil(height * sharp);
		const paint = canvas.getContext('2d')!;
		paint.scale(sharp, sharp);
		paint.translate(half, far + GLOW * 2);
		const [from, to] = [-arc - Math.PI / 2, arc - Math.PI / 2];
		paint.beginPath();
		paint.arc(0, 0, far, from, to);
		paint.arc(0, 0, far * nearShare, to, from, true);
		paint.closePath();
		paint.fillStyle = paint.strokeStyle = color;
		paint.globalAlpha = full ? 0.15 : 0.05;
		paint.fill();
		paint.globalAlpha = 0.75;
		paint.lineWidth = 1.5;
		paint.lineJoin = 'round';
		paint.shadowColor = color;
		paint.shadowBlur = GLOW * sharp;
		paint.stroke();
		const picture = { canvas, key, far, half, height };
		this.arcs.set(name, picture);
		return picture;
	}

	/** Where a battery can fire, filled from the ship outward as far as it has reloaded. */
	private arc(ctx: CanvasRenderingContext2D, battery: Battery, picked: boolean, frame: Frame) {
		const { middle, arc, reach, ready, loaded } = battery;
		const { palette, zoom, shown } = frame;
		const [x, y] = frame.onScreen(battery);
		// Canvas angles go from the right, and the game's from up.
		const from = middle - arc - Math.PI / 2;
		const to = middle + arc - Math.PI / 2;
		const near = TOO_CLOSE * zoom;
		const far = reach * zoom;
		const color = loaded ? palette.gridArc : palette.disabled;
		const strength = shown * (picked ? 1 : 0.45);
		const full = loaded && ready >= 1;
		const scale = ctx.getTransform().a;
		const picture = this.arcPicture(battery, color, full, far, near / far, scale);
		const size = (far / picture.far) * shown;
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(middle);
		ctx.globalAlpha = strength;
		ctx.drawImage(
			picture.canvas,
			-picture.half * size,
			-(picture.far + GLOW * 2) * size,
			picture.half * 2 * size,
			picture.height * size
		);
		ctx.restore();
		ctx.fillStyle = ctx.strokeStyle = color;
		ctx.lineWidth = 1.5;
		ctx.globalAlpha = strength * 0.6;
		ctx.setLineDash([2, 6]);
		ctx.beginPath();
		const [ax, ay] = [Math.sin(battery.aim), -Math.cos(battery.aim)];
		ctx.moveTo(x + ax * near, y + ay * near);
		ctx.lineTo(x + ax * far * shown, y + ay * far * shown);
		ctx.stroke();
		ctx.setLineDash([]);
		if (!loaded || full) return;
		ctx.beginPath();
		ctx.arc(x, y, near + Math.max(0, far * shown - near) * ready, from, to);
		ctx.arc(x, y, near, to, from, true);
		ctx.globalAlpha = strength * 0.1;
		ctx.fill();
	}

	/** What a broadside off one side covers: as far as any turret there reaches, with a line where most do. */
	private cone(ctx: CanvasRenderingContext2D, grid: CommandGrid, side: Side, frame: Frame): void {
		const { ship, zoom, palette, shown, aim } = frame;
		const { reach, most } = grid.cones[side];
		if (!reach) return;
		const [x, y] = frame.onScreen(ship);
		const middle = ship.angle + (side * Math.PI) / 2 - Math.PI / 2;
		const [from, to] = [middle - BROADSIDE.arc, middle + BROADSIDE.arc];
		const sector = (far: number) => {
			ctx.beginPath();
			ctx.moveTo(x, y);
			ctx.arc(x, y, far * zoom * shown, from, to);
			ctx.closePath();
		};
		const picked = aim?.side === side;
		const { ready, wait } = grid.broadside;
		ctx.strokeStyle = ctx.fillStyle = wait ? palette.disabled : palette.gridArc;
		sector(reach);
		ctx.globalAlpha = shown * (picked ? 0.12 : 0.05);
		ctx.fill();
		ctx.globalAlpha = shown * (picked ? 1 : 0.6);
		ctx.lineWidth = picked ? 2.5 : 1.5;
		ctx.stroke();
		sector(most);
		ctx.globalAlpha = shown * (picked ? 0.2 : 0.1);
		ctx.fill();
		ctx.globalAlpha = shown * (picked ? 1 : 0.6);
		ctx.setLineDash([6, 6]);
		ctx.beginPath();
		ctx.arc(x, y, most * zoom * shown, from, to);
		ctx.stroke();
		ctx.setLineDash([]);
		if (!wait) return;
		ctx.fillStyle = palette.gridArc;
		sector(reach * ready);
		ctx.globalAlpha = shown * 0.1;
		ctx.fill();
	}

	private colorOf({ side }: GridShip, palette: HudPalette): string {
		if (side === 'hostile') return palette.low;
		return side === 'friendly' ? palette.gain : palette.highlight;
	}

	/** Lines to what the drones and escorts were sent to do, and the way the ship is turning to. */
	private orders(ctx: CanvasRenderingContext2D, grid: CommandGrid, frame: Frame): void {
		const { ship, zoom, palette, shown, seconds, calm, length } = frame;
		const placeOf = (task: Task | null) =>
			task && ('x' in task ? task : grid.ships.find(({ id }) => id === task.after));
		ctx.lineWidth = 1.5;
		ctx.strokeStyle = palette.gain;
		for (const task of [grid.tasks.craft, grid.tasks.escorts]) {
			const at = placeOf(task);
			if (!task || !at) continue;
			ctx.globalAlpha = shown * 0.8;
			ctx.setLineDash([8, 6]);
			ctx.lineDashOffset = calm ? 0 : -seconds * 30;
			ctx.beginPath();
			ctx.moveTo(...frame.onScreen(ship));
			ctx.lineTo(...frame.onScreen(at));
			ctx.stroke();
			this.ring(ctx, at, 'x' in task ? WATCH_REACH * zoom : 20, frame);
			ctx.setLineDash([]);
		}
		const ray = (angle: number, from: number, to: number) => {
			const at = (far: number) => ({
				x: ship.x + Math.sin(angle) * far,
				y: ship.y - Math.cos(angle) * far
			});
			ctx.beginPath();
			ctx.moveTo(...frame.onScreen(at(from)));
			ctx.lineTo(...frame.onScreen(at(to)));
			ctx.stroke();
		};
		ctx.strokeStyle = palette.grid;
		ctx.lineWidth = 2;
		ctx.globalAlpha = shown * 0.6;
		ray(ship.angle, length * 0.6, length * 1.1);
		if (grid.facing === null) return;
		ctx.globalAlpha = shown;
		ctx.setLineDash([4, 5]);
		ray(grid.facing, length * 0.6, length * 2.4);
		ctx.setLineDash([]);
	}

	private marker(ctx: CanvasRenderingContext2D, ship: GridShip, frame: Frame): void {
		const { palette, zoom, shown, onScreen } = frame;
		const { side, angle, size } = ship;
		const [x, y] = onScreen(ship);
		const color = this.colorOf(ship, palette);
		if (ship.id === frame.target) {
			ctx.globalAlpha = shown;
			ctx.strokeStyle = color;
			ctx.lineWidth = 2;
			this.ring(ctx, ship, MARKER[1] + 5, frame);
		}
		if (side === 'hostile') {
			const ahead = { x: ship.x + ship.vx * AHEAD, y: ship.y + ship.vy * AHEAD };
			ctx.globalAlpha = shown * 0.85;
			ctx.strokeStyle = color;
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.moveTo(x, y);
			ctx.lineTo(...onScreen(ahead));
			ctx.stroke();
			this.ring(ctx, ahead, 3, frame);
		}
		const long = Math.max(MARKER[0], Math.min(MARKER[1], MARKER[0] + (size * zoom) / 5));
		ctx.globalAlpha = shown * 0.8;
		this.halo(ctx, color, x, y, long + GLOW);
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(angle);
		ctx.globalAlpha = shown * 0.9;
		ctx.fillStyle = color;
		ctx.strokeStyle = palette.outline;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(0, -long);
		ctx.lineTo(long * 0.7, long * 0.8);
		ctx.lineTo(0, long * 0.35);
		ctx.lineTo(-long * 0.7, long * 0.8);
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
		ctx.restore();
	}

	private label(
		ctx: CanvasRenderingContext2D,
		text: string,
		x: number,
		y: number,
		color: string,
		{ palette }: Frame
	): void {
		ctx.font = `16px ${palette.letters}`;
		ctx.lineWidth = 4;
		ctx.strokeStyle = palette.outline;
		ctx.fillStyle = color;
		ctx.strokeText(text, x, y);
		ctx.fillText(text, x, y);
	}

	private plots(
		ctx: CanvasRenderingContext2D,
		{ plotting }: CommandGrid,
		blast: number,
		frame: Frame
	) {
		const { palette, zoom, shown, onScreen } = frame;
		ctx.textAlign = 'center';
		for (const [i, plot] of plotting.plots.entries()) {
			const [x, y] = onScreen(plot);
			const color = plot.battery === null ? palette.disabled : palette.gridArc;
			ctx.globalAlpha = shown;
			ctx.strokeStyle = color;
			ctx.lineWidth = 2;
			this.ring(ctx, plot, Math.max(9, blast * zoom), frame);
			this.label(ctx, `${i + 1}`, x, y - Math.max(9, blast * zoom) - 6, color, frame);
		}
	}

	/** The shells on their way, each with a ring that closes in on where it comes down, and the flashes of those that have. */
	private flying(
		ctx: CanvasRenderingContext2D,
		shells: { x: number; y: number; to: Spot; left: number }[],
		blast: number,
		frame: Frame
	): void {
		const { palette, zoom, shown, seconds, calm } = frame;
		const size = Math.max(9, blast * zoom);
		ctx.strokeStyle = palette.gridArc;
		ctx.fillStyle = palette.ink;
		for (const { x, y, to, left } of shells) {
			const [sx, sy] = frame.onScreen({ x, y });
			ctx.globalAlpha = shown * 0.5;
			ctx.lineWidth = 1.5;
			this.ring(ctx, to, size * (calm ? 1 : 1 + Math.max(0, left) * 0.5), frame);
			ctx.globalAlpha = shown;
			this.halo(ctx, palette.gridArc, sx, sy, GLOW + 2);
			ctx.beginPath();
			ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
			ctx.fill();
		}
		for (const { at, since } of this.flashes) {
			const age = Math.min(1, (seconds - since) / FLASH);
			ctx.globalAlpha = shown * (1 - age);
			ctx.lineWidth = 3;
			this.ring(ctx, at, size * (calm ? 1 : 0.5 + Math.sqrt(age)), frame);
		}
	}

	private sizeOf = (aim: GridAim, zoom: number) => Math.max(aim.foe ? 20 : 9, aim.reach * zoom);

	/** Where the cursor's text goes. */
	private besideCursor({ aim, zoom, onScreen, width }: Frame): Box[] {
		if (!aim) return [];
		const [x, y] = onScreen(aim);
		const far = this.sizeOf(aim, zoom) + 16;
		const long = aim.text.length * 8;
		return [{ x: x > width * 0.6 ? x - far - long : x + far, y: y - 28, width: long, height: 20 }];
	}

	private cursor(ctx: CanvasRenderingContext2D, aim: GridAim, frame: Frame): void {
		const { palette, zoom } = frame;
		const [x, y] = frame.onScreen(aim);
		const color = aim.idle
			? palette.disabled
			: aim.tool === 'artillery' || aim.tool === 'broadside'
				? palette.gridArc
				: aim.foe
					? palette.low
					: palette.gain;
		const size = this.sizeOf(aim, zoom);
		ctx.strokeStyle = color;
		ctx.globalAlpha = 0.25;
		ctx.lineWidth = 7;
		this.ring(ctx, aim, size, frame);
		ctx.globalAlpha = 1;
		ctx.lineWidth = 2;
		this.ring(ctx, aim, size, frame);
		ctx.beginPath();
		for (const [dx, dy] of [
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1]
		]) {
			ctx.moveTo(x + dx * (size + 3), y + dy * (size + 3));
			ctx.lineTo(x + dx * (size + 11), y + dy * (size + 11));
		}
		ctx.stroke();
		const flip = x > frame.width * 0.6;
		ctx.textAlign = flip ? 'right' : 'left';
		this.label(ctx, aim.text, x + (flip ? -1 : 1) * (size + 16), y - 12, color, frame);
	}
}
