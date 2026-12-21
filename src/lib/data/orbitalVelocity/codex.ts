import type {
	Planet,
	ShipClassId,
	SystemObject,
	Weapon,
	WeaponGuidance,
	WeaponId,
	WeaponSeeker,
	OutfitGroup
} from '$lib/types/orbitalVelocity';
import type { CodexEdit, EditableKind } from './codexEdits';
import { FACTIONS } from './factions';
import { SHIP_MAKERS } from './makers';
import { SIZE_CLASSES, sizeClassOf } from './sizeClasses';
import { OUTFIT_GROUPS, WEAPON_GROUPS, MOUNTS, OUTFITS } from './outfits';
import { PHENOMENA } from './phenomena';
import { escortsOf, SHIPS } from './ships';
import { SPECIAL_PILOTS } from './specialPilots';
import { findSystem, SYSTEMS } from './systems';
import { rangeOf, WEAPONS } from './weapons';

export interface CodexEntry {
	id: string;
	name: string;
	description?: string;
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

const credits = (amount: number) => `${amount.toLocaleString('en-US')} cr`;
const degrees = (radians: number) => `${Math.round((radians * 180) / Math.PI)}°/s`;
const GUIDANCE: Record<WeaponGuidance, string> = {
	bolt: 'Bolts that fly straight',
	beam: 'A beam that reaches its range at once',
	rocket: 'Rockets that speed up as they go',
	missile: 'Missiles that steer for their target',
	torpedo: 'Slow, heavy torpedoes',
	bomb: 'Bombs that drift and go off near rocks'
};

function followedBy({ rocks, ships, smallest }: WeaponSeeker): string {
	const what = [...(rocks ? ['rocks'] : []), ...(ships ? ['the targeted ship'] : [])];
	return what.length ? `${what.join(' and ')}, from ${smallest} across` : 'Nothing';
}

function weaponFacts(weapon: Weapon): [string, string][] {
	const perSecond = (weapon.damage.hull / weapon.reload).toFixed(0);
	return [
		['Fires', GUIDANCE[weapon.guidance]],
		[
			'Damage',
			`${weapon.damage.shield} shield · ${weapon.damage.hull} hull, about ${perSecond} a second`
		],
		['Reload', `${weapon.reload} s`],
		['Range', `${Math.round(rangeOf(weapon))}`],
		...(weapon.acceleration ? [['Speed', `${weapon.speed}`] as [string, string]] : []),
		...(weapon.turret ? [['Turret turns', degrees(weapon.turret.turn)] as [string, string]] : []),
		...(weapon.homing ? [['Turning', degrees(weapon.homing)] as [string, string]] : []),
		...(weapon.seeker ? [['Follows', followedBy(weapon.seeker)] as [string, string]] : []),
		...(weapon.blast ? [['Blast', `${weapon.blast}`] as [string, string]] : [])
	];
}

const listed = (names: string[], none: string) => names.join(', ') || none;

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

/** Everything in the game, read from its data each time, so new things show up on their own. `admin` adds hidden ships and their pilots. */
export function codexSections(admin = false): CodexSection[] {
	const ships = Object.values(SHIPS)
		.filter(({ hidden }) => admin || !hidden)
		.sort((a, b) => a.tier - b.tier || a.specs.price - b.specs.price);
	const places = SYSTEMS.flatMap((system) => system.objects.map((object) => ({ system, object })));
	return [
		{
			id: 'ships',
			title: 'Ships',
			entries: ships.map(({ id, name, description, maker, tier, specs, stats, flags }) => ({
				id,
				name,
				description,
				edit: 'ship',
				values: { name, description, tier, maker },
				facts: [
					['Class', sizeClassOf({ stats }).name],
					['Maker', SHIP_MAKERS[maker].name],
					...flownBy(id),
					...company(id),
					['Tier', String(tier)],
					['Price', credits(specs.price)],
					['Shield / hull', `${specs.shield} / ${specs.health}`],
					['Top speed', String(stats.maxSpeed)],
					['Turning', degrees(stats.turnRate)],
					['Cargo', `${specs.cargo} t`],
					['Upgrade space', `${specs.upgradeSpace} t`],
					['Mass', `${specs.mass} t`],
					['Guns / turrets', `${specs.guns} / ${specs.turrets}`],
					[
						'Retro thrusters',
						flags.hasRetroThrusters ? 'Built in' : flags.canUseRetroThrusters ? 'Can fit' : 'No'
					],
					['Inertia dampeners', flags.hasInertiaDampeners ? 'Built in' : 'Can fit']
				]
			}))
		},
		{
			id: 'classes',
			title: 'Classes',
			entries: SIZE_CLASSES.map((sizeClass, at) => ({
				id: sizeClass.id,
				name: sizeClass.name,
				description: sizeClass.description,
				facts: [
					[
						'Length',
						at === 0
							? `Under ${sizeClass.below}`
							: sizeClass.below === Infinity
								? `${SIZE_CLASSES[at - 1].below} and up`
								: `${SIZE_CLASSES[at - 1].below} to ${sizeClass.below}`
					],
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
			entries: Object.entries(SHIP_MAKERS).map(([id, { name, description }]) => ({
				id,
				name,
				description,
				edit: 'maker',
				values: { name, description },
				facts: [
					['Drive color', SHIP_MAKERS[id as keyof typeof SHIP_MAKERS].drive.name],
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
			id: 'systems',
			title: 'Systems',
			entries: SYSTEMS.map(({ id, name, links, objects, traffic, asteroids }) => ({
				id,
				name,
				facts: [
					[
						'Places',
						listed(
							objects.map((object) => object.name),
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
					['Asteroids', asteroids ? 'Yes' : 'No']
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
						: [])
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
			entries: Object.values(FACTIONS).map(({ id, name }) => ({
				id,
				name,
				edit: 'faction',
				values: { name },
				facts: [
					[
						'Named pilots',
						listed(
							SPECIAL_PILOTS.filter((pilot) => pilot.faction === id).map((pilot) => pilot.name),
							'None'
						)
					]
				]
			}))
		},
		{
			id: 'pilots',
			title: 'Pilots',
			entries: SPECIAL_PILOTS.filter(({ ship }) => admin || !SHIPS[ship].hidden).map(
				({ id, name, ship, faction, greeting }) => ({
					id,
					name,
					description: `“${greeting}”`,
					edit: 'pilot',
					values: { name, greeting },
					facts: [
						['Ship', SHIPS[ship].name],
						['Flies for', faction ? FACTIONS[faction].name : 'Nobody']
					]
				})
			)
		}
	];
}
