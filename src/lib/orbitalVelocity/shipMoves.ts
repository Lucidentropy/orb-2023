import type { OvMovesMessage, OvShipsMessage, ShipMove } from '$lib/types/orbitalVelocity';

type SeenShip = OvShipsMessage['ships'][number];

const FLAGS = ['thrust', 'boost', 'retro', 'unshielded', 'enginesLit'] as const;
const MOTION = new Set<string>(['x', 'y', 'vx', 'vy', 'angle', 'at', ...FLAGS]);

const tenths = (value: number) => Math.round(value * 10) / 10;

/** Everything about some ships but how they're moving, as text to compare. */
export const rosterOf = (ships: SeenShip[]): string =>
	JSON.stringify(ships, (key, value) => (MOTION.has(key) ? undefined : value));

/** How a ship moves, where `n` is its place in the last full list and `now` the message's own time. */
export function packMove(n: number, ship: SeenShip, now: number): ShipMove {
	const flags = FLAGS.reduce((bits, flag, i) => (ship[flag] ? bits | (1 << i) : bits), 0);
	const angle = Math.round(ship.angle * 1000) / 1000;
	const { x, y, vx, vy, at } = ship;
	return [n, tenths(x), tenths(y), tenths(vx), tenths(vy), angle, flags, now - at];
}

/** The ships that moved, with the rest of what the last full list said about them. */
export function withMoves(ships: SeenShip[], { now, moves }: OvMovesMessage): SeenShip[] {
	return moves.flatMap(([n, x, y, vx, vy, angle, flags, ago]) => {
		const ship = ships[n];
		if (!ship) return [];
		const [thrust, boost, retro, unshielded, enginesLit] = FLAGS.map(
			(_, i) => !!(flags & (1 << i))
		);
		const at = now - ago;
		return [{ ...ship, x, y, vx, vy, angle, thrust, boost, retro, unshielded, enginesLit, at }];
	});
}
