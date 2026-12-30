import { eliteOf } from '$lib/data/orbitalVelocity/elites';
import { fitRandom, npcFit } from '$lib/data/orbitalVelocity/loadouts';
import { weaponsOn, type MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { bootyOf } from '$lib/data/orbitalVelocity/plunder';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { HAUL, SCOOP_REACH } from '$lib/orbitalVelocity/drift';
import { shortestTurn } from '$lib/orbitalVelocity/flight';
import type { AdriftCrate, OrbitalVelocityServerMessage } from '$lib/types/orbitalVelocity';
import type { Trader } from './orbitalVelocityTraffic';
import type { AdriftCargo } from './ovCrates';

/** How often ships look for crates and pull at the one they have, in ms, and how close to a port they stop, in pixels. */
export const COLLECTING = { look: 2000, pull: 400, docking: 900 };
/** The share of a beam's reach they use, as it doesn't start in the middle of the ship. */
const REACH = 0.9;

interface Held {
	crate: string;
	beam: MountedWeapon;
}

interface Search {
	looksAt: number;
	pullsAt: number;
	held: Map<string, Held>;
}

interface Room {
	/** Whether a ship has given its cargo away. */
	isEmpty(ship: string): boolean;
	tell(system: string, message: OrbitalVelocityServerMessage): void;
}

const tonsIn = (picked: Trader['picked'] = {}) =>
	Object.values(picked).reduce((sum, tons) => sum + tons, 0);

/** Has ships nobody is playing pull in the crates around them, if they have a tractor beam for it. */
export class Collectors {
	private searches = new Map<string, Search>();
	private beams = new WeakMap<Trader, MountedWeapon[]>();

	constructor(
		private adrift: AdriftCargo,
		private room: Room
	) {}

	/** `busy` is the ships that a player's browser has in a fight. */
	step(system: string, traders: Trader[], busy: ReadonlySet<string>, now = Date.now()): void {
		const known = this.searches.get(system);
		if (known && now < known.pullsAt) return;
		const crates = new Map(this.adrift.unclaimed(system, now).map((crate) => [crate.id, crate]));
		if (!crates.size) {
			this.searches.delete(system);
			return;
		}
		const search = known ?? { looksAt: now, pullsAt: now, held: new Map<string, Held>() };
		this.searches.set(system, search);
		search.pullsAt = now + COLLECTING.pull;
		const { held } = search;
		const idle = traders.filter((trader) => !busy.has(trader.id) && this.isIdle(trader));
		if (now >= search.looksAt) {
			search.looksAt = now + COLLECTING.look;
			const claimed = new Set([...held.values()].map(({ crate }) => crate));
			for (const trader of idle) {
				if (held.has(trader.id)) continue;
				const free = [...crates.values()].filter(({ id }) => !claimed.has(id));
				const found = this.find(trader, free);
				if (!found) continue;
				held.set(trader.id, found);
				claimed.add(found.crate);
			}
		}
		for (const [id, { crate: which, beam }] of held) {
			const trader = idle.find((one) => one.id === id);
			const crate = crates.get(which);
			if (trader && crate && this.reaches(trader, beam, crate))
				this.pull(system, trader, beam, crate, now);
			else held.delete(id);
		}
	}

	private isIdle({ ship, plan, pilot }: Trader): boolean {
		if (ship.landed || ship.jumping || plan.kind === 'jump' || eliteOf(pilot)) return false;
		if (plan.kind !== 'dock') return true;
		const { x, y, radius } = plan.port;
		return Math.hypot(x - ship.x, y - ship.y) > radius + COLLECTING.docking;
	}

	private beamsOf(trader: Trader): MountedWeapon[] {
		let beams = this.beams.get(trader);
		if (!beams) {
			const { shipClass } = trader.ship;
			const fit = npcFit(shipClass, fitRandom(trader.id), trader.faction);
			beams = weaponsOn({ shipClass, ...fit }).filter(
				({ weapon }) => weapon.tractor && !weapon.pullsShips
			);
			this.beams.set(trader, beams);
		}
		return beams;
	}

	private roomIn({ id, ship, faction, picked }: Trader): number {
		const own = this.room.isEmpty(id) ? 0 : (bootyOf(id, ship.shipClass, faction).cargo?.tons ?? 0);
		return SHIPS[ship.shipClass].specs.cargo - own - tonsIn(picked);
	}

	private find(trader: Trader, crates: AdriftCrate[]): Held | null {
		const beams = this.beamsOf(trader);
		if (!beams.length) return null;
		const room = this.roomIn(trader);
		const away = ({ x, y }: AdriftCrate) => Math.hypot(x - trader.ship.x, y - trader.ship.y);
		for (const crate of crates.sort((a, b) => away(a) - away(b))) {
			const beam = crate.tons <= room && beams.find((one) => this.reaches(trader, one, crate));
			if (beam) return { crate: crate.id, beam };
		}
		return null;
	}

	private reaches(
		{ ship }: Trader,
		{ mount, weapon, facing = 0, arc = Math.PI }: MountedWeapon,
		crate: AdriftCrate
	): boolean {
		if (Math.hypot(crate.x - ship.x, crate.y - ship.y) > (weapon.reach ?? 0) * REACH) return false;
		const off = Math.abs(
			shortestTurn(ship.angle + facing, Math.atan2(crate.x - ship.x, ship.y - crate.y))
		);
		return off <= (mount === 'turret' ? arc : HAUL.arc);
	}

	private pull(
		system: string,
		trader: Trader,
		{ weapon }: MountedWeapon,
		{ id, good, tons, x, y }: AdriftCrate,
		now: number
	): void {
		const { ship } = trader;
		const [dx, dy] = [ship.x - x, ship.y - y];
		const far = Math.hypot(dx, dy) || 1;
		if (far <= SHIPS[ship.shipClass].stats.length / 2 + SCOOP_REACH) {
			if (!this.adrift.find(system, id, now)) return;
			this.adrift.take(system, id);
			trader.picked = { ...trader.picked, [good]: (trader.picked?.[good] ?? 0) + tons };
			this.room.tell(system, { type: 'crate', id, to: null });
			return;
		}
		const speed = Math.min(
			HAUL.speed + (weapon.tractor ?? 0) * HAUL.perPull,
			far / (COLLECTING.pull / 1000)
		);
		const to = { x, y, vx: ship.vx + (dx / far) * speed, vy: ship.vy + (dy / far) * speed };
		if (this.adrift.pull(system, id, to, now))
			this.room.tell(system, { type: 'crate', id, to, by: trader.id });
	}
}
