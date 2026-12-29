import type { ShipState } from '$lib/types/orbitalVelocity';
import { coast, shortestTurn } from './flight';

/** How a ship is towed: how close and slow the tow has to start, how long the line is and how fast it's reeled in, in pixels and seconds. */
export const TOW = { reach: 120, speed: 100, line: 45, reel: 70, damping: 1.2, turn: 1.6 };

/** The least that's left of a ship's flying, however heavy the ship behind it is. */
const LEAST = { acceleration: 0.35, maxSpeed: 0.6, turnRate: 0.5 };

/** What's left of a ship's flying with another behind it, as shares, from what the two weigh. */
export function burdenOf(own: number, towed: number): typeof LEAST {
	const share = own / Math.max(1, own + towed);
	return {
		acceleration: Math.max(LEAST.acceleration, share),
		maxSpeed: Math.max(LEAST.maxSpeed, share ** 0.4),
		turnRate: Math.max(LEAST.turnRate, Math.sqrt(share))
	};
}

type Place = { x: number; y: number };

/** The end of a ship `length` long, in the system: its bow at 1 and its stern at -1. */
export function endOfShip({ x, y, angle }: ShipState, length: number, end: 1 | -1): Place {
	const off = length * 0.45 * end;
	return { x: x + Math.sin(angle) * off, y: y - Math.cos(angle) * off };
}

/** From the middle of a ship `lead` long to that of the one it tows, `length` long, with the line taut. */
export const towLength = (lead: number, length: number) => TOW.line + (lead + length) * 0.45;

/** Puts a towed ship straight behind the one in front. */
export function trail(ship: ShipState, length: number, leader: ShipState, lead: number): void {
	const back = towLength(lead, length);
	const { x, y, angle, vx, vy } = leader;
	Object.assign(ship, {
		x: x - Math.sin(angle) * back,
		y: y + Math.cos(angle) * back,
		angle,
		vx,
		vy
	});
}

/**
 * Pulls a ship without engines along behind another. `line` is how long the line was, and what comes
 * back is how long it is now, as it's reeled in until the two are close.
 */
export function drag(
	ship: ShipState,
	length: number,
	leader: ShipState,
	lead: number,
	line: number,
	dt: number
): number {
	const reeled = Math.max(towLength(lead, length), line - TOW.reel * dt);
	const ease = Math.min(1, TOW.damping * dt);
	ship.vx += (leader.vx - ship.vx) * ease;
	ship.vy += (leader.vy - ship.vy) * ease;
	ship.x += ship.vx * dt;
	ship.y += ship.vy * dt;
	const [dx, dy] = [ship.x - leader.x, ship.y - leader.y];
	const far = Math.hypot(dx, dy) || 1;
	const [nx, ny] = [dx / far, dy / far];
	const away = (ship.vx - leader.vx) * nx + (ship.vy - leader.vy) * ny;
	const room = (lead + length) * 0.45;
	const taut = far > reeled;
	const close = far < room;
	if ((taut && away > 0) || (close && away < 0)) {
		ship.vx -= away * nx;
		ship.vy -= away * ny;
	}
	const kept = taut ? reeled : close ? Math.min(room, far + TOW.reel * dt) : far;
	ship.x = leader.x + nx * kept;
	ship.y = leader.y + ny * kept;
	if (far > reeled * 0.95)
		ship.angle += shortestTurn(ship.angle, Math.atan2(-nx, ny)) * Math.min(1, TOW.turn * dt);
	return reeled;
}

/** Lets a ship nobody is towing drift. */
export function drift(ship: ShipState, spin: number, dt: number): void {
	coast(ship, dt);
	ship.angle += spin * dt;
}
