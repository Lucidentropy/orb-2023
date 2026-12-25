import type {
	FightReport,
	FightShip,
	OrbitalVelocityServerMessage
} from '$lib/types/orbitalVelocity';

/** How long a browser can go without a word before someone else takes over the ships it runs, in ms. */
const SILENT_MS = 1500;

interface Fight {
	system: string;
	list: number;
	ships: (FightShip | null)[];
	heardAt: number;
}

interface Room {
	/** The players in a system, or only those out flying in it. */
	playersIn(system: string, flying?: boolean): string[];
	sendAll(ids: string[], message: OrbitalVelocityServerMessage): void;
	/** Has a system's list of ships sent again. */
	changed(system: string): void;
}

/**
 * Fights, which each run in the browser of one of the players in them. The others get what it says
 * about them, and it gets what their shots did. Nothing is worked out here: this only keeps track of
 * who runs which ship, and finds someone else for those of a player who has left.
 */
export class Fights {
	private fights = new Map<string, Fight>();

	constructor(private room: Room) {}

	/** The ships a player's browser runs, for the system's list of ships. */
	of(player: string): Pick<Fight, 'list' | 'ships'> | undefined {
		const fight = this.fights.get(player);
		return fight?.ships.some((ship) => ship) ? { list: fight.list, ships: fight.ships } : undefined;
	}

	/** Passes on what a player's browser says about the fights in a system. */
	heard(player: string, system: string, { ships, hits, ...news }: FightReport): void {
		const now = Date.now();
		const others = this.room.playersIn(system).filter((id) => id !== player);
		if (this.fights.get(player)?.system !== system) this.left(player);
		const known = this.fights.get(player);
		if (known) known.heardAt = now;
		if (ships) {
			const accepted = ships.map((ship) => (this.canRun(player, system, ship) ? ship : null));
			this.fights.set(player, { system, list: news.list, ships: accepted, heardAt: now });
			this.room.changed(system);
		}
		if (!others.length) return;
		this.room.sendAll(others, { type: 'fight', system, now, by: player, news });
		for (const other of new Set(hits?.map(({ to }) => to)))
			if (others.includes(other))
				this.room.sendAll([other], {
					type: 'hits',
					by: player,
					hits: hits!.filter(({ to }) => to === other)
				});
	}

	/** Whether a ship is a player's to run. One they've just taken is, and is no longer anyone else's. */
	private canRun(player: string, system: string, { id, taken }: FightShip): boolean {
		for (const [other, fight] of this.fights) {
			if (other === player || fight.system !== system) continue;
			const place = fight.ships.findIndex((ship) => ship?.id === id);
			if (place < 0) continue;
			if (!taken) return false;
			fight.ships = fight.ships.with(place, null);
		}
		return true;
	}

	/** A player isn't in the system any more, so whoever is left goes on with the ships they ran. */
	left(player: string): void {
		const fight = this.fights.get(player);
		if (!fight) return;
		this.fights.delete(player);
		this.room.changed(fight.system);
		const heirs = this.heirs(player, fight.system);
		if (!heirs.length) return;
		this.handOver(player, fight, ({ foes }) => heirs.find((id) => foes.includes(id)) ?? heirs[0]);
	}

	/**
	 * Has those who are also in a fight go on with it when the browser that runs it has gone quiet, as
	 * in a hidden tab. Ships that only fight the quiet player wait for them, but not ones that only
	 * fight each other.
	 */
	step(): void {
		const now = Date.now();
		for (const player of [...this.fights.keys()]) {
			const fight = this.fights.get(player)!;
			if (now - fight.heardAt <= SILENT_MS) continue;
			const heirs = this.heirs(player, fight.system);
			const taken = this.handOver(
				player,
				fight,
				({ foes, feuding }) =>
					heirs.find((id) => foes.includes(id)) ??
					(feuding && !foes.includes(player) ? heirs[0] : undefined)
			);
			if (!taken.size) continue;
			fight.ships = fight.ships.map((ship) => (ship && taken.has(ship.id) ? null : ship));
			this.room.changed(fight.system);
		}
	}

	private heirs(player: string, system: string): string[] {
		return this.room.playersIn(system, true).filter((id) => id !== player);
	}

	/** Gives a player's ships to others, apart from their own. Returns which ones went. */
	private handOver(
		from: string,
		{ system, ships }: Fight,
		heirOf: (ship: FightShip) => string | undefined
	): Set<string> {
		const handed = new Map<string, FightShip[]>();
		for (const ship of ships) {
			const heir = ship && !ship.own && heirOf(ship);
			if (heir) handed.set(heir, [...(handed.get(heir) ?? []), ship]);
		}
		for (const [heir, given] of handed) {
			const theirs = this.fights.get(heir);
			this.fights.set(heir, {
				system,
				list: theirs?.list ?? 0,
				ships: [...(theirs?.ships ?? []), ...given],
				heardAt: Date.now()
			});
			this.room.sendAll([heir], {
				type: 'inherit',
				from,
				ships: given.map(({ id }) => id)
			});
		}
		return new Set([...handed.values()].flat().map(({ id }) => id));
	}
}
