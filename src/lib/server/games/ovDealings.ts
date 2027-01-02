import { magazinesOf, readRounds } from '$lib/data/orbitalVelocity/ammo';
import { GAMBLING, isStake, isTable, throwDice } from '$lib/data/orbitalVelocity/barDice';
import { hearOut, noteFrom, turnAt } from '$lib/data/orbitalVelocity/barLife';
import { roundAt, withRound } from '$lib/data/orbitalVelocity/barRounds';
import { crewAfterDay, crewBonus, plunderedCredits } from '$lib/data/orbitalVelocity/crew';
import { dealsWithoutShip, dealsWithShip, refitBill } from '$lib/data/orbitalVelocity/deals';
import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { fishBuyerAt } from '$lib/data/orbitalVelocity/fishBuyers';
import { canFish, FISHING } from '$lib/data/orbitalVelocity/fishing';
import { LIGHTNING_ROD } from '$lib/data/orbitalVelocity/gasClouds';
import { formatCredits, GOODS, isGood } from '$lib/data/orbitalVelocity/goods';
import { cantSell } from '$lib/data/orbitalVelocity/hangar';
import {
	contrabandFor,
	discountAt,
	shipDiscountAt,
	fineFor,
	LAW,
	pardonCost,
	portBribe,
	portFaction,
	ratingOf,
	repairsCost,
	salaryOf,
	shipBribe,
	smuggledPast
} from '$lib/data/orbitalVelocity/law';
import {
	afterLesson,
	isLanguage,
	LEARNING,
	SPEECH,
	speakingOdds,
	wordLearned,
	voiceOf
} from '$lib/data/orbitalVelocity/languages';
import { fishFits, roomFor } from '$lib/data/orbitalVelocity/missions';
import { bootyOf, cratesOf, gearOf, PLUNDER } from '$lib/data/orbitalVelocity/plunder';
import { withRockFind } from '$lib/data/orbitalVelocity/rockFinds';
import { hushedCargo, SHAKEDOWN, shakedownPay } from '$lib/data/orbitalVelocity/shakedown';
import { MOST_SPARES, spareName } from '$lib/data/orbitalVelocity/spares';
import {
	afterPaying,
	boughtIn,
	cantBuyOutfit,
	cantBuyShip,
	isLicense,
	licenseRefused,
	LICENSE_TECH,
	LICENSES,
	swapCost,
	techOf
} from '$lib/data/orbitalVelocity/prices';
import {
	noteFromHail,
	noteFromLetter,
	toTranslate,
	withNote
} from '$lib/data/orbitalVelocity/notes';
import { isDerelict } from '$lib/data/orbitalVelocity/projects';
import { effectsOf, OUTFITS, spareMass } from '$lib/data/orbitalVelocity/outfits';
import { counted, feltBy } from '$lib/data/orbitalVelocity/record';
import { isPatrolCaptain, isUnscannable } from '$lib/data/orbitalVelocity/shipCareers';
import { isShipClass, SHIPS } from '$lib/data/orbitalVelocity/ships';
import { canWear, COSMETICS, isCosmetic, withWorn } from '$lib/data/orbitalVelocity/cosmetics';
import { cantDemand, TRIBUTE, tributeDue, wavesOf } from '$lib/data/orbitalVelocity/tribute';
import type {
	AdriftCrate,
	BarNote,
	FactionId,
	GoodId,
	Mission,
	OrbitalVelocityServerMessage,
	PilotSave,
	SavedShip,
	ShipClassId,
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
	'fish',
	'sell-fish',
	'round',
	'pay',
	'shakedown',
	'robbed',
	'tribute',
	'met',
	'lesson',
	'speak',
	'gamble',
	'note',
	'heard',
	'translate',
	'cosmetic'
];

export const isDealing = (type: unknown): boolean =>
	typeof type === 'string' && DEALINGS.includes(type);

/** The least time between two reports of a kind, in ms. */
const GAP = {
	scan: 4000,
	plunder: 300,
	scoop: 120,
	/** A little less than the game waits, as messages don't all take as long. */
	charge: LIGHTNING_ROD.rest * 950,
	jettison: 120,
	pay: 800,
	robbed: 2000,
	talk: 800
};
/** The most tons one crate or one load put overboard can be. */
const MOST_SCOOP = 60;
/** How many ships that paid a bribe are remembered. */
const MOST_BRIBED = 20_000;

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
	canPay(credits: number, cost: number): boolean;
	meetsMerchant(id: string): boolean;
	restyled(id: string): void;
	/** Sets cargo from a pilot's hold adrift behind their ship. */
	jettison(id: string, good: GoodId, loads: number[]): void;
	empty(ship: string): void;
	/**
	 * A ship nobody is playing that's out flying with a pilot, and who runs the system. In the Sandbox
	 * only the pilot's game knows its class. Null for named pilots and ships that aren't there.
	 */
	shipBy(
		id: string,
		ship: unknown
	): {
		rules: FactionId | null;
		distance: number;
		shipClass?: ShipClassId;
		faction?: FactionId | null;
	} | null;
	/** Fails missions whose cargo was taken off a pilot. */
	seize(id: string, missions: Mission[]): void;
	/** A crate adrift where the pilot is. */
	crate(id: string, crate: unknown): AdriftCrate | null;
	/** Takes a crate away for everyone, or shows it again to a pilot who couldn't take it. */
	settle(id: string, crate: AdriftCrate, taken: boolean): void;
}

/** What a change of ship or of fit comes to, or why the port won't sell it. */
export function billFor(
	save: PilotSave,
	next: SavedShip,
	port: SystemObject | null
): { cost: number; ship: boolean; refused: string | null; deals: PilotSave['deals'] } {
	const old = save.ship;
	const swapped = next.shipClass !== old.shipClass;
	if (swapped) {
		const discount = port ? shipDiscountAt(port, save) : 0;
		const refused =
			cantSell(old) ??
			(port ? cantBuyShip(port, SHIPS[next.shipClass], save.licenses, save.day) : null);
		const deals = dealsWithShip(dealsWithoutShip(save.deals, old), next.shipClass, discount);
		const cost = swapCost(old, next.shipClass, discount, save.deals);
		return { cost, ship: true, refused, deals };
	}
	const discount = port ? discountAt(port, save.standing) : 0;
	const refused = port
		? (boughtIn(old, next)
				.map((id) => {
					const why = cantBuyOutfit(port, OUTFITS[id], save.licenses, save.day, save.standing);
					return why && `${OUTFITS[id].name}: ${why.toLowerCase()}`;
				})
				.find(Boolean) ?? null)
		: null;
	return { ...refitBill(save.deals, old, next, discount), ship: false, refused };
}

/** A pilot's save once a day has gone by: the ports that pay them tribute do, and so do their ranks. */
export function paidForDay(save: PilotSave): PilotSave {
	const { shipClass } = save.ship;
	const more = 1 + crewBonus(save.crew, shipClass, 'income');
	const tribute = Math.round(tributeDue(save.dominated) * more);
	const salary = Math.round(salaryOf(save) * more);
	const crew = crewAfterDay(save.crew, shipClass);
	if (!tribute && !salary) return crew === save.crew ? save : { ...save, crew };
	return {
		...save,
		crew,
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
	/** Who has already taught each pilot something, or heard them try, this visit. */
	private talked = new Map<string, Set<string>>();
	/** The port each pilot is fighting for tribute, and since when. */
	private sieges = new Map<string, { port: string; at: number }>();
	/** Ships that have paid a patrol captain. None does twice, whoever asks. */
	private bribed = new Set<string>();

	constructor(private room: DealingRoom) {}

	forget(id: string): void {
		this.plundered.delete(id);
		this.talked.delete(id);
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
				return 'crate' in update
					? this.grab(id, save, update.crate)
					: this.scoop(id, save, update.good, update.tons);
			case 'fish':
				return this.fish(id, save);
			case 'sell-fish':
				return this.sellFish(id, save);
			case 'round':
				return this.round(id, save);
			case 'pay':
				return this.pay(id, save, update);
			case 'shakedown':
				return this.shakedown(id, save, update);
			case 'robbed':
				return this.robbed(id, save, factionOf(update.faction));
			case 'tribute':
				return this.tribute(id, save, update.port, update.step);
			case 'met':
				return this.met(id, save, update.language);
			case 'lesson':
				return this.lesson(id, save, update.ship, factionOf(update.faction));
			case 'translate':
				return this.translate(id, save, update.ship, factionOf(update.faction));
			case 'speak':
				return this.speak(id, save, update);
			case 'gamble':
				return this.gamble(id, save, update.stake, update.table);
			case 'note':
				return this.note(id, save, update);
			case 'heard':
				return this.heard(id, save, update.turn);
			case 'cosmetic':
				return 'buy' in update
					? this.buyCosmetic(id, save, update.buy)
					: this.wear(id, save, update.wear, update.on === true);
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
		const refused = licenseRefused(
			license,
			faction,
			Math.round(save.standing[faction] ?? 0),
			save.ship.shipClass
		);
		if (refused) return this.room.refuse(id, refused);
		const cost = Math.round(price * (1 - discountAt(port, save.standing)));
		if (!this.room.canPay(save.credits, cost))
			return this.room.refuse(id, short(save.credits, cost));
		this.room.keep(id, {
			...save,
			credits: afterPaying(save.credits, cost),
			licenses: [...save.licenses, license]
		});
	}

	private buyCosmetic(id: string, save: PilotSave, item: unknown): void {
		const { owned, worn } = save.cosmetics;
		if (!isCosmetic(item) || owned.includes(item)) return;
		if (!this.room.meetsMerchant(id))
			return this.room.refuse(id, 'The merchant isn’t here anymore');
		const { price } = COSMETICS[item];
		if (!this.room.canPay(save.credits, price))
			return this.room.refuse(id, short(save.credits, price));
		this.room.keep(id, {
			...save,
			credits: afterPaying(save.credits, price),
			cosmetics: {
				owned: [...owned, item],
				worn: canWear(item) ? withWorn(worn, item, true) : worn
			}
		});
		this.room.restyled(id);
	}

	private wear(id: string, save: PilotSave, item: unknown, on: boolean): void {
		const { owned, worn } = save.cosmetics;
		if (!isCosmetic(item) || !owned.includes(item) || !canWear(item)) return;
		this.room.keep(id, { ...save, cosmetics: { owned, worn: withWorn(worn, item, on) } });
		this.room.restyled(id);
	}

	private bribe(id: string, save: PilotSave, portId: unknown): void {
		const system = this.room.placeOf(id)?.system;
		const port = system?.objects.find((object) => object.landable && object.id === portId);
		if (!port || !this.room.due(id, 'pay', GAP.pay)) return;
		const cost = portBribe(port, save.ship.shipClass);
		if (!this.room.canPay(save.credits, cost))
			return this.room.refuse(id, short(save.credits, cost));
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
		if (!this.room.canPay(save.credits, cost))
			return this.room.refuse(id, short(save.credits, cost));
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
		if (isUnscannable(save.ship.shipClass)) return;
		const found = contrabandFor(save, faction);
		const tons = found.goods.reduce((sum, [, held]) => sum + held, 0);
		if (!tons && !found.outfits.length)
			return this.room.send(id, { type: 'fined', faction, fine: 0, tons: 0 });
		const less = 1 - crewBonus(save.crew, save.ship.shipClass, 'fines');
		const fine = Math.min(save.credits, Math.round(fineFor(found, faction) * less));
		const cargo = { ...save.cargo };
		for (const [good] of found.goods) delete cargo[good];
		this.room.keep(id, {
			...save,
			cargo,
			credits: save.credits - fine,
			standing: feltBy(save.standing, faction, FACTIONS[faction].law.penalties.caught),
			record: counted(save.record, { timesFined: 1, finesPaid: fine })
		});
		this.room.seize(id, smuggledPast(save.missions, faction));
		this.room.send(id, { type: 'fined', faction, fine, tons });
	}

	private plunder(id: string, save: PilotSave, update: Record<string, unknown>): void {
		const { ship, shipClass, take } = update;
		const piece = take === 'gear' ? Number(update.piece) : undefined;
		const key = piece === undefined ? `${ship}:${take}` : `${ship}:gear:${piece}`;
		if (typeof ship !== 'string' || ship.length > 64 || !isShipClass(shipClass)) return;
		if (!this.room.placeOf(id)?.system || !this.room.due(id, 'plunder', GAP.plunder)) return;
		const faction = factionOf(update.faction);
		const taken = this.plundered.get(id) ?? new Set<string>();
		this.plundered.set(id, taken);
		if (taken.has(key)) return this.room.refuse(id, 'There’s nothing more of that aboard');
		const first = ![...taken].some((key) => key.startsWith(`${ship}:`));
		const booty = bootyOf(ship, shipClass, faction);
		const say = (text: string, more: { fuel?: number; emptied?: boolean } = {}) =>
			this.room.send(id, {
				type: 'plundered',
				ship,
				take: take as 'credits',
				text,
				...more,
				...(piece === undefined ? {} : { piece })
			});
		let next = save;
		if (take === 'credits') {
			if (!booty.credits) return this.room.refuse(id, 'The safe is empty');
			const credits = plunderedCredits(booty.credits, save.crew, save.ship.shipClass);
			next = {
				...save,
				credits: save.credits + credits,
				record: counted(save.record, { plunderTaken: credits })
			};
			say(`Took ${formatCredits(credits)} from the safe`);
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
			if (tons < booty.cargo.tons) say(`Took ${tons} t of ${name}. There wasn’t room for the rest`);
			else {
				this.room.empty(ship);
				say(`Took ${tons} t of ${name}`, { emptied: true });
			}
		} else if (take === 'fuel') {
			say(`Pumped ${booty.fuel / 100} jumps of fuel across`, { fuel: booty.fuel });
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
		} else if (piece !== undefined) {
			const spare = gearOf(ship, shipClass, faction)[piece];
			if (!spare) return;
			if (save.spares.length >= MOST_SPARES)
				return this.room.refuse(id, 'There are too many spares in your hold already');
			const over = spareMass(spare) - roomFor(save, null);
			if (over > 0) return this.room.refuse(id, `Needs ${over} t more space in your hold`);
			next = { ...save, spares: [...save.spares, spare] };
			say(`Took the ${spareName(spare).toLowerCase()} across to your hold`);
		} else return;
		taken.add(key);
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
		this.room.jettison(id, good, cratesOf(out));
	}

	/** Takes a crate aboard whole, for the first pilot who reaches it. */
	private grab(id: string, save: PilotSave, which: unknown): void {
		const crate = this.room.crate(id, which);
		if (!crate) return this.room.send(id, { type: 'missed' });
		const { good, tons, spare, find } = crate;
		if (find) {
			this.room.settle(id, crate, true);
			this.room.keep(id, withRockFind(save, find));
			return this.room.send(id, { type: 'scooped', good, tons, find });
		}
		const fits =
			tons <= roomFor(save, spare ? null : good) && (!spare || save.spares.length < MOST_SPARES);
		if (!fits || !this.room.due(id, 'scoop', GAP.scoop)) {
			this.room.settle(id, crate, false);
			return this.room.send(id, { type: 'scooped', good, tons: 0 });
		}
		this.room.settle(id, crate, true);
		if (!spare) return this.load(id, save, good, tons);
		this.room.keep(id, { ...save, spares: [...save.spares, spare] });
		this.room.send(id, { type: 'scooped', good, tons, spare });
	}

	private scoop(id: string, save: PilotSave, good: unknown, tons: unknown): void {
		if (!isGood(good) || typeof tons !== 'number' || !Number.isInteger(tons) || tons <= 0) return;
		if (good === LIGHTNING_ROD.good) return this.catchCharge(id, save, good, tons);
		if (tons > MOST_SCOOP || !this.room.due(id, 'scoop', GAP.scoop)) return;
		const taken = Math.min(tons, roomFor(save, good));
		if (taken <= 0) return this.room.send(id, { type: 'scooped', good, tons: 0 });
		this.load(id, save, good, taken);
	}

	/** Puts what a lightning rod made of a hit in the hold, for a ship that has one. */
	private catchCharge(id: string, save: PilotSave, good: GoodId, tons: number): void {
		if (tons !== LIGHTNING_ROD.tons || !effectsOf(save.ship).catchesLightning) return;
		if (roomFor(save, good) < tons) return this.room.send(id, { type: 'scooped', good, tons: 0 });
		if (this.room.due(id, 'charge', GAP.charge)) this.load(id, save, good, tons);
	}

	private load(id: string, save: PilotSave, good: GoodId, tons: number): void {
		this.room.keep(id, {
			...save,
			cargo: { ...save.cargo, [good]: (save.cargo[good] ?? 0) + tons },
			record: counted(save.record, { tonsScooped: tons })
		});
		this.room.send(id, { type: 'scooped', good, tons });
	}

	private fish(id: string, save: PilotSave): void {
		const place = this.room.placeOf(id);
		if (!place?.system || place.port || !canFish(save.ship.shipClass)) return;
		if (!this.room.due(id, 'fish', FISHING.gap)) return;
		const kept = fishFits(save);
		const record = counted(save.record, { fishCaught: 1 });
		this.room.keep(id, { ...save, record, fish: save.fish + (kept ? 1 : 0) });
		this.room.send(id, { type: 'caught', kept });
	}

	private sellFish(id: string, save: PilotSave): void {
		const port = this.room.placeOf(id)?.port;
		const buyer = port && fishBuyerAt(port);
		if (!buyer) return this.room.refuse(id, 'Nobody here buys space fish');
		if (!save.fish) return this.room.refuse(id, 'You have no space fish to sell');
		const credits = save.fish * buyer.price;
		this.room.keep(id, {
			...save,
			fish: 0,
			credits: save.credits + credits,
			record: counted(save.record, { tradeEarned: credits })
		});
	}

	/** Buys everyone in the bar a drink, which they need until the talk moves on to finish. */
	private round(id: string, save: PilotSave): void {
		const port = this.room.placeOf(id)?.port;
		if (!port) return this.room.refuse(id, 'There’s nobody here to buy a drink for');
		const turn = turnAt(Date.now());
		if (save.rounds.some((round) => round.port === port.id && round.turn === turn))
			return this.room.refuse(id, 'They’re still on the last round');
		const { cost } = roundAt(port);
		if (!this.room.canPay(save.credits, cost))
			return this.room.refuse(id, short(save.credits, cost));
		this.room.keep(id, {
			...save,
			credits: afterPaying(save.credits, cost),
			rounds: withRound(save.rounds, port.id, turn)
		});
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
		if (!this.room.canPay(save.credits, cost))
			return this.room.refuse(id, short(save.credits, cost));
		const paid = Math.min(cost, save.credits);
		this.room.keep(id, {
			...save,
			credits: afterPaying(save.credits, cost),
			record: why === 'bribe' ? counted(save.record, { bribesPaid: paid }) : save.record
		});
		this.room.send(id, { type: 'paid', ship, why, cost });
	}

	/** A ship with contraband aboard pays a patrol captain to forget about it. */
	private shakedown(id: string, save: PilotSave, update: Record<string, unknown>): void {
		const { ship } = update;
		if (typeof ship !== 'string' || ship.length > 64) return;
		if (!isPatrolCaptain(save.ship.shipClass) || !this.room.due(id, 'shakedown', GAP.pay)) return;
		const there = this.room.shipBy(id, ship);
		const shipClass = there?.shipClass ?? update.shipClass;
		if (!there || !isShipClass(shipClass)) return;
		const faction = there.shipClass ? there.faction : factionOf(update.faction);
		if (!hushedCargo(ship, shipClass, faction, there.rules)) return;
		if (this.bribed.has(ship)) return this.room.refuse(id, 'They’ve already paid, and won’t again');
		if (there.distance > SHAKEDOWN.reach)
			return this.room.refuse(id, 'Get closer to them to take the money');
		if (this.bribed.size >= MOST_BRIBED) this.bribed.delete(this.bribed.values().next().value!);
		this.bribed.add(ship);
		const credits = shakedownPay(shipClass);
		this.room.keep(id, { ...save, credits: save.credits + credits });
		this.room.send(id, { type: 'bribed', ship, credits });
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

	/** Whether a pilot hasn't talked to someone this way yet. From now on they have. */
	private firstTalk(id: string, key: string): boolean {
		const talked = this.talked.get(id) ?? new Set<string>();
		this.talked.set(id, talked);
		if (talked.has(key)) return false;
		talked.add(key);
		return true;
	}

	/** The pilot came across a language, which they can hear without knowing any of it. */
	private met(id: string, save: PilotSave, language: unknown): void {
		if (!isLanguage(language) || save.languages[language] !== undefined) return;
		this.room.keep(id, { ...save, languages: { ...save.languages, [language]: 0 } });
	}

	/** A ship's crew teaches the pilot a bit of their language, once each visit. */
	private lesson(id: string, save: PilotSave, ship: unknown, faction: FactionId | null): void {
		if (typeof ship !== 'string' || ship.length > 64 || !faction) return;
		if (!this.room.due(id, 'talk', GAP.talk)) return;
		const { language } = SPEECH[faction];
		const before = save.languages[language] ?? 0;
		if (before >= LEARNING.most)
			return this.room.refuse(id, 'You already speak it as well as they do');
		if (!this.firstTalk(id, `lesson:${ship}`))
			return this.room.refuse(id, 'They’ve taught you all they have time for');
		const more = 1 + crewBonus(save.crew, save.ship.shipClass, 'lessons');
		const taught = Math.round((afterLesson(before) - before) * more);
		const skill = Math.min(LEARNING.most, before + taught);
		const word = wordLearned(language, before, skill);
		this.room.keep(id, { ...save, languages: { ...save.languages, [language]: skill } });
		this.room.send(id, { type: 'taught', ship, language, skill, ...(word ? { word } : {}) });
	}

	/** A crew that has some Common goes through the pilot's notes in its language, once each visit. */
	private translate(id: string, save: PilotSave, ship: unknown, faction: FactionId | null): void {
		if (typeof ship !== 'string' || ship.length > 64 || !faction) return;
		if (!this.room.due(id, 'talk', GAP.talk)) return;
		const { language } = SPEECH[faction];
		if (voiceOf(ship, faction)?.common === 'none')
			return this.room.refuse(id, 'They don’t have the Common for it');
		const chosen = toTranslate(save, language);
		if (!chosen.length) return this.room.refuse(id, 'You have no notes for them to translate');
		if (!this.firstTalk(id, `translate:${ship}`))
			return this.room.refuse(id, 'They’ve been through enough of your notes');
		const skill = chosen.reduce((sum) => afterLesson(sum), save.languages[language] ?? 0);
		this.room.keep(id, {
			...save,
			languages: { ...save.languages, [language]: skill },
			notes: save.notes.map((note) =>
				chosen.includes(note) ? { ...note, translated: true } : note
			)
		});
		this.room.send(id, { type: 'taught', ship, language, skill, notes: chosen.length });
	}

	/** The pilot tries to win a ship or a port over in its own language. Everyone hears them out once, ports once a day. */
	private speak(id: string, save: PilotSave, update: Record<string, unknown>): void {
		const system = this.room.placeOf(id)?.system;
		const port = system?.objects.find((object) => object.landable && object.id === update.port);
		const faction = port ? portFaction(port) : factionOf(update.faction);
		const to = port ? port.id : update.ship;
		if (!faction || typeof to !== 'string' || to.length > 64) return;
		const { language } = SPEECH[faction];
		const skill = save.languages[language] ?? 0;
		const odds = speakingOdds(skill);
		if (!odds) return this.room.refuse(id, 'You don’t know enough of it to say anything yet');
		if (!this.room.due(id, 'talk', GAP.talk)) return;
		if (!this.firstTalk(id, `speak:${to}${port ? `:${save.day}` : ''}`))
			return this.room.refuse(id, 'They’ve heard you try already');
		const worked = Math.random() < odds;
		if (worked)
			this.room.keep(id, {
				...save,
				languages: { ...save.languages, [language]: Math.min(LEARNING.most, skill + 1) },
				standing:
					(save.standing[faction] ?? 0) < LEARNING.mostFavor
						? feltBy(save.standing, faction, LEARNING.favor)
						: save.standing
			});
		this.room.send(id, { type: 'spoke', to, language, worked });
		if (worked && port) this.room.send(id, { type: 'cleared', port: port.id });
	}

	/** What a pilot asked to write down, or null if it isn't there to be. */
	private noteOf(
		id: string,
		save: PilotSave,
		update: Record<string, unknown>
	): Omit<BarNote, 'day'> | null {
		const { system, port } = this.room.placeOf(id) ?? {};
		if (!system) return null;
		if ('said' in update) return noteFromHail(update, system);
		if (!port) return null;
		const { letter, turn, line } = update;
		if (letter === undefined)
			return noteFrom(system, port, { turn, line }, Date.now(), save.rounds);
		const here = port.postOffice && !isDerelict(port);
		const had = here && save.mail.find(({ id }) => id === letter);
		return had ? noteFromLetter(had, port, system) : null;
	}

	private note(id: string, save: PilotSave, update: Record<string, unknown>): void {
		const { forget, pin, on } = update;
		if (pin !== undefined) {
			const notes = save.notes.map((note) =>
				note.id === pin ? { ...note, pinned: on === true || undefined } : note
			);
			return this.room.keep(id, { ...save, notes });
		}
		if (forget !== undefined) {
			const notes = save.notes.filter((note) => note.id !== forget);
			if (notes.length < save.notes.length) this.room.keep(id, { ...save, notes });
			return;
		}
		const note = this.noteOf(id, save, update);
		if (!note) return this.room.refuse(id, 'Nobody remembers saying that');
		if (save.notes.some((kept) => kept.id === note.id)) return;
		const notes = withNote(save.notes, { ...note, day: save.day });
		if (!notes)
			return this.room.refuse(
				id,
				'Your notes are full and all of them are pinned. Unpin one first'
			);
		this.room.keep(id, { ...save, notes });
	}

	/** The pilot has heard everything in the bar, and won't have to wait for it again. */
	private heard(id: string, save: PilotSave, turn: unknown): void {
		const port = this.room.placeOf(id)?.port;
		if (!port) return;
		const talk = hearOut(save.talk, { port: port.id, turn }, Date.now());
		if (talk) this.room.keep(id, { ...save, talk });
	}

	private gamble(id: string, save: PilotSave, stake: unknown, table: unknown): void {
		const port = this.room.placeOf(id)?.port;
		if (!port) return this.room.refuse(id, 'The table is in the bar');
		if (!isStake(stake) || !isTable(table) || !this.room.due(id, 'gamble', GAMBLING.gapMs)) return;
		if (stake > save.credits) return this.room.refuse(id, short(save.credits, stake));
		const { pays, ...thrown } = throwDice(table);
		const won = Math.round(stake * pays);
		this.room.keep(id, {
			...save,
			credits: save.credits - stake + won,
			record: counted(save.record, {
				gamesPlayed: 1,
				gambleWon: Math.max(0, won - stake),
				gambleLost: Math.max(0, stake - won)
			})
		});
		this.room.send(id, { type: 'gambled', table, stake, won, ...thrown });
	}
}
