import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { towLength, trail } from '$lib/orbitalVelocity/tow';
import type { Hulk, ShipClassId, StarSystem } from '$lib/types/orbitalVelocity';
import type { Trader, Traffic } from './orbitalVelocityTraffic';
import type { Hulks } from './ovHulks';

export const SALVAGERS = {
	/** How many fresh wrecks it takes for word to get around, and seconds until someone turns up. */
	from: 3,
	comes: [15, 45] as [number, number],
	/** The chance that someone does, and seconds until the next chance. A pilot with salvage tools of their own mostly has the place to themselves. */
	chance: 0.9,
	again: 90,
	rivals: { chance: 0.25, again: 300 },
	/** A ship for every this many wrecks, up to the most. */
	each: 3,
	most: 3,
	/** Tons one cuts in a second, and how close to a wreck's hull it works, in pixels. */
	rate: 5,
	reach: 170,
	/** The chance that one tows a wreck off once it gets there, rather than cutting it up. */
	tows: 0.35,
	/** Seconds one stays at it before it goes home. */
	stays: 15 * 60,
	/** Seconds between two rounds of work, and between two times that players hear how it's going. */
	every: 1,
	tells: 2
};

/** How they hang around a fight, in pixels from the ships in it. */
export const LURKING = {
	/** Where they wait, and how close a fight can get before they back off. */
	ring: [650, 1050] as [number, number],
	shy: 500,
	/** How far from a fight a wreck is safe to work on. */
	dares: 700,
	/** Seconds between two moves, the least between two when a fight is too close, and until one that has gone quiet is over. */
	moves: [4, 9] as [number, number],
	startled: 2,
	quiet: 8
};

/** Around a pilot who just lost their ship: how far off salvage ships come from, and the most seconds they pick at it. */
export const FEAST = { reach: 6000, most: 10 * 60 };

/** What they fly, by how common it is. */
const FLOWN: [ShipClassId, number][] = [
	['magpie', 5],
	['grizzly', 1]
];

interface Place {
	x: number;
	y: number;
}

interface Job {
	hulk: string | null;
	tows: boolean;
	since: number;
	/** When it last moved and next moves while it waits, and which way around it goes. */
	moved: number;
	moves: number;
	side: 1 | -1;
}

/** What's going on in a system, as its pilots' browsers tell. */
export interface Goings {
	/** The traffic that's in a fight. */
	busy: ReadonlySet<string>;
	/** Where the ships are that are fighting. */
	fights: Place[];
	/** Whether a pilot here has salvage tools. */
	rivals: boolean;
}

interface Site {
	comes: number | null;
	at: number;
	toldAt: number;
	/** Until when nobody else comes. */
	passes: number;
	/** Where the last fight was, and until when it counts. */
	fights: Place[];
	calmAt: number;
	/** The wreck of a pilot who's looking at it, which they all go for. */
	feast: { hulk: string; pilot: string; until: number } | null;
	crew: Map<string, Job>;
}

interface Room {
	tell(system: string, hulks: Hulk[], gone?: string[]): void;
}

const between = ([min, max]: [number, number]) => min + Math.random() * (max - min);

const far = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.y - b.y);

const newJob = (now: number): Job => ({
	hulk: null,
	tows: false,
	since: now,
	moved: 0,
	moves: 0,
	side: Math.random() < 0.5 ? 1 : -1
});

const newSite = (now: number): Site => ({
	comes: null,
	at: now,
	toldAt: 0,
	passes: 0,
	fights: [],
	calmAt: 0,
	feast: null,
	crew: new Map()
});

function shipFor(): ShipClassId {
	let left = Math.random() * FLOWN.reduce((sum, [, share]) => sum + share, 0);
	return FLOWN.find(([, share]) => (left -= share) < 0)?.[0] ?? FLOWN[0][0];
}

/** Brings salvage ships to where a lot of ships were just destroyed, and has them cut up or tow away what's left. */
export class Salvagers {
	private sites = new Map<string, Site>();

	constructor(
		private hulks: Hulks,
		private room: Room
	) {}

	/** Whether a ship came here for the wrecks. */
	works(system: string, trader: string): boolean {
		return !!this.sites.get(system)?.crew.has(trader);
	}

	/** Has every salvage ship around go for the wreck of a pilot who just lost their ship. */
	feast(system: string, wreck: Hulk, pilot: string, traffic: Traffic, now = Date.now()): void {
		const crew = traffic.salvagersNear(wreck, FEAST.reach);
		if (!crew.length) return;
		const site = this.sites.get(system) ?? newSite(now);
		this.sites.set(system, site);
		for (const { id } of crew) if (!site.crew.has(id)) site.crew.set(id, newJob(now));
		site.feast = { hulk: wreck.id, pilot, until: now + FEAST.most * 1000 };
	}

	/** Lets them get back to what they were doing once the pilot has a ship again. */
	feastOver(pilot: string): void {
		for (const { feast } of this.sites.values()) if (feast?.pilot === pilot) feast.until = 0;
	}

	step(
		system: StarSystem,
		traffic: Traffic,
		{ busy, fights, rivals }: Goings,
		now = Date.now()
	): void {
		const { id } = system;
		const wrecks = this.hulks.unclaimed(id, now);
		const fresh = this.hulks.fresh(id, now);
		let site = this.sites.get(id);
		if (!site) {
			if (fresh.length < SALVAGERS.from) return;
			site = newSite(now);
			this.sites.set(id, site);
		}
		this.haul(id, site, traffic, now);
		if (now < site.at) return;
		const seconds = Math.min(3, (now - site.at) / 1000 + SALVAGERS.every);
		site.at = now + SALVAGERS.every * 1000;
		if (fights.length) {
			site.fights = fights;
			site.calmAt = now + LURKING.quiet * 1000;
		} else if (now >= site.calmAt) site.fights = [];
		if (!site.crew.size && fresh.length < SALVAGERS.from) {
			if (!fresh.length) this.sites.delete(id);
			site.comes = null;
			return;
		}
		if (!site.crew.size) {
			if (site.comes === null) {
				if (now < site.passes) return;
				const { chance, again } = rivals ? SALVAGERS.rivals : SALVAGERS;
				if (Math.random() < chance) site.comes = now + between(SALVAGERS.comes) * 1000;
				else site.passes = now + again * 1000;
			} else if (now >= site.comes) this.send(site, fresh.length, traffic, now);
			return;
		}
		if (site.feast && this.feed(id, site, site.feast, traffic, busy, now)) return;
		this.work(id, site, traffic, wrecks, fresh, busy, seconds, now);
	}

	private send(site: Site, wrecks: number, traffic: Traffic, now: number): void {
		site.comes = null;
		const count = Math.min(SALVAGERS.most, Math.ceil(wrecks / SALVAGERS.each));
		for (let i = 0; i < count; i++) {
			const trader = traffic.salvager(shipFor(), now);
			if (trader) site.crew.set(trader.id, newJob(now));
		}
	}

	/** Keeps towed wrecks behind their ships, and takes them away once those have docked or jumped out. */
	private haul(system: string, site: Site, traffic: Traffic, now: number): void {
		for (const [id, job] of site.crew) {
			const trader = traffic.traders.find((one) => one.id === id);
			const hulk = job.hulk && this.hulks.towedBy(system, id, now);
			if (!hulk) continue;
			if (!trader) {
				const loose = this.hulks.unhook(system, hulk.id, now);
				if (loose) this.room.tell(system, [loose]);
				continue;
			}
			if (trader.plan.kind === 'wait' || trader.plan.kind === 'jump') {
				this.hulks.take(system, hulk.id);
				this.room.tell(system, [], [hulk.id]);
				site.crew.delete(id);
				continue;
			}
			const place = { ...trader.ship };
			trail(
				place,
				SHIPS[hulk.shipClass].stats.length,
				trader.ship,
				SHIPS[trader.ship.shipClass].stats.length
			);
			this.hulks.move(system, hulk.id, place, now);
		}
	}

	/** Has them all pick at one wreck. Returns whether they're still at it. */
	private feed(
		system: string,
		site: Site,
		{ hulk: id, until }: NonNullable<Site['feast']>,
		traffic: Traffic,
		busy: ReadonlySet<string>,
		now: number
	): boolean {
		const hulk = this.hulks.find(system, id, now);
		if (!hulk || hulk.tow || now >= until) {
			site.feast = null;
			for (const job of site.crew.values()) job.hulk = null;
			this.hulks.pickAt(system, id, []);
			if (hulk) this.room.tell(system, [this.hulks.find(system, id, now)!]);
			return false;
		}
		const at: string[] = [];
		const crew = [...site.crew].flatMap(([one, job]) => {
			const trader = traffic.traders.find((other) => other.id === one);
			if (!trader) site.crew.delete(one);
			const away = !trader || trader.ship.jumping || trader.plan.kind === 'jump' || busy.has(one);
			return away || this.hulks.towedBy(system, one, now) ? [] : [{ trader, job }];
		});
		crew.forEach(({ trader, job }, i) => {
			if (job.hulk !== id) {
				if (job.hulk) this.hulks.strip(system, job.hulk, trader.id, 0);
				Object.assign(job, { hulk: id, tows: false });
				const first = Math.atan2(crew[0].trader.ship.x - hulk.x, hulk.y - crew[0].trader.ship.y);
				const way = first + (i * Math.PI * 2) / crew.length;
				this.approach(system, trader, hulk, false, traffic, now, way);
			} else if (far(trader.ship, hulk) <= this.reachOf(trader, hulk)) at.push(trader.id);
			else if (trader.plan.kind !== 'patrol' || trader.plan.rest)
				this.approach(system, trader, hulk, false, traffic, now);
		});
		if (hulk.age < 0 || now - site.toldAt < SALVAGERS.tells * 1000) return true;
		site.toldAt = now;
		this.hulks.pickAt(system, id, at);
		this.room.tell(system, [this.hulks.find(system, id, now)!]);
		return true;
	}

	/** Has a ship wait around a fight, or around wrecks that aren't free yet: closer, farther and around it, but never into it. */
	private lurk({ id, ship }: Trader, job: Job, around: Place[], traffic: Traffic, now: number): void {
		const middle = {
			x: around.reduce((sum, { x }) => sum + x, 0) / around.length,
			y: around.reduce((sum, { y }) => sum + y, 0) / around.length
		};
		const startled = around.some((one) => far(one, ship) < LURKING.shy);
		if (now < (startled ? job.moved + LURKING.startled * 1000 : job.moves)) return;
		job.moved = now;
		job.moves = now + between(LURKING.moves) * 1000;
		if (Math.random() < 0.25) job.side = job.side === 1 ? -1 : 1;
		const bearing = Math.atan2(ship.x - middle.x, middle.y - ship.y);
		const way = bearing + (startled ? 0 : job.side * between([0.2, 0.6]));
		const gap = startled ? LURKING.ring[1] : between(LURKING.ring);
		const spot = { ...middle };
		while (around.some((one) => far(one, spot) < gap)) {
			spot.x += Math.sin(way) * 50;
			spot.y -= Math.cos(way) * 50;
		}
		traffic.goTo(id, spot, now);
	}

	/** How far from the middle of a wreck a ship can work on it. */
	private reachOf({ ship }: Trader, { shipClass }: Hulk): number {
		const [own, length] = [ship.shipClass, shipClass].map((one) => SHIPS[one].stats.length);
		return (own + length) / 2 + SALVAGERS.reach;
	}

	private work(
		system: string,
		site: Site,
		traffic: Traffic,
		wrecks: Hulk[],
		fresh: Hulk[],
		busy: ReadonlySet<string>,
		seconds: number,
		now: number
	): void {
		const safe = wrecks.filter((one) => site.fights.every((at) => far(at, one) > LURKING.dares));
		const claimed = new Set([...site.crew.values()].map(({ hulk }) => hulk));
		const open = (own: Job) =>
			fresh.filter((one) => ![...site.crew.values()].some((job) => job !== own && job.hulk === one.id));
		const changed: Hulk[] = [];
		const gone: string[] = [];
		for (const [id, job] of site.crew) {
			const trader = traffic.traders.find((one) => one.id === id);
			if (!trader) {
				site.crew.delete(id);
				if (job.hulk && this.hulks.strip(system, job.hulk, id, 0))
					changed.push(this.hulks.find(system, job.hulk, now)!);
				continue;
			}
			if (trader.ship.jumping || trader.plan.kind === 'jump' || busy.has(id)) continue;
			if (this.hulks.towedBy(system, id, now)) continue;
			let hulk = safe.find((one) => one.id === job.hulk);
			if (!hulk) {
				if (job.hulk && this.hulks.strip(system, job.hulk, id, 0))
					changed.push(this.hulks.find(system, job.hulk, now)!);
				job.hulk = null;
				const free = safe.filter((one) => !claimed.has(one.id));
				const late = now - job.since > SALVAGERS.stays * 1000;
				hulk = late ? undefined : this.closest(trader, free);
				const left = open(job);
				const around = site.fights.length ? site.fights : left;
				if (!hulk && !late && left.length) {
					this.lurk(trader, job, around, traffic, now);
					continue;
				}
				if (!hulk) {
					site.crew.delete(id);
					traffic.moveOn(id, now);
					continue;
				}
				job.hulk = hulk.id;
				job.tows = Math.random() < SALVAGERS.tows;
				claimed.add(hulk.id);
				this.approach(system, trader, hulk, job.tows, traffic, now);
				continue;
			}
			if (far(trader.ship, hulk) > this.reachOf(trader, hulk)) {
				if (trader.plan.kind !== 'patrol' || trader.plan.rest)
					this.approach(system, trader, hulk, job.tows, traffic, now);
				continue;
			}
			if (job.tows) {
				const hooked = this.hulks.hook(system, hulk.id, id, now);
				if (!hooked) continue;
				changed.push(hooked);
				traffic.headHome(id, now);
				continue;
			}
			if (this.hulks.strip(system, hulk.id, id, SALVAGERS.rate * seconds))
				changed.push(this.hulks.find(system, hulk.id, now)!);
			else gone.push(hulk.id);
		}
		const news = gone.length || changed.some(({ tow }) => tow);
		if (!news && now - site.toldAt < SALVAGERS.tells * 1000) return;
		if (!changed.length && !gone.length) return;
		site.toldAt = now;
		this.room.tell(system, changed, gone);
	}

	private closest({ ship }: Trader, hulks: Hulk[]): Hulk | undefined {
		const away = ({ x, y }: Hulk) => Math.hypot(x - ship.x, y - ship.y);
		return hulks.sort((a, b) => away(a) - away(b))[0];
	}

	/** Sends a ship up beside a wreck, or right up to its end for one that it tows. */
	private approach(
		system: string,
		trader: Trader,
		{ id, shipClass, ...last }: Hulk,
		tows: boolean,
		traffic: Traffic,
		now: number,
		way = Math.atan2(trader.ship.x - last.x, last.y - trader.ship.y)
	): void {
		const [own, length] = [trader.ship.shipClass, shipClass].map((one) => SHIPS[one].stats.length);
		const out = tows ? towLength(own, length) : (own + length) / 2 + SALVAGERS.reach * 0.1;
		const at = () => this.hulks.find(system, id) ?? last;
		traffic.goTo(
			trader.id,
			{
				get x() {
					return at().x + Math.sin(way) * out;
				},
				get y() {
					return at().y - Math.cos(way) * out;
				}
			},
			now
		);
	}

	forget(system: string): void {
		this.sites.delete(system);
	}
}
