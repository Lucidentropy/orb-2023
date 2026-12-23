import { magazinesOf, readRounds } from '$lib/data/orbitalVelocity/ammo';
import { GAMBLING, isStake, throwDice } from '$lib/data/orbitalVelocity/barLife';
import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { formatCredits, GOODS, isGood } from '$lib/data/orbitalVelocity/goods';
import {
	contrabandFor,
	discountAt,
	fineFor,
	LAW,
	pardonCost,
	portBribe,
	portFaction,
	ratingOf,
	repairsCost,
	salaryOf,
	shipBribe
} from '$lib/data/orbitalVelocity/law';
import { roomFor } from '$lib/data/orbitalVelocity/missions';
import { bootyOf, PLUNDER } from '$lib/data/orbitalVelocity/plunder';
import {
	afterPaying,
	boughtIn,
	canPay,
	cantBuyOutfit,
	cantBuyShip,
	isLicense,
	licenseRefused,
	LICENSE_TECH,
	LICENSES,
	refitCost,
	swapCost,
	techOf
} from '$lib/data/orbitalVelocity/prices';
import { OUTFITS } from '$lib/data/orbitalVelocity/outfits';
import { counted, feltBy } from '$lib/data/orbitalVelocity/record';
import { isShipClass, SHIPS } from '$lib/data/orbitalVelocity/ships';
import { cantDemand, TRIBUTE, tributeDue, wavesOf } from '$lib/data/orbitalVelocity/tribute';
import type {
	FactionId,
	OrbitalVelocityServerMessage,
	PilotSave,
	SavedShip,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';

const DEALINGS = [
	'license',
	'bribe',
	'pardon',
	'scanned',
	'plunder',
	'jettison',
	'scoop',
	'pay',
	'robbed',
	'tribute',
	'gamble'
];

export const isDealing = (type: unknown): boolean =>
	typeof type === 'string' && DEALINGS.includes(type);

/** The least time between two reports of a kind, in ms. */
const GAP = { scan: 4000, plunder: 300, scoop: 120, jettison: 120, pay: 800, robbed: 2000 };
/** The most tons one crate or one load put overboard can be. */
const MOST_SCOOP = 60;

const factionOf = (value: unknown): FactionId | null =>
	typeof value === 'string' && Object.hasOwn(FACTIONS, value) ? (value as FactionId) : null;

const short = (credits: number, cost: number) =>
	`Costs ${formatCredits(cost)}, and you have ${formatCredits(credits)}`;

/** What the room gives the dealings to work with. */
export interface DealingRoom {
	saveOf(id: string): PilotSave | null;
	/** Where a pilot is: their system, and the port they're landed at. */
	placeOf(id: string): { system: StarSystem | null; port: SystemObject | null } | null;
	keep(id: string, save: PilotSave): void;
	refuse(id: string, text: string): void;
	send(id: string, message: OrbitalVelocityServerMessage): void;
	due(id: string, kind: string, gap: number): boolean;
}

/** What a change of ship or of fit comes to, or why the port won't sell it. */
export function billFor(
	save: PilotSave,
	next: SavedShip,
	port: SystemObject | null
): { cost: number; ship: boolean; refused: string | null } {
	const old = save.ship;
	const swapped = next.shipClass !== old.shipClass;
	const discount = port ? discountAt(port, save.standing) : 0;
	if (swapped) {
		const refused = port ? cantBuyShip(port, SHIPS[next.shipClass], save.licenses, save.day) : null;
		return { cost: swapCost(old, next.shipClass, discount), ship: true, refused };
	}
	const refused = port
		? (boughtIn(old, next)
				.map((id) => {
					const why = cantBuyOutfit(port, OUTFITS[id], save.licenses, save.day);
					return why && `${OUTFITS[id].name}: ${why.toLowerCase()}`;
				})
				.find(Boolean) ?? null)
		: null;
	return { cost: refitCost(old, next, discount), ship: false, refused };
}

/** A pilot's save once a day has gone by: the ports that pay them tribute do, and so do their ranks. */
export function paidForDay(save: PilotSave): PilotSave {
	const tribute = tributeDue(save.dominated);
	const salary = salaryOf(save);
	if (!tribute && !salary) return save;
	return {
		...save,
		credits: save.credits + tribute + salary,
		record: counted(save.record, { tributePaid: tribute, salaryPaid: salary })
	};
}

/**
 * Dealings with ports, patrols and other ships. What happens in space only happens in the pilot's
 * own browser, so who was scanned, boarded, robbed or beaten is taken on trust, with a gap between
 * reports of a kind and each ship only plundered once.
 */
export class Dealings {
	/** What each pilot has already taken off each ship this visit. */
	private plundered = new Map<string, Set<string>>();
	/** The port each pilot is fighting for tribute, and since when. */
	private sieges = new Map<string, { port: string; at: number }>();

	constructor(private room: DealingRoom) {}

	forget(id: string): void {
		this.plundered.delete(id);
		this.sieges.delete(id);
	}

	handle(id: string, update: Record<string, unknown>): void {
		const save = this.room.saveOf(id);
		if (!save) return;
		switch (update.type) {
			case 'license':
				return this.license(id, save, update.license);
			case 'bribe':
				return this.bribe(id, save, update.port);
			case 'pardon':
				return this.pardon(id, save);
			case 'scanned':
				return this.scanned(id, save, factionOf(update.faction));
			case 'plunder':
				return this.plunder(id, save, update);
			case 'jettison':
				return this.jettison(id, save, update.good, update.tons);
			case 'scoop':
				return this.scoop(id, save, update.good, update.tons);
			case 'pay':
				return this.pay(id, save, update);
			case 'robbed':
				return this.robbed(id, save, factionOf(update.faction));
			case 'tribute':
				return this.tribute(id, save, update.port, update.step);
			case 'gamble':
				return this.gamble(id, save, update.stake);
		}
	}

	private license(id: string, save: PilotSave, license: unknown): void {
		const port = this.room.placeOf(id)?.port;
		if (!port) return this.room.refuse(id, 'You need to be landed to buy a license');
		if (!isLicense(license) || save.licenses.includes(license)) return;
		const { price } = LICENSES[license];
		if (price === null) return;
		const faction = portFaction(port);
		if (!faction || techOf(port) < LICENSE_TECH)
			return this.room.refuse(id, 'There’s no licensing office here');
		// Rounded as the Port office shows it.
		const refused = licenseRefused(license, faction, Math.round(save.standing[faction] ?? 0));
		if (refused) return this.room.refuse(id, refused);
		const cost = Math.round(price * (1 - discountAt(port, save.standing)));
		if (!canPay(save.credits, cost)) return this.room.refuse(id, short(save.credits, cost));
		this.room.keep(id, {
			...save,
			credits: afterPaying(save.credits, cost),
			licenses: [...save.licenses, license]
		});
	}

	private bribe(id: string, save: PilotSave, portId: unknown): void {
		const system = this.room.placeOf(id)?.system;
		const port = system?.objects.find((object) => object.landable && object.id === portId);
		if (!port || !this.room.due(id, 'pay', GAP.pay)) return;
		const cost = portBribe(port, save.ship.shipClass);
		if (!canPay(save.credits, cost)) return this.room.refuse(id, short(save.credits, cost));
		this.room.keep(id, {
			...save,
			credits: afterPaying(save.credits, cost),
			record: counted(save.record, { bribesPaid: Math.min(cost, save.credits) })
		});
		this.room.send(id, { type: 'cleared', port: port.id });
	}

	private pardon(id: string, save: PilotSave): void {
		const port = this.room.placeOf(id)?.port;
		const faction = port && portFaction(port);
		if (!port || !faction) return this.room.refuse(id, 'There’s nobody here to settle it with');
		const cost = pardonCost(port, save.standing);
		if (!cost) return;
		if (!canPay(save.credits, cost)) return this.room.refuse(id, short(save.credits, cost));
		this.room.keep(id, {
			...save,
			credits: afterPaying(save.credits, cost),
			standing: { ...save.standing, [faction]: 0 },
			record: counted(save.record, { bribesPaid: Math.min(cost, save.credits) })
		});
	}

	/** A patrol looked through the hold: contraband is taken and fined for, and they think less of the pilot. */
	private scanned(id: string, save: PilotSave, faction: FactionId | null): void {
		if (!faction || faction === 'pirates' || !this.room.due(id, 'scan', GAP.scan)) return;
		const found = contrabandFor(save, faction);
		const tons = found.goods.reduce((sum, [, held]) => sum + held, 0);
		if (!tons && !found.outfits.length)
			return this.room.send(id, { type: 'fined', faction, fine: 0, tons: 0 });
		const fine = Math.min(save.credits, fineFor(found, faction));
		const cargo = { ...save.cargo };
		for (const [good] of found.goods) delete cargo[good];
		this.room.keep(id, {
			...save,
			cargo,
			credits: save.credits - fine,
			standing: feltBy(save.standing, faction, FACTIONS[faction].law.penalties.caught),
			record: counted(save.record, { timesFined: 1, finesPaid: fine })
		});
		this.room.send(id, { type: 'fined', faction, fine, tons });
	}

	private plunder(id: string, save: PilotSave, update: Record<string, unknown>): void {
		const { ship, shipClass, take } = update;
		if (typeof ship !== 'string' || ship.length > 64 || !isShipClass(shipClass)) return;
		if (!this.room.placeOf(id)?.system || !this.room.due(id, 'plunder', GAP.plunder)) return;
		const faction = factionOf(update.faction);
		const taken = this.plundered.get(id) ?? new Set<string>();
		this.plundered.set(id, taken);
		if (taken.has(`${ship}:${take}`))
			return this.room.refuse(id, 'There’s nothing more of that aboard');
		const first = ![...taken].some((key) => key.startsWith(`${ship}:`));
		const booty = bootyOf(ship, shipClass, faction);
		const say = (text: string, fuel?: number) =>
			this.room.send(id, {
				type: 'plundered',
				ship,
				take: take as 'credits',
				text,
				...(fuel ? { fuel } : {})
			});
		let next = save;
		if (take === 'credits') {
			if (!booty.credits) return this.room.refuse(id, 'The safe is empty');
			next = {
				...save,
				credits: save.credits + booty.credits,
				record: counted(save.record, { plunderTaken: booty.credits })
			};
			say(`Took ${formatCredits(booty.credits)} from the safe`);
		} else if (take === 'cargo') {
			if (!booty.cargo) return this.room.refuse(id, 'The hold is empty');
			const { good } = booty.cargo;
			const tons = Math.min(booty.cargo.tons, roomFor(save, good));
			if (tons <= 0) return this.room.refuse(id, 'Your hold is full');
			next = {
				...save,
				cargo: { ...save.cargo, [good]: (save.cargo[good] ?? 0) + tons },
				record: counted(save.record, { tonsScooped: tons })
			};
			const name = GOODS[good].name.toLowerCase();
			say(
				tons < booty.cargo.tons
					? `Took ${tons} t of ${name}. There wasn’t room for the rest`
					: `Took ${tons} t of ${name}`
			);
		} else if (take === 'fuel') {
			say(`Pumped ${booty.fuel / 100} jumps of fuel across`, booty.fuel);
		} else if (take === 'ammo') {
			const magazines = magazinesOf(save.ship);
			if (!booty.rounds || !magazines.some(({ left, most }) => left < most))
				return this.room.refuse(id, 'Nothing aboard fits your launchers');
			const rounds: (number | null)[] = save.ship.mounts.map(() => null);
			for (const { index, left, most } of magazines)
				rounds[index] = Math.min(most, left + Math.ceil(most * booty.rounds));
			const loaded = { ...save.ship, rounds: readRounds(save.ship, rounds) };
			if (!loaded.rounds) delete loaded.rounds;
			next = { ...save, ship: loaded };
			this.room.send(id, { type: 'rounds', rounds: loaded.rounds });
			say('Carried their spare rounds across');
		} else return;
		taken.add(`${ship}:${take}`);
		if (first)
			next = {
				...next,
				record: counted(next.record, { shipsPlundered: 1 }),
				standing:
					faction && faction !== 'pirates'
						? feltBy(next.standing, faction, PLUNDER.standing)
						: next.standing
			};
		this.room.keep(id, next);
	}

	private jettison(id: string, save: PilotSave, good: unknown, tons: unknown): void {
		if (!isGood(good) || typeof tons !== 'number' || !Number.isInteger(tons) || tons <= 0) return;
		if (!this.room.due(id, 'jettison', GAP.jettison)) return;
		const held = save.cargo[good] ?? 0;
		const out = Math.min(held, tons);
		if (!out) return;
		const cargo = { ...save.cargo, [good]: held - out };
		if (!cargo[good]) delete cargo[good];
		this.room.keep(id, {
			...save,
			cargo,
			record: counted(save.record, { tonsJettisoned: out })
		});
		this.room.send(id, { type: 'jettisoned', good, tons: out });
	}

	private scoop(id: string, save: PilotSave, good: unknown, tons: unknown): void {
		if (!isGood(good) || typeof tons !== 'number' || !Number.isInteger(tons) || tons <= 0) return;
		if (tons > MOST_SCOOP || !this.room.due(id, 'scoop', GAP.scoop)) return;
		const taken = Math.min(tons, roomFor(save, good));
		if (taken <= 0) return this.room.send(id, { type: 'scooped', good, tons: 0 });
		this.room.keep(id, {
			...save,
			cargo: { ...save.cargo, [good]: (save.cargo[good] ?? 0) + taken },
			record: counted(save.record, { tonsScooped: taken })
		});
		this.room.send(id, { type: 'scooped', good, tons: taken });
	}

	/** Pays a ship to break off, for a jump of fuel, or to patch the hull up. */
	private pay(id: string, save: PilotSave, update: Record<string, unknown>): void {
		const { ship, shipClass, why } = update;
		if (typeof ship !== 'string' || ship.length > 64 || !isShipClass(shipClass)) return;
		if (why !== 'bribe' && why !== 'fuel' && why !== 'repairs') return;
		if (!this.room.due(id, 'pay', GAP.pay)) return;
		const cost =
			why === 'bribe'
				? shipBribe(shipClass)
				: why === 'fuel'
					? LAW.fuel
					: repairsCost(save.ship.shipClass);
		if (!canPay(save.credits, cost)) return this.room.refuse(id, short(save.credits, cost));
		const paid = Math.min(cost, save.credits);
		this.room.keep(id, {
			...save,
			credits: afterPaying(save.credits, cost),
			record: why === 'bribe' ? counted(save.record, { bribesPaid: paid }) : save.record
		});
		this.room.send(id, { type: 'paid', ship, why, cost });
	}

	private robbed(id: string, save: PilotSave, faction: FactionId | null): void {
		if (!this.room.due(id, 'robbed', GAP.robbed)) return;
		this.room.keep(id, {
			...save,
			record: counted(save.record, { shipsRobbed: 1 }),
			standing:
				faction && faction !== 'pirates'
					? feltBy(save.standing, faction, FACTIONS[faction].law.penalties.robbed)
					: save.standing
		});
	}

	private tribute(id: string, save: PilotSave, portId: unknown, step: unknown): void {
		const { room } = this;
		if (step === 'release') {
			if (typeof portId !== 'string' || !save.dominated.includes(portId)) return;
			room.keep(id, { ...save, dominated: save.dominated.filter((other) => other !== portId) });
			return room.send(id, { type: 'tribute', port: portId, step: 'released' });
		}
		const system = room.placeOf(id)?.system;
		const port = system?.objects.find((object) => object.id === portId);
		if (!port) return;
		const faction = portFaction(port);
		if (step === 'demand') {
			const refused = cantDemand(port, save, ratingOf(save.record).level);
			if (refused) return room.refuse(id, refused);
			this.sieges.set(id, { port: port.id, at: Date.now() });
			if (faction)
				room.keep(id, { ...save, standing: feltBy(save.standing, faction, TRIBUTE.demand) });
			return room.send(id, { type: 'tribute', port: port.id, step: 'defended' });
		}
		if (step !== 'won') return;
		const siege = this.sieges.get(id);
		if (siege?.port !== port.id || save.dominated.includes(port.id)) return;
		if (Date.now() - siege.at < wavesOf(port) * TRIBUTE.leastWave * 1000) return;
		this.sieges.delete(id);
		room.keep(id, {
			...save,
			dominated: [...save.dominated, port.id],
			standing: faction ? feltBy(save.standing, faction, TRIBUTE.won) : save.standing,
			record: counted(save.record, { portsDominated: 1 })
		});
		room.send(id, { type: 'tribute', port: port.id, step: 'won' });
	}

	private gamble(id: string, save: PilotSave, stake: unknown): void {
		if (!this.room.placeOf(id)?.port) return this.room.refuse(id, 'The table is in the bar');
		if (!isStake(stake) || !this.room.due(id, 'gamble', GAMBLING.gapMs)) return;
		if (stake > save.credits) return this.room.refuse(id, short(save.credits, stake));
		const { won, text } = throwDice(stake);
		this.room.keep(id, {
			...save,
			credits: save.credits - stake + won,
			record: counted(save.record, {
				gamesPlayed: 1,
				gambleWon: Math.max(0, won - stake),
				gambleLost: Math.max(0, stake - won)
			})
		});
		this.room.send(id, { type: 'gambled', stake, won, text });
	}
}
