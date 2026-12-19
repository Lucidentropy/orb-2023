import { dev } from '$app/environment';
import { NEW_PILOT, readPilotSave, statsOf } from '$lib/data/orbitalVelocity/pilotSave';
import { isShipClass } from '$lib/data/orbitalVelocity/ships';
import { JUMP_DISTANCE, SYSTEM_RADIUS } from '$lib/data/orbitalVelocity/space';
import { findSystem } from '$lib/data/orbitalVelocity/systems';
import { getGameSave, writeGameSave } from '$lib/server/games/saves';
import type { GameDefinition, GamePlayer } from '$lib/types/games';
import type {
	OrbitalVelocityServerMessage,
	PilotSave,
	ShipState,
	StarSystem
} from '$lib/types/orbitalVelocity';

const SLUG = 'orbital-velocity';
/** The least time between two saves of the same pilot. */
const SAVE_MS = 1000;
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

/** What a player has on their account. Their updates are ignored until it's been read. */
interface Account {
	/** Null until it's been read. */
	save: PilotSave | null;
	/** False for guests, and where reading failed, so that nothing gets overwritten. */
	keeps: boolean;
	changed: boolean;
	savedAt: number;
}

function finite(value: unknown): number | null {
	return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** Reads a ship update, clamped to the system and its ship's top speed so a bad client can't teleport or outrun everyone. */
function readShip(
	data: Record<string, unknown>,
	system: StarSystem | null,
	previous: ShipState | undefined,
	save: PilotSave
): ShipState | null {
	if (data.type !== 'ship' || !isShipClass(data.shipClass)) return null;
	let [x, y, vx, vy, angle] = [data.x, data.y, data.vx, data.vy, data.angle].map(finite);
	if (x === null || y === null || vx === null || vy === null || angle === null) return null;

	const distance = Math.hypot(x, y);
	const jumping =
		data.jumping === true && (previous?.jumping || distance >= JUMP_DISTANCE - JUMP_SLACK);
	const edge = jumping ? SYSTEM_RADIUS * 2 : SYSTEM_RADIUS;
	if (distance > edge) [x, y] = [(x / distance) * edge, (y / distance) * edge];
	const own =
		data.shipClass === save.ship.shipClass ? save.ship : { shipClass: data.shipClass, stats: {} };
	const maxSpeed = jumping ? JUMP_SPEED : statsOf(own).maxSpeed;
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
	slug: SLUG,
	maxPlayers: 32,
	shared: true,
	allowGuests: true,
	tickMs: 50,
	createRoom(room) {
		const pilots = new Map<string, Pilot>();
		const accounts = new Map<string, Account>();
		/** Saves on their way to the database. */
		const writing = new Map<string, Promise<void>>();
		const changed = new Set<StarSystem>();

		const inSystem = (system: StarSystem) =>
			[...pilots].filter(([, pilot]) => pilot.system === system);

		const snapshot = (system: StarSystem): OrbitalVelocityServerMessage => ({
			type: 'ships',
			system: system.id,
			now: Date.now(),
			ships: inSystem(system).map(([id, { ship, at }]) => ({ id, ...ship, at }))
		});

		async function open(player: GamePlayer, account: Account): Promise<void> {
			let save = NEW_PILOT;
			try {
				if (!player.guest) {
					while (writing.has(player.id)) await writing.get(player.id);
					save = readPilotSave(await getGameSave(player.id, SLUG));
					account.keeps = true;
				}
			} catch (err) {
				console.error('[orbital-velocity] loading a pilot failed:', err);
			}
			account.save = save;
		}

		function store(id: string, account: Account): void {
			if (!account.changed || !account.save || writing.has(id)) return;
			account.changed = false;
			account.savedAt = Date.now();
			const write = writeGameSave(id, SLUG, account.save)
				.catch((err) => console.error('[orbital-velocity] saving a pilot failed:', err))
				.finally(() => writing.delete(id));
			writing.set(id, write);
		}

		/** Notes what's worth saving. In hyperspace that's still the system they left. */
		function remember(account: Account, { system, ship }: Pilot): void {
			const { save } = account;
			if (!account.keeps || !save || !system) return;
			const { shipClass, landed } = ship;
			const swapped = shipClass !== save.ship.shipClass;
			if (!swapped && save.system === system.id && save.landed === landed) return;
			const own = swapped ? { shipClass, stats: {} } : save.ship;
			account.save = { system: system.id, landed, ship: own };
			account.changed = true;
		}

		return {
			join(player) {
				const account = { save: null, keeps: false, changed: false, savedAt: 0 };
				accounts.set(player.id, account);
				void open(player, account);
			},
			connection(player) {
				const system = pilots.get(player.id)?.system;
				if (player.connected && system) room.send(player.id, snapshot(system));
			},
			leave(player) {
				const system = pilots.get(player.id)?.system;
				if (system) changed.add(system);
				pilots.delete(player.id);
				const account = accounts.get(player.id);
				accounts.delete(player.id);
				if (!account) return;
				const last = writing.get(player.id);
				if (last) void last.then(() => store(player.id, account));
				else store(player.id, account);
			},
			message(player, data) {
				const account = accounts.get(player.id);
				if (!account?.save || !data || typeof data !== 'object') return;
				const update = { ...(data as Record<string, unknown>) };
				const system = findSystem(update.system);
				if (!system && update.system !== null) return;
				const previous = pilots.get(player.id);
				if (previous && !canMove(previous, system)) return;
				if (previous && !canSwap(previous)) update.shipClass = previous.ship.shipClass;
				if (!previous && account.keeps && !dev) update.shipClass = account.save.ship.shipClass;
				const ship = readShip(update, system, previous?.ship, account.save);
				if (!ship) return;

				if (previous?.system) changed.add(previous.system);
				if (system) changed.add(system);
				const from = system ?? previous?.from ?? null;
				const pilot: Pilot = { ship, at: Date.now(), system, from };
				pilots.set(player.id, pilot);
				remember(account, pilot);
			},
			tick() {
				for (const system of changed)
					room.sendAll(
						inSystem(system).map(([id]) => id),
						snapshot(system)
					);
				changed.clear();
				for (const [id, account] of accounts)
					if (Date.now() - account.savedAt > SAVE_MS) store(id, account);
			}
		};
	}
};
