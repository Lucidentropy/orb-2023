import type {
	Faction,
	FactionId,
	Outfit,
	OutfitGroup,
	OutfitId,
	RegionKind,
	ShipClassId,
	StarSystem,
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
import { CAREERS, careerNeeds, careerShips } from './careers';
import { CARGO_GROUPS, specialtyTons } from './cargoGroups';
import type { EditableKind } from './codexEdits';
import { mechanics, missionGuide } from './codexMechanics';
import type { ChapterId, CodexEntry, CodexSection } from './codexTypes';
import { CREW, CREW_IDS, SEASONED, bonusText } from './crew';
import { dateText, type DateBook, type DatedKind } from './dates';
import { ACHIEVEMENTS } from './deeds';
import { FACTIONS } from './factions';
import { formatCredits, GOOD_IDS, GOODS } from './goods';
import { EARNED_HELMETS, FOUND_HELMETS, HELMETS, OPEN_HELMETS, RESERVED_HELMETS } from './helmets';
import { LANGUAGES, SPEECH } from './languages';
import { RELATIONS } from './law';
import { SHIP_MAKERS } from './makers';
import { OBJECT_SCIENCE } from './objectScience';
import { outfitIcon } from './outfitIcons';
import { MOUNTS, OUTFIT_GROUPS, OUTFITS, WEAPON_GROUPS } from './outfits';
import { PHENOMENA } from './phenomena';
import { RARITIES, type RarityId } from './rarities';
import { factionOf, regionOf, REGIONS } from './regions';
import { relicOf } from './relics';
import { hangarBay } from './shipBars';
import { escortsOf, SHIPS } from './ships';
import { classLabel, classRange, classTag, SIZE_CLASSES, sizeClassOf } from './sizeClasses';
import { objectLine, type ObjectGroup, type SpaceObject } from './spaceObjects';
import { SPECIAL_PILOTS } from './specialPilots';
import { outfitClass } from './systemClasses';
import { findSystem, SYSTEMS } from './systems';
import { TITLES } from './titles';
import { DAMAGE_TYPES, damageRate, rangeOf, WEAPONS } from './weapons';

export type { CodexEntry, CodexSection } from './codexTypes';

/** The chapters of the Codex, in order. */
export const CHAPTERS: { id: ChapterId; title: string }[] = [
	{ id: 'ships', title: 'Ships' },
	{ id: 'gear', title: 'Weapons and gear' },
	{ id: 'worlds', title: 'Space' },
	{ id: 'people', title: 'People' },
	{ id: 'trade', title: 'Trade' },
	{ id: 'pilot', title: 'Your pilot' },
	{ id: 'play', title: 'How it works' }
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
		...(weapon.heat ? [['Also', 'Heats up the ship it hits'] as [string, string]] : []),
		...(weapon.stall
			? [['Stops shields recharging', `${weapon.stall} s a hit`] as [string, string]]
			: []),
		...(weapon.sparesWrecks
			? [['Ships without power', 'Take no hull damage from it'] as [string, string]]
			: []),
		...(weapon.rocks ? [['Against rocks', `${weapon.rocks}× damage`] as [string, string]] : [])
	];
}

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
function factionFacts({ id, kind, seat, slogan, work, law }: Faction): [string, string][] {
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
		['Hires for', work.join(', ')],
		['Turns hostile at', `${law.hostile} standing`.replace('-', '−')],
		['Hunts at', `${law.hunted} standing`.replace('-', '−')]
	];
}

function placeKind(object: SystemObject): string {
	if (object.kind === 'phenomenon') return PHENOMENA[object.phenomenon].name;
	return object.kind === 'station' ? 'Station' : 'Planet';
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

/** A rock on a 24 by 24 grid. */
const ROCK =
	'M8 2.500l7-1 6 5 1.500 7-4 6.500-8 2-6.500-3L1.500 12l2-6zM9 6a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400zM15.500 12a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM7 14a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600z';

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

function outfitEntry(outfit: Outfit): CodexEntry {
	const { id, group, name, description, mass, price, mount, needs, onlyOn, illegal, notSold } =
		outfit;
	const { weapon } = outfit;
	const ammo = weapon ? ammoOf(WEAPONS[weapon]) : null;
	return {
		id,
		name,
		description,
		group: OUTFIT_GROUPS[group],
		picture: weapon
			? { kind: 'weapon', id: weapon }
			: { kind: 'drawing', shape: outfitIcon(outfit) },
		edit: 'outfit',
		values: { name, description, mass, price },
		weapon: weapon ?? undefined,
		facts: [
			['Size', classTag(outfitClass(outfit))],
			['Price', notSold ? 'Not for sale' : formatCredits(price)],
			['Space', `${mass} t`],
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
			...(ammo ? [['Ammunition', AMMO[ammo].name] as [string, string]] : []),
			...(illegal?.length ? [['Illegal with', named(illegal)] as [string, string]] : []),
			...(weapon ? weaponFacts(WEAPONS[weapon]) : [])
		]
	};
}

interface CodexOptions {
	/** Adds what players aren't told: special ships and their pilots, relics, rare pilots, places nobody has been to, and what things are named after. */
	admin?: boolean;
	/** When things were added and changed. */
	dates?: DateBook | null;
	/** IDs of the systems the player has been to. Players only read about those. */
	explored?: string[];
}

/**
 * Everything in the game, read from its data each time, so new things show up on their own. What
 * players shouldn't know is left out here and nowhere else, so that neither the search nor the links
 * between pages can give it away.
 */
export function codexSections({
	admin = false,
	dates = null,
	explored = []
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
	const objects = (group: ObjectGroup): CodexEntry[] =>
		slots.flatMap(({ id, group: own, name, description, facts, shown }: SpaceObject) => {
			if (own !== group) return [];
			const places = facts.find(([label]) => label === 'Seen in')?.[1].split(', ') ?? [];
			if (group === 'stations' && !admin && !places.some((name) => knownNames.has(name))) return [];
			const science = OBJECT_SCIENCE[group]?.[id];
			return [
				{
					id,
					name,
					description,
					text: science ? [science.text, `${science.numbers.join('. ')}.`] : [],
					facts: facts.map(([label, value]): [string, string] =>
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
					picture:
						'kind' in shown
							? {
									kind: 'place',
									object: shown,
									planet: shown.kind === 'planet' ? shown : undefined
								}
							: { kind: 'drawing', shape: ROCK, tone: toHex(shown.color) }
				} satisfies CodexEntry
			];
		});
	const pilots = SPECIAL_PILOTS.filter(
		({ ship, rarity }) => admin || (!SHIPS[ship].special && rarity === 'common')
	);
	const firedBy = (id: AmmoId) =>
		Object.values(OUTFITS)
			.filter(({ weapon, notSold }) => weapon && !notSold && ammoOf(WEAPONS[weapon]) === id)
			.map(({ name }) => name);
	const weaponsWith = (matches: (weapon: Weapon) => boolean) =>
		inWords(
			Object.values(OUTFITS)
				.filter(({ weapon }) => weapon && matches(WEAPONS[weapon]))
				.map(({ name }) => name)
		);

	return [
		{
			id: 'ships',
			chapter: 'ships',
			title: 'Ships',
			noun: 'ship',
			about: 'Everything you might see flying around, the smallest first.',
			entries: ships.map((ship): CodexEntry => {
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
						...company(id, admin),
						['Tier', String(tier)],
						['Price', ship.notSold ? 'Not for sale' : formatCredits(specs.price)],
						['Shield', specs.shield.toLocaleString('en-US')],
						['Hull', specs.health.toLocaleString('en-US')],
						['Top speed', `${stats.maxSpeed} m/s`],
						['Turning', degrees(stats.turnRate)],
						['Jumps', String(specs.fuel)],
						['Cargo', `${specs.cargo} t`],
						...(specs.cargo
							? [
									['Built to carry', CARGO_GROUPS[specs.specialty].name] as [string, string],
									['Room for that', `${specialtyTons(specs)} t`] as [string, string]
								]
							: []),
						['Passengers', String(specs.passengers)],
						['Upgrade space', `${specs.upgradeSpace} t`],
						['Mass', `${specs.mass} t`],
						['Guns', String(specs.guns)],
						['Turrets', String(specs.turrets)],
						['Secondaries', String(specs.secondaries)],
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
			about: 'What a ship is built to do for a living.',
			entries: CAREERS.map((career): CodexEntry => {
				const own = careerShips(career);
				return {
					id: career.id,
					name: career.name,
					description: `${career.about}.`,
					text: [career.plays],
					picture: own.length ? { kind: 'ship', id: own.at(-1)!.id } : undefined,
					facts: [
						...(careerNeeds(career)
							? [['A good one has', careerNeeds(career)] as [string, string]]
							: []),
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
			about:
				'How big a ship is decides where it can land, how long it takes to jump and what work it gets.',
			entries: SIZE_CLASSES.map((size): CodexEntry => {
				const example = ships.findLast((ship) => !ship.special && sizeClassOf(ship).id === size.id);
				return {
					id: size.id,
					name: classLabel(size),
					description: size.description,
					picture: example && { kind: 'ship', id: example.id },
					facts: [
						['Length', classRange(size)],
						['Lands', size.lands === 'itself' ? 'Itself' : 'Sends a shuttle down'],
						['Jump drive charges in', `${size.jump.chargeSeconds} s`],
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
			entries: outfitsIn((group) => !WEAPON_GROUPS.includes(group)).map(outfitEntry)
		},
		{
			id: 'ammunition',
			chapter: 'gear',
			title: 'Ammunition',
			noun: 'kind of ammunition',
			about: 'What has to be bought before some weapons can fire.',
			entries: (Object.keys(AMMO) as AmmoId[])
				.filter((id) => admin || firedBy(id).length)
				.map((id) => ({
					id,
					name: AMMO[id].name,
					picture: { kind: 'ammo', shape: AMMO[id].shape },
					facts: [
						['Price', `${formatCredits(AMMO[id].price)} each`],
						['Fired by', inWords(firedBy(id))]
					]
				}))
		},
		{
			id: 'damage',
			chapter: 'gear',
			title: 'Damage and effects',
			noun: 'entry',
			about: 'What hits are made of, and what they can leave a ship with.',
			entries: [
				...Object.values(DAMAGE_TYPES).map(({ id, name, description, shield }): CodexEntry => ({
					id,
					name,
					description,
					group: 'Kinds of damage',
					picture: { kind: 'color', color: shield },
					facts: [['Weapons', weaponsWith(({ type }) => type === id)]]
				})),
				...Object.entries(AILMENTS).map(([id, { name, about, does, shape, tone }]): CodexEntry => ({
					id: `effect-${id}`,
					name,
					description: about,
					group: 'Effects',
					picture: { kind: 'drawing', shape, tone },
					facts: [
						['What it does', does],
						['Caused by', weaponsWith(({ effect }) => effect?.kind === id)]
					]
				}))
			]
		},
		{
			id: 'systems',
			chapter: 'worlds',
			title: 'Star map',
			noun: 'system',
			about: 'The systems you’ve been to.',
			unseen: SYSTEMS.length - systems.length,
			entries: systems.map((system): CodexEntry => {
				const { id, name, links, objects, traffic, asteroids, reference } = system;
				const region = regionOf(id);
				const faction = factionOf(system);
				return {
					id,
					name,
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
			about: 'The parts of the map, and who is in charge of each.',
			entries: REGIONS.map(
				({ id, name, description, kind, color, faction, maker, hostile, systems: own }) => ({
					id,
					name,
					description,
					picture: { kind: 'color', color },
					facts: [
						['Kind', REGION_KINDS[kind]],
						['Run by', faction ? FACTIONS[faction].name : 'Nobody'],
						...(maker ? [['Most ships from', SHIP_MAKERS[maker.id].name] as [string, string]] : []),
						['Pirates', hostile ? 'Attack on sight' : 'Not everywhere'],
						['Systems', seenIn(own.flatMap((system) => findSystem(system)?.name ?? []))]
					]
				})
			)
		},
		{
			id: 'places',
			chapter: 'worlds',
			title: 'Places',
			noun: 'place',
			about: 'Planets, stations and whatever else is in the systems you’ve been to.',
			unseen: allPlaces - places.length,
			entries: places.map(({ system, object }): CodexEntry => ({
				id: object.id,
				name: object.name,
				description: object.description || undefined,
				group: system.name,
				secret: !!relicOf(object),
				picture: {
					kind: 'place',
					object,
					planet: object.kind === 'planet' ? object : undefined
				},
				facts: [
					['Kind', placeKind(object)],
					['System', system.name],
					['Landing', object.landable ? (object.shipyard ? 'Yes, with a shipyard' : 'Yes') : 'No'],
					...(object.kind === 'station' && object.defenses?.length
						? [['Defenses', `${object.defenses.length} gun platforms`] as [string, string]]
						: []),
					...notesOn('places', object.id, object.reference)
				]
			}))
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
			about: 'Who runs what, and who they get along with.',
			entries: Object.values(FACTIONS).map((faction): CodexEntry => ({
				id: faction.id,
				name: faction.name,
				description: faction.description,
				text: [faction.background],
				picture: { kind: 'color', color: faction.color },
				edit: 'faction',
				values: {
					name: faction.name,
					description: faction.description,
					background: faction.background
				},
				facts: [
					...factionFacts(faction),
					[
						'Named pilots',
						inWords(pilots.filter((pilot) => pilot.faction === faction.id).map(({ name }) => name))
					]
				]
			}))
		},
		{
			id: 'pilots',
			chapter: 'people',
			title: 'Pilots',
			noun: 'pilot',
			about:
				'People with a name and a ship of their own. There are more out there than are listed here.',
			entries: pilots.map(({ id, name, ship, faction, greeting, rarity, helmet }): CodexEntry => ({
				id,
				name,
				description: `“${greeting}”`,
				secret: !!SHIPS[ship].special || rarity !== 'common',
				picture: { kind: 'pilot', helmet },
				edit: 'pilot',
				values: { name, greeting, rarity },
				facts: [
					['Ship', SHIPS[ship].name],
					['Flies for', faction ? FACTIONS[faction].name : 'Nobody'],
					...(admin ? [rarityFact(rarity)] : [])
				]
			}))
		},
		{
			id: 'crew',
			chapter: 'people',
			title: 'Crew members',
			noun: 'crew member',
			about: 'People you can find and give a seat on your ship.',
			entries: CREW_IDS.map((id) => ({
				id,
				name: CREW[id].name,
				description: CREW[id].about,
				note: CREW[id].hint,
				picture: { kind: 'pilot', helmet: CREW[id].helmet },
				facts: [
					['Role', CREW[id].role],
					['When they join', bonusText(id, 0)],
					[`After ${SEASONED} days`, bonusText(id, SEASONED)],
					...(CREW[id].truce ? [['Also', 'Pirates leave you alone'] as [string, string]] : [])
				]
			}))
		},
		{
			id: 'languages',
			chapter: 'people',
			title: 'Languages',
			noun: 'language',
			about: 'Nearly everyone speaks some Common. This is what they speak at home.',
			entries: Object.values(LANGUAGES).map(({ id, name, about }) => ({
				id,
				name,
				description: about,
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
			about: 'What other ships are up to, and how they act in a fight.',
			entries: Object.values(BEHAVIOR_CLASSES).map(({ id, name, description, show }) => ({
				id,
				name,
				description,
				picture: show && { kind: 'ship', id: show.ship },
				facts: show ? [['Often flown in', SHIPS[show.ship].name]] : []
			}))
		},
		{
			id: 'goods',
			chapter: 'trade',
			title: 'Goods',
			noun: 'good',
			about: 'Everything you can carry and sell.',
			entries: GOOD_IDS.map((id): CodexEntry => {
				const { name, description, base, illegal, mined, made, turns } = GOODS[id];
				const kind = Object.values(CARGO_GROUPS).find(({ goods }) => goods.includes(id));
				const from = GOOD_IDS.filter((other) => GOODS[other].turns?.into === id);
				return {
					id,
					name,
					description,
					group: illegal?.length ? 'Contraband' : (kind?.name ?? 'Other goods'),
					facts: [
						['Usual price', `${formatCredits(base)} a ton`],
						...(kind ? [['Kind of cargo', kind.name] as [string, string]] : []),
						...(mined ? [['Comes from', 'Asteroids'] as [string, string]] : []),
						...(made && from.length
							? [
									['Comes from', inWords(from.map((other) => GOODS[other].name))] as [
										string,
										string
									]
								]
							: []),
						...(turns
							? [
									[`${turns.label} after`, `${turns.days} days`] as [string, string],
									['Turns into', GOODS[turns.into].name] as [string, string]
								]
							: []),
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
			about: 'Every ship is built for one of these, and has more room for it.',
			entries: Object.entries(CARGO_GROUPS).map(([id, { name, goods }]) => ({
				id,
				name,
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
			about: 'What happens behind the scenes, with the numbers the game uses.',
			entries: mechanics()
		},
		{
			id: 'missions',
			chapter: 'play',
			title: 'Missions',
			noun: 'kind of mission',
			about: 'Every kind of work there is and what it pays.',
			entries: missionGuide(admin)
		}
	];
}
