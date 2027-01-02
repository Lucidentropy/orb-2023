import { WebSocket } from 'ws';
import { CARDS, STANDING } from '$lib/data/orbitalVelocity/arcadianCards';
import { motionOf, moveObjects } from '$lib/data/orbitalVelocity/orbits';
import { jumpDistanceOf } from '$lib/data/orbitalVelocity/outfits';
import { newShip } from '$lib/data/orbitalVelocity/pilotSave';
import { sandboxGame } from '$lib/data/orbitalVelocity/sandbox';
import { flownStats, SHIPS } from '$lib/data/orbitalVelocity/ships';
import { landingRoom } from '$lib/data/orbitalVelocity/sizeClasses';
import { BATTLE, problemWith, shuffled, WINDOW } from '$lib/orbitalVelocity/arcadian';
import { Autopilot } from '$lib/orbitalVelocity/autopilot';
import { brake, fly, shortestTurn } from '$lib/orbitalVelocity/flight';
import { Jump } from '$lib/orbitalVelocity/jump';
import { occluderOf } from '$lib/orbitalVelocity/occlusion';
import { withMoves } from '$lib/orbitalVelocity/shipMoves';
import { mintGameToken } from '$lib/server/auth/gameTokens';
import type {
	OrbitalVelocityClientMessage,
	OrbitalVelocityServerMessage,
	OvShipsMessage,
	PortSpot,
	SandboxPlayer,
	ShipState,
	ShipStats,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';
import type { BattleOrder, BattleView } from '$lib/types/ovArcadian';
import type { HubClientMessage, HubServerMessage } from '$lib/types/games';
import { ownAddress } from './ownAddress';

const STEP_MS = 33;
/** The longest step the autopilot flies well with, in seconds. */
const FLIGHT_STEP = 1 / 60;
/** How often a game sends where its ship is, while it's moving and while it isn't, in ms. */
const SEND_MS = 66;
const IDLE_SEND_MS = 1000;
/** The share of a ship's top speed they fly at. */
const CRUISE = 0.6;
const CIRCLE = 320;
const WANDER = 900;
/** How long they stay docked, away in hyperspace, or offline after dropping out, in ms. */
const DOCKED: [number, number] = [5000, 10_000];
const AWAY: [number, number] = [4000, 9000];
const OFFLINE: [number, number] = [2000, 6000];
/** What they call their ships, once they've been to a shipyard. */
const SHIP_NAMES = ['Second Breakfast', 'Mostly Harmless', 'Borrowed Time', 'Left at the Moon'];
/** Before another try, when the server didn't let one in. */
const RETRY_MS = 5000;
const PING_MS = 8000;
/** Seconds a ship takes to close in on where it should be. */
const CLOSE_IN = 1.5;
/** How far from their spot they still jump from, in pixels. */
const JUMP_ROOM = 400;

/** How long they take to answer a challenge and to end a turn, in ms. */
const ANSWER: [number, number] = [1000, 3000];
const THINK: [number, number] = [2000, 6000];
/** How often those who play each other ask for a game, in ms. */
const DEAL_MS = 6000;

/** Gives each gunner something that fits, without much of a plan. */
function ordersFor(view: BattleView): BattleOrder[] {
	const orders: BattleOrder[] = [];
	const rounds = Array.from({ length: BATTLE.rounds }, (_, at) => at);
	for (let row = 0; row < BATTLE.rows; row++) {
		const choices = [
			...shuffled([...view.hand.keys()], Math.random),
			...shuffled<BattleOrder['card']>([...STANDING, 'brace'], Math.random)
		];
		const order = choices
			.flatMap((card) => {
				const id = typeof card === 'number' ? view.hand[card] : card;
				const reach = CARDS[id]?.reach;
				return shuffled(rounds, Math.random).map((round): BattleOrder => ({
					row,
					round,
					card,
					...(reach ? { lands: round + reach[0] } : {})
				}));
			})
			.find((one) => (one.lands ?? 0) < WINDOW && !problemWith(view, orders, one));
		if (order) orders.push(order);
	}
	return orders;
}

const between = ([min, max]: [number, number]) => min + Math.random() * (max - min);

interface Spot {
	x: number;
	y: number;
	vx?: number;
	vy?: number;
}

type Plan =
	| { kind: 'fly'; pilot: Autopilot; then: 'dock' | 'next' }
	| { kind: 'docked'; port: SystemObject; until: number }
	| { kind: 'jump'; jump: Jump }
	| { kind: 'away'; jump: Jump; until: number };

/** What those who hang around in a bar are up to, one after the other. */
const BAR_SPOTS: PortSpot[] = ['talk', 'bartender', 'dice', 'cards', 'room'];

/** Someone who plays the way a real visitor's browser does: over a connection, a message at a time. */
class SimulatedPlayer {
	private ws: WebSocket | null = null;
	private online = false;
	private connectAt = 0;
	private dropAt = Infinity;
	private ship: ShipState;
	private plan: Plan | null = null;
	/** Messages held back by a slow connection, with when each gets through. */
	private queue: { at: number; text: string }[] = [];
	private sentAt = 0;
	private sent = '';
	private pingAt = 0;
	/** The person being followed, as the server last said. */
	private leader: { ship: ShipState; at: number } | null = null;
	private roster: OvShipsMessage | null = null;
	/** What they'll do in the bar, once they've thought about it. */
	private chores: { at: number; message: OrbitalVelocityClientMessage }[] = [];
	private playing = false;
	private dealAt = 0;

	constructor(
		public who: SandboxPlayer,
		private index: number,
		private system: StarSystem,
		private isPerson: (id: string) => boolean,
		private game: string,
		/** Everyone there is to play cards with, for someone who plays the other simulated players. */
		private rivals: () => string[]
	) {
		this.ship = {
			shipClass: who.ship,
			x: who.x,
			y: who.y,
			vx: 0,
			vy: 0,
			angle: Math.random() * Math.PI * 2,
			thrust: false,
			boost: false,
			retro: false,
			landed: null,
			jumping: false
		};
	}

	/** Takes on a change to what they're doing, their ship or their connection. */
	change(who: SandboxPlayer): void {
		const before = this.who;
		this.who = who;
		this.ship.shipClass = who.ship;
		if (who.drops !== before.drops) this.planDrop(Date.now());
		// A ship on its way through hyperspace comes out first.
		if (who.doing === before.doing || this.plan?.kind === 'jump' || this.plan?.kind === 'away')
			return;
		this.ship.landed = null;
		this.plan = null;
	}

	step(now: number, dt: number): void {
		if (!this.ws) {
			if (now >= this.connectAt) this.connect();
			return;
		}
		if (!this.online) return;
		if (now >= this.dropAt) return this.drop(now);
		for (let left = dt; left > 0; left -= FLIGHT_STEP)
			this.advance(now, Math.min(left, FLIGHT_STEP));
		this.report(now);
		this.deal(now);
		const due = this.chores.filter(({ at }) => at <= now);
		this.chores = this.chores.filter(({ at }) => at > now);
		for (const { message } of due) this.send(now, message);
		while (this.queue.length && this.queue[0].at <= now) this.ws?.send(this.queue.shift()!.text);
	}

	leave(): void {
		const { ws } = this;
		this.ws = null;
		this.online = false;
		this.queue = [];
		ws?.close();
	}

	/** Loses the connection the way a crash or a lost signal does, without closing it properly. */
	private drop(now: number): void {
		const { ws } = this;
		this.ws = null;
		this.online = false;
		this.queue = [];
		this.connectAt = now + between(OFFLINE);
		ws?.terminate();
	}

	private planDrop(now: number): void {
		const { drops } = this.who;
		this.dropAt = drops ? now + between([0.5, 1.5]) * drops * 1000 : Infinity;
	}

	private connect(): void {
		const address = ownAddress();
		if (!address) return;
		const ws = new WebSocket(`ws://${address}/ws/games/${this.game}`);
		this.ws = ws;
		const { id, name } = this.who;
		ws.on('open', () => {
			const { token } = mintGameToken({
				sub: id,
				game: this.game,
				name,
				guest: true,
				rights: []
			});
			ws.send(JSON.stringify({ type: 'auth', token } satisfies HubClientMessage));
		});
		ws.on('message', (raw) => {
			if (this.ws === ws) this.hear(JSON.parse(raw.toString()) as HubServerMessage);
		});
		ws.on('error', () => {});
		ws.on('close', () => {
			if (this.ws !== ws) return;
			this.ws = null;
			this.online = false;
			this.connectAt = Date.now() + RETRY_MS;
		});
	}

	private hear(message: HubServerMessage): void {
		if (message.type === 'welcome') {
			const now = Date.now();
			this.online = true;
			this.sent = '';
			this.sentAt = 0;
			this.pingAt = now + Math.random() * PING_MS;
			this.planDrop(now);
			// Whoever was in hyperspace, or is new, starts out in the system.
			if (this.plan?.kind === 'jump' || this.plan?.kind === 'away') this.plan = null;
			this.ship.jumping = false;
		} else if (message.type === 'error') this.ws?.close();
		else if (message.type === 'game') {
			const data = message.data as OrbitalVelocityServerMessage;
			this.play(data);
			if (data.type === 'ships') {
				this.roster = data;
				this.leader = null;
			} else if (data.type !== 'moves' || data.roster !== this.roster?.roster) return;
			const ships = data.type === 'ships' ? data.ships : withMoves(this.roster!.ships, data);
			const person = ships.find(({ id, name }) => name === undefined && this.isPerson(id));
			if (person) this.leader = { ship: person, at: Date.now() };
		}
	}

	private deal(now: number): void {
		if (this.who.doing !== 'duel' || this.playing || !this.ship.landed || now < this.dealAt) return;
		this.dealAt = now + DEAL_MS;
		const [challenge] = shuffled(this.rivals(), Math.random);
		if (challenge) this.send(now, { type: 'cards', challenge, starter: true });
	}

	/** Plays cards with whoever asks. */
	private play(data: OrbitalVelocityServerMessage): void {
		const later = (span: [number, number], message: OrbitalVelocityClientMessage) =>
			this.chores.push({ at: Date.now() + between(span), message });
		if (data.type === 'card-asks') {
			for (const { id, mine } of data.asks)
				if (!mine) later(ANSWER, { type: 'cards', answer: id, yes: true });
		} else if (data.type === 'battle') {
			this.chores = [];
			this.playing = 'view' in data;
			if ('view' in data) later(THINK, { type: 'cards', orders: ordersFor(data.view) });
		}
	}

	private send(now: number, message: OrbitalVelocityClientMessage): void {
		const { lag } = this.who;
		const text = JSON.stringify({ type: 'game', data: message } satisfies HubClientMessage);
		// A late message holds up the ones after it, which then arrive together.
		const at = Math.max(this.queue.at(-1)?.at ?? 0, now + lag * between([0.5, 1.5]));
		this.queue.push({ at: lag ? at : now, text });
	}

	private get inBar(): boolean {
		return ['cards', 'duel', 'bar'].includes(this.who.doing);
	}

	private get barSpot(): PortSpot | null {
		if (!this.inBar) return null;
		return this.who.doing === 'bar' ? BAR_SPOTS[this.index % BAR_SPOTS.length] : 'deck';
	}

	private report(now: number): void {
		const { ship, plan } = this;
		const system = plan?.kind === 'away' ? null : this.system.id;
		const state = [system, ship.landed, ship.jumping, ship.thrust, ship.retro, ship.shipClass];
		const changed = state.join() !== this.sent;
		const moving = !ship.landed && Math.hypot(ship.vx, ship.vy) > 1;
		if (!changed && now - this.sentAt < (moving ? SEND_MS : IDLE_SEND_MS)) return;
		this.sentAt = now;
		this.sent = state.join();
		this.send(now, { type: 'ship', system, ...ship, gratis: true });
		if (changed && plan?.kind === 'docked' && plan.port.shipyard) {
			const name = SHIP_NAMES[this.index % SHIP_NAMES.length];
			this.send(now, { type: 'hangar', rename: 'flown', name });
		}
		if (changed)
			this.send(now, { type: 'spot', spot: ship.landed ? this.barSpot : null });
		if (!this.who.pings || !system || ship.landed || now < this.pingAt) return;
		this.pingAt = now + PING_MS * between([0.8, 1.2]);
		this.send(now, { type: 'ping' });
	}

	private get stats(): ShipStats {
		const ship = SHIPS[this.ship.shipClass];
		const stats = flownStats(ship, ship.stats);
		return { ...stats, maxSpeed: stats.maxSpeed * CRUISE };
	}

	private advance(now: number, dt: number): void {
		const { ship, plan, stats } = this;
		if (plan?.kind === 'away') {
			if (now < plan.until) return;
			plan.jump.step(dt, stats);
			if (plan.jump.phase !== 'tunnel') this.plan = { kind: 'jump', jump: plan.jump };
			return;
		}
		if (plan?.kind === 'jump') {
			plan.jump.step(dt, stats);
			const { jump } = plan;
			if (jump.phase === 'tunnel') this.plan = { kind: 'away', jump, until: now + between(AWAY) };
			else if (jump.phase === 'done') this.plan = null;
			return;
		}
		if (plan?.kind === 'docked') {
			const { port } = plan;
			const theirs = this.leader?.ship.landed;
			const stays = this.inBar && (!theirs || theirs === port.id);
			const until = stays ? Infinity : this.inBar ? 0 : plan.until;
			const gone = !this.system.objects.includes(port);
			if (!gone) Object.assign(ship, { x: port.x, y: port.y, ...motionOf(port) });
			if (now < until && !gone) return;
			ship.landed = null;
			this.plan = this.inBar ? null : this.wander();
			return;
		}
		if (plan?.kind === 'fly') return this.flyOn(plan, now, dt);
		this.next(now, dt);
	}

	/** What they do whenever they're not on their way somewhere. */
	private next(now: number, dt: number): void {
		const { who, ship, leader } = this;
		if (who.doing === 'circle') {
			const pace = Math.min(this.stats.maxSpeed, Math.sqrt(this.stats.acceleration * CIRCLE)) * 0.7;
			const around = Math.atan2(ship.x - who.x, who.y - ship.y) + 0.35;
			const [s, c] = [Math.sin(around), Math.cos(around)];
			const spot = { x: who.x + s * CIRCLE, y: who.y - c * CIRCLE, vx: c * pace, vy: s * pace };
			this.chase(spot, dt);
		} else if (who.doing === 'follow' && leader) {
			const { x, y, vx, vy, angle } = leader.ship;
			const since = (now - leader.at) / 1000;
			const side = this.index % 2 ? 1 : -1;
			const row = Math.floor(this.index / 2) + 1;
			const [right, behind] = [side * row * 110, row * 90];
			const [s, c] = [Math.sin(angle), Math.cos(angle)];
			this.chase(
				{
					x: x + vx * since + right * c - behind * s,
					y: y + vy * since + right * s + behind * c,
					vx,
					vy
				},
				dt
			);
		} else if (who.doing === 'dock' || this.inBar) {
			const ports = this.system.objects.filter(({ landable }) => landable);
			const theirs = this.inBar && ports.find(({ id }) => id === leader?.ship.landed);
			const port = theirs || ports[Math.floor(Math.random() * ports.length)];
			if (!port) this.plan = this.wander();
			else {
				const pilot = new Autopilot(port, true, landingRoom(SHIPS[ship.shipClass], port));
				this.plan = { kind: 'fly', pilot, then: 'dock' };
			}
		} else if (who.doing === 'jump') {
			if (Math.hypot(ship.x - who.x, ship.y - who.y) > JUMP_ROOM) this.plan = this.flyTo(who);
			else {
				const jump = new Jump(this.system, this.system, ship, {
					jumpDistance: jumpDistanceOf(newShip(ship.shipClass)),
					straight: SHIPS[ship.shipClass].flags.hasRetroThrusters
				});
				this.plan = { kind: 'jump', jump };
			}
		} else if (who.doing === 'wander') this.plan = this.wander();
		else {
			ship.thrust = ship.retro = false;
			brake(ship, this.stats.acceleration, dt);
			fly(ship, 0, 0, dt);
		}
	}

	private flyOn(plan: Extract<Plan, { kind: 'fly' }>, now: number, dt: number): void {
		const { ship, stats } = this;
		const { hasRetroThrusters } = SHIPS[ship.shipClass].flags;
		const port = plan.pilot.object;
		if (port && !this.system.objects.includes(port)) {
			this.plan = null;
			return;
		}
		const arrived = plan.pilot.steer(ship, stats, dt, () => null, hasRetroThrusters);
		fly(ship, stats.acceleration, stats.maxSpeed, dt);
		if (!arrived || (plan.then === 'dock' && port && occluderOf(port, this.system.objects))) return;
		ship.thrust = ship.retro = false;
		if (plan.then === 'dock' && port) {
			ship.landed = port.id;
			this.plan = { kind: 'docked', port, until: now + between(DOCKED) };
		} else this.plan = null;
	}

	private flyTo({ x, y }: Spot): Plan {
		return { kind: 'fly', pilot: new Autopilot({ x, y }), then: 'next' };
	}

	private wander(): Plan {
		const angle = Math.random() * Math.PI * 2;
		const reach = between([0.3, 1]) * WANDER;
		return this.flyTo({
			x: this.who.x + Math.sin(angle) * reach,
			y: this.who.y - Math.cos(angle) * reach
		});
	}

	/** Steers for a place that's moving, to be there and moving with it. */
	private chase({ x, y, vx = 0, vy = 0 }: Spot, dt: number): void {
		const { ship } = this;
		const { acceleration, turnRate, maxSpeed } = this.stats;
		// They hurry to keep up with someone.
		const top = maxSpeed / CRUISE;
		const [dx, dy] = [x - ship.x, y - ship.y];
		const distance = Math.hypot(dx, dy);
		const half = Math.PI / turnRate;
		const most = acceleration * (Math.sqrt(half ** 2 + (2 * distance) / acceleration) - half);
		const pace = Math.min(distance / CLOSE_IN, most, top) / Math.max(1, distance);
		const [ax, ay] = [vx + dx * pace - ship.vx, vy + dy * pace - ship.vy];
		const correcting = Math.hypot(ax, ay) > (ship.thrust ? 4 : 14);
		const course = Math.hypot(vx, vy) > 10 ? Math.atan2(vx, -vy) : ship.angle;
		const turn = shortestTurn(ship.angle, correcting ? Math.atan2(ax, -ay) : course);
		ship.angle += Math.sign(turn) * Math.min(Math.abs(turn), turnRate * dt);
		ship.thrust = correcting && Math.abs(turn) < 0.3;
		ship.retro = false;
		fly(ship, acceleration, top, dt);
	}
}

/**
 * The simulated players in the Sandbox. Each connects to this server as a guest would, though with an
 * identity that isn't in the database. They leave when nobody real is there.
 */
export class SimulatedPlayers {
	private wanted: SandboxPlayer[] = [];
	private here = new Map<string, SimulatedPlayer>();
	/** Everyone who was ever simulated, as one can still be in the room for a moment after leaving. */
	private known = new Set<string>();
	private steppedAt = Date.now();
	private timer = setInterval(() => this.step(), STEP_MS);

	constructor(
		private system: StarSystem,
		/** Everyone connected, by ID. */
		private room: ReadonlyMap<string, unknown>,
		private session: string | null
	) {}

	follow(players: SandboxPlayer[]): void {
		this.wanted = players;
		for (const { id } of players) this.known.add(id);
	}

	/** Whether someone is really there, rather than simulated. */
	isPerson(id: string): boolean {
		return !this.known.has(id);
	}

	stop(): void {
		clearInterval(this.timer);
		for (const player of this.here.values()) player.leave();
		this.here.clear();
	}

	private step(): void {
		const now = Date.now();
		const dt = Math.min(0.25, (now - this.steppedAt) / 1000);
		this.steppedAt = now;
		const isPerson = (id: string) => this.isPerson(id);
		const wanted = [...this.room.keys()].some(isPerson) ? this.wanted : [];
		for (const [id, player] of this.here) {
			if (wanted.some((who) => who.id === id)) continue;
			player.leave();
			this.here.delete(id);
		}
		if (wanted.length) moveObjects(this.system.objects, now);
		wanted.forEach((who, i) => {
			const player = this.here.get(who.id);
			if (!player) {
				this.here.set(
					who.id,
					new SimulatedPlayer(who, i, this.system, isPerson, sandboxGame(this.session), () =>
						this.wanted.flatMap(({ id, doing }) => (doing === 'duel' && id !== who.id ? [id] : []))
					)
				);
				return;
			}
			if (player.who !== who) player.change(who);
			player.step(now, dt);
		});
	}
}
