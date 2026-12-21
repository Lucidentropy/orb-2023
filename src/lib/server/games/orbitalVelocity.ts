import { approach } from '$lib/orbitalVelocity/flight';
import { moveObjects } from '$lib/data/orbitalVelocity/orbits';
import {
	AFTERBURNER,
	effectsOf,
	jumpDistanceOf,
	readFit,
	fuelCapacityOf
} from '$lib/data/orbitalVelocity/outfits';
import { NEW_PILOT, newShip, readPilotSave, statsOf } from '$lib/data/orbitalVelocity/pilotSave';
import { isShipClass, SHIPS } from '$lib/data/orbitalVelocity/ships';
import { SYSTEM_RADIUS } from '$lib/data/orbitalVelocity/space';
import { findSystem } from '$lib/data/orbitalVelocity/systems';
import { Traffic } from '$lib/server/games/orbitalVelocityTraffic';
import { getGameSave, writeGameSave } from '$lib/server/games/saves';
import { markOvPlayer } from '$lib/server/auth/users';
import type { GameDefinition, GamePlayer } from '$lib/types/games';
import type {
	Gateway,
	OrbitalVelocityServerMessage,
	PilotSave,
	SavedShip,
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
/** The longest step that traffic moves at once, in seconds, in case the server was held up. */
const MOST_STEP = 0.25;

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
	/** Has the testing bypasses: ships and jumps from anywhere, and special ships. */
	tests: boolean;
}

function finite(value: unknown): number | null {
	return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** The gateways that a ship is close enough to fly into. */
const gatesBy = (system: StarSystem, ship: ShipState): Gateway[] =>
	system.objects.flatMap((object) =>
		object.gateway && approach(object, ship) !== 'far' ? [object.gateway] : []
	);

/** Reads a ship update, clamped to the system and its ship's top speed so a bad client can't teleport or outrun everyone. */
function readShip(
	data: Record<string, unknown>,
	system: StarSystem | null,
	previous: ShipState | undefined,
	own: SavedShip
): ShipState | null {
	if (data.type !== 'ship') return null;
	let [x, y, vx, vy, angle] = [data.x, data.y, data.vx, data.vy, data.angle].map(finite);
	if (x === null || y === null || vx === null || vy === null || angle === null) return null;

	const distance = Math.hypot(x, y);
	const jumping =
		data.jumping === true &&
		(previous?.jumping ||
			distance >= jumpDistanceOf(own) - JUMP_SLACK ||
			(!!system && !!previous && gatesBy(system, previous).length > 0));
	const edge = jumping ? SYSTEM_RADIUS * 2 : SYSTEM_RADIUS;
	if (distance > edge) [x, y] = [(x / distance) * edge, (y / distance) * edge];
	const { afterburner, retroThrusters } = effectsOf(own);
	const top = statsOf(own).maxSpeed * (afterburner ? AFTERBURNER.speed : 1);
	const maxSpeed = jumping ? JUMP_SPEED : top;
	const speed = Math.hypot(vx, vy);
	if (speed > maxSpeed) [vx, vy] = [(vx / speed) * maxSpeed, (vy / speed) * maxSpeed];
	angle = ((angle % TAU) + TAU) % TAU;
	const port = system?.objects.find((object) => object.landable && object.id === data.landed);
	if (port) [vx, vy] = [0, 0];
	return {
		shipClass: own.shipClass,
		x,
		y,
		vx,
		vy,
		angle,
		thrust: data.thrust === true && !port,
		boost: data.boost === true && afterburner && !port,
		retro: data.retro === true && retroThrusters && !port,
		landed: port?.id ?? null,
		jumping
	};
}

/** Ships can only be changed while landed at a shipyard, except by testers. */
function canSwap({ ship, system }: Pilot, tests: boolean): boolean {
	if (tests) return true;
	return !!system?.objects.some((object) => object.shipyard && object.id === ship.landed);
}

/** Like `canSwap`, for what a ship is fitted with, which needs an outfitter. */
function canRefit({ ship, system }: Pilot, tests: boolean): boolean {
	if (tests) return true;
	return !!system?.objects.some((object) => object.outfitter && object.id === ship.landed);
}

/** Whether a pilot can be in a system, or in hyperspace, given where they were. Testers can jump anywhere. */
function canMove({ ship, system, from }: Pilot, to: StarSystem | null, tests: boolean): boolean {
	if (to === system) return true;
	if (!ship.jumping) return false;
	if (tests) return true;
	const gates = from?.objects.some(({ gateway }) => gateway?.system === to?.id);
	return !to || !from || to === from || gates || from.links.includes(to.id);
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
		/** Only for systems with someone in them. */
		const traffic = new Map<StarSystem, Traffic>();
		/** Where traders have moved since it was last sent. */
		const moved = new Set<StarSystem>();
		let steppedAt = Date.now();
		let ticks = 0;

		const inSystem = (system: StarSystem) =>
			[...pilots].filter(([, pilot]) => pilot.system === system);

		const snapshot = (system: StarSystem): OrbitalVelocityServerMessage => ({
			type: 'ships',
			system: system.id,
			now: Date.now(),
			ships: [
				...inSystem(system).map(([id, { ship, at }]) => ({ id, ...ship, at })),
				...(traffic.get(system)?.traders ?? []).map(
					({ id, name, faction, pilot, plain, ship, at }) => ({
						id,
						name,
						faction,
						pilot,
						plain,
						...ship,
						at
					})
				)
			]
		});

		/** Flies the traders in every system that has a player in it. Their moves go out every other tick. */
		function moveTraffic(): void {
			const now = Date.now();
			const dt = Math.min(MOST_STEP, (now - steppedAt) / 1000);
			steppedAt = now;
			ticks++;
			const visited = new Set([...pilots.values()].map(({ system }) => system));
			for (const system of traffic.keys()) if (!visited.has(system)) traffic.delete(system);
			for (const system of visited) {
				if (!system?.traffic) continue;
				moveObjects(system.objects, now);
				const ships = traffic.get(system) ?? new Traffic(system, now);
				traffic.set(system, ships);
				if (ships.step(now, dt)) moved.add(system);
			}
			if (ticks % 2) return;
			for (const system of moved) changed.add(system);
			moved.clear();
		}

		async function open(player: GamePlayer, account: Account): Promise<void> {
			let save = NEW_PILOT;
			try {
				if (!player.guest) {
					while (writing.has(player.id)) await writing.get(player.id);
					const saved = await getGameSave(player.id, SLUG);
					save = readPilotSave(saved);
					account.keeps = true;
					if (saved === null) await startPilot(player.id, save);
				}
			} catch (err) {
				console.error('[orbital-velocity] loading a pilot failed:', err);
			}
			account.save = save;
		}

		/** A new pilot's first save, which also marks their account as having played. */
		async function startPilot(id: string, save: PilotSave): Promise<void> {
			await writeGameSave(id, SLUG, save);
			await markOvPlayer(id);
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
		function remember(account: Account, { system, ship }: Pilot, own: SavedShip): void {
			const { save } = account;
			if (!save) return;
			const { landed } = ship;
			const at = system?.id ?? save.system;
			if (own === save.ship && save.system === at && save.landed === landed) return;
			account.save = { system: at, landed, ship: own };
			account.changed = account.keeps;
		}

		/** The ship a player is flying, after any swap or refit that's allowed where they are. */
		function shipOf(
			account: Account,
			previous: Pilot | undefined,
			update: Record<string, unknown>
		): SavedShip {
			const saved = account.save!.ship;
			const { shipClass } = update;
			const swaps = previous ? canSwap(previous, account.tests) : account.tests || !account.keeps;
			const own =
				swaps &&
				isShipClass(shipClass) &&
				shipClass !== saved.shipClass &&
				(account.tests || !SHIPS[shipClass].special)
					? newShip(shipClass)
					: saved;
			const fit =
				previous && update.fit && canRefit(previous, account.tests) ? readFit(own.shipClass, update.fit) : null;
			const same = fit && JSON.stringify(fit) === JSON.stringify(readFit(own.shipClass, own));
			const fitted = fit && !same ? { ...own, ...fit } : own;
			const { fuel } = update;
			if (typeof fuel !== 'number' || !Number.isFinite(fuel)) return fitted;
			const kept = Math.round(Math.max(0, Math.min(fuelCapacityOf(fitted), fuel)));
			return kept === fitted.fuel ? fitted : { ...fitted, fuel: kept };
		}

		return {
			join(player) {
				const account = {
					save: null,
					keeps: false,
					changed: false,
					savedAt: 0,
					tests: player.rights.includes('test')
				};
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
				const update = data as Record<string, unknown>;
				const system = findSystem(update.system);
				if (!system && update.system !== null) return;
				const previous = pilots.get(player.id);
				if (previous && !canMove(previous, system, account.tests)) return;
				const own = shipOf(account, previous, update);
				const ship = readShip(update, system, previous?.ship, own);
				if (!ship) return;

				if (previous?.system) changed.add(previous.system);
				if (system) changed.add(system);
				const from = system ?? previous?.from ?? null;
				const pilot: Pilot = { ship, at: Date.now(), system, from };
				pilots.set(player.id, pilot);
				remember(account, pilot, own);
			},
			tick() {
				moveTraffic();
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
