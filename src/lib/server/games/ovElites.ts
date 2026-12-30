import {
	dropsOf,
	ELITE,
	eliteOf,
	type Elite,
	type ElitesAway
} from '$lib/data/orbitalVelocity/elites';
import { hasFlag } from '$lib/orbitalVelocity/sharedFights';
import type { FightReport, FightShip, Spare } from '$lib/types/orbitalVelocity';
import type { Trader } from './orbitalVelocityTraffic';

/** How long an elite stays where it is after the last word of a fight with it, in ms. */
const HELD_MS = 15_000;
/** How long after a fight the next one counts as a new one, in ms. */
const NEW_FIGHT_MS = 10 * 60_000;

interface EliteFight {
	pilot: string;
	system: string;
	heardAt: number;
	/** Everyone who has hit it. */
	helped: Set<string>;
}

/** Fights with the elite ships: where they're held, who took part, and until when they're gone. */
export class Elites {
	private fights = new Map<string, EliteFight>();
	private gone = new Map<string, number>();
	/** The ships that were brought down and haven't broken up yet. */
	private beaten = new Set<string>();
	private felled = new Set<string>();
	private told = '{}';

	/** `changed` is called when `away` has. */
	constructor(private changed: () => void) {}

	/** Whether a pilot can't turn up in a system, as they've been brought down or are in a fight in another. */
	missing(pilot: string, system: string): boolean {
		if (this.isGone(pilot)) return true;
		const fight = this.fightOf(pilot);
		return !!fight && fight.system !== system;
	}

	get away(): ElitesAway {
		const now = Date.now();
		const away: ElitesAway = {};
		for (const { pilot, system } of this.fights.values())
			if (this.fightOf(pilot)) away[pilot] = { system };
		for (const [pilot, until] of this.gone) if (until > now) away[pilot] = { until };
		return away;
	}

	/**
	 * Takes in what a player's browser says about its fights. `runs` is the ships it runs. Returns
	 * the elites it's fighting, whether that has only just begun, and whether one is beaten.
	 */
	heard(
		player: string,
		system: string,
		{ moves, hits = [] }: FightReport,
		runs: (FightShip | null)[],
		traders: Trader[]
	): { trader: Trader; begun: boolean; beaten: boolean }[] {
		const now = Date.now();
		const elites = traders.filter(({ pilot }) => eliteOf(pilot) && !this.isGone(pilot!));
		for (const { id, share, from } of hits)
			if (share > 0 && !from) this.fights.get(id)?.helped.add(player);
		return elites.flatMap((trader) => {
			const n = runs.findIndex((ship) => ship?.id === trader.id);
			const flags = n >= 0 && moves.find(([index]) => index === n)?.[6];
			const known = this.fights.get(trader.id);
			const beaten = !!flags && (hasFlag(flags, 'derelict') || hasFlag(flags, 'wrecked'));
			if (known && beaten) return [{ trader, begun: false, beaten }];
			if (!flags || !hasFlag(flags, 'fighting')) return [];
			const begun = !known || now - known.heardAt > NEW_FIGHT_MS;
			const helped = begun ? new Set<string>() : known.helped;
			if (runs[n]!.foes.includes(player)) helped.add(player);
			this.fights.set(trader.id, { pilot: trader.pilot!, system, heardAt: now, helped });
			return [{ trader, begun, beaten }];
		});
	}

	/** One has been brought down. Returns who gets the bounty. */
	fell({ id, pilot }: Trader): { elite: Elite; winners: string[] } | null {
		const elite = eliteOf(pilot);
		const fight = this.fights.get(id);
		if (!elite || !fight) return null;
		this.fights.delete(id);
		this.gone.set(elite.pilot, Date.now() + ELITE.rest * 1000);
		this.beaten.add(id);
		this.felled.add(id);
		return { elite, winners: [...fight.helped] };
	}

	/** One that was brought down breaks up. Returns the weapons it leaves, only the first time. */
	drops({ id, pilot, ship }: Trader): Spare[] {
		const elite = eliteOf(pilot);
		return elite && this.beaten.delete(id) ? dropsOf(elite, id, ship.shipClass) : [];
	}

	/** Whether a ship was an elite's that has been brought down. */
	hasFelled(ship: string): boolean {
		return this.felled.has(ship);
	}

	/** Lets one that was brought down come again right away. */
	back(pilot: string): void {
		this.gone.delete(pilot);
	}

	/** Whether someone is fighting one just now. */
	fighting(pilot: string): boolean {
		return !!this.fightOf(pilot);
	}

	step(): void {
		for (const [id, { heardAt }] of this.fights)
			if (Date.now() - heardAt > NEW_FIGHT_MS) this.fights.delete(id);
		const told = JSON.stringify(this.away);
		if (told === this.told) return;
		this.told = told;
		this.changed();
	}

	private isGone(pilot: string): boolean {
		return (this.gone.get(pilot) ?? 0) > Date.now();
	}

	private fightOf(pilot: string): EliteFight | undefined {
		const now = Date.now();
		return [...this.fights.values()].find(
			(fight) => fight.pilot === pilot && now - fight.heardAt < HELD_MS
		);
	}
}
