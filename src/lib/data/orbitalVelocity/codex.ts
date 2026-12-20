import type { SystemObject } from '$lib/types/orbitalVelocity';
import type { CodexEdit, EditableKind } from './codexEdits';
import { FACTIONS } from './factions';
import { SHIP_MAKERS } from './makers';
import { OUTFITS } from './outfits';
import { PHENOMENA } from './phenomena';
import { SHIPS } from './ships';
import { SPECIAL_PILOTS } from './specialPilots';
import { findSystem, SYSTEMS } from './systems';

export interface CodexEntry {
	id: string;
	name: string;
	description?: string;
	/** Short label and value pairs. */
	facts: [string, string][];
	/** Set when the entry can be changed from the Codex, with what it has now. */
	edit?: EditableKind;
	values?: CodexEdit;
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
const listed = (names: string[], none: string) => names.join(', ') || none;

function placeKind(object: SystemObject): string {
	if (object.kind === 'phenomenon') return PHENOMENA[object.phenomenon].name;
	return object.kind === 'station' ? 'Station' : 'Planet';
}

/** Everything in the game, read from its data each time, so new things show up on their own. */
export function codexSections(): CodexSection[] {
	const ships = Object.values(SHIPS).sort(
		(a, b) => a.tier - b.tier || a.specs.price - b.specs.price
	);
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
					['Maker', SHIP_MAKERS[maker].name],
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
			id: 'upgrades',
			title: 'Upgrades',
			entries: Object.values(OUTFITS).map(
				({ id, name, description, mass, price, mount, needs }) => ({
					id,
					name,
					description,
					edit: 'outfit',
					values: { name, description, mass, price },
					facts: [
						['Price', credits(price)],
						['Space', `${mass} t`],
						[
							'Fits',
							mount === 'gun' ? 'Gun hardpoint' : mount === 'turret' ? 'Turret hardpoint' : 'Inside'
						],
						...(needs ? [['Only on', 'Ships built for it'] as [string, string]] : [])
					]
				})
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
				facts: [
					['System', system.name],
					['Kind', placeKind(object)],
					['Landing', object.landable ? (object.shipyard ? 'Yes, with a shipyard' : 'Yes') : 'No']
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
			entries: SPECIAL_PILOTS.map(({ id, name, ship, faction, greeting }) => ({
				id,
				name,
				description: `“${greeting}”`,
				edit: 'pilot',
				values: { name, greeting },
				facts: [
					['Ship', SHIPS[ship].name],
					['Flies for', faction ? FACTIONS[faction].name : 'Nobody']
				]
			}))
		}
	];
}
