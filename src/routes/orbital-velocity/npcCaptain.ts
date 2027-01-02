import type { MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import {
	batteriesOf,
	bears,
	BroadsideClock,
	coneOf,
	inCone,
	leadSpot,
	type Battery,
	type Side,
	type Spot
} from '$lib/orbitalVelocity/fleetCommand';
import type { ShipState } from '$lib/types/orbitalVelocity';
import type { Foe } from './npcCombat';
import type { SeenShip, Shots } from './shots';

/** Seconds between two salvos being plotted, and how far off one is, as a share of its distance. */
const PLOT_GAP = 1.2;
const PLOT_ERROR = 0.05;
/** How many ships off one side are worth a broadside, or how long a single one has to be. */
const WORTH_IT = { ships: 3, length: 200 };
/** The share of its shield below which a captain keeps the craft close, and pixels within which enemies make them. */
const KEEPS_CRAFT = { shield: 0.35, near: 900 };

/** Seconds a captain stands still to fire the artillery, and then closes in for. */
const STANDS = { still: 25, closing: 20 };

const SIDES: Side[] = [1, -1];

/** Gives the orders on a fleet carrier that nobody is playing, as a player does from the command grid. */
export class NpcCaptain {
	private readonly broadside = new BroadsideClock();
	private plotIn = 0;
	/** Whether the craft stay by the ship to guard it, rather than go after its target. */
	guarded = false;
	/** Whether the ship stands still to fire its artillery. It closes in between, and once it has no shells. */
	stands = false;
	private rhythm = 0;

	/** Plots the artillery, fires broadsides and sends the craft. `enemies` has whoever it's fighting, its target first. */
	step(
		dt: number,
		ship: ShipState,
		weapons: MountedWeapon[],
		shots: Shots,
		loaded: (mounted: MountedWeapon) => boolean,
		enemies: Foe[],
		others: SeenShip[],
		shield: number
	): void {
		this.broadside.step(dt);
		this.plotIn = Math.max(0, this.plotIn - dt);
		this.guarded =
			shield < KEEPS_CRAFT.shield ||
			enemies.some(
				({ x, y, size }) => Math.hypot(x - ship.x, y - ship.y) - size / 2 < KEEPS_CRAFT.near
			);
		const target = enemies[0];
		const batteries = batteriesOf(
			ship,
			SHIPS[ship.shipClass].stats.length,
			weapons,
			({ index, weapon }) => shots.readyOf(index, weapon),
			loaded,
			({ index }) => shots.aimOf(index)
		);
		const reach = Math.max(0, ...batteries.filter((one) => one.loaded).map((one) => one.reach));
		const inReach = !!target && Math.hypot(target.x - ship.x, target.y - ship.y) < reach;
		this.rhythm = inReach ? (this.rhythm + dt) % (STANDS.still + STANDS.closing) : 0;
		this.stands = inReach && this.rhythm < STANDS.still;
		this.plot(ship, batteries, shots, this.stands ? target : undefined, others);
		if (this.broadside.wait) return;
		const side = this.worthwhile(ship, weapons, enemies);
		if (side && this.broadside.fire()) shots.startBroadside(side);
	}

	private plot(
		ship: ShipState,
		batteries: Battery[],
		shots: Shots,
		target: Foe | undefined,
		others: SeenShip[]
	): void {
		for (const battery of batteries) {
			const { index, blast } = battery;
			shots.modes[index] = 'hold';
			const plotted = shots.plots[index];
			if (plotted && !bears(battery, plotted)) shots.plots[index] = null;
			if (!target || shots.plots[index] || this.plotIn || !battery.loaded || battery.wait) continue;
			const lead = leadSpot(battery, target, ship);
			const stray = Math.hypot(lead.x - ship.x, lead.y - ship.y) * PLOT_ERROR;
			const off = (): number => (Math.random() * 2 - 1) * stray;
			const spot: Spot = { x: lead.x + off(), y: lead.y + off() };
			const close = ({ x, y, size }: SeenShip) =>
				Math.hypot(x - spot.x, y - spot.y) < blast + size / 2;
			if (!bears(battery, spot) || others.some(close)) continue;
			shots.plots[index] = spot;
			this.plotIn = PLOT_GAP;
		}
	}

	/** The side with enough in its cone for a broadside, if either has. */
	private worthwhile(ship: ShipState, weapons: MountedWeapon[], enemies: Foe[]): Side | null {
		const caught = SIDES.map((side) => {
			const { most } = coneOf(weapons, side);
			const inside = enemies.filter((enemy) => inCone(ship, side, most, enemy, enemy.size));
			const large = inside.some(({ size }) => size >= WORTH_IT.length);
			return { side, count: inside.length, worth: large || inside.length >= WORTH_IT.ships };
		}).filter(({ worth }) => worth);
		return caught.sort((a, b) => b.count - a.count)[0]?.side ?? null;
	}
}
