import { randomUUID } from 'node:crypto';
import { CRATE_LIFE, driftOn, type LooseCrate, MOST_ADRIFT } from '$lib/orbitalVelocity/drift';
import type { AdriftCrate } from '$lib/types/orbitalVelocity';

type Motion = Pick<AdriftCrate, 'x' | 'y' | 'vx' | 'vy'>;
type Kept = Omit<AdriftCrate, 'age'> & { since: number; moved: number };

/** How far from where it should be a pilot can say a crate they're pulling in is, and how fast. */
const MOST_PULLED = 1200;
const MOST_SPEED = 1500;
/** How long players have a new crate to themselves, and one that they last pulled at, in ms. */
export const PLAYERS_FIRST = { new: 45_000, pulled: 3000 };

/** The cargo adrift in every system, for as long as crates last. The first pilot to reach a crate gets it. */
export class AdriftCargo {
	private systems = new Map<string, Kept[]>();
	private prizes = new WeakSet<Kept>();
	/** When a player's tractor beam last had hold of a crate. */
	private pulledAt = new WeakMap<Kept, number>();

	private out(system: string, now: number): Kept[] {
		const left = (this.systems.get(system) ?? []).filter(
			({ since }) => now - since < CRATE_LIFE * 1000
		);
		if (left.length) this.systems.set(system, left);
		else this.systems.delete(system);
		return left;
	}

	private shown({ since, moved, ...crate }: Kept, now: number): AdriftCrate {
		return { ...crate, ...driftOn(crate, (now - moved) / 1000), age: (now - since) / 1000 };
	}

	in(system: string, now = Date.now()): AdriftCrate[] {
		return this.out(system, now).map((crate) => this.shown(crate, now));
	}

	/** The crates that ships nobody is playing can have: ordinary cargo that no player has got to in time. */
	unclaimed(system: string, now = Date.now()): AdriftCrate[] {
		return this.out(system, now)
			.filter(
				(crate) =>
					!crate.spare &&
					!crate.find &&
					!this.prizes.has(crate) &&
					now - crate.since >= PLAYERS_FIRST.new &&
					now - (this.pulledAt.get(crate) ?? -Infinity) >= PLAYERS_FIRST.pulled
			)
			.map((crate) => this.shown(crate, now));
	}

	counts(now = Date.now()): Map<string, number> {
		return new Map(
			[...this.systems.keys()].flatMap((system) => {
				const { length } = this.out(system, now);
				return length ? [[system, length] as const] : [];
			})
		);
	}

	/** Sets crates adrift. `by` is the pilot who put them out of their own hold. */
	add(system: string, loads: LooseCrate[], by?: string, now = Date.now()): AdriftCrate[] {
		const added = loads.map(({ prize, ...load }) => {
			const crate: Kept = {
				...load,
				id: randomUUID(),
				...(by ? { by } : {}),
				since: now,
				moved: now
			};
			if (prize) this.prizes.add(crate);
			return crate;
		});
		this.systems.set(system, [...this.out(system, now), ...added].slice(-MOST_ADRIFT));
		return added.map((crate) => this.shown(crate, now));
	}

	find(system: string, id: unknown, now = Date.now()): AdriftCrate | null {
		const crate = this.out(system, now).find((one) => one.id === id);
		return crate ? this.shown(crate, now) : null;
	}

	take(system: string, id: string): void {
		const left = (this.systems.get(system) ?? []).filter((one) => one.id !== id);
		this.systems.set(system, left);
	}

	/** Moves a crate that a tractor beam has hold of. Returns whether that can be true. */
	pull(system: string, id: unknown, to: Motion, now = Date.now()): boolean {
		const crate = this.out(system, now).find((one) => one.id === id);
		if (!crate) return false;
		const at = this.shown(crate, now);
		if (Math.hypot(at.x - to.x, at.y - to.y) > MOST_PULLED) return false;
		if (Math.hypot(to.vx, to.vy) > MOST_SPEED) return false;
		Object.assign(crate, to, { moved: now });
		return true;
	}

	/** Notes that a player's tractor beam has hold of a crate. */
	hold(system: string, id: unknown, now = Date.now()): void {
		const crate = this.out(system, now).find((one) => one.id === id);
		if (crate) this.pulledAt.set(crate, now);
	}

	clear(system: string): void {
		this.systems.delete(system);
	}
}
