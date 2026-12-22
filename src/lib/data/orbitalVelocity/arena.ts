import type {
	ArenaArrival,
	ArenaCommand,
	ArenaKill,
	ArenaSpawn,
	ArenaStance
} from '$lib/types/orbitalVelocity';
import { FACTIONS } from './factions';
import { isKit, KIT_IDS } from './loadouts';
import { isObject } from './lookTuning';
import { SHIPS } from './ships';

export const ARENA_STANCES: { id: ArenaStance; label: string }[] = [
	{ id: 'attack', label: 'Attack you' },
	{ id: 'idle', label: 'Wait' },
	{ id: 'ally', label: 'Fight for you' }
];

export const ARENA_ARRIVALS: { id: ArenaArrival; label: string; title: string }[] = [
	{ id: 'spawn', label: 'Spawn', title: 'There at once, together in rows' },
	{ id: 'jump', label: 'Jump in', title: 'Out of hyperspace in a moment, as a squadron' },
	{ id: 'random', label: 'Random', title: 'There at once, spread out all around you' }
];

export const ARENA_KILLS: { id: ArenaKill; label: string; title: string }[] = [
	{ id: 'one', label: 'Kill one', title: 'Blows up the closest ship' },
	{ id: 'half', label: 'Kill half', title: 'Blows up half of them, picked at random' },
	{ id: 'all', label: 'Kill all', title: 'Blows up every ship but your own' }
];

/** The most ships one spawn makes, and how far off they can be, in pixels. */
export const ARENA_LIMITS = { count: 100, distance: 5000 };

export const ARENA_DEFAULTS: ArenaSpawn = {
	ship: 'fighter',
	faction: 'pirates',
	count: 1,
	stance: 'attack',
	arrival: 'spawn',
	distance: 800
};

const isBetween = (value: unknown, low: number, high: number): value is number =>
	typeof value === 'number' && value >= low && value <= high;

function readCommand(value: unknown): ArenaCommand | string {
	if (!isObject(value)) return 'Each command has to be an object';
	if (value.do === 'kill') {
		const which = ARENA_KILLS.find(({ id }) => id === (value.which ?? 'all'));
		if (!which) return `"which" has to be one of ${ARENA_KILLS.map(({ id }) => id).join(', ')}`;
		return { do: 'kill', which: which.id };
	}
	if (value.do !== 'spawn') return '"do" has to be "spawn" or "kill"';
	const { ship, faction, count, stance, arrival, distance } = { ...ARENA_DEFAULTS, ...value };
	const { bearing, kit } = value;
	if (!Object.hasOwn(SHIPS, String(ship)))
		return `No ship "${ship}". Ships: ${Object.keys(SHIPS).join(', ')}`;
	if (faction !== null && !Object.hasOwn(FACTIONS, String(faction)))
		return `No faction "${faction}". Factions: ${Object.keys(FACTIONS).join(', ')}, or null`;
	if (!Number.isInteger(count) || !isBetween(count, 1, ARENA_LIMITS.count))
		return `"count" has to be a whole number from 1 to ${ARENA_LIMITS.count}`;
	if (!ARENA_STANCES.some(({ id }) => id === stance))
		return `"stance" has to be one of ${ARENA_STANCES.map(({ id }) => id).join(', ')}`;
	if (!ARENA_ARRIVALS.some(({ id }) => id === arrival))
		return `"arrival" has to be one of ${ARENA_ARRIVALS.map(({ id }) => id).join(', ')}`;
	if (!isBetween(distance, 0, ARENA_LIMITS.distance))
		return `"distance" has to be from 0 to ${ARENA_LIMITS.distance}`;
	if (bearing !== undefined && !isBetween(bearing, -360, 360))
		return '"bearing" has to be in degrees, from -360 to 360';
	if (kit !== undefined && !isKit(kit)) return `No kit "${kit}". Kits: ${KIT_IDS.join(', ')}`;
	return { do: 'spawn', ship, faction, count, stance, arrival, distance, bearing, kit };
}

/** Commands for the Arena, or what's wrong with them. Anything a spawn leaves out is as in the window. */
export function readArenaCommands(value: unknown): ArenaCommand[] | string {
	if (!Array.isArray(value) || !value.length) return '"commands" has to be a list of commands';
	const commands: ArenaCommand[] = [];
	for (const one of value) {
		const command = readCommand(one);
		if (typeof command === 'string') return command;
		commands.push(command);
	}
	return commands;
}
