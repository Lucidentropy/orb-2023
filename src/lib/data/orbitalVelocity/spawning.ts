import type {
	BehaviorClassId,
	SpawnArrival,
	SpawnCommand,
	SpawnKill,
	ShipSpawn,
	SpawnStance
} from '$lib/types/orbitalVelocity';
import { BEHAVIOR_CLASSES } from './behaviorClasses';
import { FACTIONS } from './factions';
import { isKit, KIT_IDS } from './loadouts';
import { isObject } from './lookTuning';
import { SHIPS } from './ships';
import { SPECIAL_PILOTS } from './specialPilots';

export const SPAWN_STANCES: { id: SpawnStance; label: string }[] = [
	{ id: 'attack', label: 'Attack you' },
	{ id: 'idle', label: 'Wait' },
	{ id: 'ally', label: 'Fight for you' }
];

export const SPAWN_ARRIVALS: { id: SpawnArrival; label: string; title: string }[] = [
	{ id: 'spawn', label: 'Spawn', title: 'There at once, together in rows' },
	{ id: 'jump', label: 'Jump in', title: 'Out of hyperspace in a moment, as a squadron' },
	{ id: 'random', label: 'Random', title: 'There at once, spread out all around you' }
];

export const SPAWN_KILLS: { id: SpawnKill; label: string; title: string }[] = [
	{ id: 'one', label: 'Kill one', title: 'Blows up the closest ship' },
	{ id: 'half', label: 'Kill half', title: 'Blows up half of them, picked at random' },
	{ id: 'all', label: 'Kill all', title: 'Blows up every ship but your own' }
];

/** The most ships one spawn makes, and how far off they can be, in pixels. */
export const SPAWN_LIMITS = { count: 100, distance: 5000 };

export const SPAWN_DEFAULTS: ShipSpawn = {
	ship: 'fighter',
	faction: 'pirates',
	count: 1,
	stance: 'attack',
	arrival: 'spawn',
	distance: 800
};

/** A named pilot's own ship, jumping in to say hello unless told otherwise. */
export const spawnOfPilot = (id: string, changes: Partial<ShipSpawn> = {}): ShipSpawn | null => {
	const pilot = SPECIAL_PILOTS.find((one) => one.id === id);
	if (!pilot) return null;
	return {
		...SPAWN_DEFAULTS,
		stance: 'idle',
		arrival: 'jump',
		distance: 400,
		...changes,
		pilot: id,
		ship: pilot.ship,
		faction: pilot.faction ?? null,
		count: 1
	};
};

const isBetween = (value: unknown, low: number, high: number): value is number =>
	typeof value === 'number' && value >= low && value <= high;

function readCommand(value: unknown): SpawnCommand | string {
	if (!isObject(value)) return 'Each command has to be an object';
	if (value.do === 'kill') {
		const which = SPAWN_KILLS.find(({ id }) => id === (value.which ?? 'all'));
		if (!which) return `"which" has to be one of ${SPAWN_KILLS.map(({ id }) => id).join(', ')}`;
		return { do: 'kill', which: which.id };
	}
	if (value.do !== 'spawn') return '"do" has to be "spawn" or "kill"';
	const { bearing, kit, pilot, behaviorClass, illicit } = value;
	const named = pilot === undefined ? SPAWN_DEFAULTS : spawnOfPilot(String(pilot), value);
	if (!named)
		return `No pilot "${pilot}". Pilots: ${SPECIAL_PILOTS.map(({ id }) => id).join(', ')}`;
	const { ship, faction, count, stance, arrival, distance } =
		pilot === undefined ? { ...named, ...value } : named;
	if (!Object.hasOwn(SHIPS, String(ship)))
		return `No ship "${ship}". Ships: ${Object.keys(SHIPS).join(', ')}`;
	if (faction !== null && !Object.hasOwn(FACTIONS, String(faction)))
		return `No faction "${faction}". Factions: ${Object.keys(FACTIONS).join(', ')}, or null`;
	if (!Number.isInteger(count) || !isBetween(count, 1, SPAWN_LIMITS.count))
		return `"count" has to be a whole number from 1 to ${SPAWN_LIMITS.count}`;
	if (!SPAWN_STANCES.some(({ id }) => id === stance))
		return `"stance" has to be one of ${SPAWN_STANCES.map(({ id }) => id).join(', ')}`;
	if (!SPAWN_ARRIVALS.some(({ id }) => id === arrival))
		return `"arrival" has to be one of ${SPAWN_ARRIVALS.map(({ id }) => id).join(', ')}`;
	if (!isBetween(distance, 0, SPAWN_LIMITS.distance))
		return `"distance" has to be from 0 to ${SPAWN_LIMITS.distance}`;
	if (bearing !== undefined && !isBetween(bearing, -360, 360))
		return '"bearing" has to be in degrees, from -360 to 360';
	if (kit !== undefined && !isKit(kit)) return `No kit "${kit}". Kits: ${KIT_IDS.join(', ')}`;
	if (behaviorClass !== undefined && !Object.hasOwn(BEHAVIOR_CLASSES, String(behaviorClass)))
		return `No behavior class "${behaviorClass}". Classes: ${Object.keys(BEHAVIOR_CLASSES).join(', ')}`;
	return {
		do: 'spawn',
		ship,
		faction,
		count,
		stance,
		arrival,
		distance,
		bearing,
		kit,
		...(behaviorClass !== undefined && { behaviorClass: behaviorClass as BehaviorClassId }),
		...(illicit === true && { illicit }),
		...(pilot !== undefined && { pilot: String(pilot) })
	};
}

/** Commands for the Sandbox, or what's wrong with them. Anything a spawn leaves out is as in the window. */
export function readSpawnCommands(value: unknown): SpawnCommand[] | string {
	if (!Array.isArray(value) || !value.length) return '"commands" has to be a list of commands';
	const commands: SpawnCommand[] = [];
	for (const one of value) {
		const command = readCommand(one);
		if (typeof command === 'string') return command;
		commands.push(command);
	}
	return commands;
}
