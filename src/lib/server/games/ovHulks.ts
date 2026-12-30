import { randomUUID } from 'node:crypto';
import { spareMass } from '$lib/data/orbitalVelocity/outfits';
import { cratesOf, gearOf } from '$lib/data/orbitalVelocity/plunder';
import {
	drawIn,
	hulkMass,
	oldWreckClass,
	SALVAGE,
	salvageIn,
	WRECKAGE,
	wreckPlace
} from '$lib/data/orbitalVelocity/salvage';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { CRATE_DRAG, driftOn, type LooseCrate } from '$lib/orbitalVelocity/drift';
import type {
	CrateMotion,
	GoodId,
	Hulk,
	LostShip,
	Spare,
	SystemObject
} from '$lib/types/orbitalVelocity';

type Place = { x: number; y: number };

interface Kept {
	hulk: Omit<Hulk, 'age'>;
	/** When it broke up, in ms, which can still be ahead. */
	since: number;
	moved: number;
	/** When it's gone. */
	until: number;
	/** The share of what's cut off it that's any good. */
	worth: number;
	/** Equipment still inside, each with how much of the wreck is left when it comes out. */
	gear: { spare: Spare; at: number }[];
	/** Tons cut that haven't come off as a piece yet. */
	loose: number;
	/** When a player last did something with it. */
	touched: number;
}

export interface Broken extends Omit<LostShip, 'ship'> {
	/** The ship it was. */
	from: string;
	/** Seconds until its last blast. */
	in: number;
	worth?: number;
}

/** How long players have a new wreck to themselves, and one they last worked on, in ms. */
export const WRECKS_FIRST = { new: 45_000, touched: 20_000 };

/** Spreads what's inside a wreck evenly over the whole of it. */
const packed = (gear: Spare[], left: number) =>
	gear.map((spare, i) => ({ spare, at: left * (1 - (i + 1) / (gear.length + 1)) }));

/** The wrecks in every system, for as long as they last. */
export class Hulks {
	private systems = new Map<string, Kept[]>();
	/** Wrecks behind pilots who are between systems. */
	private away = new Map<string, Kept>();
	private stocked = new Map<string, number>();

	private shown({ hulk, since, moved }: Kept, now: number): Hulk {
		const gone = Math.max(0, now - moved) / 1000;
		return {
			...hulk,
			...driftOn(hulk, gone),
			angle: hulk.angle + hulk.spin * gone,
			age: (now - since) / 1000
		};
	}

	private kept(system: string, id: unknown): Kept | undefined {
		return this.systems.get(system)?.find(({ hulk }) => hulk.id === id);
	}

	private put(system: string, kept: Kept): void {
		const all = [...(this.systems.get(system) ?? []), kept];
		const spare = all.length - SALVAGE.most;
		const oldest = all
			.filter((one) => !one.hulk.tow && one !== kept)
			.sort((a, b) => a.until - b.until)
			.slice(0, Math.max(0, spare));
		for (const one of oldest) one.until = 0;
		this.systems.set(system, all);
	}

	in(system: string, now = Date.now()): Hulk[] {
		return (this.systems.get(system) ?? []).map((kept) => this.shown(kept, now));
	}

	find(system: string, id: unknown, now = Date.now()): Hulk | null {
		const kept = this.kept(system, id);
		return kept ? this.shown(kept, now) : null;
	}

	worthOf(system: string, id: string): number {
		return this.kept(system, id)?.worth ?? 0;
	}

	counts(): Map<string, number> {
		return new Map([...this.systems].map(([id, all]) => [id, all.length] as const));
	}

	/** Leaves the wreck of a ship that's breaking up. It keeps going the way the ship was going until its last blast. */
	add(system: string, lost: Broken, now = Date.now()): Hulk {
		const { from, name, shipClass, faction, angle, x, y, vx, vy, worth = 1 } = lost;
		const since = now + lost.in * 1000;
		const kept: Kept = {
			hulk: {
				id: randomUUID(),
				from,
				name,
				shipClass,
				faction,
				x: x + vx * lost.in,
				y: y + vy * lost.in,
				vx: vx * 0.5,
				vy: vy * 0.5,
				angle,
				spin: this.spinOf(shipClass),
				left: 1
			},
			since,
			moved: since,
			until: since + SALVAGE.life * 1000,
			worth,
			gear: worth < 1 ? [] : packed(gearOf(`hulk:${from}`, shipClass, faction), 1),
			loose: 0,
			touched: 0
		};
		this.put(system, kept);
		return this.shown(kept, now);
	}

	private spinOf(shipClass: Hulk['shipClass']): number {
		const size = Math.max(1, SHIPS[shipClass].stats.length / 80);
		return ((0.04 + Math.random() * 0.12) / size) * (Math.random() < 0.5 ? -1 : 1);
	}

	/** Leaves old wrecks in a system that pilots come to, up to `count`, unless it had some lately. */
	stock(
		system: string,
		count: number,
		objects: Pick<SystemObject, 'x' | 'y' | 'radius'>[],
		out: number,
		now = Date.now()
	): void {
		if (now - (this.stocked.get(system) ?? -Infinity) < SALVAGE.oldLife * 1000) return;
		this.stocked.set(system, now);
		const [least, most] = WRECKAGE.left;
		for (let i = 0; i < count; i++) {
			const shipClass = oldWreckClass();
			const id = randomUUID();
			const left = least + Math.random() * (most - least);
			this.put(system, {
				hulk: {
					id,
					shipClass,
					faction: null,
					name: '',
					...wreckPlace(objects, out),
					vx: 0,
					vy: 0,
					angle: Math.random() * Math.PI * 2,
					spin: this.spinOf(shipClass) * 0.5,
					left,
					old: true
				},
				since: now - 3600_000,
				moved: now,
				until: now + SALVAGE.oldLife * 1000,
				worth: 1,
				gear: packed(gearOf(`hulk:${id}`, shipClass), left),
				loose: 0,
				touched: 0
			});
		}
	}

	/**
	 * Cuts tons off a wreck for a player, and returns the crates that come off, which drift over to
	 * the ship. Equipment comes out along the way, each piece with a chance of `care`.
	 */
	cut(system: string, id: unknown, tons: number, care: number, to: Place, now = Date.now()) {
		const kept = this.kept(system, id);
		if (!kept || tons <= 0 || kept.since > now) return null;
		const { hulk } = kept;
		const all = salvageIn(hulk.shipClass);
		const cut = Math.min(tons, hulk.left * all);
		hulk.left = Math.max(0, hulk.left - cut / all);
		if (hulk.left * all < 0.05) hulk.left = 0;
		kept.loose += cut * kept.worth;
		this.touch(kept, now);
		const loads: { good: GoodId; tons: number; spare?: Spare }[] = [];
		const { least, most, count } = SALVAGE.piece;
		const piece = Math.max(least, Math.min(most, Math.round(all / count)));
		while (kept.loose >= piece || (!hulk.left && kept.loose >= 0.5)) {
			const size = Math.max(1, Math.round(Math.min(piece, kept.loose)));
			kept.loose = Math.max(0, kept.loose - size);
			loads.push(...cratesOf(size, 1).map((tons) => ({ good: this.goodIn(), tons })));
		}
		for (const { spare, at } of kept.gear)
			if (at >= hulk.left && Math.random() < care)
				loads.push({ good: 'machinery', tons: spareMass(spare), spare });
		kept.gear = kept.gear.filter(({ at }) => at < hulk.left);
		const crates = loads.map((load) => this.toward(this.shown(kept, now), to, load));
		if (!hulk.left) this.take(system, hulk.id);
		return { hulk: this.shown(kept, now), crates };
	}

	/** Has cutters that were on a wreck for some seconds draw it toward a ship that weighs `own`. */
	draw(
		system: string,
		id: string,
		to: Place,
		gap: number,
		seconds: number,
		own: number,
		now = Date.now()
	): void {
		const kept = this.kept(system, id);
		if (!kept || kept.hulk.tow || kept.since > now) return;
		const { x, y, vx, vy, angle } = this.shown(kept, now);
		Object.assign(kept.hulk, { x, y, vx, vy, angle });
		kept.moved = now;
		drawIn(kept.hulk, to, gap, seconds, { own, hulk: hulkMass(kept.hulk) });
	}

	private goodIn(): GoodId {
		const shares = Object.entries(SALVAGE.yields) as [GoodId, number][];
		let left = Math.random() * shares.reduce((sum, [, share]) => sum + share, 0);
		return shares.find(([, share]) => (left -= share) < 0)?.[0] ?? 'scrap';
	}

	/** A crate that leaves a wreck fast enough to drift just as far as a ship. */
	private toward(
		{ x, y, shipClass }: Hulk,
		to: Place,
		load: Pick<LooseCrate, 'good' | 'tons' | 'spare'>
	): LooseCrate {
		const wide = SHIPS[shipClass].stats.length * 0.2;
		const from = {
			x: x + (Math.random() - 0.5) * wide,
			y: y + (Math.random() - 0.5) * wide
		};
		return {
			...load,
			...from,
			salvaged: true,
			vx: (to.x - from.x) * CRATE_DRAG * 1.05,
			vy: (to.y - from.y) * CRATE_DRAG * 1.05
		};
	}

	private touch(kept: Kept, now: number): void {
		kept.touched = now;
		kept.hulk.by = undefined;
		kept.until = Math.max(kept.until, now + SALVAGE.worked * 1000);
	}

	/** Has a ship that nobody is playing cut tons off a wreck, or stop with 0. Returns whether there's any of it left. */
	strip(system: string, id: string, by: string, tons: number): boolean {
		const kept = this.kept(system, id);
		if (!kept) return false;
		kept.hulk.left = Math.max(0, kept.hulk.left - tons / salvageIn(kept.hulk.shipClass));
		kept.hulk.by = tons ? [by] : undefined;
		if (!kept.hulk.left) this.take(system, id);
		return !!kept.hulk.left;
	}

	/** Shows ships at work on a wreck, without anything coming off it. */
	pickAt(system: string, id: string, by: string[]): void {
		const kept = this.kept(system, id);
		if (kept) kept.hulk.by = by.length ? by : undefined;
	}

	/** Hooks a wreck to someone's tow line. They can only have one. */
	hook(system: string, id: unknown, by: string, now = Date.now()): Hulk | null {
		const kept = this.kept(system, id);
		if (!kept || kept.since > now || (kept.hulk.tow && kept.hulk.tow !== by)) return null;
		if (this.towedBy(system, by, now)) return null;
		const { x, y, vx, vy, angle } = this.shown(kept, now);
		Object.assign(kept.hulk, { x, y, vx, vy, angle, tow: by, by: undefined });
		kept.moved = now;
		return this.shown(kept, now);
	}

	/** Moves a wreck that's being towed. */
	move(system: string, id: string, to: CrateMotion & { angle: number }, now = Date.now()): void {
		const kept = this.kept(system, id);
		if (!kept) return;
		const { x, y, vx, vy, angle } = to;
		Object.assign(kept.hulk, { x, y, vx, vy, angle });
		kept.moved = now;
	}

	unhook(system: string, id: string, now = Date.now()): Hulk | null {
		const kept = this.kept(system, id);
		if (!kept) return null;
		kept.hulk.tow = undefined;
		this.touch(kept, now);
		return this.shown(kept, now);
	}

	towedBy(system: string, by: string, now = Date.now()): Hulk | null {
		const kept = this.systems.get(system)?.find(({ hulk }) => hulk.tow === by);
		return kept ? this.shown(kept, now) : null;
	}

	/** Takes the wreck behind a pilot who jumps out along with them. Returns its ID. */
	lift(system: string, by: string): string | null {
		const kept = this.systems.get(system)?.find(({ hulk }) => hulk.tow === by);
		if (!kept) return null;
		this.take(system, kept.hulk.id);
		this.away.set(by, kept);
		return kept.hulk.id;
	}

	/** Puts it behind them again in the system they come out in. */
	lower(system: string, by: string, at: CrateMotion & { angle: number }, now = Date.now()) {
		const kept = this.away.get(by);
		if (!kept) return null;
		this.away.delete(by);
		const { x, y, vx, vy, angle } = at;
		Object.assign(kept.hulk, { x, y, vx, vy, angle });
		kept.moved = now;
		this.put(system, kept);
		return this.shown(kept, now);
	}

	/** Loses the wreck of a pilot who went between systems and didn't come out. */
	forget(by: string): void {
		this.away.delete(by);
	}

	take(system: string, id: string): void {
		const left = (this.systems.get(system) ?? []).filter(({ hulk }) => hulk.id !== id);
		if (left.length) this.systems.set(system, left);
		else this.systems.delete(system);
	}

	/** Takes away the wrecks whose time is up, and returns their IDs by system. */
	expire(now = Date.now()): Map<string, string[]> {
		const gone = new Map<string, string[]>();
		for (const [system, all] of this.systems) {
			const ids = all.filter(({ hulk, until }) => !hulk.tow && now >= until).map((one) => one.hulk.id);
			if (!ids.length) continue;
			gone.set(system, ids);
			for (const id of ids) this.take(system, id);
		}
		return gone;
	}

	/** The wrecks that ships nobody is playing can have: fresh ones that no player has got to in time. */
	unclaimed(system: string, now = Date.now()): Hulk[] {
		return (this.systems.get(system) ?? [])
			.filter(
				({ hulk, since, touched }) =>
					!hulk.old &&
					!hulk.tow &&
					now - since >= WRECKS_FIRST.new &&
					now - touched >= WRECKS_FIRST.touched
			)
			.map((kept) => this.shown(kept, now));
	}

	/** The wrecks of ships that were just lost, even those that players have to themselves for now. */
	fresh(system: string, now = Date.now()): Hulk[] {
		return this.in(system, now).filter(({ old, tow }) => !old && !tow);
	}

	clear(system: string): void {
		this.systems.delete(system);
		this.stocked.delete(system);
	}
}
