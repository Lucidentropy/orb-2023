import { missingPieces, salvageIn } from '$lib/data/orbitalVelocity/salvage';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { BLAST_SMOKE, SHOT_SPARKS } from '$lib/data/orbitalVelocity/weaponEffects';
import { CRATE_DRAG } from '$lib/orbitalVelocity/drift';
import { shortestTurn } from '$lib/orbitalVelocity/flight';
import { drag, towLength, trail } from '$lib/orbitalVelocity/tow';
import type { Hulk, LinearColor, ShipState } from '$lib/types/orbitalVelocity';
import type { Effects } from './effects/effects';
import type { ShipRenderer } from './shipRenderer';
import type { Wrecks } from './wrecks';

/** How much of a wreck's hull is holes and burns, whole and once there's hardly any left. */
const DAMAGE = [0.28, 0.8];
/** Seconds its edges glow and it smokes and sparks after it broke up. */
const COOLS = 80;
const SMOKES = 30;
/** How fast a towed wreck comes around behind its ship, as a share a second, and the ship's speed when it's fastest. */
const SWING = { turn: 1.1, full: 120 };
/** Seconds the place it's shown at takes to follow the server's. */
const SETTLES = 1.5;
/** Seconds a wreck waits for this browser's own breakup to end before it's shown anyway. */
const WAITS = 8;
/** Pixels past the end of its tow line that a wreck behind another ship is just put back in place. */
const LOST_LINE = 600;
const SMOKE: LinearColor = [0.16, 0.15, 0.14];
const ARC: LinearColor = [0.7, 0.85, 1];
const HOT: LinearColor = [1, 0.6, 0.25];

export interface DriftingHulk {
	id: string;
	from?: string;
	info: Hulk;
	/** Where it's shown. */
	ship: ShipState;
	/** Whether this browser has seen it finish breaking up. */
	shown: boolean;
	age: number;
	/** How long its tow line is now. */
	line: number;
	/** Pixels and radians it's shown away from where it is. */
	off: { x: number; y: number; angle: number };
	/** Tons cut off it that the server hasn't been told of. */
	cut: number;
	/** Its missing pieces, for how much was left of it. */
	gone?: { left: number; count: number; pieces: Set<number> };
}

const RESTING = { thrust: false, boost: false, retro: false, landed: null, jumping: false };
const lengthOf = ({ shipClass }: { shipClass: ShipState['shipClass'] }) =>
	SHIPS[shipClass].stats.length;

/** What's left of ships that broke up, drifting. The server has them, so they're the same for everyone. */
export class Hulks {
	private adrift = new Map<string, DriftingHulk>();

	constructor(private renderer: ShipRenderer) {}

	/** Takes in what the server says. Returns the wrecks that are new here, which still need their paint. */
	receive(hulks: Hulk[], gone: string[] = [], all = false): DriftingHulk[] {
		const known = new Set(hulks.map(({ id }) => id));
		for (const id of this.adrift.keys())
			if (gone.includes(id) || (all && !known.has(id))) this.remove(id);
		return hulks.flatMap((info) => {
			const { id, from, shipClass, x, y, vx, vy, angle } = info;
			const old = this.adrift.get(id);
			if (!old) {
				const ship = { ...RESTING, shipClass, x, y, vx, vy, angle };
				const fresh = { id, from, info, ship, shown: false, age: info.age, line: 0, cut: 0 };
				const hulk = { ...fresh, off: { x: 0, y: 0, angle: 0 } };
				this.adrift.set(id, hulk);
				return [hulk];
			}
			const { ship } = old;
			const towed = info.tow && info.tow === old.info.tow;
			if (!towed) {
				if (info.tow) old.line = 0;
				else {
					old.off = { x: ship.x - x, y: ship.y - y, angle: shortestTurn(angle, ship.angle) };
					Object.assign(ship, { x, y, vx, vy, angle });
				}
			}
			old.info = info;
			old.age = info.age;
			return [];
		});
	}

	private remove(id: string): void {
		this.adrift.delete(id);
		this.renderer.wreck(id, null);
	}

	clear(): void {
		for (const id of [...this.adrift.keys()]) this.remove(id);
	}

	get count(): number {
		return this.adrift.size;
	}

	ids(): string[] {
		return [...this.adrift.keys()];
	}

	/** The wrecks there are to see. */
	get all(): DriftingHulk[] {
		return [...this.adrift.values()].filter(({ shown }) => shown);
	}

	withId(id: string | null): DriftingHulk | undefined {
		const hulk = id ? this.adrift.get(id) : undefined;
		return hulk?.shown ? hulk : undefined;
	}

	towedBy(id: string): DriftingHulk | undefined {
		return [...this.adrift.values()].find(({ info }) => info.tow === id);
	}

	/** The wreck closest to a place, within `reach` pixels of its hull. */
	nearest({ x, y }: { x: number; y: number }, reach = Infinity): DriftingHulk | null {
		let found: DriftingHulk | null = null;
		for (const hulk of this.all) {
			const far = Math.max(0, Math.hypot(hulk.ship.x - x, hulk.ship.y - y) - lengthOf(hulk.ship) / 2);
			if (far <= reach) [found, reach] = [hulk, far];
		}
		return found;
	}

	/** Where on a wreck tools at a place are working just now, which wanders over the side facing them. */
	workedAt({ ship, age }: DriftingHulk, from: { x: number; y: number }) {
		const long = lengthOf(ship);
		const way = Math.atan2(from.x - ship.x, ship.y - from.y);
		const along = Math.sin(age * 0.9) * 0.16 + Math.sin(age * 2.3) * 0.05;
		return {
			x: ship.x + Math.sin(way) * long * 0.1 + Math.sin(ship.angle) * long * along,
			y: ship.y - Math.cos(way) * long * 0.1 - Math.cos(ship.angle) * long * along,
			size: long
		};
	}

	/** Cuts tons off a wreck, with sparks where the tool is at it, if it's touching it just then. */
	cut(
		hulk: DriftingHulk,
		tons: number,
		at: { x: number; y: number } | null,
		effects: Effects
	): void {
		hulk.cut += tons;
		hulk.info.left = Math.max(0.001, hulk.info.left - tons / salvageIn(hulk.ship.shipClass));
		if (at && Math.random() < 0.5)
			effects.burst(SHOT_SPARKS, {
				...at,
				vx: hulk.ship.vx,
				vy: hulk.ship.vy,
				heading: Math.random() * Math.PI * 2,
				color: HOT,
				count: 3 + Math.random() * 4,
				speed: 150,
				size: 0.8
			});
	}

	/** Whether the wreck's own breakup is over in this browser, and its hull can take over from there. */
	private arrives(hulk: DriftingHulk, wrecks: Wrecks): boolean {
		if (hulk.age < 0) return false;
		const { from, ship, off } = hulk;
		if (!from || hulk.age > WAITS) return true;
		if (wrecks.isBreaking(from)) return false;
		const last = wrecks.lastPlace(from);
		if (last)
			hulk.off = {
				x: last.x - ship.x + off.x,
				y: last.y - ship.y + off.y,
				angle: shortestTurn(ship.angle, last.angle)
			};
		return true;
	}

	/** Moves the wrecks, with towed ones behind the ship that `leader` finds. */
	step(
		dt: number,
		wrecks: Wrecks,
		effects: Effects,
		leader: (id: string) => ShipState | undefined
	): void {
		for (const hulk of this.adrift.values()) {
			const { info, ship, off } = hulk;
			hulk.age += dt;
			const pulling = info.tow ? leader(info.tow) : undefined;
			if (pulling) this.tow(hulk, pulling, dt);
			else if (hulk.age >= 0) {
				const slow = Math.exp(-CRATE_DRAG * dt);
				ship.x += ship.vx * dt;
				ship.y += ship.vy * dt;
				ship.vx *= slow;
				ship.vy *= slow;
				ship.angle += info.spin * dt;
			}
			const eases = Math.exp(-dt / SETTLES);
			off.x *= eases;
			off.y *= eases;
			off.angle *= eases;
			hulk.shown ||= this.arrives(hulk, wrecks);
			if (!hulk.shown) continue;
			this.look(hulk);
			if (hulk.age < SMOKES) this.smoulder(hulk, effects, dt);
		}
	}

	private tow(hulk: DriftingHulk, leader: ShipState, dt: number): void {
		const { ship, off } = hulk;
		const [own, lead] = [lengthOf(ship), lengthOf(leader)];
		const far = Math.hypot(ship.x - leader.x, ship.y - leader.y);
		if (!hulk.line) {
			Object.assign(ship, { x: ship.x + off.x, y: ship.y + off.y, angle: ship.angle + off.angle });
			Object.assign(off, { x: 0, y: 0, angle: 0 });
			hulk.line = far;
		}
		if (far > Math.max(hulk.line, towLength(lead, own)) + LOST_LINE) {
			trail(ship, own, leader, lead);
			hulk.line = towLength(lead, own);
		}
		hulk.line = drag(ship, own, leader, lead, hulk.line, dt);
		this.swing(ship, towLength(lead, own), leader, dt);
	}

	/** Brings a towed wreck around behind the ship in front once that gets going, bow first. */
	private swing(ship: ShipState, line: number, leader: ShipState, dt: number): void {
		const share = Math.min(1, Math.hypot(leader.vx, leader.vy) / SWING.full) * SWING.turn * dt;
		const [dx, dy] = [ship.x - leader.x, ship.y - leader.y];
		const way = Math.atan2(dx, -dy);
		const behind = shortestTurn(way, leader.angle + Math.PI);
		const to = way + behind * Math.min(1, share);
		const far = Math.hypot(dx, dy);
		const out = far + Math.max(0, line - far) * Math.min(1, share * 2);
		ship.x = leader.x + Math.sin(to) * out;
		ship.y = leader.y - Math.cos(to) * out;
		ship.angle += shortestTurn(ship.angle, to + Math.PI) * Math.min(1, share * 1.5);
	}

	private look(hulk: DriftingHulk): void {
		const { id, from, info, ship, age } = hulk;
		if (!hulk.gone || Math.abs(hulk.gone.left - info.left) > 0.02 || !hulk.gone.count) {
			const count = this.renderer.piecesOf(id, ship).length;
			hulk.gone = { left: info.left, count, pieces: missingPieces(from ?? id, count, info.left) };
		}
		this.renderer.wreck(id, {
			damage: DAMAGE[0] + (DAMAGE[1] - DAMAGE[0]) * (1 - info.left),
			dark: true,
			loose: new Map(),
			gone: hulk.gone.pieces,
			burning: Math.max(0, 1 - age / COOLS)
		});
	}

	private smoulder({ ship, age }: DriftingHulk, effects: Effects, dt: number): void {
		const long = lengthOf(ship);
		const size = Math.min(4, Math.max(0.6, Math.sqrt(long / 60)));
		const left = 1 - age / SMOKES;
		const along = (Math.random() - 0.5) * long * 0.7;
		const at = {
			x: ship.x + Math.sin(ship.angle) * along,
			y: ship.y - Math.cos(ship.angle) * along,
			vx: ship.vx,
			vy: ship.vy
		};
		effects.burst(BLAST_SMOKE, {
			...at,
			color: SMOKE,
			count: 8 * left * size * dt,
			speed: 14 + 5 * size,
			size: 0.4 + 0.15 * size,
			over: dt
		});
		if (Math.random() < left * size * dt)
			effects.burst(SHOT_SPARKS, {
				...at,
				heading: Math.random() * Math.PI * 2,
				color: ARC,
				count: 4 + Math.random() * 5,
				speed: 190,
				size: 0.8
			});
	}

	/** Where a wreck is drawn. */
	placeOf({ ship, off }: DriftingHulk): ShipState {
		return { ...ship, x: ship.x + off.x, y: ship.y + off.y, angle: ship.angle + off.angle };
	}
}
