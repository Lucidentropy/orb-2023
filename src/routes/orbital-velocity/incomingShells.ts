import type { ShipState } from '$lib/types/orbitalVelocity';
import type { HudPalette } from './hud';

/** A shell on its way to a spot, by where it comes down. */
export interface Landing {
	x: number;
	y: number;
	blast: number;
	/** Seconds until it lands, and how many it flies in all. */
	left: number;
	flight: number;
}

/** Shells that come down close together at about the same time, in a circle around all their blasts. */
export interface Incoming {
	x: number;
	y: number;
	radius: number;
	/** Seconds until the first one lands. */
	left: number;
	/** How far along its flight that one is, 0 to 1. */
	share: number;
}

/** The most seconds between two shells of the same circle. */
const TOGETHER = 1;
/** The corners of a circle seen from behind the ship, where it isn't round on screen. */
const CORNERS = 40;

export function incomingFrom(landings: Landing[]): Incoming[] {
	const groups: Landing[][] = [];
	for (const one of landings.toSorted((a, b) => a.left - b.left)) {
		const group = groups.find(
			([first]) =>
				one.left - first.left < TOGETHER &&
				Math.hypot(one.x - first.x, one.y - first.y) < first.blast
		);
		if (group) group.push(one);
		else groups.push([one]);
	}
	return groups.map((group) => {
		const x = group.reduce((sum, one) => sum + one.x, 0) / group.length;
		const y = group.reduce((sum, one) => sum + one.y, 0) / group.length;
		const radius = Math.max(...group.map((one) => one.blast + Math.hypot(one.x - x, one.y - y)));
		const [{ left, flight }] = group;
		return { x, y, radius, left, share: flight ? Math.min(1, 1 - left / flight) : 1 };
	});
}

/** Whether a circle reaches a ship, where it is now or where it's headed when the shells land. */
export function threatens(
	{ x, y, radius, left }: Incoming,
	ship: Pick<ShipState, 'x' | 'y' | 'vx' | 'vy'>,
	length: number
): boolean {
	return [0, left].some(
		(ahead) =>
			Math.hypot(ship.x + ship.vx * ahead - x, ship.y + ship.vy * ahead - y) < radius + length / 2
	);
}

interface View {
	width: number;
	height: number;
	onScreen: (place: { x: number; y: number }) => [number, number];
	scaleAt: (place: { x: number; y: number }) => number;
	/** Whether the view is from behind the ship. */
	tilted: boolean;
	calm: boolean;
	palette: HudPalette;
}

/** A red circle around each place shells come down, which fills up from the middle until they do. With less motion it deepens instead. */
export function drawIncoming(
	ctx: CanvasRenderingContext2D,
	incoming: Incoming[],
	{ width, height, onScreen, scaleAt, tilted, calm, palette }: View
): void {
	if (!incoming.length) return;
	const trace = (at: Incoming, radius: number) => {
		ctx.beginPath();
		if (!tilted) {
			const [x, y] = onScreen(at);
			ctx.arc(x, y, radius * scaleAt(at), 0, Math.PI * 2);
			return;
		}
		for (let i = 0; i < CORNERS; i++) {
			const turn = (i / CORNERS) * Math.PI * 2;
			const corner = { x: at.x + Math.sin(turn) * radius, y: at.y - Math.cos(turn) * radius };
			if (scaleAt(corner)) ctx.lineTo(...onScreen(corner));
		}
		ctx.closePath();
	};
	ctx.save();
	for (const one of incoming) {
		const scale = scaleAt(one);
		const [x, y] = onScreen(one);
		const reach = one.radius * scale + 4;
		if (!scale || x + reach < 0 || x - reach > width || y + reach < 0 || y - reach > height)
			continue;
		trace(one, one.radius);
		ctx.fillStyle = palette.low;
		ctx.globalAlpha = calm ? 0.12 + one.share * 0.25 : 0.14;
		ctx.fill();
		ctx.globalAlpha = 1;
		ctx.strokeStyle = palette.outline;
		ctx.lineWidth = 6;
		ctx.stroke();
		ctx.strokeStyle = palette.low;
		ctx.lineWidth = 3;
		ctx.stroke();
		if (calm) continue;
		trace(one, one.radius * one.share);
		ctx.globalAlpha = 0.3;
		ctx.fill();
	}
	ctx.restore();
}
