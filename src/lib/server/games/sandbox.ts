import { randomUUID } from 'node:crypto';
import {
	newObjectEntry,
	PLANET_STYLES,
	placeAdded,
	type AddedMark,
	type NewObject,
	type PlanetStyle
} from '$lib/data/orbitalVelocity/addedObjects';
import { AILMENTS } from '$lib/data/orbitalVelocity/ailments';
import { BEHAVIOR_CLASSES } from '$lib/data/orbitalVelocity/behaviorClasses';
import { SPAWN_STANCES, readSpawnCommands } from '$lib/data/orbitalVelocity/spawning';
import {
	ASTEROID_CLASSES,
	ASTEROID_MATERIALS,
	readAsteroidCounts,
	readAsteroidLayers
} from '$lib/data/orbitalVelocity/asteroids';
import { ASTEROID_SETUPS, rocksFrom } from '$lib/data/orbitalVelocity/asteroidSetups';
import { readDefenses } from '$lib/data/orbitalVelocity/defenses';
import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { FAR_SIDE } from '$lib/data/orbitalVelocity/farSide';
import { DISSONANT_PLACES, LIVABLE, SECTORS } from '$lib/data/orbitalVelocity/dissonant';
import {
	cloudsLike,
	cloudsOf,
	isNebula,
	isNebulaWeather
} from '$lib/data/orbitalVelocity/gasClouds';
import { dissonantSystem } from '$lib/data/orbitalVelocity/systems/dissonant';
import { readSystemLight } from '$lib/data/orbitalVelocity/lighting';
import { GRAVITY } from '$lib/orbitalVelocity/gravity';
import { ESCORTS, readCapture } from '$lib/data/orbitalVelocity/hiredEscorts';
import { isKit, KIT_IDS } from '$lib/data/orbitalVelocity/loadouts';
import {
	isColor,
	isObject,
	planetLook,
	readPlanetLook,
	STARTING_CITIES,
	STARTING_MOONLETS,
	STARTING_SHELL
} from '$lib/data/orbitalVelocity/lookTuning';
import {
	OBJECT_FIELDS,
	objectProps,
	readObjectProps
} from '$lib/data/orbitalVelocity/objectTuning';
import { readCosmetics } from '$lib/data/orbitalVelocity/cosmetics';
import { readOrbit } from '$lib/data/orbitalVelocity/orbits';
import { offerOf } from '$lib/data/orbitalVelocity/missions';
import { MISSION_SQUADS, OUTLAW_NAMES } from '$lib/data/orbitalVelocity/missionShips';
import { PHENOMENA, phenomenonLook, readPhenomenonLook } from '$lib/data/orbitalVelocity/phenomena';
import {
	hardpointsOf,
	OUTFITS,
	readFit,
	spaceOf,
	stockFit
} from '$lib/data/orbitalVelocity/outfits';
import { NEW_PILOT, readMissionParts, readPilotSave } from '$lib/data/orbitalVelocity/pilotSave';
import { ANOMALIES } from '$lib/data/orbitalVelocity/anomalies';
import { SANDBOX_RULES } from '$lib/data/orbitalVelocity/gameRules';
import { STANDING_LIMIT } from '$lib/data/orbitalVelocity/record';
import { NO_FEATURES, ownRadius, PLANET_LOOKS } from '$lib/data/orbitalVelocity/planets';
import {
	changedPilot,
	emptySandbox,
	MOST_SIMULATED,
	SANDBOX_DOINGS,
	SANDBOX_SYSTEM,
	SANDBOX_TESTS,
	SANDBOX_TRAFFIC,
	usualPilot,
	type SandboxTest
} from '$lib/data/orbitalVelocity/sandbox';
import {
	RANDOM_MISSIONS,
	SET_MISSIONS,
	type RandomMission
} from '$lib/data/orbitalVelocity/sandboxMissions';
import { SANDBOX_SCENARIOS } from '$lib/data/orbitalVelocity/sandboxScenarios';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { readShipLook } from '$lib/data/orbitalVelocity/shipTuning';
import { SIZE_CLASSES } from '$lib/data/orbitalVelocity/sizeClasses';
import { SIGNAL_KINDS } from '$lib/data/orbitalVelocity/signals';
import { STORY_EVENTS } from '$lib/data/orbitalVelocity/storyEvents';
import { SYSTEM_RADIUS } from '$lib/data/orbitalVelocity/space';
import { objectLine } from '$lib/data/orbitalVelocity/spaceObjects';
import { SPECIAL_PILOTS, specialLook } from '$lib/data/orbitalVelocity/specialPilots';
import { STATIONS } from '$lib/data/orbitalVelocity/stations';
import { readStationLook, stationLook } from '$lib/data/orbitalVelocity/stationTuning';
import { EVENT_KINDS } from '$lib/data/orbitalVelocity/systemEvents';
import { TEST_SHIPS, testShipFit } from '$lib/data/orbitalVelocity/testShips';
import { readTraffic, TRADER_NAMES } from '$lib/data/orbitalVelocity/traffic';
import { SHIP_PARTS } from '$lib/orbitalVelocity/combat';
import { seededRandom } from '$lib/orbitalVelocity/random';
import { randomLook } from '$lib/orbitalVelocity/randomLook';
import { spanOf } from '$lib/orbitalVelocity/starChanges';
import type {
	BehaviorClassId,
	AnomalyId,
	Asteroid,
	AsteroidMaterial,
	AsteroidSetupId,
	FactionId,
	Mission,
	MissionOffer,
	MissionPlace,
	PhenomenonId,
	SandboxAction,
	SandboxCondition,
	SandboxDoing,
	PilotCosmetics,
	SandboxPilot,
	SandboxPlayer,
	SandboxMission,
	SandboxScene,
	SandboxShip,
	SectorId,
	SandboxUntil,
	SandboxView,
	SavedEscort,
	SavedSandbox,
	ShipClassId,
	ShipFit,
	SizeClassId,
	StationClassId,
	SignalKind,
	StoryEventId,
	SystemEventId,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { copyOf, findMission, realObject, setMission, type FoundMission } from './sandboxMissions';

type Values = Record<string, unknown>;

/** What's wrong with a command, for whoever sent it. */
export class SandboxError extends Error {}

function refuse(text: string): never {
	throw new SandboxError(text);
}

const ACTIONS_KEPT = 40;
const MOST_THINGS = 200;
/** Pixels between two things in a grid. */
const GAP = 160;
/** The radius of every planet in the test, moons and stars alike, so that they can be compared. */
const TEST_PLANET = 150;
/** Between the first things and the player's ship, which waits below them. */
const PLAYER_BELOW = 200;
/** Grids are about this much wider than tall. */
const GRID_SHAPE = 1.7;

function oneOf(what: string, value: unknown, among: object): string {
	if (typeof value === 'string' && Object.hasOwn(among, value)) return value;
	return refuse(`No ${what} "${value}". There are: ${Object.keys(among).join(', ')}`);
}

function numberOf(name: string, value: unknown, min: number, max: number): number {
	if (typeof value === 'number' && value >= min && value <= max) return value;
	return refuse(`"${name}" has to be a number from ${min} to ${max}`);
}

const placeOf = (name: string, value: unknown) =>
	numberOf(name, value, -SYSTEM_RADIUS, SYSTEM_RADIUS);

function onlyKeys(value: Values, known: string[]): void {
	const odd = Object.keys(value).find((key) => !known.includes(key));
	if (odd) refuse(`"${odd}" isn't one of: ${known.join(', ')}`);
}

/** `patch` over `base`, group by group. Groups that `base` doesn't have start from `filler`. */
function merged(base: unknown, patch: unknown, filler: unknown = null): unknown {
	if (!isObject(patch)) return patch === undefined ? base : patch;
	const spare = isObject(filler) ? filler : {};
	const from = isObject(base) ? base : spare;
	const keys = new Set([...Object.keys(from), ...Object.keys(patch)]);
	return Object.fromEntries(
		[...keys].map((key) => [key, merged(from[key], patch[key], spare[key])])
	);
}

/** The parts that a planet's look can do without, to start from when they're asked for. */
const PLANET_FILLER = {
	atmosphere: { ...PLANET_LOOKS.earthlike.atmosphere, shell: null },
	rings: PLANET_LOOKS.ringedGiant.rings,
	cities: STARTING_CITIES,
	moonlets: STARTING_MOONLETS,
	features: NO_FEATURES
};

/** The same, once a planet has air, for the parts of that. */
const AIR_FILLER = { ...PLANET_FILLER.atmosphere, shell: STARTING_SHELL };

/** Each single setting in a patch, as a patch of its own. */
function settingsIn(patch: unknown, path: string[] = []): { path: string[]; patch: unknown }[] {
	if (isObject(patch))
		return Object.entries(patch).flatMap(([key, value]) => settingsIn(value, [...path, key]));
	return [{ path, patch: path.reduceRight<unknown>((inner, key) => ({ [key]: inner }), patch) }];
}

/** A look with changes to it, or an error naming the settings that aren't allowed or don't exist. */
function changedLook<Look extends object>(
	base: Look,
	patch: unknown,
	read: (value: unknown) => Look | null,
	filler: unknown = null
): Look {
	if (patch === undefined) return base;
	if (!isObject(patch)) return refuse('"look" has to be an object');
	const settings = settingsIn(patch);
	const named = (list: typeof settings) => list.map(({ path }) => path.join('.')).join(', ');
	const look = read(merged(base, patch, filler));
	if (!look) {
		const bad = settings.filter((one) => !read(merged(base, one.patch, filler)));
		return refuse(`Not allowed in "look": ${named(bad.length ? bad : settings)}`);
	}
	const unknown = settings.filter(({ path }) => {
		let at: unknown = look;
		for (const key of path) {
			if (!isObject(at) || !(key in at)) return true;
			at = at[key];
		}
		return false;
	});
	if (unknown.length) refuse(`There is no such setting in "look": ${named(unknown)}`);
	return look;
}

function changedObjectLook(object: SystemObject, patch: unknown): object {
	if (object.kind === 'planet') {
		const base = planetLook(object);
		const filler = base.atmosphere ? { ...PLANET_FILLER, atmosphere: AIR_FILLER } : PLANET_FILLER;
		return changedLook(base, patch, readPlanetLook, filler);
	}
	if (object.kind === 'station') {
		const { stationClass } = object;
		return changedLook(stationLook(object), patch, (value) => readStationLook(stationClass, value));
	}
	return changedLook(phenomenonLook(object), patch, (value) => {
		const read = readPhenomenonLook(value);
		return read?.phenomenon === object.phenomenon ? read : null;
	});
}

const objectsIn = (scene: SandboxScene): SystemObject[] =>
	Object.entries(scene.objects).flatMap(([id, entry]) => placeAdded(id, entry) ?? []);

const PROPS: string[] = OBJECT_FIELDS.map(([key]) => key);

/** An object's entry with changes to it. */
function changedEntry(scene: SandboxScene, id: string, entry: object, change: Values): object {
	onlyKeys(change, [...PROPS, 'look', 'orbit', 'defenses']);
	const object = placeAdded(id, entry)!;
	const { look, orbit, defenses, ...props } = change;
	const read = readObjectProps({
		...objectProps(object),
		radius: ownRadius(object),
		...props
	});
	if (!read) return refuse(`Not allowed for ${id}: ${JSON.stringify(props)}`);

	const others = objectsIn(scene).filter((other) => other.id !== id);
	const start = { parent: null, speed: 0.05, start: 0, tilt: 0, angle: 0, ...object.orbit };
	const asked =
		orbit === undefined ? object.orbit : isObject(orbit) ? { ...start, ...orbit } : orbit;
	const path = readOrbit(asked, object, [object, ...others]);
	if (path === undefined) return refuse(`That orbit isn't allowed for ${id}`);

	const had = object.kind === 'station' ? (object.defenses ?? []) : [];
	const guns = defenses === undefined ? had : object.kind === 'station' && readDefenses(defenses);
	if (!guns) return refuse(`Those defenses aren't allowed for ${id}`);
	return {
		...read,
		look: changedObjectLook(object, look),
		...(path && { orbit: path }),
		...(guns.length && { defenses: guns }),
		...(object.standing !== undefined && { standing: object.standing }),
		added: (entry as { added: AddedMark }).added
	};
}

const SHIP_FIELDS = [
	'type',
	'name',
	'faction',
	'stance',
	'kit',
	'derelict',
	'look',
	'x',
	'y',
	'angle'
];

/** A ship with changes to it. Its `type` is a class, or the ID of a pilot with a ship of their own. */
function changedShip(ship: SandboxShip, change: Values): SandboxShip {
	onlyKeys(change, SHIP_FIELDS);
	const next = { ...ship };
	const { type, name, faction, stance, kit, derelict, look, x, y, angle } = change;
	if (type !== undefined) {
		const pilot = SPECIAL_PILOTS.find(({ id }) => id === type);
		if (!pilot && !Object.hasOwn(SHIPS, String(type)))
			refuse(
				`No ship or pilot "${type}". Ships: ${Object.keys(SHIPS).join(', ')}. ` +
					`Pilots: ${SPECIAL_PILOTS.map(({ id }) => id).join(', ')}`
			);
		next.ship = pilot?.ship ?? (type as ShipClassId);
		next.name = pilot?.name ?? SHIPS[next.ship].name;
		delete next.look;
		delete next.pilot;
		if (pilot) Object.assign(next, { pilot: pilot.id, faction: pilot.faction ?? null });
	}
	if (name !== undefined) next.name = String(name).slice(0, 40);
	if (faction !== undefined)
		next.faction = faction && (oneOf('faction', faction, FACTIONS) as FactionId);
	if (stance !== undefined)
		next.stance =
			SPAWN_STANCES.find(({ id }) => id === stance)?.id ??
			refuse(`"stance" has to be one of ${SPAWN_STANCES.map(({ id }) => id).join(', ')}`);
	if (kit !== undefined)
		next.kit = isKit(kit) ? kit : refuse(`No kit "${kit}". Kits: ${KIT_IDS.join(', ')}`);
	if (derelict !== undefined) next.derelict = derelict === true;
	if (look !== undefined) {
		const base = next.look ?? (next.pilot && specialLook(next.pilot)) ?? SHIPS[next.ship].look;
		next.look = changedLook(base || SHIPS[next.ship].look, look, (value) =>
			readShipLook(next.ship, value)
		);
	}
	if (x !== undefined) next.x = placeOf('x', x);
	if (y !== undefined) next.y = placeOf('y', y);
	if (angle !== undefined) next.angle = numberOf('angle', angle, -360, 360);
	return next;
}

/** A rock in one of the shapes that suit its size, picked by `count`. */
function newRock(count: number, given: Values): Asteroid {
	onlyKeys(given, ['type', 'mixed', 'radius', 'x', 'y', 'spin', 'axis']);
	const {
		type,
		mixed,
		radius: size = 80,
		x = 0,
		y = 0,
		spin = 0.12,
		axis = [0.25, 0.9, 0.35]
	} = given;
	const radius = numberOf('radius', size, 6, 400);
	const { large, medium, small } = ASTEROID_CLASSES;
	const [first, shapes] =
		radius >= large.radius[0]
			? [0, large.shapes]
			: radius >= medium.radius[0]
				? [large.shapes, medium.shapes]
				: [large.shapes + medium.shapes, small.shapes];
	if (!Array.isArray(axis) || axis.length !== 3 || !axis.some(Number))
		return refuse('"axis" has to be three numbers');
	const material = oneOf('rock', type, ASTEROID_MATERIALS) as AsteroidMaterial;
	const second =
		mixed === undefined || mixed === null
			? null
			: (oneOf('rock', mixed, ASTEROID_MATERIALS) as AsteroidMaterial);
	return {
		x: placeOf('x', x),
		y: placeOf('y', y),
		radius,
		shape: first + (count % shapes),
		axis: axis.map(Number) as Asteroid['axis'],
		spin: numberOf('spin', spin, -10, 10),
		phase: count,
		color: ASTEROID_MATERIALS[material],
		material,
		...(second && { mixed: second, vein: ASTEROID_MATERIALS[second] })
	};
}

interface Box extends SandboxView {
	id: string;
}

/** How much room an object takes up, with its rings, tails and so on. */
function roomOf(object: SystemObject): { width: number; height: number } {
	const { radius } = object;
	if (object.kind === 'station') return { width: radius * 2, height: radius * 2 };
	if (object.kind === 'phenomenon') {
		const slot = objectLine(false, true).slots.find(({ id }) => id === object.phenomenon)!;
		const scale = radius / slot.shown.radius;
		return { width: slot.width * scale, height: slot.height * scale };
	}
	const { surface, rings, moonlets } = object;
	if (surface.type === 'star') {
		const reach = Math.max(1.3, spanOf(surface)) * radius;
		return { width: reach * 2, height: reach * 2 };
	}
	const reach = Math.max(1.05, rings?.outer ?? 0, moonlets?.outer ?? 0) * radius;
	return { width: reach * 2, height: Math.max(1.05 * radius, reach * 0.7) * 2 };
}

/** Where everything in the scene is, and how big. */
function boxesOf(scene: SandboxScene): Box[] {
	return [
		...objectsIn(scene).map((object) => {
			const { id, x, y } = object;
			return { id, x, y, ...roomOf(object) };
		}),
		...scene.ships.map(({ id, ship, x, y }) => {
			const { length } = SHIPS[ship].stats;
			return { id, x, y, width: length, height: length };
		}),
		...Object.entries(scene.rocks).map(([id, { x, y, radius }]) => {
			return { id, x, y, width: radius * 2, height: radius * 2 };
		})
	];
}

/** What it takes to see all of these, with some room around them. */
function viewOf(boxes: Box[]): SandboxView | null {
	if (!boxes.length) return null;
	const left = Math.min(...boxes.map(({ x, width }) => x - width / 2));
	const right = Math.max(...boxes.map(({ x, width }) => x + width / 2));
	const top = Math.min(...boxes.map(({ y, height }) => y - height / 2));
	const bottom = Math.max(...boxes.map(({ y, height }) => y + height / 2));
	return {
		x: Math.round((left + right) / 2),
		y: Math.round((top + bottom) / 2),
		width: Math.round(right - left + GAP),
		height: Math.round(bottom - top + GAP)
	};
}

interface GridPlace {
	/** Its middle across, and either its middle down or its top edge. */
	x: number;
	y?: number;
	top?: number;
	columns?: number;
	gap: number;
}

/** Where things of these sizes go in a grid, whose rows and columns fit the largest in each. */
function gridOf(
	sizes: { width: number; height: number }[],
	{ x, y, top = 0, columns, gap }: GridPlace
): { x: number; y: number }[] {
	const across = Math.min(sizes.length, columns ?? Math.ceil(Math.sqrt(sizes.length * GRID_SHAPE)));
	const wide: number[] = Array(across).fill(0);
	const tall: number[] = Array(Math.ceil(sizes.length / across)).fill(0);
	const cells = sizes.map((size, i) => ({
		...size,
		column: i % across,
		row: Math.floor(i / across)
	}));
	for (const { width, height, column, row } of cells) {
		wide[column] = Math.max(wide[column], width + gap);
		tall[row] = Math.max(tall[row], height + gap);
	}
	const sum = (list: number[]) => list.reduce((total, one) => total + one, 0);
	const left = x - sum(wide) / 2;
	const start = y === undefined ? top : y - sum(tall) / 2;
	return cells.map(({ column, row }) => ({
		x: Math.round(left + sum(wide.slice(0, column)) + wide[column] / 2),
		y: Math.round(start + sum(tall.slice(0, row)) + tall[row] / 2)
	}));
}

const KINDS = { planet: 0, station: 0, phenomenon: 0, ship: 0, rock: 0 };

function choiceOf(kind: string, type: unknown): NewObject {
	if (kind === 'planet') return { kind, style: oneOf(kind, type, PLANET_STYLES) as PlanetStyle };
	if (kind === 'station')
		return { kind, stationClass: oneOf(kind, type, STATIONS) as StationClassId };
	return { kind: 'phenomenon', phenomenon: oneOf(kind, type, PHENOMENA) as PhenomenonId };
}

/** Puts one thing in the scene, and returns its ID. */
function addOne(scene: SandboxScene, { kind: given, random, ...thing }: Values): string {
	const kind = oneOf('kind', given, KINDS);
	const id = `sandbox-${++scene.count}`;
	if (random !== undefined && kind !== 'planet') refuse('Only planets can be "random"');
	if (kind === 'ship') {
		if (thing.type === undefined) refuse('A ship needs a "type"');
		const ship: SandboxShip = {
			id,
			name: '',
			ship: 'shuttle',
			faction: null,
			stance: 'idle',
			x: 0,
			y: 0,
			angle: 0
		};
		scene.ships.push(changedShip(ship, thing));
		return id;
	}
	if (kind === 'rock') {
		scene.rocks[id] = newRock(scene.count, thing);
		return id;
	}
	const { type, ...change } = thing;
	const choice = choiceOf(kind, type);
	const name = objectLine(false, true).slots.find((slot) => slot.id === type)!.name;
	let entry: object = newObjectEntry(choice, name, 0, 0);
	if (random !== undefined) {
		const planet = placeAdded(id, entry);
		const seed = numberOf('random', random, 0, 2 ** 31);
		if (planet?.kind === 'planet')
			entry = { ...entry, look: randomLook(planetLook(planet), seededRandom(seed)) };
	}
	scene.objects[id] = changedEntry(scene, id, entry, change);
	return id;
}

function act(scene: SandboxScene, action: SandboxAction): void {
	scene.actions = [...scene.actions, { id: ++scene.count, action }].slice(-ACTIONS_KEPT);
}

function lookAt(scene: SandboxScene, view: SandboxView | null): void {
	scene.view = view;
	act(scene, { do: 'view', view });
}

/** Puts things in the scene and shows them. Those without an `x` and `y` line up in a grid. */
function add(scene: SandboxScene, command: Values): void {
	onlyKeys(command, ['do', 'things', 'at', 'columns', 'gap', 'view']);
	const { things, at, columns, gap = GAP, view = true } = command;
	if (!Array.isArray(things) || !things.length || !things.every(isObject))
		return refuse('"things" has to be a list of objects');
	const all = things.flatMap(({ count = 1, ...thing }: Values) =>
		Array.from({ length: Math.floor(numberOf('count', count, 1, MOST_THINGS)) }, (_, i) =>
			typeof thing.random === 'number' ? { ...thing, random: thing.random + i } : thing
		)
	);
	const before = boxesOf(scene);
	if (all.length + before.length > MOST_THINGS)
		refuse(`The Sandbox holds ${MOST_THINGS} things at most`);
	const there = viewOf(before);
	const ids = all.map((thing) => addOne(scene, thing));
	const loose = ids.filter((_, i) => !('x' in all[i]) && !('y' in all[i]));
	if (loose.length) {
		const boxes = new Map(boxesOf(scene).map((box) => [box.id, box]));
		const [x, y] = Array.isArray(at)
			? [placeOf('at', at[0]), placeOf('at', at[1])]
			: [0, there ? undefined : 0];
		const spots = gridOf(
			loose.map((id) => boxes.get(id)!),
			{
				x,
				y,
				top: there ? there.y + there.height / 2 : 0,
				columns:
					columns === undefined ? undefined : Math.floor(numberOf('columns', columns, 1, 200)),
				gap: numberOf('gap', gap, 0, 2000)
			}
		);
		loose.forEach((id, i) => {
			if (Math.max(Math.abs(spots[i].x), Math.abs(spots[i].y)) > SYSTEM_RADIUS)
				refuse('There isn’t room for that. Clear the Sandbox first, or use a smaller "gap"');
			const thing =
				scene.objects[id] ?? scene.rocks[id] ?? scene.ships.find((ship) => ship.id === id);
			Object.assign(thing!, spots[i]);
		});
	}
	const shown = viewOf(boxesOf(scene).filter(({ id }) => ids.includes(id)))!;
	if (!there && loose.length === ids.length) {
		const below = Math.min(SYSTEM_RADIUS - 100, shown.y + shown.height / 2 + PLAYER_BELOW);
		act(scene, { do: 'player', x: shown.x, y: below, angle: 0 });
	}
	if (view) lookAt(scene, shown);
}

/** The IDs in a command, each of which has to be in the scene. */
function idsIn(scene: SandboxScene, ids: unknown): string[] {
	const known = [
		...Object.keys(scene.objects),
		...scene.ships.map(({ id }) => id),
		...Object.keys(scene.rocks),
		...scene.players.map(({ id }) => id)
	];
	if (!Array.isArray(ids) || !ids.length) return refuse('"ids" has to be a list of IDs');
	const missing = ids.find((id) => !known.includes(id));
	if (missing !== undefined) refuse(`There is no "${missing}". There are: ${known.join(', ')}`);
	return ids;
}

function change(scene: SandboxScene, command: Values): void {
	const [id] = idsIn(scene, [command.id]);
	const changes = { ...command };
	delete changes.do;
	delete changes.id;
	const player = scene.players.findIndex((one) => one.id === id);
	if (player >= 0) {
		scene.players[player] = changedPlayer(scene.players[player], changes);
		return;
	}
	const index = scene.ships.findIndex((ship) => ship.id === id);
	if (index >= 0) scene.ships[index] = changedShip(scene.ships[index], changes);
	else if (id in scene.objects)
		scene.objects[id] = changedEntry(scene, id, scene.objects[id], changes);
	else {
		const { x, y, radius, spin, axis, color, phase, material, mixed } = scene.rocks[id];
		const type = Object.entries(ASTEROID_MATERIALS).find(
			([, one]) => String(one) === String(color)
		);
		scene.rocks[id] = newRock(phase, {
			type: material ?? type?.[0],
			mixed,
			x,
			y,
			radius,
			spin,
			axis,
			...changes
		});
	}
}

function remove(scene: SandboxScene, given: unknown): void {
	const ids = idsIn(scene, given);
	scene.ships = scene.ships.filter(({ id }) => !ids.includes(id));
	scene.players = scene.players.filter(({ id }) => !ids.includes(id));
	for (const id of ids) {
		delete scene.objects[id];
		delete scene.rocks[id];
	}
	for (const { orbit } of Object.values(scene.objects) as { orbit?: { parent: string | null } }[])
		if (orbit?.parent && ids.includes(orbit.parent)) orbit.parent = null;
}

/** Empties the scene and puts its light and sky back. Its numbers go on from where they were. */
function clear(scene: SandboxScene): void {
	const { count, actions, status, pilot, saved, flags } = scene;
	Object.assign(scene, emptySandbox(), { count, actions, status, pilot, saved, flags });
	act(scene, { do: 'reset' });
	lookAt(scene, null);
}

const WRECK: Values = {
	kind: 'station',
	type: 'ring',
	name: 'Wrecked station',
	look: { damage: 0.75, wear: 0.8, litWindows: 0.5, seed: 4 }
};

/** Shows one of each kind of planet, station or phenomenon, in place of whatever was there. */
function test(scene: SandboxScene, what: SandboxTest): void {
	clear(scene);
	const { slots } = objectLine(false, true);
	const things = slots.flatMap(({ id, group, shown }) =>
		group !== what || !('kind' in shown)
			? []
			: [
					{
						kind: shown.kind,
						type: id,
						radius: shown.kind === 'planet' ? TEST_PLANET : Math.max(10, shown.radius),
						...(shown.kind === 'phenomenon' && { look: { settings: shown.settings } })
					}
				]
	);
	add(scene, { things: what === 'stations' ? [...things, WRECK] : things });
}

/** Takes the gas, sky and light of a system that's on no list: the one named, or any in the sector. */
function gasFromAfar(scene: SandboxScene, { sector, place }: Values): void {
	const all = [...DISSONANT_PLACES.values()].filter(({ id }) => id !== LIVABLE);
	const fitting = all.filter((one) =>
		place === undefined ? one.sector === sector : one.id === place
	);
	const from = dissonantSystem(fitting[Math.floor(Math.random() * fitting.length)]?.id);
	if (!from) return refuse('There’s no gas like that');
	scene.clouds = cloudsOf(from);
	scene.sky = structuredClone(from.sky);
	scene.light = structuredClone(from.light);
}

/** Changes what's around everything: its light, sky and scattered rocks, and who turns up. */
function setting(scene: SandboxScene, command: Values): void {
	onlyKeys(command, [
		'do',
		'light',
		'gravity',
		'sky',
		'asteroids',
		'clouds',
		'sector',
		'settled',
		'hidePlayer',
		'traffic',
		'raid',
		'law',
		'rules',
		'faction',
		'events'
	]);
	const { light, gravity, sky, asteroids, hidePlayer, traffic } = command;
	const { raid, law, rules, faction, events, clouds, sector, settled } = command;
	if (light !== undefined)
		scene.light =
			readSystemLight(merged(scene.light, light)) ??
			refuse('That light isn’t allowed. It has "global", "color", "strength" and "angle"');
	if (gravity !== undefined) scene.gravity = numberOf('gravity', gravity, GRAVITY.min, GRAVITY.max);
	if (sky !== undefined) scene.sky = readSky(merged(scene.sky, sky, emptySandbox().sky));
	if (clouds === null) scene.clouds = null;
	else if (isObject(clouds) && (clouds.sector !== undefined || clouds.place !== undefined))
		gasFromAfar(scene, clouds);
	else if (isObject(clouds)) {
		const { nebula = 'pelican', weather = null, seed = 1, depth = 0.5, amount } = clouds;
		if (!isNebula(nebula)) return refuse('"nebula" has to be one on the map');
		if (weather !== null && !isNebulaWeather(weather))
			return refuse('"weather" is "storm", "murk", "gale" or null');
		scene.clouds = cloudsLike(nebula, weather, {
			seed: numberOf('seed', seed, 0, 2 ** 31),
			depth: numberOf('depth', depth, 0, 1),
			...(amount === undefined ? {} : { amount: numberOf('amount', amount, 0, 1) })
		});
	}
	if (sector !== undefined) {
		scene.sector = sector && (oneOf('sector', sector, SECTORS) as SectorId);
		scene.settled = false;
	}
	if (settled !== undefined) {
		if (settled && scene.sector !== 'null')
			return refuse('Only the "null" sector has settled systems');
		scene.settled = settled === true;
	}
	if (asteroids === null) scene.asteroids = null;
	else if (isObject(asteroids)) {
		const { seed = 5, setup, layers } = asteroids;
		const ready =
			setup === undefined
				? null
				: rocksFrom(oneOf('asteroid setup', setup, ASTEROID_SETUPS) as AsteroidSetupId, 'many');
		const { materials = ready?.materials ?? { stone: 1 }, counts = ready?.counts } = asteroids;
		if (!isObject(materials)) return refuse('"materials" has to be an object');
		for (const [material, share] of Object.entries(materials))
			numberOf(oneOf('rock', material, ASTEROID_MATERIALS), share, 0, 100);
		scene.asteroids = {
			seed: numberOf('seed', seed, 0, 2 ** 31),
			counts:
				readAsteroidCounts(counts) ??
				refuse('"counts" needs numbers of "huge", "large", "medium" and "small"'),
			layers:
				readAsteroidLayers({ back: 1, level: 1, front: 1, ...ready?.layers, ...(layers ?? {}) }) ??
				refuse('"layers" are "back", "level" and "front", each 0 to 3'),
			materials
		};
	}
	if (isObject(traffic))
		scene.traffic =
			readTraffic(merged(scene.traffic ?? SANDBOX_TRAFFIC, traffic)) ??
			refuse(`That traffic isn’t allowed. The usual is ${JSON.stringify(SANDBOX_TRAFFIC)}`);
	else if (traffic !== undefined) scene.traffic = traffic ? SANDBOX_TRAFFIC : null;
	if (raid !== undefined) scene.raid = raid === true;
	if (law !== undefined) scene.law = law === true;
	if (rules !== undefined) {
		if (!isObject(rules)) return refuse('"rules" has to be an object');
		const loosened = Object.entries(rules).map(([id, on]) => [
			oneOf('rule', id, SANDBOX_RULES),
			on === true
		]);
		scene.rules = { ...scene.rules, ...Object.fromEntries(loosened) };
	}
	if (faction !== undefined)
		scene.faction = faction && (oneOf('faction', faction, FACTIONS) as FactionId);
	if (events !== undefined) {
		if (!Array.isArray(events)) return refuse('"events" has to be a list');
		scene.events = [
			...new Set(events.map((id) => oneOf('event', id, EVENT_KINDS) as SystemEventId))
		];
	}
	if (hidePlayer !== undefined) scene.hidePlayer = hidePlayer === true;
}

function readSky(value: unknown): SandboxScene['sky'] {
	const sky = value as SandboxScene['sky'];
	numberOf('seed', sky.seed, 0, 2 ** 31);
	numberOf('fog', sky.fog, 0, 1);
	numberOf('starDensity', sky.starDensity, 0, 10);
	const { nebula } = sky;
	if (!nebula) return sky;
	for (const key of ['brightness', 'zoom', 'softness'] as const) numberOf(key, nebula[key], 0, 10);
	if (![nebula.cloud, nebula.accent, nebula.core].every(isColor))
		refuse('Colors have to be three numbers from 0 to 1');
	return sky;
}

/** Fits the view around some things, all of them or a place, or sends it back to the player's ship. */
function view(scene: SandboxScene, command: Values): void {
	onlyKeys(command, ['do', 'ids', 'x', 'y', 'width', 'height']);
	const { ids, x, y, width = 1500, height } = command;
	if (ids !== undefined) {
		const shown = ids === 'all' ? null : idsIn(scene, ids);
		return lookAt(scene, viewOf(boxesOf(scene).filter(({ id }) => !shown || shown.includes(id))));
	}
	if (x === undefined && y === undefined) return lookAt(scene, null);
	const across = numberOf('width', width, 20, 40000);
	lookAt(scene, {
		x: placeOf('x', x ?? 0),
		y: placeOf('y', y ?? 0),
		width: across,
		height: numberOf('height', height ?? across * 0.6, 10, 40000)
	});
}

function fitFor(ship: unknown, asked: Values): ShipFit | null {
	const { mounts, outfits, editions } = asked;
	if ([mounts, outfits, editions].every((one) => one === undefined)) return null;
	const id = oneOf('ship', ship, SHIPS) as ShipClassId;
	for (const outfit of [mounts, outfits].flat())
		if (outfit !== undefined && outfit !== null) oneOf('outfit', outfit, OUTFITS);
	const usual = stockFit(id);
	const fit = {
		...usual,
		...(mounts !== undefined && { mounts }),
		...(outfits !== undefined && { outfits })
	};
	const places = hardpointsOf(id).map(({ mount }) => mount);
	return (
		readFit(id, { ...fit, ...(editions !== undefined && { editions }) }) ??
		refuse(
			`That doesn’t fit a ${id}, which has ${spaceOf(id, usual)} t of space. "mounts" goes by place: ${places.join(', ')}`
		)
	);
}

const CONDITION_SHARES = ['shield', 'hull', 'fuel', 'heat'] as const;
const LONGEST_EFFECT = 600;

function condition(scene: SandboxScene, command: Values): void {
	onlyKeys(command, ['do', 'repair', ...CONDITION_SHARES, 'parts', 'ailments', 'fire']);
	const { parts, ailments, fire } = command;
	const next: SandboxCondition = command.repair === true ? { repair: true } : {};
	for (const key of CONDITION_SHARES)
		if (command[key] !== undefined) next[key] = numberOf(key, command[key], 0, 1);
	const known = Object.fromEntries(SHIP_PARTS.map((part) => [part, true]));
	const numbers = (what: string, value: unknown, among: object, most: number) => {
		if (!isObject(value)) return refuse(`"${what}" has to be an object`);
		return Object.fromEntries(
			Object.entries(value).map(([id, level]) => [
				oneOf(what, id, among),
				numberOf(id, level, 0, most)
			])
		);
	};
	if (parts !== undefined) next.parts = numbers('parts', parts, known, 1);
	if (ailments !== undefined)
		next.ailments = numbers('ailments', ailments, AILMENTS, LONGEST_EFFECT);
	if (fire !== undefined) next.fire = numberOf('fire', fire, 0, LONGEST_EFFECT);
	act(scene, { do: 'condition', condition: next });
}

function player(scene: SandboxScene, command: Values): void {
	onlyKeys(command, ['do', 'ship', 'test', 'mounts', 'outfits', 'editions', 'x', 'y', 'angle']);
	const { ship: given, test: tested, mounts, outfits, editions, x, y, angle } = command;
	const known = TEST_SHIPS.find(({ id }) => id === tested);
	if (tested !== undefined && !known)
		refuse(`No test ship "${tested}". There are: ${TEST_SHIPS.map(({ id }) => id).join(', ')}`);
	const ship = known?.shipClass ?? given;
	const fit = known
		? (testShipFit(known) ?? refuse(`${known.name} doesn’t fit its ship`))
		: fitFor(ship, { mounts, outfits, editions });
	act(scene, {
		do: 'player',
		...(fit && { fit }),
		...(ship !== undefined && { ship: oneOf('ship', ship, SHIPS) as ShipClassId }),
		...(x !== undefined && { x: placeOf('x', x) }),
		...(y !== undefined && { y: placeOf('y', y) }),
		...(angle !== undefined && { angle: numberOf('angle', angle, -360, 360) })
	});
}

function spawning(scene: SandboxScene, command: Values): void {
	const read = readSpawnCommands([command]);
	if (typeof read === 'string') return refuse(read);
	act(scene, read[0]);
}

/** Between the edges of a mission's places, which is about a screen, and how close the player starts. */
const MISSION_GAP = 1400;
const SEARCH_GAP = 500;
const MISSION_START = 160;
/** How far along players can start with the mission. */
const TAKEN = {
	start: true,
	there: true,
	'clipper-returned': true,
	'clipper-kept': true,
	'clipper-reported': true
};
const MISSION_FIELDS = [
	'taken',
	'do',
	'what',
	'offer',
	'from',
	'to',
	'sizeClass',
	'hunter',
	'days',
	'distance',
	'keep'
];
/** What a mission from scratch can have, besides its places. */
const OFFER_FIELDS = [
	'kind',
	'source',
	'title',
	'description',
	'done',
	'failed',
	'arrived',
	'afterShips',
	'giver',
	'cargo',
	'hunter',
	'pay',
	'favor',
	'license',
	'letter',
	'lends',
	'escorts',
	'events',
	'sizeClass',
	'career',
	'days',
	'canAbort'
] as const;
const PLACE_FIELDS = ['from', 'to', 'back', 'scan', 'ships', 'ship'];

type SetUp = FoundMission & { giver?: string };

/** A mission from scratch. Its places are IDs, of something in the scene or in the real game. */
function designed(scene: SandboxScene, given: Values): SetUp {
	onlyKeys(given, [...OFFER_FIELDS, ...PLACE_FIELDS]);
	const { from, to, back, scan, ships, ship, ...rest } = given;
	const place = (value: unknown) =>
		typeof value === 'string' ? { system: SANDBOX_SYSTEM, port: value } : null;
	const draft: Values = {
		id: `design-${scene.count}`,
		kind: 'delivery',
		title: 'A mission',
		description: 'Nothing is written for this one yet.',
		done: 'Nothing is written for the end of it yet.',
		pay: 0,
		jumps: 0,
		...(ship !== undefined && { source: 'ship' }),
		...rest,
		from: place(from) ?? { system: SANDBOX_SYSTEM, port: '' },
		to: place(to),
		back: place(back),
		scan: scan === undefined ? null : { system: SANDBOX_SYSTEM, object: scan },
		ships: isObject(ships) ? { ...ships, system: SANDBOX_SYSTEM } : null
	};
	const [read] = readMissionParts(draft);
	if (!read) return refuse('"title", "description" and "done" have to be text, and "pay" a number');
	for (const key of [...OFFER_FIELDS, 'scan', 'ships'] as const) {
		const asked = draft[key];
		if (asked === undefined || asked === null) continue;
		const kept = read[key];
		if (typeof asked === 'object' ? !kept : kept !== asked)
			refuse(`Not allowed in "offer": ${key}. Squads: ${Object.keys(MISSION_SQUADS).join(', ')}`);
	}
	const [offered] = ship === undefined ? [] : idsIn(scene, [ship]);
	return { offer: offerOf(offerIn(read)), ...(offered && { giver: offered }) };
}

/** A mission as it was before anyone took it. */
function offerIn(mission: Mission): MissionOffer {
	const offer: Partial<Mission> = { ...mission };
	for (const key of [
		'deadline',
		'loaded',
		'rescued',
		'visited',
		'shipsDone',
		'scanDone',
		'searched',
		'patrolDone',
		'found',
		'seen',
		'complaints',
		'homeBy',
		'hunterDone',
		'secondsLeft',
		'disturbed'
	] as const)
		delete offer[key];
	return offer as MissionOffer;
}

function askedMission(scene: SandboxScene, { what, offer, from, to, sizeClass }: Values): SetUp {
	if (isObject(offer)) return designed(scene, offer);
	const id = oneOf('mission', what, { ...RANDOM_MISSIONS, ...SET_MISSIONS });
	const classes = Object.fromEntries(SIZE_CLASSES.map(({ id }) => [id, 0]));
	const wish = {
		...(from !== undefined && { from: String(from) }),
		...(to !== undefined && { to: String(to) }),
		...(sizeClass !== undefined && {
			sizeClass: oneOf('class', sizeClass, classes) as SizeClassId
		})
	};
	return (
		(id in RANDOM_MISSIONS ? findMission(id as RandomMission, wish) : setMission(id, wish.from)) ??
		refuse('No mission like that came up. Try other places, or leave them out')
	);
}

/**
 * Sets a mission up to be flown. Copies of the places it goes stand in a row, a screen apart, with
 * the player beside the first. Work that a ship has comes from one waiting there.
 */
function mission(scene: SandboxScene, command: Values): void {
	onlyKeys(command, MISSION_FIELDS);
	const { hunter, days, distance, keep, taken } = command;
	const asked = distance === undefined ? null : numberOf('distance', distance, 100, SYSTEM_RADIUS);
	if (keep !== true) clear(scene);
	scene.count++;
	const { offer, ship, derelict = false, ...found } = askedMission(scene, command);
	const gap = asked ?? (offer.search ? SEARCH_GAP : MISSION_GAP);

	const there = viewOf(boxesOf(scene));
	let right = there && there.x + there.width / 2 - GAP / 2;
	const next = (width: number) => {
		const x = right === null ? 0 : Math.round(right + gap + width / 2);
		right = x + width / 2;
		if (right > SYSTEM_RADIUS) refuse('There isn’t room for that. Use a smaller "distance"');
		return x;
	};
	const giver =
		found.giver ??
		(ship
			? addOne(scene, {
					kind: 'ship',
					type: ship,
					name: TRADER_NAMES[scene.count % TRADER_NAMES.length],
					x: next(SHIPS[ship].stats.length),
					y: 0,
					derelict
				})
			: null);
	const sights = offer.tour?.stops ?? [];
	const places = [
		offer.from.port,
		offer.to?.port,
		offer.back?.port,
		offer.scan?.object,
		...(offer.rescue ? [offer.rescue.object, FAR_SIDE.object] : []),
		...(offer.search?.trail.map(({ port }) => port) ?? []),
		...sights.map(({ object }) => object)
	];
	for (const id of new Set(places)) {
		if (!id || id in scene.objects) continue;
		const real = realObject(id);
		if (!real) return refuse(`There is no "${id}", here or in the real game`);
		scene.objects[id] = copyOf(real, next(real.radius * 2), 0);
	}

	const beside = giver ?? offer.from.port;
	const first = boxesOf(scene).find(({ id }) => id === beside);
	// Rings and moonlets don't count, as ships fly over them.
	const half = objectsIn(scene).find(({ id }) => id === beside)?.radius ?? (first?.width ?? 0) / 2;
	const start = {
		x: first ? Math.round(first.x - half - MISSION_START) : 0,
		y: first?.y ?? 0,
		angle: 90
	};
	const here = (place: MissionPlace | null) => place && { ...place, system: SANDBOX_SYSTEM };
	const squad = hunter === true ? 'pair' : hunter ? oneOf('squad', hunter, MISSION_SQUADS) : null;
	const name = OUTLAW_NAMES[scene.count % OUTLAW_NAMES.length];
	scene.mission = {
		run: 0,
		offer: {
			...offer,
			from: { ...offer.from, system: SANDBOX_SYSTEM },
			to: here(offer.to),
			back: here(offer.back),
			scan: offer.scan && { ...offer.scan, system: SANDBOX_SYSTEM },
			...(offer.patrol && { patrol: { ...offer.patrol, system: SANDBOX_SYSTEM } }),
			...(offer.tow && { tow: { ...offer.tow, system: SANDBOX_SYSTEM } }),
			...(offer.rescue && { rescue: { ...offer.rescue, system: SANDBOX_SYSTEM } }),
			...(offer.search && {
				search: {
					...offer.search,
					trail: offer.search.trail.map((stop) => ({ ...stop, system: SANDBOX_SYSTEM }))
				}
			}),
			...(offer.tour && {
				tour: {
					...offer.tour,
					stops: sights.map(({ object }) => ({ system: SANDBOX_SYSTEM, object }))
				}
			}),
			ships: offer.ships && { ...offer.ships, system: SANDBOX_SYSTEM },
			hunter: squad ? { squad, name } : hunter === undefined ? offer.hunter : null,
			days: days === undefined ? offer.days : days === null ? null : numberOf('days', days, 1, 100),
			jumps: 0
		},
		giver,
		start,
		...(taken !== undefined && { taken: oneOf('"taken"', taken, TAKEN) as SandboxMission['taken'] })
	};
	restart(scene);
}

/** The mission from the beginning, with the pilot as they were before it. */
function restart(scene: SandboxScene): void {
	if (!scene.mission) return refuse('There is no mission to start over');
	scene.mission.run = ++scene.count;
	act(scene, { do: 'reset' });
	act(scene, { do: 'player', ...scene.mission.start });
	lookAt(scene, null);
}

const PLAYER_FIELDS = ['name', 'ship', 'doing', 'x', 'y', 'lag', 'drops', 'pings'];
/** What they fly unless told, one after the other. */
const PLAYER_SHIPS: ShipClassId[] = ['shuttle', 'fighter', 'light-freighter', 'corvette', 'scout'];
const PLAYER_NAMES = [
	'Biscuit',
	'Moth',
	'Pickle',
	'Tundra',
	'Waffles',
	'Juniper',
	'Socket',
	'Marbles',
	'Crumpet',
	'Otter',
	'Static',
	'Turnip'
];
/** How far from where they're sent the first of several starts, and how much farther out each next one is. */
const PLAYER_RING = 220;
const PLAYER_SPREAD = 25;
/** Around the circle from one to the next, so they never line up. */
const PLAYER_TURN = 2.4;

function changedPlayer(one: SandboxPlayer, change: Values): SandboxPlayer {
	onlyKeys(change, PLAYER_FIELDS);
	const { name, ship, doing, x, y, lag, drops, pings } = change;
	const next = { ...one };
	if (name !== undefined) next.name = String(name).trim().slice(0, 32) || one.name;
	if (ship !== undefined) next.ship = oneOf('ship', ship, SHIPS) as ShipClassId;
	if (SHIPS[next.ship].flags.stationary) refuse(`Nobody can get anywhere in a ${next.ship}`);
	if (doing !== undefined) next.doing = oneOf('"doing"', doing, SANDBOX_DOINGS) as SandboxDoing;
	if (x !== undefined) next.x = placeOf('x', x);
	if (y !== undefined) next.y = placeOf('y', y);
	if (lag !== undefined) next.lag = numberOf('lag', lag, 0, 5000);
	if (drops !== undefined) next.drops = drops === 0 ? 0 : numberOf('drops', drops, 3, 3600);
	if (pings !== undefined) next.pings = pings === true;
	return next;
}

/** Brings in simulated players, around a place if there are several. */
function join(scene: SandboxScene, command: Values): void {
	onlyKeys(command, ['do', 'count', ...PLAYER_FIELDS]);
	const { count = 1, x = 0, y = 0, name } = command;
	const some = Math.floor(numberOf('count', count, 1, MOST_SIMULATED));
	const left = MOST_SIMULATED - scene.players.length;
	if (some > left) refuse(`The game takes 32 players, so there’s room for ${left} more`);
	const [atX, atY] = [placeOf('x', x), placeOf('y', y)];
	const given: Values = { ...command };
	for (const key of ['do', 'count', 'name', 'x', 'y']) delete given[key];
	for (let i = 0; i < some; i++) {
		const turn = scene.players.length * PLAYER_TURN;
		const reach = some > 1 ? PLAYER_RING + i * PLAYER_SPREAD : 0;
		const number = ++scene.count;
		const usual: SandboxPlayer = {
			id: randomUUID(),
			name: `Sim ${PLAYER_NAMES[number % PLAYER_NAMES.length]} ${number}`,
			ship: PLAYER_SHIPS[scene.players.length % PLAYER_SHIPS.length],
			doing: 'circle',
			x: Math.round(atX + Math.sin(turn) * reach),
			y: Math.round(atY - Math.cos(turn) * reach),
			lag: 0,
			drops: 0,
			pings: false
		};
		const named = name === undefined ? {} : { name: some > 1 ? `${name} ${i + 1}` : name };
		scene.players.push(changedPlayer(usual, { ...given, ...named }));
	}
}

/** Has simulated players leave: some by ID, or everyone. */
function leave(scene: SandboxScene, { ids = 'all' }: Values): void {
	const going = ids === 'all' ? scene.players.map(({ id }) => id) : idsIn(scene, ids);
	scene.players = scene.players.filter(({ id }) => !going.includes(id));
}

const PILOT_FIELDS = Object.keys(usualPilot());

function escortsFrom(scene: SandboxScene, given: unknown): SavedEscort[] {
	if (!Array.isArray(given) || !given.every(isObject) || given.length > ESCORTS.most)
		return refuse(`"escorts" has to be a list of ${ESCORTS.most} at most`);
	return given.reduce<SavedEscort[]>((escorts, one) => {
		onlyKeys(one, ['ship', 'name', 'faction', 'jumps']);
		const { ship, name, faction, jumps } = one;
		const shipClass = oneOf('ship', ship, SHIPS);
		if (faction !== undefined) oneOf('faction', faction, FACTIONS);
		const escort =
			readCapture({ shipClass, name, faction, look: `sandbox-${++scene.count}` }, escorts) ??
			refuse(`A ${shipClass} can’t be an escort`);
		if (jumps !== undefined)
			Object.assign(escort, {
				kind: 'contract',
				jumps: Math.floor(numberOf('jumps', jumps, 1, 100))
			});
		return [...escorts, escort];
	}, []);
}

function cosmeticsFrom(given: unknown): PilotCosmetics {
	if (!isObject(given)) return refuse('"cosmetics" has to be an object');
	onlyKeys(given, ['owned', 'worn']);
	const { owned = [], worn = [] } = given;
	if (!Array.isArray(owned) || !Array.isArray(worn))
		return refuse('"owned" and "worn" have to be lists');
	const read = readCosmetics({ owned, worn });
	const lost = [
		...owned.filter((id) => !read.owned.includes(id)),
		...worn.filter((id) => !read.worn.includes(id))
	];
	if (lost.length) refuse(`Not allowed in "cosmetics": ${JSON.stringify(lost)}`);
	return read;
}

/** Changes who the pilot is, now and whenever a mission starts over. */
function pilot(scene: SandboxScene, command: Values): void {
	onlyKeys(command, ['do', 'reset', ...PILOT_FIELDS]);
	const asked: Values = { ...command };
	const reset = command.reset === true;
	delete asked.do;
	delete asked.reset;
	if (asked.credits !== undefined) numberOf('credits', asked.credits, 0, 1e9);
	if (asked.day !== undefined) numberOf('day', asked.day, 1, 1e5);
	if (asked.standing !== undefined) {
		if (!isObject(asked.standing)) return refuse('"standing" has to be an object');
		for (const [id, level] of Object.entries(asked.standing))
			numberOf(oneOf('faction', id, FACTIONS), level, -STANDING_LIMIT, STANDING_LIMIT);
	}
	if (asked.escorts !== undefined) asked.escorts = escortsFrom(scene, asked.escorts);
	if (asked.cosmetics !== undefined) asked.cosmetics = cosmeticsFrom(asked.cosmetics);
	const read = readPilotSave({ ...NEW_PILOT, ...asked });
	const next: Partial<SandboxPilot> = {};
	for (const key of Object.keys(asked) as (keyof SandboxPilot)[]) {
		const [wanted, got]: [unknown, unknown] = [asked[key], read[key]];
		if (Array.isArray(wanted) !== Array.isArray(got) || isObject(wanted) !== isObject(got))
			refuse(
				`"${key}" has to be ${Array.isArray(got) ? 'a list' : isObject(got) ? 'an object' : 'a number'}`
			);
		if (Array.isArray(wanted)) {
			const lost = wanted.filter(
				(one) => !(got as unknown[]).some((other) => JSON.stringify(other) === JSON.stringify(one))
			);
			if (lost.length) refuse(`Not allowed in "${key}": ${JSON.stringify(lost)}`);
			Object.assign(next, { [key]: key === 'helmets' ? [...new Set(wanted)] : got });
		} else if (isObject(wanted)) {
			const kept = got as Values;
			const lost = Object.keys(wanted).filter((id) => wanted[id] !== 0 && !(id in kept));
			if (lost.length) refuse(`Not allowed in "${key}": ${lost.join(', ')}`);
			const levels = Object.keys(wanted).map((id) => [id, kept[id] ?? 0]);
			Object.assign(next, { [key]: Object.fromEntries(levels) });
		} else Object.assign(next, { [key]: got });
	}
	setPilot(
		scene,
		reset ? { ...usualPilot(), ...changedPilot(usualPilot(), { pilot: next }) } : next,
		reset
	);
}

function setPilot(scene: SandboxScene, next: Partial<SandboxPilot>, reset: boolean): void {
	const change = { pilot: next, ...(reset && { reset }) };
	scene.pilot = { ...scene.pilot, ...changedPilot(scene.pilot, change) };
	act(scene, { do: 'pilot', ...change });
}

const MOST_SAVED = 30;
const NAME_LENGTH = 40;

const nameOf = (value: unknown) =>
	(typeof value === 'string' && value.trim().slice(0, NAME_LENGTH)) || refuse('It needs a "name"');

function savedAs(scene: SandboxScene, given: unknown): string {
	const name = nameOf(given);
	if (Object.hasOwn(scene.saved, name)) return name;
	return refuse(`Nothing is saved as "${name}". There are: ${Object.keys(scene.saved).join(', ')}`);
}

function save(scene: SandboxScene, { name: given }: Values): void {
	const name = nameOf(given);
	if (!Object.hasOwn(scene.saved, name) && Object.keys(scene.saved).length >= MOST_SAVED)
		refuse(`${MOST_SAVED} setups can be saved at most. Forget one first`);
	const kept: Partial<SandboxScene> = structuredClone(scene);
	for (const key of ['count', 'status', 'actions', 'saved', 'flags'] as const) delete kept[key];
	scene.saved = Object.fromEntries([...Object.entries(scene.saved), [name, kept as SavedSandbox]]);
}

function load(scene: SandboxScene, { name }: Values): void {
	const kept = structuredClone(scene.saved[savedAs(scene, name)]);
	clear(scene);
	Object.assign(scene, kept);
	setPilot(scene, { ...usualPilot(), ...kept.pilot }, true);
	act(scene, { do: 'condition', condition: { repair: true } });
	if (scene.mission) restart(scene);
	else lookAt(scene, kept.view);
}

function forget(scene: SandboxScene, { name }: Values): void {
	delete scene.saved[savedAs(scene, name)];
}

/** Has an open game carry out something from `window.playtest`. */
function play(scene: SandboxScene, { command, args = [] }: Values): void {
	if (typeof command !== 'string')
		return refuse('"command" has to be the name of a playtest command');
	if (!Array.isArray(args)) return refuse('"args" has to be a list');
	act(scene, { do: 'play', command, args });
}

const TESTS_BY_ID = Object.fromEntries(SANDBOX_SCENARIOS.map((one) => [one.id, one]));
const WHY_LENGTH = 200;

/** The IDs in `tests`, which all have to be on the Tests tab. */
function testsIn(tests: unknown): string[] {
	if (!Array.isArray(tests)) return refuse('"tests" has to be a list of test IDs');
	return tests.map((id) => oneOf('test', id, TESTS_BY_ID));
}

/** Marks tests in yellow, in place of those marked before. */
function flag(scene: SandboxScene, { tests, why = '' }: Values): void {
	if (typeof why !== 'string') return refuse('"why" has to be text');
	scene.flags = Object.fromEntries(testsIn(tests).map((id) => [id, why.slice(0, WHY_LENGTH)]));
}

function unflag(scene: SandboxScene, { tests }: Values): void {
	if (tests === undefined) scene.flags = {};
	else for (const id of testsIn(tests)) delete scene.flags[id];
}

/** Sets up everything for one of the Tests, with an empty Sandbox and a new pilot to start from. */
function scenario(scene: SandboxScene, { what }: Values): void {
	const { commands } = TESTS_BY_ID[oneOf('test', what, TESTS_BY_ID)];
	const start = [{ do: 'clear' }, { do: 'pilot', reset: true }, { do: 'condition', repair: true }];
	for (const command of [...start, ...commands, { do: 'speed', speed: 1 }])
		COMMANDS[command.do](scene, command);
}

const UNTIL: Record<SandboxUntil, true> = { fight: true, down: true, news: true };

const COMMANDS: Record<string, (scene: SandboxScene, command: Values) => void> = {
	add,
	change,
	remove: (scene, { ids }) => remove(scene, ids),
	clear,
	test: (scene, { what }) => {
		const known = SANDBOX_TESTS.find(({ id }) => id === what);
		if (!known)
			return refuse(`"what" has to be one of ${SANDBOX_TESTS.map(({ id }) => id).join(', ')}`);
		test(scene, known.id);
	},
	setting,
	view,
	player,
	pilot,
	join,
	leave,
	mission,
	restart,
	condition,
	save,
	load,
	forget,
	play,
	scenario,
	flag,
	unflag,
	days: (scene, { count = 1 }) =>
		act(scene, { do: 'days', count: Math.floor(numberOf('count', count, 1, 100)) }),
	speed: (scene, { speed = 1 }) =>
		act(scene, { do: 'speed', speed: numberOf('speed', speed, 0, 20) }),
	run: (scene, { seconds = 60, until, resume }) =>
		act(scene, {
			do: 'run',
			seconds: numberOf('seconds', seconds, 0, 3600),
			...(until !== undefined && { until: oneOf('"until"', until, UNTIL) as SandboxUntil }),
			...(resume === true && { resume })
		}),
	reset: (scene) => act(scene, { do: 'reset' }),
	destroy: (scene, { ids }) => act(scene, { do: 'destroy', ids: idsIn(scene, ids) }),
	anomaly: (scene, { what }) =>
		act(scene, { do: 'anomaly', what: oneOf('"what"', what, ANOMALIES) as AnomalyId }),
	event: (scene, { what }) =>
		act(scene, { do: 'event', what: oneOf('"what"', what, STORY_EVENTS) as StoryEventId }),
	signal: (scene, { what }) =>
		act(scene, { do: 'signal', what: oneOf('"what"', what, SIGNAL_KINDS) as SignalKind }),
	visit: (scene, { pilot }) =>
		act(scene, {
			do: 'visit',
			pilot: oneOf('pilot', pilot, Object.fromEntries(SPECIAL_PILOTS.map(({ id }) => [id, true])))
		}),
	class: (scene, { what }) =>
		act(scene, { do: 'class', what: oneOf('"what"', what, BEHAVIOR_CLASSES) as BehaviorClassId }),
	spawn: spawning,
	kill: spawning
};

/** The scene after some commands, in order. Throws a `SandboxError` if any is wrong, and then none count. */
export function afterCommands(before: SandboxScene, commands: unknown): SandboxScene {
	if (!Array.isArray(commands) || !commands.length || !commands.every(isObject))
		return refuse('"commands" has to be a list of commands');
	const scene = structuredClone(before);
	for (const command of commands) COMMANDS[oneOf('command', command.do, COMMANDS)](scene, command);
	return scene;
}
