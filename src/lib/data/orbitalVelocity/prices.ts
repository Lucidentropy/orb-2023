import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type {
	FactionId,
	GameRules,
	License,
	LicenseId,
	Outfit,
	OutfitId,
	PilotSave,
	RegionKind,
	SavedShip,
	ShipClass,
	ShipClassId,
	ShipFit,
	SizeClassId,
	StarSystem,
	StationClassId,
	SystemClasses,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { CAREERS } from './careers';
import { giftsOn } from './deals';
import { FACTIONS } from './factions';
import { systemOf } from './goods';
import { OUTFITS, stockFit } from './outfits';
import { factionOf, regionOf } from './regions';
import { OPEN_TIERS } from './shipCareers';
import { SHIPS, tierOf } from './ships';
import { sizeClassOf } from './sizeClasses';
import { endsOf } from './systems/gates';
import { hasClass, outfitClass } from './systemClasses';
import { WEAPON_EDITIONS } from './weapons';

/**
 * How shipyards and outfitters charge, after Escape Velocity: a new ship costs its price less a
 * quarter of what the old one and its upgrades cost. Outfits sell back for what the pilot paid
 * (`deals.ts`).
 */
export const SHOP = {
	tradeIn: 0.25,
	/** The share of days a port has the things in stock that are right at its tech level. */
	inStock: 0.6,
	levels: 7
};

export const GIFTS = { admin: 100_000, test: 10_000 };

const STATION_TECH: Partial<Record<StationClassId, number>> = {
	starbase: 8,
	shipyard: 6,
	drydock: 8,
	fortress: 6,
	spaceport: 5,
	market: 4,
	ring: 4,
	observatory: 4,
	habitat: 3,
	wheel: 3,
	depot: 3,
	refinery: 3,
	mine: 2,
	relay: 2,
	outpost: 2,
	hulk: 2,
	diner: 5
};

const REGION_TECH: Record<RegionKind, number> = {
	core: 0,
	maker: 1,
	military: 1,
	frontier: -1,
	lawless: -1,
	science: 1,
	farm: -1,
	free: 0,
	border: -1
};

const techCache = new Map<string, number>();

/**
 * A port's tech level, 1 to 7, like a stellar's in EV: what kind of place it is, the region it's
 * in, and a little luck. It sells ships and outfits up to that level.
 */
export function techOf(port: SystemObject): number {
	const known = techCache.get(port.id);
	if (known) return known;
	const base =
		port.kind === 'station'
			? (STATION_TECH[port.stationClass] ?? 3)
			: port.kind === 'planet' && port.cities
				? 4
				: 1;
	const system = systemOf(port);
	const region = system ? REGION_TECH[regionOf(system.id)?.kind ?? 'lawless'] : 0;
	const luck = Math.floor(seededRandom(hashText(`tech:${port.id}`))() * 3) - 1;
	const tech = Math.max(port.shipyard ? 3 : 1, Math.min(SHOP.levels, base + region + luck));
	techCache.set(port.id, tech);
	return tech;
}

/** The highest tech level of a system's ports, or 1 if it has none. */
export const systemTech = ({ objects }: Pick<StarSystem, 'objects'>): number =>
	Math.max(1, ...objects.filter(({ landable }) => landable).map(techOf));

const OUTFIT_TECH = [15_000, 30_000, 60_000, 100_000, 180_000, 300_000];

/** The lowest tech level that sells an outfit: its own, or one worked out from its price. */
export function outfitTech({ tech, price }: Outfit): number {
	return tech ?? OUTFIT_TECH.filter((most) => price >= most).length + 1;
}

/** The lowest tech level that sells a ship, which is its tier. */
export const shipTech = (ship: ShipClass): number =>
	Math.max(1, Math.min(SHOP.levels, tierOf(ship)));

export const LICENSES: Record<LicenseId, License> = {
	ordnance: {
		name: 'Ordnance license',
		price: 40_000,
		about: 'For torpedoes, cruise missiles, mines and other warheads that level things.'
	},
	'heavy-weapons': {
		name: 'Heavy weapons license',
		price: 90_000,
		about: 'For main batteries and the biggest guns and turrets.'
	},
	'heavy-ships': {
		name: 'Heavy ship license',
		price: 120_000,
		about: 'For buying a size D ship of tier 4 or up.'
	},
	'capital-ships': {
		name: 'Capital ship license',
		price: 250_000,
		about:
			'For buying a size E or F ship of tier 4 or up, or one of the strongest warships. Covers size D as well.'
	},
	'mail-corps': {
		name: 'Mail Corps pass',
		price: null,
		about: 'For flying through the Mail Corps’ own wormholes, at Rivet, Muster and Shoal.',
		opens: { gates: ['rivet-mail', 'muster-mail', 'shoal-mail'] }
	},
	'gutter-pass': {
		name: 'Gutter pass',
		price: null,
		about:
			'Pirates leave you alone, unless you shoot first or somebody has paid them to find you. Their tunnels let you through too.',
		opens: { truce: ['pirates'], gates: endsOf('pirate') }
	},
	'freight-license': {
		name: 'Freight license',
		price: 80_000,
		about:
			'For flying through Tally Mercantile’s own gates, which cut most of the long hauls short.',
		from: { faction: 'gold', standing: 30 },
		opens: { gates: endsOf('freight') }
	},
	'tally-staff': {
		name: 'Tally staff pass',
		price: 0,
		about:
			'For traders who work for Tally Mercantile. Its freight gates let you through without the license, as long as you’re in a Trader class ship.',
		from: { faction: 'gold', standing: 30 },
		career: 'trader',
		opens: { gates: endsOf('freight') }
	},
	'navy-commission': {
		name: 'Navy commission',
		price: 100_000,
		about: 'For flying through Bastion’s gates, out to its posts at the far ends of the map.',
		from: { faction: 'blue', standing: 40 },
		opens: { gates: endsOf('navy') }
	},
	'research-pass': {
		name: 'Research pass',
		price: 60_000,
		about: 'For flying through Farcall’s survey gates, from Vega straight out to the border.',
		from: { faction: 'rose', standing: 30 },
		opens: { gates: endsOf('science') }
	}
};

/** The licenses that Port offices sell. */
export const SOLD_LICENSES = (Object.entries(LICENSES) as [LicenseId, License][]).flatMap(
	([id, { price, ...license }]) => (price === null ? [] : [{ ...license, id, price }])
);

/** The licenses that open a ship, port or gateway, any of which will do. None if it takes none. */
const licensesFor = (what: 'ships' | 'ports' | 'gates', id: string): LicenseId[] =>
	(Object.keys(LICENSES) as LicenseId[]).filter((license) =>
		(LICENSES[license].opens?.[what] as string[] | undefined)?.includes(id)
	);

/** Whether a license is any good in a ship, as some are only for one class. */
const worksIn = ({ career }: License, ship?: ShipClassId): boolean =>
	!career || (!!ship && SHIPS[ship].career === career);

/** The license a pilot is missing for a port or gateway, or null if nothing stops them. */
export function licenseMissing(
	what: 'ports' | 'gates',
	id: string,
	held: LicenseId[],
	ship?: ShipClassId
): License | null {
	const needed = licensesFor(what, id);
	return needed.length &&
		!needed.some((license) => held.includes(license) && worksIn(LICENSES[license], ship))
		? LICENSES[needed[0]]
		: null;
}

/** Whether a pilot holds a license that keeps a faction's ships from starting fights with them. */
export const hasTruce = (held: LicenseId[], faction: FactionId): boolean =>
	held.some((license) => LICENSES[license].opens?.truce?.includes(faction));

export const isLicense = (value: unknown): value is LicenseId =>
	typeof value === 'string' && Object.hasOwn(LICENSES, value);

/** The standing with whoever runs a port that it takes to be sold a license there. */
export const LICENSE_STANDING = 10;
/** The lowest tech level of a port that has an office for licenses. */
export const LICENSE_TECH = 4;

/** Why a faction's offices won't sell a license to a pilot with this standing, or null if they will. */
export function licenseRefused(
	id: LicenseId,
	faction: FactionId,
	level: number,
	ship?: ShipClassId
): string | null {
	const { from, career } = LICENSES[id];
	if (from && from.faction !== faction) return `Only ${FACTIONS[from.faction].name} sells this one`;
	const least = from?.standing ?? LICENSE_STANDING;
	if (level < least) return `Takes a standing of +${least} with ${FACTIONS[faction].name}`;
	if (worksIn(LICENSES[id], ship)) return null;
	return `Takes a ${CAREERS.find((one) => one.id === career)!.name} class ship`;
}

const ORDNANCE_FROM = 60_000;
const HEAVY_FROM = 140_000;

/** The license it takes to buy an outfit, if any. */
export function outfitLicense(outfit: Outfit): LicenseId | null {
	if (!outfit.weapon) return null;
	if (outfit.mount === 'heavy') return 'heavy-weapons';
	if (outfit.group === 'launchers') return outfit.price >= ORDNANCE_FROM ? 'ordnance' : null;
	return outfit.price >= HEAVY_FROM ? 'heavy-weapons' : null;
}

/**
 * The licenses that let a pilot buy a ship, any of which will do. A ship with a license of its own
 * takes only that one, and the rest go by size and strength. None if it takes none, as with the first
 * tiers of every career.
 */
export function shipLicenses(ship: ShipClass): LicenseId[] {
	if (ship.careerTier && ship.careerTier <= OPEN_TIERS) return [];
	const own = licensesFor('ships', ship.id);
	if (own.length) return own;
	const { id } = sizeClassOf(ship);
	if (ship.tier >= 6 || id === 'capital' || id === 'supercapital') return ['capital-ships'];
	return id === 'heavy' ? ['heavy-ships', 'capital-ships'] : [];
}

/** Whether a port has something in stock on a day, for things right at its tech level. */
function inStock(port: SystemObject, item: string, day: number): boolean {
	return seededRandom(hashText(`stock:${port.id}:${item}:${day}`))() < SHOP.inStock;
}

/** Why a port doesn't sell something of a class and tech level today, or null if it does. */
function unsold(
	port: SystemObject,
	item: string,
	list: keyof SystemClasses,
	sizeClass: SizeClassId | null,
	tech: number,
	day: number
): string | null {
	if (!hasClass(systemOf(port), list, sizeClass)) return 'Not sold in this system';
	const here = techOf(port);
	if (tech > here) return `Needs a tech ${tech} port. This one is tech ${here}`;
	if (tech === here && here < SHOP.levels && !inStock(port, item, day)) return 'Out of stock today';
	return null;
}

/**
 * Why a port doesn't sell a ship today, or null if it does. A ship licensed by one faction is sold
 * only at that faction's yards, whatever their tech level.
 */
function shipUnsold(port: SystemObject, ship: ShipClass, day: number): string | null {
	if (ship.notSold) return 'Not for sale';
	const seller = shipLicenses(ship).flatMap((license) => LICENSES[license].from ?? [])[0]?.faction;
	const system = systemOf(port);
	if (seller && !(system && factionOf(system) === seller))
		return `Only sold at ${FACTIONS[seller].name}’s yards`;
	const tech = seller ? Math.min(shipTech(ship), techOf(port)) : shipTech(ship);
	return unsold(port, ship.id, 'ships', sizeClassOf(ship).id, tech, day);
}

function outfitUnsold(port: SystemObject, outfit: Outfit, day: number): string | null {
	const { id, notSold, soldBy } = outfit;
	if (notSold) return 'Not for sale';
	if (!soldBy) return unsold(port, id, 'outfits', outfitClass(outfit), outfitTech(outfit), day);
	const system = systemOf(port);
	const here =
		system &&
		(!soldBy.region || regionOf(system.id)?.id === soldBy.region) &&
		(!soldBy.faction || factionOf(system) === soldBy.faction);
	return here ? null : 'Not sold in this system';
}

/** Whether a port has a ship for sale on a day, to anyone with the license for it. */
export const sellsShip = (port: SystemObject, ship: ShipClass, day: number): boolean =>
	!ship.special && !shipUnsold(port, ship, day);

/** Whether a port has an outfit for sale on a day, to anyone with the license for it. */
export const sellsOutfit = (port: SystemObject, outfit: Outfit, day: number): boolean =>
	!outfitUnsold(port, outfit, day);

/** Why a pilot can't buy an outfit at a port, or null if they can. */
export function cantBuyOutfit(
	port: SystemObject,
	outfit: Outfit,
	licenses: LicenseId[],
	day: number,
	levels: PilotSave['standing'] = {}
): string | null {
	const { faction, standing = 0 } = outfit.soldBy ?? {};
	if (faction && (levels[faction] ?? 0) < standing)
		return `Takes a standing of +${standing} with ${FACTIONS[faction].name}`;
	const license = outfitLicense(outfit);
	if (license && !licenses.includes(license))
		return `Needs the ${LICENSES[license].name.toLowerCase()}`;
	return outfitUnsold(port, outfit, day);
}

export function cantBuyShip(
	port: SystemObject,
	ship: ShipClass,
	licenses: LicenseId[],
	day: number
): string | null {
	const needed = shipLicenses(ship);
	if (needed.length && !needed.some((license) => licenses.includes(license))) {
		const { name, from } = LICENSES[needed[0]];
		return `Needs the ${name}${from ? ` from ${FACTIONS[from.faction].name}` : ''}`;
	}
	return shipUnsold(port, ship, day);
}

/** What the weapon on one hardpoint costs, with whatever is special about it. */
function mountPrice({ mounts, editions }: ShipFit, index: number): number {
	const outfit = mounts[index];
	if (!outfit) return 0;
	const edition = editions?.[index];
	return Math.round(OUTFITS[outfit].price * (edition ? WEAPON_EDITIONS[edition].price : 1));
}

/** What everything fitted to a ship cost. */
export function fitValue(fit: ShipFit): number {
	const inside = fit.outfits.reduce((sum, id) => sum + OUTFITS[id].price, 0);
	return fit.mounts.reduce((sum, _, index) => sum + mountPrice(fit, index), inside);
}

const fitted = new Map<ShipClassId, number>();

/**
 * What a yard asks for a ship: the hull, and the weapons and outfits it comes with at what they'd
 * cost at an outfitter, so stripping a new ship and selling the parts never pays.
 */
export function shipPrice(id: ShipClassId): number {
	if (!fitted.has(id)) fitted.set(id, SHIPS[id].specs.price + fitValue(stockFit(id)));
	return fitted.get(id)!;
}

/** Has every ship's price worked out again, for when the numbers it comes from change. */
export const forgetShipPrices = (): void => fitted.clear();

/** What a ship and everything on it is taken in for against another, less whatever on it was free. */
export const tradeInOf = (ship: SavedShip, deals: PilotSave['deals'] = {}): number =>
	Math.round(
		(SHIPS[ship.shipClass].specs.price + fitValue(ship) - giftsOn(deals, ship)) * SHOP.tradeIn
	);

/** Credits to swap a ship for a new one of another class. Below 0, the yard pays the difference. */
export const swapCost = (
	old: SavedShip,
	to: ShipClassId,
	discount = 0,
	deals: PilotSave['deals'] = {}
): number => Math.round(shipPrice(to) * (1 - discount)) - tradeInOf(old, deals);

/** What a pilot has after paying for something, which is never less than nothing. */
export const afterPaying = (credits: number, cost: number): number =>
	Math.max(0, Math.round(credits - cost));

/** Whether a pilot can pay for something. */
export const canPay = (credits: number, cost: number, { freeShops }: GameRules): boolean =>
	freeShops || credits >= cost;

/** The outfits a fit has that another doesn't, each once, which are the ones being bought. */
export function boughtIn(old: ShipFit, next: ShipFit): OutfitId[] {
	const had = [...old.mounts, ...old.outfits];
	const bought: OutfitId[] = [];
	for (const id of [...next.mounts, ...next.outfits]) {
		if (!id) continue;
		const at = had.indexOf(id);
		if (at >= 0) had.splice(at, 1);
		else if (!bought.includes(id)) bought.push(id);
	}
	return bought;
}
