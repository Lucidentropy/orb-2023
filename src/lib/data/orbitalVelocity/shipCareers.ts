import type { CareerId, ShipClassId } from '$lib/types/orbitalVelocity';

/**
 * The one career each ship is built for, which is its `career` in `ships.ts`, or null for one that
 * nobody would make a living in. Special ships aren't in it yet.
 */
export const SHIP_CAREERS: Partial<Record<ShipClassId, CareerId | null>> = {
	onesie: null,
	dinghy: null,
	lighter: null,
	picket: null,
	sextant: null,
	lancet: null,

	shuttle: 'nomad',
	'tide-hop': 'nomad',
	foldwing: 'nomad',
	clinker: 'nomad',
	puffin: 'nomad',

	miner: 'miner',
	magpie: 'miner',
	grizzly: 'miner',
	wolverine: 'miner',
	overburden: 'miner',

	handcart: 'trader',
	'light-freighter': 'trader',
	moth: 'trader',
	tanker: 'trader',
	'heavy-freighter': 'trader',
	drover: 'trader',

	waybill: 'freight-baron',
	'bulk-hauler': 'freight-baron',
	caravan: 'freight-baron',
	longhaul: 'freight-baron',
	vise: 'freight-baron',
	hinterland: 'freight-baron',

	jitney: 'passengers',
	transit: 'passengers',
	petrel: 'passengers',
	excursion: 'passengers',
	belvedere: 'passengers',
	liner: 'passengers',

	scout: 'explorer',
	parallax: 'explorer',
	nacre: 'explorer',
	pathfinder: 'explorer',
	sounding: 'explorer',
	perennial: 'explorer',

	courier: 'freelancer',
	clipper: 'freelancer',
	azimuth: 'freelancer',
	kestrel: 'freelancer',
	'blockade-runner': 'freelancer',

	doorstop: 'fighter-pilot',
	fighter: 'fighter-pilot',
	bobcat: 'fighter-pilot',
	sledge: 'fighter-pilot',
	'heavy-fighter': 'fighter-pilot',
	gunboat: 'fighter-pilot',
	kraken: 'fighter-pilot',
	zenith: 'fighter-pilot',

	truncheon: 'patrol-captain',
	chandler: 'patrol-captain',
	corvette: 'patrol-captain',
	warden: 'patrol-captain',
	destroyer: 'patrol-captain',
	cruiser: 'patrol-captain',
	battlecruiser: 'patrol-captain',

	mortar: 'commander',
	caliper: 'commander',
	bellwether: 'commander',
	mantle: 'commander',
	nutcracker: 'commander',

	crucible: 'fleet-captain',
	dreadnought: 'fleet-captain',
	anvil: 'fleet-captain',
	breakwater: 'fleet-captain',
	spearhead: 'fleet-captain'
};

/** How many systems a freelancer goes in one jump, and the ships that go further. */
export const LEAPS: { freelancer: number; ships: Partial<Record<ShipClassId, number>> } = {
	freelancer: 2,
	ships: { azimuth: 3 }
};

/** Whether a ship's usual cargo is nothing pirates want, so they leave it alone unless it starts a fight. */
export const hasUndesiredCargo = (shipClass: ShipClassId): boolean =>
	SHIP_CAREERS[shipClass] === 'miner';

/** Whether a ship takes tools and no weapons. Fire turns those on and off. */
export const isMiningShip = (shipClass: ShipClassId): boolean =>
	SHIP_CAREERS[shipClass] === 'miner';

/** Whether patrols and customs can't tell what's in a ship's hold. */
export const isUnscannable = (shipClass: ShipClassId): boolean =>
	SHIP_CAREERS[shipClass] === 'freelancer';

/** Whether a ship has as many crew seats as the biggest ones, whatever its size. */
export const hasFullComplement = (shipClass: ShipClassId): boolean =>
	SHIP_CAREERS[shipClass] === 'passengers';

/** What a nomad pays of the usual price of fuel, ammunition and losing its ship, and the fuel its tanks gather each second. */
export const NOMAD = { pays: 0.2, fuel: 2 };

export const isNomad = (shipClass: ShipClassId): boolean => SHIP_CAREERS[shipClass] === 'nomad';

/** A commander's extra damage: what it gains each so many seconds in combat, the most, and how long without a hit ends it. */
export const HARDENED = { step: 0.05, every: 10, most: 0.5, rests: 15 };

/** How far from a fleet captain friendly ships are helped, in pixels, and the share of their full shield they get each second. */
export const FLAGSHIP = { reach: 1500, shield: 0.015 };

/** Seconds a fleet captain takes to replace a fighter. */
export const FRESH_WINGS = { seconds: 45 };

export const isPatrolCaptain = (shipClass: ShipClassId): boolean =>
	SHIP_CAREERS[shipClass] === 'patrol-captain';

export const isCommander = (shipClass: ShipClassId): boolean =>
	SHIP_CAREERS[shipClass] === 'commander';

export const isFleetCaptain = (shipClass: ShipClassId): boolean =>
	SHIP_CAREERS[shipClass] === 'fleet-captain';

export const isResilient = (shipClass: ShipClassId): boolean =>
	SHIP_CAREERS[shipClass] === 'explorer';

/** Ships of a career up to this tier are for anyone with the money, with no license. */
export const OPEN_TIERS = 3;

/**
 * Each ship's tier, from 1 to 6: how far up its career it is, whatever it costs. The best one always
 * gets 6, except among nomads, which are for starting out. They're set by hand, so check them when a ship's stats change.
 */
export const SHIP_TIERS: Partial<Record<ShipClassId, number>> = {
	shuttle: 1,
	'tide-hop': 1,
	foldwing: 1,
	clinker: 1,
	puffin: 2,

	miner: 1,
	magpie: 2,
	grizzly: 3,
	wolverine: 4,
	overburden: 6,

	handcart: 1,
	'light-freighter': 2,
	moth: 3,
	tanker: 4,
	'heavy-freighter': 5,
	drover: 6,

	caravan: 1,
	waybill: 2,
	'bulk-hauler': 3,
	longhaul: 4,
	vise: 5,
	hinterland: 6,

	jitney: 1,
	transit: 2,
	petrel: 3,
	excursion: 4,
	belvedere: 5,
	liner: 6,

	scout: 1,
	parallax: 2,
	nacre: 3,
	pathfinder: 4,
	sounding: 5,
	perennial: 6,

	courier: 2,
	clipper: 3,
	azimuth: 3,
	'blockade-runner': 5,
	kestrel: 6,

	doorstop: 1,
	fighter: 2,
	bobcat: 2,
	sledge: 3,
	'heavy-fighter': 4,
	gunboat: 5,
	kraken: 5,
	zenith: 6,

	truncheon: 1,
	chandler: 2,
	corvette: 3,
	warden: 4,
	destroyer: 4,
	cruiser: 5,
	battlecruiser: 6,

	mortar: 2,
	caliper: 3,
	bellwether: 3,
	mantle: 5,
	nutcracker: 6,

	crucible: 2,
	anvil: 3,
	dreadnought: 4,
	breakwater: 5,
	spearhead: 6
};
