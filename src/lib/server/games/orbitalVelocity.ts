import { MAX_SHIP_SPEED, SYSTEM_RADIUS } from '$lib/data/orbitalVelocity/homeSystem';
import type { GameDefinition } from '$lib/types/games';
import type { OrbitalVelocityServerMessage, ShipState } from '$lib/types/orbitalVelocity';

const TAU = Math.PI * 2;

function finite(value: unknown): number | null {
	return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** Reads a ship update, clamped to the system and the top speed so a bad client can't teleport or outrun everyone. */
function readShip(data: unknown): ShipState | null {
	if (!data || typeof data !== 'object') return null;
	const d = data as Record<string, unknown>;
	if (d.type !== 'ship') return null;
	let [x, y, vx, vy, angle] = [d.x, d.y, d.vx, d.vy, d.angle].map(finite);
	if (x === null || y === null || vx === null || vy === null || angle === null) return null;

	const distance = Math.hypot(x, y);
	if (distance > SYSTEM_RADIUS)
		[x, y] = [(x / distance) * SYSTEM_RADIUS, (y / distance) * SYSTEM_RADIUS];
	const speed = Math.hypot(vx, vy);
	if (speed > MAX_SHIP_SPEED)
		[vx, vy] = [(vx / speed) * MAX_SHIP_SPEED, (vy / speed) * MAX_SHIP_SPEED];
	angle = ((angle % TAU) + TAU) % TAU;
	return { x, y, vx, vy, angle, thrust: d.thrust === true };
}

/** The home system: everyone flies in one shared room and sees each other's ships. */
export const orbitalVelocity: GameDefinition<OrbitalVelocityServerMessage> = {
	slug: 'orbital-velocity',
	maxPlayers: 32,
	shared: true,
	allowGuests: true,
	tickMs: 50,
	createRoom(room) {
		const ships = new Map<string, ShipState & { at: number }>();
		let changed = false;

		const snapshot = (): OrbitalVelocityServerMessage => ({
			type: 'ships',
			now: Date.now(),
			ships: [...ships].map(([id, ship]) => ({ id, ...ship }))
		});

		return {
			join(player) {
				room.send(player.id, snapshot());
			},
			connection(player) {
				if (player.connected) room.send(player.id, snapshot());
			},
			leave(player) {
				ships.delete(player.id);
			},
			message(player, data) {
				const ship = readShip(data);
				if (!ship) return;
				ships.set(player.id, { ...ship, at: Date.now() });
				changed = true;
			},
			tick() {
				if (!changed) return;
				changed = false;
				room.broadcast(snapshot());
			}
		};
	}
};
