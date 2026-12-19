import { dev } from '$app/environment';
import { isShipClass, SHIPS } from '$lib/data/orbitalVelocity/ships';
import { JUMP_DISTANCE, SYSTEM_RADIUS } from '$lib/data/orbitalVelocity/space';
import { findSystem } from '$lib/data/orbitalVelocity/systems';
import type { GameDefinition } from '$lib/types/games';
import type {
	OrbitalVelocityServerMessage,
	ShipState,
	StarSystem
} from '$lib/types/orbitalVelocity';

const TAU = Math.PI * 2;
/** Pixels per second a jumping ship can reach. */
const JUMP_SPEED = 15000;
/** How far inside the jump distance still counts, as a ship drifts on before its message arrives. */
const JUMP_SLACK = 100;

interface Pilot {
	ship: ShipState;
	at: number;
	/** Null in hyperspace. */
	system: StarSystem | null;
	/** The last system they were in, or null if they joined in hyperspace. */
	from: StarSystem | null;
}

function finite(value: unknown): number | null {
	return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** Reads a ship update, clamped to the system and its ship's top speed so a bad client can't teleport or outrun everyone. */
function readShip(
	data: Record<string, unknown>,
	system: StarSystem | null,
	previous: ShipState | undefined
): ShipState | null {
	if (data.type !== 'ship' || !isShipClass(data.shipClass)) return null;
	let [x, y, vx, vy, angle] = [data.x, data.y, data.vx, data.vy, data.angle].map(finite);
	if (x === null || y === null || vx === null || vy === null || angle === null) return null;

	const distance = Math.hypot(x, y);
	const jumping =
		data.jumping === true && (previous?.jumping || distance >= JUMP_DISTANCE - JUMP_SLACK);
	const edge = jumping ? SYSTEM_RADIUS * 2 : SYSTEM_RADIUS;
	if (distance > edge) [x, y] = [(x / distance) * edge, (y / distance) * edge];
	const maxSpeed = jumping ? JUMP_SPEED : SHIPS[data.shipClass].stats.maxSpeed;
	const speed = Math.hypot(vx, vy);
	if (speed > maxSpeed) [vx, vy] = [(vx / speed) * maxSpeed, (vy / speed) * maxSpeed];
	angle = ((angle % TAU) + TAU) % TAU;
	const port = system?.objects.find((object) => object.landable && object.id === data.landed);
	if (port) [vx, vy] = [0, 0];
	return {
		shipClass: data.shipClass,
		x,
		y,
		vx,
		vy,
		angle,
		thrust: data.thrust === true && !port,
		landed: port?.id ?? null,
		jumping
	};
}

/** Ships can only be changed while landed at a shipyard, except from the tuning panel in dev. */
function canSwap({ ship, system }: Pilot): boolean {
	if (dev) return true;
	return !!system?.objects.some((object) => object.shipyard && object.id === ship.landed);
}

/** Whether a pilot can be in a system, or in hyperspace, given where they were. */
function canMove({ ship, system, from }: Pilot, to: StarSystem | null): boolean {
	if (to === system) return true;
	if (!ship.jumping) return false;
	return !to || !from || to === from || from.links.includes(to.id);
}

/** Everyone flies in one shared room, and sees only the ships in their own system. */
export const orbitalVelocity: GameDefinition<OrbitalVelocityServerMessage> = {
	slug: 'orbital-velocity',
	maxPlayers: 32,
	shared: true,
	allowGuests: true,
	tickMs: 50,
	createRoom(room) {
		const pilots = new Map<string, Pilot>();
		const changed = new Set<StarSystem>();

		const inSystem = (system: StarSystem) =>
			[...pilots].filter(([, pilot]) => pilot.system === system);

		const snapshot = (system: StarSystem): OrbitalVelocityServerMessage => ({
			type: 'ships',
			system: system.id,
			now: Date.now(),
			ships: inSystem(system).map(([id, { ship, at }]) => ({ id, ...ship, at }))
		});

		return {
			connection(player) {
				const system = pilots.get(player.id)?.system;
				if (player.connected && system) room.send(player.id, snapshot(system));
			},
			leave(player) {
				const system = pilots.get(player.id)?.system;
				if (system) changed.add(system);
				pilots.delete(player.id);
			},
			message(player, data) {
				if (!data || typeof data !== 'object') return;
				const update = { ...(data as Record<string, unknown>) };
				const system = findSystem(update.system);
				if (!system && update.system !== null) return;
				const previous = pilots.get(player.id);
				if (previous && !canMove(previous, system)) return;
				if (previous && !canSwap(previous)) update.shipClass = previous.ship.shipClass;
				const ship = readShip(update, system, previous?.ship);
				if (!ship) return;

				if (previous?.system) changed.add(previous.system);
				if (system) changed.add(system);
				pilots.set(player.id, {
					ship,
					at: Date.now(),
					system,
					from: system ?? previous?.from ?? null
				});
			},
			tick() {
				for (const system of changed) {
					const message = snapshot(system);
					for (const [id] of inSystem(system)) room.send(id, message);
				}
				changed.clear();
			}
		};
	}
};
