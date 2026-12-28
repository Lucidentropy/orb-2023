import type {
	Faction,
	FactionId,
	Planet,
	ShipClassId,
	SystemObject,
	Weapon,
	WeaponEffect,
	WeaponGuidance,
	WeaponId,
	WeaponSeeker,
	OutfitGroup,
	OutfitId
} from '$lib/types/orbitalVelocity';
import { AILMENTS } from './ailments';
import type { CodexEdit, EditableKind } from './codexEdits';
import { FACTIONS } from './factions';
import { LANGUAGES, SPEECH } from './languages';
import { RELATIONS } from './law';
import { factionOf } from './regions';
import { SHIP_MAKERS } from './makers';
import { classLabel, classRange, classTag, SIZE_CLASSES, sizeClassOf } from './sizeClasses';
import { outfitClass } from './systemClasses';
import { CARGO_GROUPS, specialtyTons } from './cargoGroups';
import { dateText, type DateBook, type DatedKind } from './dates';
import { OUTFIT_GROUPS, WEAPON_GROUPS, MOUNTS, OUTFITS } from './outfits';
import { relicOf } from './relics';
import { PHENOMENA } from './phenomena';
import { escortsOf, SHIPS } from './ships';
import { RARITIES, type RarityId } from './rarities';
import { SPECIAL_PILOTS } from './specialPilots';
import { findSystem, SYSTEMS } from './systems';
import { DAMAGE_TYPES, damageRate, rangeOf, WEAPONS } from './weapons';

export interface CodexEntry {
	id: string;
	name: string;
	description?: string;
	/** A second, quieter paragraph. */
	note?: string;
	/** Short label and value pairs. */
	facts: [string, string][];
	/** Set when the entry can be changed from the Codex, with what it has now. */
	edit?: EditableKind;
	values?: CodexEdit;
	/** For a weapon, so it can be shown. */
	weapon?: WeaponId;
	/** For a planet, so it can be shown. */
	planet?: Planet;
}

/** Where each kind of editable entry lives, by ID. */
export const CODEX_RECORDS: Record<EditableKind, Record<string, object>> = {
	ship: SHIPS,
	outfit: OUTFITS,
	maker: SHIP_MAKERS,
	faction: FACTIONS,
	pilot: Object.fromEntries(SPECIAL_PILOTS.map((pilot) => [pilot.id, pilot]))
};

export interface CodexSection {
	id: string;
	title: string;
	entries: CodexEntry[];
}

const rarityFact = (id: RarityId): [string, string] => [
	'Rarity',
	`${RARITIES[id].name}. ${RARITIES[id].description}`
];
const credits = (amount: number) => `${amount.toLocaleString('en-US')} cr`;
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
	const named = (ids: FactionId[]) =>
		listed(
			ids.map((other) => FACTIONS[other].name),
			'None'
		);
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
function company(id: ShipClassId): [string, string][] {
	const { escortOf } = SHIPS[id];
	const escorts = escortsOf(id).map(({ name }) => name);
	return [
		...(escortOf ? [['Flies with', SHIPS[escortOf].name] as [string, string]] : []),
		...(escorts.length ? [['Escorts', escorts.join(', ')] as [string, string]] : [])
	];
}

/**
 * Everything in the game, read from its data each time, so new things show up on their own. `admin`
 * adds special ships, their pilots and relics, and what things are named after, and `dates` when they
 * were added and changed.
 */
export function codexSections(admin = false, dates: DateBook | null = null): CodexSection[] {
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
		.sort((a, b) => a.tier - b.tier || a.specs.price - b.specs.price);
	const listedIn = (objects: SystemObject[]) =>
		objects.filter((object) => admin || !relicOf(object));
	const places = SYSTEMS.flatMap((system) =>
		listedIn(system.objects).map((object) => ({ system, object }))
	);
	return [
		{
			id: 'ships',
			title: 'Ships',
			entries: ships.map(
				({
					id,
					name,
					description,
					purpose,
					reference,
					maker,
					tier,
					meters,
					specs,
					stats,
					flags
				}) => ({
					id,
					name,
					description,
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
						['Class', classLabel(sizeClassOf({ meters }))],
						['Maker', SHIP_MAKERS[maker].name],
						...flownBy(id),
						...company(id),
						['Tier', String(tier)],
						['Price', credits(specs.price)],
						['Shield / hull', `${specs.shield} / ${specs.health}`],
						['Top speed', `${stats.maxSpeed} m/s`],
						['Turning', degrees(stats.turnRate)],
						['Cargo', `${specs.cargo} t`],
						...(specs.cargo
							? [
									[
										'Specialty cargo',
										`${CARGO_GROUPS[specs.specialty].name}, up to ${specialtyTons(specs)} t`
									] as [string, string]
								]
							: []),
						['Passengers', String(specs.passengers)],
						['Upgrade space', `${specs.upgradeSpace} t`],
						['Mass', `${specs.mass} t`],
						['Guns / turrets', `${specs.guns} / ${specs.turrets}`],
						['Secondaries', String(specs.secondaries)],
						[
							'Retro thrusters',
							flags.hasRetroThrusters ? 'Built in' : flags.canUseRetroThrusters ? 'Can fit' : 'No'
						],
						['Inertia dampeners', flags.hasInertiaDampeners ? 'Built in' : 'Can fit'],
						...notesOn('ships', id, reference)
					]
				})
			)
		},
		{
			id: 'classes',
			title: 'Classes',
			entries: SIZE_CLASSES.map((sizeClass) => ({
				id: sizeClass.id,
				name: classLabel(sizeClass),
				description: sizeClass.description,
				facts: [
					['Length', classRange(sizeClass)],
					['Lands', sizeClass.lands === 'itself' ? 'Itself' : 'Sends a shuttle down'],
					[
						'Ships',
						listed(
							ships.filter((ship) => sizeClassOf(ship).id === sizeClass.id).map(({ name }) => name),
							'None yet'
						)
					]
				]
			}))
		},
		{
			id: 'makers',
			title: 'Makers',
			entries: Object.entries(SHIP_MAKERS).map(([id, maker]) => ({
				id,
				name: maker.name,
				description: maker.description,
				note: maker.background,
				edit: 'maker',
				values: {
					name: maker.name,
					description: maker.description,
					background: maker.background
				},
				facts: [
					['Run from', maker.seat],
					['Slogan', `“${maker.slogan}”`],
					['Drive color', maker.drive.name],
					[
						'Builds',
						listed(
							ships.filter((ship) => ship.maker === id).map((ship) => ship.name),
							'Nothing yet'
						)
					]
				]
			}))
		},
		{
			id: 'weapons',
			title: 'Weapons',
			entries: (Object.keys(OUTFIT_GROUPS) as OutfitGroup[])
				.filter((group) => WEAPON_GROUPS.includes(group))
				.flatMap((group) =>
					Object.values(OUTFITS)
						.filter((outfit) => outfit.group === group)
						.map(({ id, group, name, description, mass, price, mount, needs, weapon }) => ({
							id,
							name,
							description,
							edit: 'outfit',
							values: { name, description, mass, price },
							weapon: weapon ?? undefined,
							facts: [
								['Kind', OUTFIT_GROUPS[group]],
								['Class', classTag(outfitClass(OUTFITS[id]))],
								['Price', credits(price)],
								['Space', `${mass} t`],
								['Fits', mount ? `${MOUNTS[mount]} hardpoint` : 'Inside'],
								...(needs ? [['Only on', 'Ships built for it'] as [string, string]] : []),
								...(weapon ? weaponFacts(WEAPONS[weapon]) : [])
							]
						}))
				)
		},
		{
			id: 'outfitting',
			title: 'Ship systems',
			entries: (Object.keys(OUTFIT_GROUPS) as OutfitGroup[])
				.filter((group) => !WEAPON_GROUPS.includes(group))
				.flatMap((group) =>
					Object.values(OUTFITS)
						.filter((outfit) => outfit.group === group)
						.map(({ id, group, name, description, mass, price, mount, needs, weapon }) => ({
							id,
							name,
							description,
							edit: 'outfit',
							values: { name, description, mass, price },
							weapon: weapon ?? undefined,
							facts: [
								['Kind', OUTFIT_GROUPS[group]],
								['Class', classTag(outfitClass(OUTFITS[id]))],
								['Price', OUTFITS[id].notSold ? 'Not for sale' : credits(price)],
								['Space', `${mass} t`],
								['Fits', mount ? `${MOUNTS[mount]} hardpoint` : 'Inside'],
								...(needs ? [['Only on', 'Ships built for it'] as [string, string]] : []),
								...(weapon ? weaponFacts(WEAPONS[weapon]) : [])
							]
						}))
				)
		},
		{
			id: 'systems',
			title: 'Systems',
			entries: SYSTEMS.map(({ id, name, links, objects, traffic, asteroids, reference }) => ({
				id,
				name,
				facts: [
					[
						'Places',
						listed(
							listedIn(objects).map((object) => object.name),
							'None'
						)
					],
					[
						'Jumps to',
						listed(
							links.map((link) => findSystem(link)?.name ?? link),
							'Nowhere'
						)
					],
					['Traffic', traffic ? `Up to ${traffic.most} ships` : 'None'],
					['Asteroids', asteroids ? 'Yes' : 'No'],
					...notesOn('systems', id, reference)
				]
			}))
		},
		{
			id: 'places',
			title: 'Places',
			entries: places.map(({ system, object }) => ({
				id: object.id,
				name: object.name,
				description: object.description || undefined,
				planet: object.kind === 'planet' ? object : undefined,
				facts: [
					['System', system.name],
					['Kind', placeKind(object)],
					['Landing', object.landable ? (object.shipyard ? 'Yes, with a shipyard' : 'Yes') : 'No'],
					...(object.kind === 'station' && object.defenses?.length
						? [['Defenses', `${object.defenses.length} gun platforms`] as [string, string]]
						: []),
					...notesOn('places', object.id, object.reference)
				]
			}))
		},
		{
			id: 'phenomena',
			title: 'Phenomena',
			entries: Object.entries(PHENOMENA).map(([id, { name, description }]) => ({
				id,
				name,
				description,
				facts: [
					[
						'Seen in',
						listed(
							places
								.filter(({ object }) => object.kind === 'phenomenon' && object.phenomenon === id)
								.map(({ system }) => system.name),
							'Nowhere yet'
						)
					]
				]
			}))
		},
		{
			id: 'factions',
			title: 'Factions',
			entries: Object.values(FACTIONS).map((faction) => ({
				id: faction.id,
				name: faction.name,
				description: faction.description,
				note: faction.background,
				edit: 'faction',
				values: {
					name: faction.name,
					description: faction.description,
					background: faction.background
				},
				facts: [
					...factionFacts(faction),
					['Liveries', faction.liveries.length ? String(faction.liveries.length) : 'None'],
					[
						'Named pilots',
						listed(
							SPECIAL_PILOTS.filter((pilot) => pilot.faction === faction.id).map(
								(pilot) => pilot.name
							),
							'None'
						)
					]
				]
			}))
		},
		{
			id: 'pilots',
			title: 'Pilots',
			entries: SPECIAL_PILOTS.filter(({ ship }) => admin || !SHIPS[ship].special).map(
				({ id, name, ship, faction, greeting, rarity }): CodexEntry => ({
					id,
					name,
					description: `“${greeting}”`,
					edit: 'pilot',
					values: { name, greeting, rarity },
					facts: [
						['Ship', SHIPS[ship].name],
						['Flies for', faction ? FACTIONS[faction].name : 'Nobody'],
						...(admin ? [rarityFact(rarity)] : [])
					]
				})
			)
		}
	];
}
