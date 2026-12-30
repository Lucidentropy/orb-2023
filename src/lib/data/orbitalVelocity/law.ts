import type {
	FactionId,
	GoodId,
	Mission,
	PilotRecord,
	PilotSave,
	ShipClassId,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { FACTIONS } from './factions';
import { GOODS, isContraband, systemOf } from './goods';
import { OUTFITS } from './outfits';
import { licenseMissing, techOf } from './prices';
import { isDerelict } from './projects';
import { factionOf, regionOf } from './regions';
import { SHIPS, strengthOf } from './ships';
import { apartWith } from './systems';

type Standing = PilotSave['standing'];

/**
 * Who sides with whom, like the allies and enemies of EV's governments. What a pilot does to one
 * faction's ships, its enemies like and its allies hold against them.
 */
export const RELATIONS: Record<FactionId, { allies: FactionId[]; enemies: FactionId[] }> = {
	white: { allies: ['blue', 'gold', 'rose'], enemies: ['pirates'] },
	blue: { allies: ['white', 'teal'], enemies: ['pirates', 'red'] },
	gold: { allies: ['white', 'green'], enemies: ['pirates'] },
	red: { allies: [], enemies: ['pirates', 'blue', 'teal'] },
	pirates: { allies: [], enemies: ['white', 'blue', 'gold', 'red', 'green', 'teal'] },
	green: { allies: ['gold'], enemies: ['pirates'] },
	rose: { allies: ['white'], enemies: [] },
	teal: { allies: ['blue'], enemies: ['pirates', 'red'] }
};

/** Whether ships of two factions fight each other where they meet. */
export const atOdds = (one?: FactionId, other?: FactionId): boolean =>
	!!one &&
	!!other &&
	(RELATIONS[one].enemies.includes(other) || RELATIONS[other].enemies.includes(one));

/** The share of a change in standing with a faction that its allies feel too, and its enemies the other way. */
export const ALLY_SHARE = 0.4;
export const ENEMY_SHARE = 0.2;

export const LAW = {
	/** The chance each second that a warship within reach of a pilot it's hostile to comes for them. */
	attack: 0.5,
	/** The chance each second that a pirate anywhere comes for a pilot, and under a pirate raid. */
	piracy: 0.006,
	raid: 0.05,
	/** Pirates leave a pilot alone from this standing with them. */
	pirateFriend: 10,
	/** What a port asks to let a pilot land, as a share of their ship's price, and the least. */
	portBribe: 0.04,
	leastPortBribe: 2500,
	/** What a ship asks to break off, as a share of its own price, and the least. */
	shipBribe: 0.05,
	leastShipBribe: 1500,
	/** Credits for each point of bad standing a port's office wipes, times the port's tech level. */
	pardon: 450,
	/** How close a patrol has to stay to scan a hold, in pixels, and for how many seconds. */
	scanReach: 420,
	scanSeconds: 4,
	/** The share of patrols that bother to scan a pilot, and under a blockade. */
	scans: 0.3,
	blockadeScans: 1,
	/** What a ship charges for a jump's worth of fuel, and for patching up a hull, as a share of the pilot's ship's price. */
	fuel: 600,
	repairs: 0.01,
	leastRepairs: 800
};

/** A faction's name as it reads in a sentence. */
export const factionName = (faction: FactionId) =>
	faction === 'pirates' ? 'the pirates' : FACTIONS[faction].name;

const standingOf = (standing: Standing, faction: FactionId | null | undefined) =>
	(faction && standing[faction]) || 0;

/** Who runs a port: whoever runs its system, unless it's somebody else's post. Nobody runs a planet without cities or a derelict station. */
export function portFaction(
	port: SystemObject,
	system = systemOf(port) ?? apartWith(port)
): FactionId | null {
	if (port.faction) return port.faction;
	if ((port.kind === 'planet' && !port.cities) || isDerelict(port)) return null;
	return system ? factionOf(system) : null;
}

/** Whether a faction's ports and warships treat a pilot as an enemy. */
export const isHostileTo = (standing: Standing, faction: FactionId | null | undefined) =>
	!!faction &&
	faction !== 'pirates' &&
	standingOf(standing, faction) <= FACTIONS[faction].law.hostile;

/** Whether a faction sends ships after a pilot. */
export const isHuntedBy = (standing: Standing, faction: FactionId) =>
	standingOf(standing, faction) <= FACTIONS[faction].law.hunted;

/** Why a port won't let a pilot land, or null if it will. A port that pays them tribute always does. */
export function landingRefused(
	port: SystemObject,
	{ standing, dominated, licenses }: Pick<PilotSave, 'standing' | 'dominated' | 'licenses'>
): string | null {
	if (dominated.includes(port.id)) return null;
	const missing = licenseMissing('ports', port.id, licenses);
	if (missing) return `${port.name} only lets in pilots with the ${missing.name}`;
	const faction = portFaction(port);
	if (isHostileTo(standing, faction))
		return `${port.name} won’t let you land. ${FACTIONS[faction!].name} has you down as hostile`;
	if (!faction || port.standing === undefined || standingOf(standing, faction) >= port.standing)
		return null;
	return `${port.name} only lets in pilots with a better standing with ${FACTIONS[faction].name}`;
}

/** Whether whoever runs a port, or the system around it, treats a pilot as an enemy. */
export const isHostileAt = (standing: Standing, port: SystemObject, system: StarSystem) =>
	isHostileTo(standing, portFaction(port, system)) || isHostileTo(standing, factionOf(system));

/** Whether a pilot who lost their ship can have it back at a port without anyone there coming for them. */
export const isFriendlyPort = (
	port: SystemObject,
	system: StarSystem,
	pilot: Pick<PilotSave, 'standing' | 'dominated' | 'licenses'>
): boolean =>
	!!port.landable &&
	!port.gateway &&
	!landingRefused(port, pilot) &&
	!isHostileAt(pilot.standing, port, system) &&
	!regionOf(system.id)?.hostile;

/** What a port asks to look the other way and let a pilot land. */
export function portBribe(port: SystemObject, shipClass: ShipClassId): number {
	const asked = SHIPS[shipClass].specs.price * LAW.portBribe * (0.6 + techOf(port) * 0.1);
	return Math.round(Math.max(LAW.leastPortBribe, asked) / 100) * 100;
}

/** What a ship asks to stop shooting. */
export function shipBribe(shipClass: ShipClassId): number {
	const asked = SHIPS[shipClass].specs.price * LAW.shipBribe;
	return Math.round(Math.max(LAW.leastShipBribe, asked) / 100) * 100;
}

/** Whether a ship of a faction can be paid to break off: pirates always, the rest until they're hunting the pilot. */
export const takesBribes = (standing: Standing, faction: FactionId | null | undefined) =>
	!faction || faction === 'pirates' || !isHuntedBy(standing, faction);

/** What a port's office asks to wipe a pilot's bad standing with whoever runs it. 0 with nothing to wipe. */
export function pardonCost(port: SystemObject, standing: Standing): number {
	const level = standingOf(standing, portFaction(port));
	return level < 0 ? Math.round((-level * LAW.pardon * techOf(port)) / 100) * 100 : 0;
}

export function repairsCost(shipClass: ShipClassId): number {
	const asked = SHIPS[shipClass].specs.price * LAW.repairs;
	return Math.round(Math.max(LAW.leastRepairs, asked) / 100) * 100;
}

/** The smuggling jobs whose load is aboard and that a faction minds. */
export const smuggledPast = (missions: Mission[], faction: FactionId): Mission[] =>
	missions.filter(
		({ kind, loaded, cargo }) =>
			kind === 'smuggling' &&
			loaded &&
			cargo?.kind === 'goods' &&
			!!cargo.good &&
			isContraband(cargo.good, faction)
	);

/**
 * The contraband a faction's patrol would find on a pilot: goods and spares in the hold, what
 * they're smuggling for someone, and outfits on the ship.
 */
export function contrabandFor(
	{ cargo, ship, spares, missions }: Pick<PilotSave, 'cargo' | 'ship' | 'spares' | 'missions'>,
	faction: FactionId
): { goods: [GoodId, number][]; outfits: string[]; worth: number } {
	const aboard = { ...cargo };
	for (const { cargo: load } of smuggledPast(missions, faction))
		if (load?.kind === 'goods' && load.good)
			aboard[load.good] = (aboard[load.good] ?? 0) + load.tons;
	const goods = (Object.entries(aboard) as [GoodId, number][]).filter(
		([good, tons]) => tons > 0 && isContraband(good, faction)
	);
	const outfits = [...ship.mounts, ...ship.outfits, ...spares.map(({ id }) => id)].flatMap((id) =>
		id && OUTFITS[id].illegal?.includes(faction) ? [OUTFITS[id].name] : []
	);
	const worth = goods.reduce((sum, [good, tons]) => sum + GOODS[good].base * tons, 0);
	return { goods, outfits: [...new Set(outfits)], worth };
}

/** Whether a pilot is carrying anything some lawful faction would fine them for. */
export const carriesContraband = (
	pilot: Pick<PilotSave, 'cargo' | 'ship' | 'spares' | 'missions'>,
	faction: FactionId
) => {
	const { goods, outfits } = contrabandFor(pilot, faction);
	return goods.length > 0 || outfits.length > 0;
};

/** What being caught by a faction costs: by what the goods are worth, more for illegal equipment. */
export function fineFor(found: ReturnType<typeof contrabandFor>, faction: FactionId): number {
	const { fine, leastFine } = FACTIONS[faction].law;
	const asked = found.worth * fine + found.outfits.length * leastFine * 2;
	return Math.round(Math.max(leastFine, asked) / 100) * 100;
}

/**
 * Combat rating, as in EV: every ship destroyed adds its strength, and the names step up as the
 * total doubles.
 */
export const RATINGS: { from: number; name: string }[] = [
	{ from: 0, name: 'Unproven' },
	{ from: 1, name: 'Green' },
	{ from: 10, name: 'Passable' },
	{ from: 25, name: 'Capable' },
	{ from: 60, name: 'Seasoned' },
	{ from: 150, name: 'Sharp' },
	{ from: 350, name: 'Noted' },
	{ from: 800, name: 'Formidable' },
	{ from: 1800, name: 'Dangerous' },
	{ from: 4000, name: 'Deadly' },
	{ from: 9000, name: 'Dreaded' }
];

export const killPointsFor = (shipClass: ShipClassId): number => strengthOf(shipClass);

/** A pilot's combat rating, from 0, and what it's called. */
export function ratingOf(record: PilotRecord): { level: number; name: string; points: number } {
	const points = record.killPoints ?? 0;
	const level = RATINGS.findLastIndex(({ from }) => points >= from);
	return { level, name: RATINGS[level].name, points };
}

/**
 * A rank with a faction, as in EV Nova: it comes with standing, pays a little every day while the
 * pilot isn't rich, and takes a share off that faction's prices for ships and outfits.
 */
export const RANKS: { from: number; title: string; salary: number; discount: number }[] = [
	{ from: 50, title: 'Friend of', salary: 0, discount: 0.05 },
	{ from: 75, title: 'Auxiliary of', salary: 250, discount: 0.08 },
	{ from: 95, title: 'Honorary officer of', salary: 600, discount: 0.12 }
];

/** No salary is paid to a pilot with more credits than this. */
export const SALARY_CAP = 250_000;

export function rankWith(standing: Standing, faction: FactionId | null | undefined) {
	if (!faction || faction === 'pirates') return null;
	const rank = RANKS.findLast(({ from }) => standingOf(standing, faction) >= from);
	return rank ? { ...rank, faction, name: `${rank.title} ${FACTIONS[faction].name}` } : null;
}

/** Every rank a pilot holds. */
export const ranksOf = (standing: Standing) =>
	(Object.keys(FACTIONS) as FactionId[]).flatMap((faction) => rankWith(standing, faction) ?? []);

/** What a pilot's ranks pay them for a day. */
export const salaryOf = ({ standing, credits }: Pick<PilotSave, 'standing' | 'credits'>): number =>
	credits >= SALARY_CAP ? 0 : ranksOf(standing).reduce((sum, { salary }) => sum + salary, 0);

/** The share a port takes off its prices for ships and outfits, for a pilot with a rank there. */
export const discountAt = (port: SystemObject, standing: Standing): number =>
	rankWith(standing, portFaction(port))?.discount ?? 0;

/** The share a station that pays a pilot tribute takes off its ships. */
export const TRIBUTE_DISCOUNT = 0.15;

/**
 * The share a port takes off its ships: for a rank or for paying tribute, whichever is more.
 * Equipment sells back at full price, so tribute doesn't make that cheaper.
 */
export const shipDiscountAt = (
	port: SystemObject,
	{ standing, dominated }: Pick<PilotSave, 'standing' | 'dominated'>
): number =>
	Math.max(discountAt(port, standing), dominated.includes(port.id) ? TRIBUTE_DISCOUNT : 0);

/** How a system's own faction feels about a pilot, for the port's office to say. */
export function standingHere(system: StarSystem, standing: Standing): number {
	return standingOf(standing, factionOf(system));
}
