import type {
	AilmentKind,
	AsteroidMaterial,
	CargoGroupId,
	Faction,
	FactionId,
	Outfit,
	OutfitGroup,
	OutfitId,
	RegionKind,
	ShipClassId,
	StarSystem,
	StationClassId,
	SystemObject,
	Weapon,
	WeaponEffect,
	WeaponGuidance,
	WeaponSeeker
} from '$lib/types/orbitalVelocity';
import { toHex } from '$lib/orbitalVelocity/colors';
import { AILMENTS } from './ailments';
import { AMMO, ammoOf, type AmmoId } from './ammo';
import { BEHAVIOR_CLASSES } from './behaviorClasses';
import { captainGuide, cardsOfPerson } from './captainGuide';
import { careerNames, CAREERS, careerShips } from './careers';
import { fuelPrice, sellsFuel } from './fuel';
import {
	ammoNotes,
	asteroidNotes,
	behaviorNotes,
	cargoNotes,
	crewNotes,
	damageNotes,
	effectNotes,
	factionNotes,
	goodNotes,
	regionNotes,
	stationNotes,
	systemNotes,
	weaponNotes,
	worldNotes
} from './codexNotes';
import { CARGO_GROUPS, specialtyTons } from './cargoGroups';
import type { EditableKind } from './codexEdits';
import { mechanics, missionGuide } from './codexMechanics';
import type { ChapterId, CodexEntry, CodexPicture, CodexSection } from './codexTypes';
import { CREW, CREW_IDS, seatsOn } from './crew';
import { dateText, type DateBook, type DatedKind } from './dates';
import { ACHIEVEMENTS } from './deeds';
import { eliteOf } from './elites';
import { FACTIONS } from './factions';
import { formatCredits, GOOD_IDS, GOODS } from './goods';
import { EARNED_HELMETS, FOUND_HELMETS, HELMETS, OPEN_HELMETS, RESERVED_HELMETS } from './helmets';
import { LANGUAGES, SPEECH } from './languages';
import { RELATIONS } from './law';
import { SHIP_MAKERS } from './makers';
import { OBJECT_SCIENCE } from './objectScience';
import { outfitIcon } from './outfitIcons';
import { kitOf, keysOf } from './fighterKits';
import {
	canCarry,
	hardpointsOf,
	isGunOnMiner,
	MOUNTS,
	OUTFIT_GROUPS,
	OUTFITS,
	readFit,
	stockFit,
	WEAPON_GROUPS
} from './outfits';
import { isBlackHole, isSun, PHENOMENA } from './phenomena';
import { shipPrice } from './prices';
import { RARITIES, type RarityId } from './rarities';
import { factionOf, regionOf, REGIONS } from './regions';
import { relicOf } from './relics';
import { hangarBay } from './shipBars';
import { isMiningShip } from './shipCareers';
import { escortsOf, SHIPS, tierOf } from './ships';
import { classLabel, classRange, SIZE_CLASSES, sizeClassOf } from './sizeClasses';
import { sizeNotes } from './sizeNotes';
import { SIZE_EXAMPLES } from './sizeGuide';
import { STAR_SIZE } from './space';
import { objectLine, roomFor, tileFor, tileOf, type ObjectGroup } from './spaceObjects';
import { SPECIAL_PILOTS } from './specialPilots';
import { findSystem, SYSTEMS } from './systems';
import { TITLES } from './titles';
import { DAMAGE_TYPES, damageRate, rangeOf, WEAPONS } from './weapons';

export type { CodexEntry, CodexSection } from './codexTypes';

interface Chapter {
	id: ChapterId;
	title: string;
	/** Which of the start page's columns it's in, so that they come out about as tall. */
	column: 1 | 2 | 3;
	/** The section whose picture heads its panel. */
	cover: string;
}

/** The chapters of the Codex, in order. */
export const CHAPTERS: Chapter[] = [
	{ id: 'ships', title: 'Ships', column: 1, cover: 'ships' },
	{ id: 'gear', title: 'Weapons and gear', column: 1, cover: 'weapons' },
	{ id: 'worlds', title: 'Space', column: 2, cover: 'planets' },
	{ id: 'people', title: 'People', column: 3, cover: 'pilots' },
	{ id: 'trade', title: 'Trade', column: 2, cover: 'goods' },
	{ id: 'pilot', title: 'Your pilot', column: 3, cover: 'helmets' },
	{ id: 'play', title: 'How it works', column: 3, cover: 'mechanics' }
];

/** Where each kind of editable entry lives, by ID. */
export const CODEX_RECORDS: Record<EditableKind, Record<string, object>> = {
	ship: SHIPS,
	outfit: OUTFITS,
	maker: SHIP_MAKERS,
	faction: FACTIONS,
	pilot: Object.fromEntries(SPECIAL_PILOTS.map((pilot) => [pilot.id, pilot]))
};

const rarityFact = (id: RarityId): [string, string] => [
	'Rarity',
	`${RARITIES[id].name}. ${RARITIES[id].description}`
];
const degrees = (radians: number) => `${Math.round((radians * 180) / Math.PI)}°/s`;
const GUIDANCE: Record<WeaponGuidance, string> = {
	bolt: 'Bolts that fly straight',
	beam: 'A beam that reaches its range at once',
	rocket: 'Rockets that speed up as they go',
	missile: 'Missiles that steer for their target',
	torpedo: 'Slow, heavy torpedoes',
	bomb: 'Bombs that drift and go off near rocks',
	drone: 'Drones that stay with your ship'
};

function followedBy({ rocks, ships, shots, smallest, largest }: WeaponSeeker): string {
	if (shots && !rocks && !ships) return 'Missiles and torpedoes coming in';
	if (largest) return `Ships up to ${largest} long`;
	const what = [...(rocks ? ['rocks'] : []), ...(ships ? ['the targeted ship'] : [])];
	return what.length ? `${what.join(' and ')}, from ${smallest} across` : 'Nothing';
}

/** How many shots one pull of the trigger lets go, if it's more than one. */
function volley({ pellets, salvo }: Weapon): [string, string][] {
	if (salvo) return [['Salvo', `${salvo.count * (pellets ?? 1)}, one after another`]];
	return pellets ? [['Each shot', `${pellets} pellets`]] : [];
}

function turretFacts({ turret }: Weapon): [string, string][] {
	if (!turret) return [];
	const { turn, arc, targets, intercepts } = turret;
	const aims = intercepts
		? 'Missiles coming in, then ships'
		: targets === 'rocks'
			? 'Rocks only'
			: targets === 'ships'
				? 'Ships only'
				: '';
	return [
		['Turret turns', degrees(turn)],
		...(arc ? [['Covers', `${Math.round((arc * 360) / Math.PI)}°`] as [string, string]] : []),
		...(aims ? [['Aims at', aims] as [string, string]] : [])
	];
}

/** What there is to know about a weapon, as label and value pairs. */
export function weaponFacts(weapon: Weapon): [string, string][] {
	const rate = damageRate(weapon);
	const { name, description } = DAMAGE_TYPES[weapon.type];
	const each = weapon.pellets || weapon.salvo ? ' each' : '';
	return [
		['Fires', GUIDANCE[weapon.guidance]],
		['Damage type', `${name}. ${description}`],
		[
			'Damage',
			`${weapon.damage.shield} shield · ${weapon.damage.hull} hull${each}, about ${rate.shield.toFixed(0)} · ${rate.hull.toFixed(0)} a second`
		],
		...volley(weapon),
		['Reload', `${weapon.reload} s`],
		['Range', `${Math.round(rangeOf(weapon))} m`],
		[
			'Fired with',
			weapon.auto
				? 'Nothing, it fires by itself'
				: weapon.secondary
					? 'The number key of its slot, 1 to 4'
					: 'Space'
		],
		...(weapon.acceleration ? [['Speed', `${weapon.speed} m/s`] as [string, string]] : []),
		...turretFacts(weapon),
		...(weapon.homing ? [['Turning', degrees(weapon.homing)] as [string, string]] : []),
		...(weapon.seeker ? [['Follows', followedBy(weapon.seeker)] as [string, string]] : []),
		...(weapon.blast ? [['Blast', `${weapon.blast} m`] as [string, string]] : []),
		...(weapon.fuse ? [['Goes off within', `${weapon.fuse} m`] as [string, string]] : []),
		...(weapon.splits
			? [
					[
						'Breaks up into',
						`${weapon.splits.count} ${OUTFITS[weapon.splits.into as OutfitId]?.name.toLowerCase() ?? 'smaller ones'}`
					] as [string, string]
				]
			: []),
		...(weapon.pierce
			? [
					[
						'Goes through',
						`What it hits, with ${Math.round(weapon.pierce * 100)}% left each time`
					] as [string, string]
				]
			: []),
		...(weapon.effect ? [['Also', effectText(weapon.effect)] as [string, string]] : []),
		...(weapon.heat ? [['Also', HEATS] as [string, string]] : []),
		...(weapon.stall
			? [['Stops shields recharging', `${weapon.stall} s a hit`] as [string, string]]
			: []),
		...(weapon.sparesWrecks
			? [['Ships without power', 'Take no hull damage from it'] as [string, string]]
			: []),
		...(weapon.rocks ? [['Against rocks', `${weapon.rocks}× damage`] as [string, string]] : [])
	];
}

const HEATS = 'Heats up the ship it hits';
const effectText = ({ kind, seconds }: WeaponEffect) =>
	AILMENTS[kind].does + (seconds ? `, for ${seconds} s` : '');

const listed = (names: string[], none: string) => names.join(', ') || none;
const inWords = (names: string[]) => listed(names, 'None');
const named = (ids: FactionId[]) => inWords(ids.map((id) => FACTIONS[id].name));

/** What a faction's people speak, and how far a pilot gets with them in Common. */
function speechText(id: FactionId): string {
	const { language, fluent } = SPEECH[id];
	const rest =
		fluent >= 0.88
			? 'and nearly all of them Common'
			: fluent >= 0.65
				? 'and most of them Common'
				: 'and a little over half of them good Common';
	return `${LANGUAGES[language].name}, ${rest}`;
}

/** Who a faction is and how it treats a pilot, as label and value pairs. */
function factionFacts({ id, kind, seat, slogan, work }: Faction): [string, string][] {
	const { allies, enemies } = RELATIONS[id];
	const runs = SYSTEMS.filter((system) => factionOf(system) === id).length;
	return [
		['Kind', kind],
		['Run from', seat],
		['Speaks', speechText(id)],
		...(slogan ? [['Slogan', `“${slogan}”`] as [string, string]] : []),
		['Runs', runs ? `${runs} ${runs === 1 ? 'system' : 'systems'}` : 'No systems of its own'],
		['Allies', named(allies)],
		['Enemies', named(enemies)],
		['Hires for', work.join(', ')]
	];
}

function placeKind(object: SystemObject, { objects }: StarSystem): string {
	if (object.kind === 'phenomenon') return PHENOMENA[object.phenomenon].name;
	if (object.kind === 'station') return 'Station';
	if (isSun(object)) return 'Star';
	const parent = objects.find(({ id }) => id === object.orbit?.parent);
	return parent?.kind === 'planet' && !isSun(parent) ? 'Moon' : 'Planet';
}

/** The faction of a ship that only one of them flies. */
function flownBy(id: ShipClassId): [string, string][] {
	const { faction } = SHIPS[id];
	return faction ? [['Flown by', FACTIONS[faction].name]] : [];
}

/** The ship an escort flies with, or the escorts a ship has. */
function company(id: ShipClassId, admin: boolean): [string, string][] {
	const { escortOf } = SHIPS[id];
	const escorts = escortsOf(id)
		.filter(({ special }) => admin || !special)
		.map(({ name }) => name);
	return [
		...(escortOf && (admin || !SHIPS[escortOf].special)
			? [['Flies with', SHIPS[escortOf].name] as [string, string]]
			: []),
		...(escorts.length ? [['Escorts', escorts.join(', ')] as [string, string]] : [])
	];
}

/** How many units the height of a page shows, for a medium one of each to fill a good part of it. */
const KIND_VIEWS: Record<ObjectGroup, number> = {
	planets: 360,
	stations: 880,
	phenomena: 900,
	asteroids: 300
};
const PLACE_VIEWS = { planet: 1360, station: KIND_VIEWS.stations };

/** What stands for a system: its largest star or black hole. */
const mainOf = (objects: SystemObject[]) =>
	objects
		.filter((object) => isBlackHole(object) || isSun(object))
		.sort((a, b) => b.radius - a.radius)[0];

const REGION_KINDS: Record<RegionKind, string> = {
	core: 'Busy core',
	maker: 'Shipyards',
	military: 'Military',
	lawless: 'Lawless',
	frontier: 'Frontier',
	science: 'Science',
	farm: 'Farms',
	free: 'Free ports',
	border: 'Border'
};

/** Outfits in the order of their groups, those of one set of groups only. */
const outfitsIn = (wanted: (group: OutfitGroup) => boolean): Outfit[] =>
	(Object.keys(OUTFIT_GROUPS) as OutfitGroup[])
		.filter(wanted)
		.flatMap((group) => Object.values(OUTFITS).filter((outfit) => outfit.group === group));

/** The page of what a weapon leaves a ship with. */
const leadsOf = ({ effect }: Weapon): CodexEntry['leads'] =>
	effect && {
		[AILMENTS[effect.kind].name]: { section: 'damage', id: `effect-${effect.kind}` }
	};

/** Facts that the lines under the description say instead. */
const IN_NOTES = [
	'Also',
	'Stops shields recharging',
	'Ships without power',
	'Goes through',
	'Against rocks',
	'Breaks up into',
	'Docking',
	'Shipyard',
	'Outfitter',
	'Mail'
];
const notInNotes = ([label]: [string, string]) => !IN_NOTES.includes(label);

/** The word behind the pictures of each group of outfits, to go with its heading. */
const GROUP_TAGS: Record<OutfitGroup, string> = {
	guns: 'Gun',
	turrets: 'Turret',
	launchers: 'Secondary',
	tools: 'Tool',
	defense: 'Shield',
	engines: 'Engine',
	electronics: 'Electronics',
	cabins: 'Cabin'
};

/** What the weapons and tools that do no damage are for. */
const DOES: Partial<Record<OutfitId, string>> = {
	'repair-bot-bay': 'Repairs your ship',
	'salvage-cutter': 'Cuts up wrecks',
	'salvage-turret': 'Cuts up wrecks',
	'salvage-arm': 'Pulls wrecks apart',
	repulsor: 'Pushes rocks away',
	'tractor-beam': 'Pulls in crates',
	'tractor-turret': 'Pulls in crates',
	'tractor-beam-b': 'Pulls in ships',
	'tractor-turret-b': 'Pulls in ships',
	'repair-turret': 'Repairs other ships',
	'ore-pinger': 'Finds ore',
	'cargo-scoop': 'Picks up ore',
	'bulk-scoop': 'Picks up ore',
	'gas-scoop': 'Picks up gas',
	'boarding-crew': 'Helps with boarding',
	'hold-extension': 'Adds cargo room',
	repel: 'Pushes ships away',
	antiwarp: 'Stops ships jumping',
	decoy: 'Draws fire'
};

function cardLine({ id, weapon }: Outfit): CodexEntry['line'] {
	const does = DOES[id];
	if (does) return { text: does };
	if (!weapon) return undefined;
	const { name, tone } = DAMAGE_TYPES[WEAPONS[weapon].type];
	return { text: name, tone };
}

/** The smallest size class with a ship on sale that takes an outfit when nothing else is on it. */
function smallestFor(outfit: Outfit) {
	const { id, mount } = outfit;
	const takes = (ship: ShipClassId): boolean => {
		if (kitOf(ship)) return stockFit(ship).mounts.includes(id);
		if (!canCarry(ship, outfit)) return false;
		if (!mount) return !!readFit(ship, { mounts: [], outfits: [id] });
		const at = hardpointsOf(ship).findIndex((point) => point.mount === mount);
		return at >= 0 && !!readFit(ship, { mounts: [...Array(at).fill(null), id], outfits: [] });
	};
	const sold = Object.values(SHIPS).filter((ship) => !ship.special && !ship.notSold);
	return SIZE_CLASSES.find((size) =>
		sold.some((ship) => sizeClassOf(ship).id === size.id && takes(ship.id))
	);
}

function outfitEntry(outfit: Outfit): CodexEntry {
	const { id, group, name, description, mass, price, mount, needs, onlyOn, illegal, notSold } =
		outfit;
	const { weapon, careers } = outfit;
	const ammo = weapon ? ammoOf(WEAPONS[weapon]) : null;
	const smallest = smallestFor(outfit);
	return {
		id,
		name,
		description,
		group: OUTFIT_GROUPS[group],
		tag: GROUP_TAGS[group],
		corner: smallest?.letter,
		line: cardLine(outfit),
		picture: weapon
			? { kind: 'weapon', id: weapon }
			: { kind: 'drawing', shape: outfitIcon(outfit) },
		edit: 'outfit',
		values: { name, description, mass, price },
		weapon: weapon ?? undefined,
		shows: id,
		leads: weapon ? leadsOf(WEAPONS[weapon]) : undefined,
		notes: weapon ? weaponNotes(outfit, WEAPONS[weapon]) : systemNotes(outfit),
		facts: [
			['Price', notSold ? 'Not for sale' : formatCredits(price)],
			...(smallest ? [['Smallest ship', classLabel(smallest)] as [string, string]] : []),
			['Fits', mount ? `${MOUNTS[mount]} hardpoint` : 'Inside'],
			...(needs ? [['Only on', 'Ships built for it'] as [string, string]] : []),
			...(onlyOn
				? [
						[
							'Only on',
							onlyOn
								.filter((ship) => !SHIPS[ship].special)
								.map((ship) => SHIPS[ship].name)
								.join(', ') || 'A few ships'
						] as [string, string]
					]
				: []),
			...(careers ? [['Classes', careerNames(careers).join(', ')] as [string, string]] : []),
			...(isGunOnMiner('miner', outfit)
				? [['Not on', 'Miner class ships'] as [string, string]]
				: []),
			...(ammo ? [['Ammunition', AMMO[ammo].name] as [string, string]] : []),
			...(illegal?.length ? [['Illegal with', named(illegal)] as [string, string]] : []),
			...(weapon
				? weaponFacts(WEAPONS[weapon])
						.filter(notInNotes)
						.map(([label, value]): [string, string] => [
							label,
							label === 'Damage type' ? DAMAGE_TYPES[WEAPONS[weapon].type].name : value
						])
				: [])
		]
	};
}

interface CodexOptions {
	/** Adds what players aren't told: special ships and their captains, relics, rare captains, places nobody has been to, and what things are named after. */
	admin?: boolean;
	/** When things were added and changed. */
	dates?: DateBook | null;
	/** IDs of the systems the player has been to. Players only read about those. */
	explored?: string[];
	/** IDs of who the player has beaten at cards. Players only see the decks of those. */
	beaten?: string[];
}

/** Whether players can read about elite captains in the Codex. Admins always can. */
const SHOWS_ELITES = false;

const isSecretPilot = ({ id, ship, rarity }: (typeof SPECIAL_PILOTS)[number]): boolean =>
	!!SHIPS[ship].special || rarity !== 'common' || (!SHOWS_ELITES && !!eliteOf(id));

/**
 * Everything in the game, read from its data each time, so new things show up on their own. What
 * players shouldn't know is left out here and nowhere else, so that neither the search nor the links
 * between pages can give it away.
 */
export function codexSections({
	admin = false,
	dates = null,
	explored = [],
	beaten = []
}: CodexOptions = {}): CodexSection[] {
	const notesOn = (kind: DatedKind, id: string, reference?: string): [string, string][] => {
		const known = dates?.[kind][id];
		return [
			...(admin && reference ? [['Reference', reference] as [string, string]] : []),
			...(known
				? ([
						['Added', dateText(known.added)],
						['Modified', dateText(known.modified)]
					] as [string, string][])
				: [])
		];
	};
	const ships = Object.values(SHIPS)
		.filter(({ special }) => admin || !special)
		.sort((a, b) => a.meters - b.meters || a.specs.price - b.specs.price);
	const shipNames = (matches: (ship: (typeof ships)[number]) => boolean) =>
		listed(
			ships.filter(matches).map(({ name }) => name),
			'None yet'
		);
	const seen = new Set(explored);
	const knowsDeck = (player: string) => admin || beaten.includes(player);
	const isKnown = ({ id }: Pick<StarSystem, 'id'>) => admin || seen.has(id);
	const systems = SYSTEMS.filter(isKnown);
	const knownNames = new Set(systems.map(({ name }) => name));
	const listedIn = (objects: SystemObject[]) =>
		objects.filter((object) => admin || !relicOf(object));
	const places = systems.flatMap((system) =>
		listedIn(system.objects).map((object) => ({ system, object }))
	);
	const allPlaces = SYSTEMS.flatMap(({ objects }) => listedIn(objects)).length;
	/** Names of systems, with those the player hasn't been to only counted. */
	const seenIn = (all: string[]): string => {
		const known = all.filter((name) => knownNames.has(name));
		const more = all.length - known.length;
		if (!known.length) return more ? 'Nowhere you’ve been yet' : 'Nowhere yet';
		return known.join(', ') + (more ? `, and ${more} more you haven’t been to` : '');
	};
	const { slots } = objectLine(true, admin);
	const pictureOf = (object: SystemObject): CodexPicture => ({
		kind: 'place',
		object,
		tile: tileFor(object),
		...roomFor(object),
		view: object.kind === 'phenomenon' ? undefined : PLACE_VIEWS[object.kind]
	});
	const objects = (group: ObjectGroup): CodexEntry[] =>
		slots.flatMap(({ id, group: own, name, description, facts, shown, width, height }) => {
			if (own !== group) return [];
			const places = facts.find(([label]) => label === 'Seen in')?.[1].split(', ') ?? [];
			if (group === 'stations' && !admin && !places.some((name) => knownNames.has(name))) return [];
			const science = OBJECT_SCIENCE[group]?.[id];
			const notes =
				group === 'stations'
					? stationNotes(id as StationClassId)
					: group === 'asteroids'
						? asteroidNotes(id as AsteroidMaterial)
						: worldNotes(shown as SystemObject);
			return [
				{
					id,
					name,
					description,
					science,
					notes,
					facts: facts
						.filter(notInNotes)
						.map(([label, value]): [string, string] =>
							label === 'Seen in'
								? [
										label,
										value === 'Nowhere yet'
											? value
											: group === 'stations' && !admin
												? places.filter((name) => knownNames.has(name)).join(', ')
												: seenIn(places)
									]
								: [label, value]
						),
					picture: {
						kind: 'place',
						// Stars are three times as large in the game, where the text would have no room left.
						object:
							'kind' in shown && shown.kind === 'planet' && shown.surface.type === 'star'
								? { ...shown, radius: shown.radius / STAR_SIZE }
								: shown,
						tile: tileOf(group, id),
						width,
						height,
						view: KIND_VIEWS[group]
					}
				} satisfies CodexEntry
			];
		});
	const pilots = SPECIAL_PILOTS.filter((pilot) => admin || !isSecretPilot(pilot)).sort(
		(a, b) => Number(!!eliteOf(b.id)) - Number(!!eliteOf(a.id))
	);
	const elites = pilots.filter(({ id }) => eliteOf(id));
	const firedBy = (id: AmmoId) =>
		Object.values(OUTFITS)
			.filter(({ weapon, notSold }) => weapon && !notSold && ammoOf(WEAPONS[weapon]) === id)
			.map(({ name }) => name);
	/** The first weapon like that which anyone can buy. */
	const firstWith = (matches: (weapon: Weapon) => boolean) =>
		Object.values(OUTFITS).find(
			({ weapon, notSold }) => weapon && !notSold && matches(WEAPONS[weapon])
		)?.id;
	const weaponsWith = (matches: (weapon: Weapon) => boolean) =>
		inWords(
			Object.values(OUTFITS)
				.filter(({ weapon }) => weapon && matches(WEAPONS[weapon]))
				.map(({ name }) => name)
		);

	const sections: CodexSection[] = [
		{
			id: 'ships',
			chapter: 'ships',
			title: 'Ships',
			noun: 'ship',
			about: 'Everything you might see flying around.',
			entries: ships
				.toSorted((a, b) => Number(!!a.special) - Number(!!b.special))
				.map((ship): CodexEntry => {
					const { id, name, description, purpose, reference, maker, tier, specs, stats, flags } =
						ship;
					const size = sizeClassOf(ship);
					const career = CAREERS.find((one) => one.id === ship.career);
					return {
						id,
						name,
						description,
						note: `Built by ${SHIP_MAKERS[maker].name}. ${SHIP_MAKERS[maker].description}`,
						group: ship.special ? 'Special ships' : classLabel(size),
						secret: ship.special,
						picture: { kind: 'ship', id },
						captains: pilots.filter((pilot) => pilot.ship === id).map((pilot) => pilot.id),
						edit: 'ship',
						values: {
							name,
							description,
							tier,
							maker,
							...(admin && purpose ? { purpose } : {}),
							...(admin && reference ? { reference } : {})
						},
						facts: [
							...(career ? [['Class', career.name] as [string, string]] : []),
							['Size', classLabel(size)],
							['Maker', SHIP_MAKERS[maker].name],
							...flownBy(id),
							...elites
								.filter((elite) => elite.ship === id)
								.map(({ name }): [string, string] => ['Elite ship of', name]),
							...company(id, admin),
							['Tier', String(tierOf(ship))],
							[
								'Price',
								ship.special || ship.notSold || ship.npcOnly
									? 'Not for sale'
									: formatCredits(shipPrice(id))
							],
							['Shield', specs.shield.toLocaleString('en-US')],
							['Hull', specs.health.toLocaleString('en-US')],
							['Top speed', `${stats.maxSpeed} m/s`],
							['Turning', degrees(stats.turnRate)],
							['Jumps', String(specs.fuel)],
							['Fuel for a jump', fuelPrice(id) ? formatCredits(fuelPrice(id)) : 'Free'],
							['Cargo', `${specs.cargo.toLocaleString('en-US')} t`],
							...(specs.cargo
								? [
										['Specialty cargo', CARGO_GROUPS[specs.specialty].name] as [string, string],
										['Most specialty cargo', `${specialtyTons(specs).toLocaleString('en-US')} t`] as [string, string]
									]
								: []),
							['Passengers', String(specs.passengers)],
							['Crew seats', String(seatsOn(id))],
							['Upgrade space', `${specs.upgradeSpace} t`],
							['Mass', `${specs.mass} t`],
							['Guns', String(specs.guns)],
							['Turrets', String(specs.turrets)],
							...(isMiningShip(id)
								? [
										['Takes', 'Tools, no weapons'] as [string, string],
										['Built in', 'Defense turret'] as [string, string]
									]
								: []),
							...(kitOf(id) ? keysOf(kitOf(id)!) : [['Secondaries', String(specs.secondaries)] as [string, string]]),
							[
								'Retro thrusters',
								flags.hasRetroThrusters ? 'Built in' : flags.canUseRetroThrusters ? 'Can fit' : 'No'
							],
							['Inertia dampeners', flags.hasInertiaDampeners ? 'Built in' : 'Can fit'],
							['Hangar bay', hangarBay(ship)],
							...(admin && purpose ? [['Intended purpose', purpose] as [string, string]] : []),
							...notesOn('ships', id, reference)
						]
					};
				})
		},
		{
			id: 'classes',
			chapter: 'ships',
			title: 'Classes',
			noun: 'class',
			tag: 'Class',
			about: 'The career each ship is built for, and what it gets for it.',
			intro: [
				'A ship’s class is the career it’s built for. It belongs to the ship, not to you, so you change careers by flying something else. Most work is open to any ship, but each class has bonuses that the others don’t.'
			],
			entries: CAREERS.map((career): CodexEntry => {
				const own = careerShips(career);
				return {
					id: career.id,
					name: career.name,
					description: `${career.about}. ${career.plays}`,
					picture: own.length ? { kind: 'ship', id: own.at(-1)!.id } : undefined,
					facts: [
						[
							'Ships',
							inWords(own.filter(({ special }) => admin || !special).map(({ name }) => name))
						]
					]
				};
			})
		},
		{
			id: 'sizes',
			chapter: 'ships',
			title: 'Sizes',
			noun: 'size',
			tag: 'Size',
			about:
				'How big a ship is decides where it can land, how long it takes to jump and what work it gets.',
			intro: [
				'A ship’s size goes by how long it is. It decides what fits on it, whether it can land, how long it takes to jump, and how close others have to get before they can lock onto it.'
			],
			entries: SIZE_CLASSES.map((size): CodexEntry => {
				const example = SHIPS[SIZE_EXAMPLES[size.id]];
				return {
					id: size.id,
					name: classLabel(size),
					description: size.description,
					notes: [sizeNotes(example)],
					picture: { kind: 'ship', id: example.id },
					facts: [
						['Length', classRange(size)],
						['Ships', shipNames((ship) => sizeClassOf(ship).id === size.id)]
					]
				};
			})
		},
		{
			id: 'makers',
			chapter: 'ships',
			title: 'Shipmakers',
			noun: 'shipmaker',
			tag: 'Maker',
			about: 'Who builds the ships, and why theirs look the way they do.',
			entries: (Object.keys(SHIP_MAKERS) as (keyof typeof SHIP_MAKERS)[]).map((id): CodexEntry => {
				const { name, description, background, seat, slogan, drive } = SHIP_MAKERS[id];
				return {
					id,
					name,
					description,
					text: [background],
					picture: { kind: 'maker', id },
					edit: 'maker',
					values: { name, description, background },
					facts: [
						['Run from', seat],
						['Slogan', `“${slogan}”`],
						['Drive color', drive.name],
						['Builds', shipNames((ship) => ship.maker === id)]
					]
				};
			})
		},
		{
			id: 'weapons',
			chapter: 'gear',
			title: 'Weapons',
			noun: 'weapon',
			about: 'Everything that goes on a hardpoint.',
			entries: outfitsIn((group) => WEAPON_GROUPS.includes(group))
				.filter(({ notSold }) => admin || !notSold)
				.map((outfit) => ({ ...outfitEntry(outfit), secret: outfit.notSold }))
		},
		{
			id: 'outfitting',
			chapter: 'gear',
			title: 'Ship systems',
			noun: 'ship system',
			about: 'Shields, engines, electronics and anything else that goes inside.',
			entries: outfitsIn((group) => !WEAPON_GROUPS.includes(group))
				.filter(({ secret }) => admin || !secret)
				.map((outfit) => ({ ...outfitEntry(outfit), secret: outfit.secret }))
		},
		{
			id: 'ammunition',
			chapter: 'gear',
			title: 'Ammunition',
			noun: 'kind of ammunition',
			tag: 'Ammo',
			about: 'What has to be bought before some weapons can fire.',
			entries: (Object.keys(AMMO) as AmmoId[])
				.filter((id) => admin || firedBy(id).length)
				.map((id): CodexEntry => {
					const fires = firstWith((weapon) => ammoOf(weapon) === id);
					const weapon = fires && OUTFITS[fires].weapon;
					return {
						id,
						name: AMMO[id].name,
						picture: { kind: 'ammo', id, shape: AMMO[id].shape },
						shows: fires,
						leads: weapon ? leadsOf(WEAPONS[weapon]) : undefined,
						notes: ammoNotes(weapon ? WEAPONS[weapon] : undefined),
						facts: [
							['Price', `${formatCredits(AMMO[id].price)} each`],
							['Fired by', inWords(firedBy(id))]
						]
					};
				})
		},
		{
			id: 'damage',
			chapter: 'gear',
			title: 'Damage and effects',
			noun: 'entry',
			tag: 'Damage',
			about: 'What hits are made of, and what they can leave a ship with.',
			entries: [
				...Object.values(DAMAGE_TYPES).map(
					({ id, name, description, tone }): CodexEntry => ({
						id,
						name,
						description,
						group: 'Kinds of damage',
						picture: { kind: 'color', color: tone },
						shows: firstWith(({ type }) => type === id),
						notes: damageNotes(id),
						facts: [['Weapons', weaponsWith(({ type }) => type === id)]]
					})
				),
				...Object.entries(AILMENTS).map(
					([id, { name, about, does, shape, tone }]): CodexEntry => ({
						id: `effect-${id}`,
						name,
						description: about,
						group: 'Effects',
						shows: firstWith(({ effect }) => effect?.kind === id),
						notes: effectNotes(id as AilmentKind),
						picture: { kind: 'drawing', shape, tone },
						tag: 'Effect',
						facts: [
							['What it does', does],
							['Caused by', weaponsWith(({ effect }) => effect?.kind === id)]
						]
					})
				)
			]
		},
		{
			id: 'systems',
			chapter: 'worlds',
			title: 'Star map',
			noun: 'system',
			tag: 'System',
			about: 'The systems you’ve been to.',
			unseen: SYSTEMS.length - systems.length,
			entries: systems.map((system): CodexEntry => {
				const { id, name, links, objects, traffic, asteroids, reference } = system;
				const region = regionOf(id);
				const faction = factionOf(system);
				const main = mainOf(listedIn(objects));
				return {
					id,
					name,
					picture: main && pictureOf(main),
					facts: [
						...(region ? [['Region', region.name] as [string, string]] : []),
						...(faction ? [['Run by', FACTIONS[faction].name] as [string, string]] : []),
						['Places', inWords(listedIn(objects).map((object) => object.name))],
						['Jumps to', seenIn(links.flatMap((link) => findSystem(link)?.name ?? []))],
						['Traffic', traffic ? `Up to ${traffic.most} ships` : 'None'],
						['Asteroids', asteroids ? 'Yes' : 'No'],
						...notesOn('systems', id, reference)
					]
				};
			})
		},
		{
			id: 'regions',
			chapter: 'worlds',
			title: 'Regions',
			noun: 'region',
			tag: 'Region',
			about: 'The parts of the map, and who is in charge of each.',
			entries: REGIONS.map((region) => {
				const { id, name, description, kind, color, faction, maker, systems: own } = region;
				return {
					id,
					notes: regionNotes(region),
					name,
					description,
					picture: { kind: 'color', color: toHex(color) },
					facts: [
						['Kind', REGION_KINDS[kind]],
						['Run by', faction ? FACTIONS[faction].name : 'Nobody'],
						...(maker ? [['Most ships from', SHIP_MAKERS[maker.id].name] as [string, string]] : []),
						['Systems', seenIn(own.flatMap((system) => findSystem(system)?.name ?? []))]
					]
				};
			})
		},
		{
			id: 'places',
			chapter: 'worlds',
			title: 'Places',
			noun: 'place',
			about: 'Planets, stations and whatever else is in the systems you’ve been to.',
			unseen: allPlaces - places.length,
			entries: places.map(
				({ system, object }): CodexEntry => ({
					id: object.id,
					name: object.name,
					description: object.description || undefined,
					group: system.name,
					secret: !!relicOf(object),
					picture: pictureOf(object),
					facts: [
						['Kind', placeKind(object, system)],
						['System', system.name],
						[
							'Landing',
							object.landable ? (object.shipyard ? 'Yes, with a shipyard' : 'Yes') : 'No'
						],
						...(object.landable && !object.gateway
							? [['Fuel', sellsFuel(object) ? 'For sale' : 'None'] as [string, string]]
							: []),
						...(object.kind === 'station' && object.defenses?.length
							? [['Defenses', `${object.defenses.length} gun platforms`] as [string, string]]
							: []),
						...notesOn('places', object.id, object.reference)
					]
				})
			)
		},
		{
			id: 'planets',
			chapter: 'worlds',
			title: 'Planets and stars',
			noun: 'kind of world',
			about: 'Every kind of world there is, and what makes each one the way it is.',
			entries: objects('planets')
		},
		{
			id: 'stations',
			chapter: 'worlds',
			title: 'Stations',
			noun: 'kind of station',
			about: admin
				? 'What each kind of station is for.'
				: 'The kinds of stations you’ve come across, and what each is for.',
			entries: objects('stations')
		},
		{
			id: 'phenomena',
			chapter: 'worlds',
			title: 'Phenomena',
			noun: 'phenomenon',
			about: 'The strange things. Look, but mind the distance.',
			entries: objects('phenomena')
		},
		{
			id: 'asteroids',
			chapter: 'worlds',
			title: 'Asteroids',
			noun: 'kind of asteroid',
			about: 'What rocks are made of.',
			entries: objects('asteroids')
		},
		{
			id: 'factions',
			chapter: 'people',
			title: 'Factions',
			noun: 'faction',
			tag: 'Faction',
			about: 'Who runs what, and who they get along with.',
			entries: Object.values(FACTIONS).map(
				(faction): CodexEntry => ({
					id: faction.id,
					name: faction.name,
					description: faction.description,
					text: [faction.background],
					notes: factionNotes(faction),
					picture: { kind: 'color', color: toHex(faction.color) },
					edit: 'faction',
					values: {
						name: faction.name,
						description: faction.description,
						background: faction.background
					},
					facts: [
						...factionFacts(faction),
						[
							'Captains',
							inWords(
								pilots.filter((pilot) => pilot.faction === faction.id).map(({ name }) => name)
							)
						]
					]
				})
			)
		},
		{
			id: 'pilots',
			chapter: 'people',
			title: 'Captains',
			noun: 'captain',
			tag: 'Captain',
			about:
				'People with a name and a ship of their own. There are more out there than are listed here.',
			entries: pilots.map((pilot): CodexEntry => {
				const { id, name, ship, greeting, rarity, helmet } = pilot;
				const guide = captainGuide(pilot, admin, knowsDeck);
				return {
					id,
					name,
					group: eliteOf(id) ? 'Elite captains' : 'Captains',
					description: `“${greeting}”`,
					secret: isSecretPilot(pilot),
					picture: { kind: 'pilot', helmet },
					flies: ship,
					...guide,
					edit: 'pilot',
					values: { name, greeting, rarity },
					facts: [...guide.facts, ...(admin ? [rarityFact(rarity)] : [])]
				};
			})
		},
		{
			id: 'crew',
			chapter: 'people',
			title: 'Crew members',
			noun: 'crew member',
			tag: 'Crew',
			about: 'People you can find and give a seat on your ship.',
			entries: CREW_IDS.map((id) => ({
				id,
				name: CREW[id].name,
				description: CREW[id].about,
				note: CREW[id].hint,
				notes: crewNotes(id),
				cards: cardsOfPerson('crew', id, knowsDeck),
				picture: { kind: 'pilot', helmet: CREW[id].helmet },
				facts: [['Role', CREW[id].role]]
			}))
		},
		{
			id: 'languages',
			chapter: 'people',
			title: 'Languages',
			noun: 'language',
			tag: 'Language',
			about: 'Nearly everyone speaks some Common. This is what they speak at home.',
			entries: Object.values(LANGUAGES).map(({ id, name, about, background }) => ({
				id,
				name,
				description: about,
				text: background.split(/\n\s*\n/),
				facts: [
					[
						'Spoken by',
						named((Object.keys(SPEECH) as FactionId[]).filter((one) => SPEECH[one].language === id))
					]
				]
			}))
		},
		{
			id: 'behaviors',
			chapter: 'people',
			title: 'Ship behavior',
			noun: 'kind of behavior',
			tag: 'Behavior',
			about: 'What other ships are up to, and how they act in a fight.',
			entries: Object.values(BEHAVIOR_CLASSES).map((behavior) => {
				const { id, name, description, show } = behavior;
				return {
					id,
					name,
					description,
					notes: behaviorNotes(behavior),
					picture: show && { kind: 'ship', id: show.ship },
					facts: show ? [['Often flown in', SHIPS[show.ship].name]] : []
				};
			})
		},
		{
			id: 'goods',
			chapter: 'trade',
			title: 'Goods',
			noun: 'good',
			tag: 'Goods',
			about: 'Everything you can carry and sell.',
			entries: GOOD_IDS.filter((id) => admin || !GOODS[id].notTraded).map((id): CodexEntry => {
				const { name, description, base, illegal, mined, gas, made, turns, rare, notTraded } =
					GOODS[id];
				const kind = Object.values(CARGO_GROUPS).find(({ goods }) => goods.includes(id));
				const from = GOOD_IDS.filter((other) => GOODS[other].turns?.into === id);
				return {
					id,
					name,
					description,
					group: rare
						? 'Rare goods'
						: illegal?.length
							? 'Contraband'
							: (kind?.name ?? 'Other goods'),
					shows: gas ? 'gas-scoop' : mined ? 'mining-laser' : undefined,
					secret: notTraded,
					notes: goodNotes(id),
					facts: [
						...(notTraded
							? []
							: [['Usual price', `${formatCredits(base)} a ton`] as [string, string]]),
						...(kind ? [['Kind of cargo', kind.name] as [string, string]] : []),
						...(mined
							? [['Comes from', gas ? 'Gas clouds' : 'Asteroids'] as [string, string]]
							: []),
						...(made && from.length
							? [
									['Comes from', inWords(from.map((other) => GOODS[other].name))] as [
										string,
										string
									]
								]
							: []),
						...(turns ? [['Turns into', GOODS[turns.into].name] as [string, string]] : []),
						...(illegal?.length ? [['Illegal with', named(illegal)] as [string, string]] : [])
					]
				};
			})
		},
		{
			id: 'cargo',
			chapter: 'trade',
			title: 'Kinds of cargo',
			noun: 'kind of cargo',
			tag: 'Cargo',
			about: 'Every ship is built for one of these, and has more room for it.',
			entries: Object.entries(CARGO_GROUPS).map(([id, { name, goods }]) => ({
				id,
				name,
				notes: cargoNotes(id as CargoGroupId),
				facts: [
					...(goods.length
						? [['Goods', goods.map((good) => GOODS[good].name).join(', ')] as [string, string]]
						: []),
					[
						'Ships built for it',
						shipNames(({ specs }) => specs.cargo > 0 && specs.specialty === id)
					]
				]
			}))
		},
		{
			id: 'helmets',
			chapter: 'pilot',
			title: 'Helmets',
			noun: 'helmet',
			tag: 'Helmet',
			about: 'What people know you by. Some have to be earned.',
			unseen: admin ? 0 : FOUND_HELMETS.length,
			entries: [
				...OPEN_HELMETS,
				...EARNED_HELMETS,
				...(admin ? [...FOUND_HELMETS, ...RESERVED_HELMETS] : [])
			].map((id): CodexEntry => {
				const { name, about, unlock, found, reserved } = HELMETS[id];
				const earned = ACHIEVEMENTS.find((deed) => deed.id === unlock);
				return {
					id,
					name,
					description: about,
					group: unlock
						? 'Earned'
						: found
							? 'Found'
							: reserved
								? 'One of a kind'
								: 'Everyone has these',
					secret: !!found || reserved,
					picture: { kind: 'helmet', id },
					facts: [
						...(earned?.name ? [['Earned with', earned.name] as [string, string]] : []),
						...(found ? [['Found', found] as [string, string]] : [])
					]
				};
			})
		},
		{
			id: 'achievements',
			chapter: 'pilot',
			title: 'Achievements',
			noun: 'achievement',
			tag: 'Award',
			about: 'Things to do, and what you can call yourself afterwards.',
			entries: ACHIEVEMENTS.map(({ id, name, how, helmet }) => ({
				id,
				name: name ?? how,
				description: `${how}.`,
				picture: helmet ? { kind: 'helmet', id: helmet } : undefined,
				facts: [
					['Title', TITLES[id].replace('<Pilot>', 'Pilot')],
					...(helmet ? [['Helmet', HELMETS[helmet].name] as [string, string]] : [])
				]
			}))
		},
		{
			id: 'mechanics',
			chapter: 'play',
			title: 'Mechanics',
			noun: 'mechanic',
			tag: 'Mechanic',
			about: 'What happens behind the scenes, with the numbers the game uses.',
			entries: mechanics()
		},
		{
			id: 'missions',
			chapter: 'play',
			title: 'Missions',
			noun: 'kind of mission',
			tag: 'Mission',
			about: 'Every kind of work there is and what it pays.',
			entries: missionGuide(admin)
		}
	];
	return sections.map((section) => ({
		...section,
		entries: section.entries.map((entry) => ({ tag: section.tag, ...entry }))
	}));
}
