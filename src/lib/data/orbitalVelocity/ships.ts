import {
	PATCHBAY,
	MARQUEE,
	BINRUNNER,
	CLEATHAND,
	PALLET_MITE,
	LIFT_SHOE,
	FOAMWATCH,
	WAYMARK,
	DUSTSKIM,
	UMBILICAL
} from './portWorkboats';
import { BOBCAT } from './bobcat';
import { kraken } from './kraken';
import { freelancer } from './freelancer';
import { nightDial } from './nightDial';
import { rockAuger } from './rockAuger';
import { switchback } from './switchback';
import { afterlight } from './afterlight';
import { redKite } from './redKite';
import { ironSquall } from './ironSquall';
import { piggyback } from './piggyback';
import { blueSound } from './blueSound';
import { roseArc } from './roseArc';
import { cinnabar } from './cinnabar';
import { gimcrack } from './gimcrack';
import { reprieve } from './reprieve';
import { sunStreak } from './sunStreak';
import { lastWatch } from './lastWatch';
import { skylark } from './skylark';
import { longExposure } from './longExposure';
import { cleft } from './cleft';
import { driftwood } from './driftwood';
import { dawnWheel } from './dawnWheel';
import { LATE_SHOW } from './lateShow';
import * as facets from './facetShips';
import * as vintage from './vintageShips';
import * as sund from './sund';
import { BREAKWATER } from './breakwater';
import { BULWARK } from './bulwark';
import { CALIPER } from './caliper';
import { CAMPER } from './camper';
import * as catalog from './catalogShips';
import { onesie } from './onesie';
import { ANVIL } from './anvil';
import { GRIZZLY } from './grizzly';
import { MAGPIE } from './magpie';
import { OVERBURDEN } from './overburden';
import { WOLVERINE } from './wolverine';
import { applyCodexEdits } from './codexEdits';
import type {
	LinearColor,
	ShipClass,
	ShipClassId,
	ShipColors,
	ShipExhaust,
	ShipLook,
	ShipModel,
	ShipSpecs,
	ShipStats
} from '$lib/types/orbitalVelocity';
import { EVENSONG } from './evensong';
import { FAIRWIND } from './fairwind';
import { FIELD_TRIP } from './fieldTrip';
import * as homage from './homageShips';
import { JAWBONE } from './jawbone';
import { NUTCRACKER } from './nutcracker';
import { TRUNCHEON } from './truncheon';
import { BELLWETHER } from './bellwether';
import { BELVEDERE } from './belvedere';
import { EXCURSION } from './excursion';
import { NACRE } from './nacre';
import { PARALLAX } from './parallax';
import { PERENNIAL } from './perennial';
import { HINTERLAND } from './hinterland';
import { HAMBONE, KNUCKLEBONE, WISHBONE } from './jawboneEscorts';
import { KINGFISHER } from './kingfisher';
import { LANCET } from './lancet';
import { LONGHAUL } from './longhaul';
import { MILK_RUN, NIGHT_MAIL, SLOW_GOODS } from './marlowShips';
import { MOTH } from './moth';
import { PARCEL } from './parcel';
import { PIGEON } from './pigeon';
import { BULK_HAULER, PATHFINDER } from './ringShips';
import shipExhaust from './shipExhaust.json';
import shipFlags from './shipFlags.json';
import shipLooks from './shipLooks.json';
import { SHIP_CAREERS, SHIP_TIERS } from './shipCareers';
import { SHIP_METERS } from './shipMeters';
import { movesOf, withMoves } from './partMoves';
import type { ShipDesign } from './shipParts';
import shipSpecs from './shipSpecs.json';
import shipStats from './shipStats.json';
import { COURIER, FIGHTER, GUNBOAT, HEAVY_FIGHTER, KESTREL, SCOUT, SHUTTLE } from './smallShips';
import {
	BLOCKADE_RUNNER,
	CLIPPER,
	HEAVY_FREIGHTER,
	LIGHT_FREIGHTER,
	LINER,
	MINER,
	TANKER
} from './traderShips';
import { VISE } from './vise';
import { CLINKER, FOLDWING, TIDE_HOP } from './starterShuttles';
import { WAYBILL } from './waybill';
import { BATTLECRUISER, CORVETTE, CRUISER, DESTROYER, DREADNOUGHT, SPEARHEAD } from './warships';
import { BRICK, DEFENSE_PLATFORM, THRESHOLD, WREN } from './specialShips';
import { DRONE, FENDER_DRONE, MOLE_DRONE, SPAR_DRONE } from './drones';

/** A ship's entry in `shipLooks.json`, which leaves out whatever is the same as it starts with. */
export type SavedShipLook = Partial<Omit<ShipLook, 'colors' | 'details'>> & {
	colors?: Partial<ShipColors>;
	details?: Record<string, number>;
};

export const COLORS: ShipColors = {
	hull: [0.3, 0.295, 0.275],
	plating: [0.12, 0.125, 0.14],
	trim: [0.42, 0.41, 0.385],
	nozzles: [0.07, 0.075, 0.085],
	glass: [0.015, 0.04, 0.075],
	windows: [1, 0.78, 0.42],
	crates: [0.24, 0.075, 0.04],
	otherCrates: [0.07, 0.13, 0.09],
	leftLight: [1, 0.06, 0.04],
	rightLight: [0.05, 1, 0.15]
};

/** Accent colors that tell your own ship from other players' and from those nobody is playing. */
export const SHIP_ACCENTS: Record<'own' | 'other' | 'trader', LinearColor> = {
	own: [0.025, 0.14, 0.45],
	other: [0.5, 0.14, 0.02],
	trader: [0.09, 0.2, 0.1]
};

/** The look a model has before anything is changed. */
export function startingShipLook({ details, colors, finish = 0 }: ShipModel): ShipLook {
	return {
		powered: true,
		shine: 1,
		finish,
		texture: 1,
		panelLines: 0.45,
		wear: 0,
		damage: 0,
		seed: 1,
		colors: structuredClone({ ...COLORS, ...colors }),
		details: Object.fromEntries(Object.entries(details).map(([key, { start }]) => [key, start]))
	};
}

function shipClass(design: ShipDesign): ShipClass {
	const { id, model } = design;
	const start = startingShipLook(model);
	const saved = (shipLooks as unknown as Record<ShipClassId, SavedShipLook>)[id];
	return {
		...design,
		model: { ...model, build: (details) => withMoves(model.build(details), movesOf(id)) },
		notSold: design.notSold || design.npcOnly,
		career: SHIP_CAREERS[id],
		careerTier: SHIP_TIERS[id],
		meters: SHIP_METERS[id],
		stats: shipStats[id],
		exhaust: shipExhaust[id] as ShipExhaust,
		look: {
			...start,
			...saved,
			colors: { ...start.colors, ...saved.colors },
			details: { ...start.details, ...saved.details }
		},
		specs: shipSpecs[id] as ShipSpecs,
		flags: shipFlags[id]
	};
}

export const SHIPS: Record<ShipClassId, ShipClass> = {
	shuttle: shipClass(SHUTTLE),
	'patchbay': shipClass(PATCHBAY),
	'marquee': shipClass(MARQUEE),
	'binrunner': shipClass(BINRUNNER),
	'cleathand': shipClass(CLEATHAND),
	'pallet-mite': shipClass(PALLET_MITE),
	'lift-shoe': shipClass(LIFT_SHOE),
	'foamwatch': shipClass(FOAMWATCH),
	'waymark': shipClass(WAYMARK),
	'dustskim': shipClass(DUSTSKIM),
	'umbilical': shipClass(UMBILICAL),
	'tide-hop': shipClass(TIDE_HOP),
	foldwing: shipClass(FOLDWING),
	clinker: shipClass(CLINKER),
	scout: shipClass(SCOUT),
	courier: shipClass(COURIER),
	fighter: shipClass(FIGHTER),
	bobcat: shipClass(BOBCAT),
	kraken: shipClass(kraken),
	'heavy-fighter': shipClass(HEAVY_FIGHTER),
	gunboat: shipClass(GUNBOAT),
	miner: shipClass(MINER),
	'light-freighter': shipClass(LIGHT_FREIGHTER),
	kestrel: shipClass(KESTREL),
	lighter: shipClass({ ...sund.tender, npcOnly: true }),
	moth: shipClass(MOTH),
	puffin: shipClass(sund.pilot),
	clipper: shipClass(CLIPPER),
	'blockade-runner': shipClass(BLOCKADE_RUNNER),
	corvette: shipClass(CORVETTE),
	lancet: shipClass({ ...LANCET, npcOnly: true }),
	parallax: shipClass(PARALLAX),
	nacre: shipClass({ ...NACRE, faction: 'white' }),
	petrel: shipClass(sund.albatross),
	excursion: shipClass(EXCURSION),
	belvedere: shipClass(BELVEDERE),
	liner: shipClass(LINER),
	tanker: shipClass(TANKER),
	'heavy-freighter': shipClass(HEAVY_FREIGHTER),
	magpie: shipClass(MAGPIE),
	grizzly: shipClass(GRIZZLY),
	pathfinder: shipClass(PATHFINDER),
	destroyer: shipClass(DESTROYER),
	'bulk-hauler': shipClass(BULK_HAULER),
	longhaul: shipClass(LONGHAUL),
	battlecruiser: shipClass(BATTLECRUISER),
	cruiser: shipClass(CRUISER),
	sounding: shipClass(sund.sound),
	perennial: shipClass(PERENNIAL),
	waybill: shipClass(WAYBILL),
	wolverine: shipClass(WOLVERINE),
	overburden: shipClass(OVERBURDEN),
	hinterland: shipClass(HINTERLAND),
	vise: shipClass(VISE),
	mantle: shipClass({ ...sund.mantle, faction: 'white' }),
	caliper: shipClass(CALIPER),
	dreadnought: shipClass({ ...DREADNOUGHT, faction: 'blue' }),
	anvil: shipClass(ANVIL),
	breakwater: shipClass({ ...BREAKWATER, faction: 'blue' }),
	spearhead: shipClass({ ...SPEARHEAD, faction: 'blue' }),
	dinghy: shipClass(catalog.dinghy),
	onesie: shipClass(onesie),
	jitney: shipClass(catalog.jitney),
	handcart: shipClass(catalog.handcart),
	doorstop: shipClass(catalog.doorstop),
	azimuth: shipClass(catalog.azimuth),
	zenith: shipClass(catalog.zenith),
	picket: shipClass({ ...catalog.picket, npcOnly: true, launchedBy: 'kestrel' }),
	sledge: shipClass(catalog.sledge),
	transit: shipClass(catalog.transit),
	sextant: shipClass({ ...catalog.sextant, npcOnly: true }),
	chandler: shipClass(catalog.chandler),
	warden: shipClass(catalog.warden),
	drover: shipClass(catalog.drover),
	mortar: shipClass({ ...catalog.mortar, faction: 'red' }),
	caravan: shipClass(catalog.caravan),
	crucible: shipClass({ ...catalog.crucible, faction: 'teal' }),
	nutcracker: shipClass(NUTCRACKER),
	truncheon: shipClass(TRUNCHEON),
	bellwether: shipClass({ ...BELLWETHER, faction: 'blue' }),
	threshold: shipClass(THRESHOLD),
	'late-show': shipClass(LATE_SHOW),
	freelancer: shipClass(freelancer),
	'night-dial': shipClass(nightDial),
	'rock-auger': shipClass(rockAuger),
	'switchback': shipClass(switchback),
	'afterlight': shipClass(afterlight),
	'red-kite': shipClass(redKite),
	'iron-squall': shipClass(ironSquall),
	'piggyback': shipClass(piggyback),
	'blue-sound': shipClass(blueSound),
	'rose-arc': shipClass(roseArc),
	cinnabar: shipClass(cinnabar),
	gimcrack: shipClass(gimcrack),
	'reprieve': shipClass(reprieve),
	'sun-streak': shipClass(sunStreak),
	'last-watch': shipClass(lastWatch),
	'skylark': shipClass(skylark),
	'long-exposure': shipClass(longExposure),
	'cleft': shipClass(cleft),
	'driftwood': shipClass(driftwood),
	'dawn-wheel': shipClass(dawnWheel),
	'hall-pass': shipClass(vintage.hall_pass),
	'double-lift': shipClass(facets.double_lift),
	'crossjack': shipClass(facets.crossjack),
	'turnstone': shipClass(facets.turnstone),
	'brass-tacks': shipClass(facets.brass_tacks),
	'snowline': shipClass(facets.snowline),
	'lockbox': shipClass(facets.lockbox),
	'offcut': shipClass(facets.offcut),
	'quill': shipClass(facets.quill),
	'long-weekend': shipClass(vintage.long_weekend),
	'far-shore': shipClass(vintage.far_shore),
	'paperweight': shipClass(vintage.paperweight),
	'long-way-home': shipClass(vintage.long_way_home),
	'allotment': shipClass(vintage.allotment),
	'lost-property': shipClass(vintage.lost_property),
	'high-water': shipClass(vintage.high_water),
	'hazard-pay': shipClass(vintage.hazard_pay),
	wren: shipClass(WREN),
	parcel: shipClass(PARCEL),
	pigeon: shipClass(PIGEON),
	'field-trip': shipClass(FIELD_TRIP),
	'milk-run': shipClass(MILK_RUN),
	'night-mail': shipClass(NIGHT_MAIL),
	'slow-goods': shipClass(SLOW_GOODS),
	kingfisher: shipClass(KINGFISHER),
	bulwark: shipClass(BULWARK),
	camper: shipClass(CAMPER),
	jawbone: shipClass(JAWBONE),
	knucklebone: shipClass(KNUCKLEBONE),
	wishbone: shipClass(WISHBONE),
	hambone: shipClass(HAMBONE),
	fairwind: shipClass(FAIRWIND),
	evensong: shipClass(EVENSONG),
	'blargh-cube': shipClass(homage.BLARGH_CUBE),
	'the-orb': shipClass(homage.THE_ORB),
	'chaperone': shipClass(homage.CHAPERONE),
	'extra-wing': shipClass(homage.EXTRA_WING),
	'toe-stubber': shipClass(homage.TOE_STUBBER),
	'toe-fighter': shipClass(homage.TOE_FIGHTER),
	'toe-biter': shipClass(homage.TOE_BITER),
	'spring-clean': shipClass(homage.SPRING_CLEAN),
	'maiden-voyage': shipClass(homage.MAIDEN_VOYAGE),
	'space-robot': shipClass(homage.SPACE_ROBOT),
	brick: shipClass(BRICK),
	'defense-platform': shipClass(DEFENSE_PLATFORM),
	drone: shipClass(DRONE),
	'fender-drone': shipClass(FENDER_DRONE),
	'spar-drone': shipClass(SPAR_DRONE),
	'mole-drone': shipClass(MOLE_DRONE)
};

/** The most a stationary ship can still move and turn, however it's tuned. */
export const STATIONARY: Pick<ShipStats, 'maxSpeed' | 'acceleration' | 'turnRate'> = {
	maxSpeed: 12,
	acceleration: 4,
	turnRate: 0.15
};

/** What a ship of a class can fly with: its stats, held down to a crawl if it's stationary. */
export function flownStats({ flags }: Pick<ShipClass, 'flags'>, stats: ShipStats): ShipStats {
	if (!flags.stationary) return stats;
	return {
		...stats,
		maxSpeed: Math.min(stats.maxSpeed, STATIONARY.maxSpeed),
		acceleration: Math.min(stats.acceleration, STATIONARY.acceleration),
		turnRate: Math.min(stats.turnRate, STATIONARY.turnRate)
	};
}

/** The tier players see: how far up its career a ship is, or how strong it is if it has none. */
export const tierOf = ({ careerTier, tier }: Pick<ShipClass, 'careerTier' | 'tier'>): number =>
	careerTier ?? tier;

/** A ship without guns counts for this share of its strength. */
const UNARMED = 0.3;

/**
 * What a ship counts for in a fight, like the Strength of EV's `shïp`: it decides whether others
 * think they can take it, and what destroying it adds to a combat rating.
 */
export function strengthOf(id: ShipClassId): number {
	const { strength, tier, specs } = SHIPS[id];
	if (strength !== undefined) return strength;
	return Math.max(1, Math.round(tier ** 2 * (specs.guns + specs.turrets ? 1 : UNARMED)));
}

/** How many people fly a ship. Boarding parties are sized by it, and one with nobody aboard can't be boarded. */
export function crewOf(id: ShipClassId): number {
	const { crew, stats } = SHIPS[id];
	return crew ?? Math.max(1, Math.round((stats.length / 20) ** 1.5));
}

/** The ships that only fly as this one's escorts. */
export const escortsOf = (id: ShipClassId): ShipClass[] =>
	Object.values(SHIPS).filter(({ escortOf }) => escortOf === id);

export const STARTING_SHIP: ShipClassId = 'shuttle';
export const STARTING_SHIPS: ShipClassId[] = [STARTING_SHIP, 'tide-hop', 'foldwing', 'clinker'];

export const isStartingShip = (id: unknown): id is ShipClassId =>
	STARTING_SHIPS.some((ship) => ship === id);

export function isShipClass(id: unknown): id is ShipClassId {
	return typeof id === 'string' && Object.hasOwn(SHIPS, id);
}

/** Ships that are no longer in the game, with the one that took each one's place. */
const REPLACED: Record<string, ShipClassId> = { bailiff: 'chandler' };

/** The ship a saved ID stands for now, or null if it's nothing the game knows. */
export function savedShipClass(id: unknown): ShipClassId | null {
	if (isShipClass(id)) return id;
	return typeof id === 'string' && Object.hasOwn(REPLACED, id) ? REPLACED[id] : null;
}

applyCodexEdits('ship', SHIPS);
