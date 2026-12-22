import { approach } from '$lib/orbitalVelocity/flight';
import { AMMO, isAmmo, keptRounds, rearmOf, spendRounds } from '$lib/data/orbitalVelocity/ammo';
import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { counted, isCombatRecord, recordOf, standingAfter } from '$lib/data/orbitalVelocity/record';
import { formatCredits, GOODS, isGood } from '$lib/data/orbitalVelocity/goods';
import {
	boardAt,
	boardTime,
	cantTake,
	cargoSpaceOf,
	heldTons
} from '$lib/data/orbitalVelocity/missions';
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
import { Markets } from '$lib/server/games/ovMarkets';
import { getGameSave, writeGameSave } from '$lib/server/games/saves';
import { markOvPlayer } from '$lib/server/auth/users';
import type { GameDefinition, GamePlayer } from '$lib/types/games';
import type {
	Gateway,
	Mission,
	OrbitalVelocityServerMessage,
	PilotSave,
	SavedShip,
	ShipState,
	StarSystem,
	SystemObject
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
/** How often prices that trades have moved are written to the database. */
const MARKET_SAVE_MS = 5000;
/** The most tons one trade can move. */
const MOST_TONS = 10_000;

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
	/** Missions they've taken this visit, kept off the boards they see so each is only done once. */
	taken: Set<string>;
	/** When each kind of fight report was last taken, so a browser can't pile them up. */
	reported: Map<string, number>;
	/** When their time flown was last counted. */
	playedAt: number;
}

/** The least time between two fight reports of a kind, in ms. */
const REPORT_GAP = { rock: 150, other: 400 };
const MINUTE = 60_000;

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

/** The port a pilot is landed at, if they're landed. */
const portOf = ({ ship, system }: Pilot): SystemObject | null =>
	system?.objects.find((object) => object.landable && object.id === ship.landed) ?? null;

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
		const markets = new Markets();
		let marketSavedAt = Date.now();
		let board = boardTime(Date.now());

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

		const holdings = ({
			credits,
			cargo,
			missions,
			standing,
			record
		}: PilotSave): OrbitalVelocityServerMessage => ({
			type: 'pilot',
			now: Date.now(),
			credits,
			cargo,
			missions,
			standing,
			record
		});

		/** The market and the missions on offer where a pilot is landed. */
		function sendPort(id: string, account: Account, pilot: Pilot): void {
			const port = portOf(pilot);
			if (!port || !pilot.system || !account.save) return;
			const offers = boardAt(pilot.system, port, Date.now()).filter(
				(offer) => !account.taken.has(offer.id)
			);
			room.send(id, { type: 'port', port: port.id, prices: markets.pricesAt(port), offers });
		}

		/** Tells everyone landed at a port what it's selling for now. */
		function sendPrices(port: SystemObject): void {
			for (const [id, pilot] of pilots) {
				const account = accounts.get(id);
				if (account && pilot.ship.landed === port.id) sendPort(id, account, pilot);
			}
		}

		function keep(id: string, account: Account, save: PilotSave): void {
			account.save = save;
			account.changed = account.keeps;
			room.send(id, holdings(save));
		}

		const refuse = (id: string, text: string) => room.send(id, { type: 'refused', text });

		/** Pays for the missions that end here, and drops those that ran out of time. */
		function arrive(id: string, account: Account, pilot: Pilot): void {
			const save = account.save!;
			const now = Date.now();
			const done: Mission[] = [];
			const late: Mission[] = [];
			const missions = save.missions.filter((mission) => {
				const over = mission.deadline !== null && now > mission.deadline;
				const here =
					mission.to.system === pilot.system?.id && mission.to.port === pilot.ship.landed;
				if (over) late.push(mission);
				else if (here) done.push(mission);
				return !over && !here;
			});
			const pay = done.reduce((sum, { pay }) => sum + pay, 0);
			const record = counted(save.record, {
				landings: 1,
				missionsDone: done.length,
				missionsFailed: late.length,
				missionPay: pay
			});
			keep(id, account, { ...save, credits: save.credits + pay, missions, record });
			if (done.length || late.length) room.send(id, { type: 'delivered', done, late });
			sendPort(id, account, pilot);
		}

		function trade(id: string, account: Account, good: unknown, tons: unknown): void {
			const pilot = pilots.get(id);
			const port = pilot && portOf(pilot);
			const save = account.save!;
			if (!pilot || !port) return refuse(id, 'You need to be landed to trade');
			if (!isGood(good) || typeof tons !== 'number' || !Number.isInteger(tons) || !tons) return;
			if (Math.abs(tons) > MOST_TONS) return;
			if (!markets.loaded) return refuse(id, 'The market is still opening. Try again in a moment');
			const quote = markets.quote(port, good, tons);
			if (!quote) return refuse(id, `Nobody here deals in ${GOODS[good].name.toLowerCase()}`);
			const held = save.cargo[good] ?? 0;
			if (tons > 0) {
				const free = cargoSpaceOf(save) - heldTons(save);
				if (tons > free) return refuse(id, `Needs ${tons - Math.max(0, free)} t more space`);
				if (quote.credits > save.credits)
					return refuse(
						id,
						`Costs ${formatCredits(quote.credits)}, and you have ${formatCredits(save.credits)}`
					);
			} else if (-tons > held) return refuse(id, `You only have ${held} t to sell`);
			const credits = markets.trade(port, good, tons)!;
			const cargo = { ...save.cargo, [good]: held + tons };
			if (!cargo[good]) delete cargo[good];
			const record = counted(
				save.record,
				tons > 0
					? { tonsBought: tons, tradeSpent: credits }
					: { tonsSold: -tons, tradeEarned: credits }
			);
			keep(id, account, {
				...save,
				credits: save.credits + (tons > 0 ? -credits : credits),
				cargo,
				record
			});
			sendPrices(port);
		}

		/** Fills up one kind of ammunition, or every kind, for credits. */
		function rearm(id: string, account: Account, ammo: unknown): void {
			const pilot = pilots.get(id);
			const save = account.save!;
			if (!pilot || !portOf(pilot)) return refuse(id, 'You need to be landed to rearm');
			if (ammo !== undefined && ammo !== null && !isAmmo(ammo)) return;
			const { cost, rounds, ship } = rearmOf(save.ship, ammo);
			if (!rounds) return refuse(id, `${ammo ? AMMO[ammo].name : 'Everything'} is already full`);
			if (cost > save.credits)
				return refuse(
					id,
					`Costs ${formatCredits(cost)}, and you have ${formatCredits(save.credits)}`
				);
			const record = counted(save.record, { roundsBought: rounds, ammoSpent: cost });
			keep(id, account, { ...save, ship, credits: save.credits - cost, record });
			room.send(id, { type: 'rounds', rounds: ship.rounds });
		}

		/**
		 * Counts what a pilot did in a fight and changes their standing for it. Fights only happen in
		 * the pilot's own browser, so this is taken on trust, with a gap between reports of a kind.
		 */
		function report(id: string, account: Account, event: unknown, faction: unknown): void {
			if (!isCombatRecord(event)) return;
			const now = Date.now();
			const gap = event === 'rock' ? REPORT_GAP.rock : REPORT_GAP.other;
			if (now - (account.reported.get(event) ?? 0) < gap) return;
			account.reported.set(event, now);
			const side =
				typeof faction === 'string' && Object.hasOwn(FACTIONS, faction)
					? (faction as keyof typeof FACTIONS)
					: null;
			const save = account.save!;
			keep(id, account, {
				...save,
				record: counted(save.record, recordOf(event, side)),
				standing: standingAfter(save.standing, event, side)
			});
		}

		function takeMission(id: string, account: Account, offerId: unknown): void {
			const pilot = pilots.get(id);
			const port = pilot && portOf(pilot);
			const save = account.save!;
			if (!pilot?.system || !port) return refuse(id, 'Missions are taken in port');
			const now = Date.now();
			const offer = boardAt(pilot.system, port, now).find((offer) => offer.id === offerId);
			if (!offer || account.taken.has(offer.id)) {
				refuse(id, 'That mission has gone');
				return sendPort(id, account, pilot);
			}
			const why = cantTake(save, offer);
			if (why) return refuse(id, why);
			account.taken.add(offer.id);
			const deadline = offer.limit === null ? null : now + offer.limit;
			keep(id, account, { ...save, missions: [...save.missions, { ...offer, deadline }] });
			sendPort(id, account, pilot);
		}

		function abandon(id: string, account: Account, missionId: unknown): void {
			const save = account.save!;
			const missions = save.missions.filter((mission) => mission.id !== missionId);
			if (missions.length !== save.missions.length) keep(id, account, { ...save, missions });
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
			if (accounts.get(player.id) === account) room.send(player.id, holdings(save));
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
			account.save = { ...save, system: at, landed, ship: own };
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
				previous && update.fit && canRefit(previous, account.tests)
					? readFit(own.shipClass, update.fit)
					: null;
			const same = fit && JSON.stringify(fit) === JSON.stringify(readFit(own.shipClass, own));
			const refitted = fit && !same ? { ...own, ...fit } : own;
			const kept = refitted === own ? own : { ...refitted, rounds: keptRounds(own, refitted) };
			if (!kept.rounds) delete kept.rounds;
			const fitted = spendRounds(kept, update.spent);
			const { fuel } = update;
			if (typeof fuel !== 'number' || !Number.isFinite(fuel)) return fitted;
			const left = Math.round(Math.max(0, Math.min(fuelCapacityOf(fitted), fuel)));
			return left === fitted.fuel ? fitted : { ...fitted, fuel: left };
		}

		return {
			join(player) {
				const account = {
					save: null,
					keeps: false,
					changed: false,
					savedAt: 0,
					tests: player.rights.includes('test'),
					taken: new Set<string>(),
					reported: new Map<string, number>(),
					playedAt: Date.now()
				};
				accounts.set(player.id, account);
				void open(player, account);
			},
			connection(player) {
				const pilot = pilots.get(player.id);
				const account = accounts.get(player.id);
				if (!player.connected) return;
				if (pilot?.system) room.send(player.id, snapshot(pilot.system));
				if (account?.save) room.send(player.id, holdings(account.save));
				if (account && pilot) sendPort(player.id, account, pilot);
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
				if (update.type === 'trade') return trade(player.id, account, update.good, update.tons);
				if (update.type === 'rearm') return rearm(player.id, account, update.ammo);
				if (update.type === 'record')
					return report(player.id, account, update.event, update.faction);
				if (update.type === 'mission') {
					if ('accept' in update) return takeMission(player.id, account, update.accept);
					return abandon(player.id, account, update.abandon);
				}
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
				if (system && previous && !previous.system && previous.from && previous.from !== system)
					keep(player.id, account, {
						...account.save,
						record: counted(account.save.record, { jumps: 1 })
					});
				if (ship.landed && (ship.landed !== previous?.ship.landed || system !== previous.system))
					arrive(player.id, account, pilot);
			},
			tick() {
				moveTraffic();
				for (const system of changed)
					room.sendAll(
						inSystem(system).map(([id]) => id),
						snapshot(system)
					);
				changed.clear();
				for (const [id, account] of accounts) {
					const played = Date.now() - account.playedAt;
					if (account.save && played >= MINUTE && pilots.has(id)) {
						account.playedAt += MINUTE;
						account.save = {
							...account.save,
							record: counted(account.save.record, { minutesPlayed: 1 })
						};
						account.changed = account.keeps;
					}
					if (Date.now() - account.savedAt > SAVE_MS) store(id, account);
				}
				const now = Date.now();
				if (now - marketSavedAt > MARKET_SAVE_MS) {
					marketSavedAt = now;
					void markets.save();
				}
				if (boardTime(now) !== board) {
					board = boardTime(now);
					for (const [id, pilot] of pilots) {
						const account = accounts.get(id);
						if (account) sendPort(id, account, pilot);
					}
				}
			}
		};
	}
};
