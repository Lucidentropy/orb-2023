import type {
	ArenaBout,
	ArenaShip,
	PilotRecord,
	ShipClassId,
	StarSystem
} from '$lib/types/orbitalVelocity';
import type { HunterSquad } from './hunters';
import { DEFAULT_LIGHT } from './lighting';
import { strengthOf } from './ships';
import { SYSTEM_RADIUS } from './space';
import { savedClasses } from './systemClasses';

/** Fights against one wave of ships after another, in a ship the arena lends. */
export const ARENA = {
	/** The stations that run it, by ID. */
	ports: ['orb-station'],
	/** Seconds before each wave turns up. */
	pause: 5,
	/** How far off it does, in pixels. */
	distance: 1500,
	/** The share of the hull damage that's repaired between waves. The rest of the ship is as new. */
	mended: 0.5,
	/** Points for each ship, as a multiple of its strength. */
	points: 10,
	/** Clearing a wave at once doubles its points. After this many seconds there's nothing extra. */
	fast: 90,
	/** Credits for each cleared wave, times its number. */
	prize: 500,
	/** How many pilots the high score list has. */
	listed: 10
};

/** The ships to pick from. */
export const ARENA_SHIPS: ArenaShip[] = [
	{ shipClass: 'heavy-fighter', about: 'Small and quick, with guns that fire a fan. It can’t take much.' },
	{ shipClass: 'kestrel', about: 'The fastest of the three, with two turrets and missiles.' },
	{ shipClass: 'corvette', about: 'Slow, but it has the most guns and the thickest hull.' }
];

/** Which ships each wave has, the leader first. */
const WAVES: ShipClassId[][] = [
	['jitney'],
	['handcart'],
	['doorstop', 'jitney'],
	['light-freighter', 'jitney'],
	['sledge', 'jitney'],
	['gunboat', 'doorstop', 'doorstop'],
	['heavy-fighter', 'gunboat'],
	['clipper', 'courier', 'courier'],
	['sledge', 'fighter', 'fighter'],
	['kestrel', 'heavy-fighter', 'heavy-fighter'],
	['transit', 'gunboat', 'gunboat', 'fighter'],
	['corvette', 'heavy-fighter', 'heavy-fighter', 'fighter'],
	['lancet', 'gunboat', 'gunboat', 'picket'],
	['warden', 'kestrel', 'fighter', 'fighter'],
	['destroyer', 'corvette', 'fighter', 'fighter']
];
/** After the last one, this many of them come around again and again. */
const REPEATED = 3;

/** The ships in a wave, counted from 1. They're the same for everyone, so that scores compare. */
export function waveAt(wave: number): ShipClassId[] {
	const past = wave - 1 - WAVES.length;
	return WAVES[past < 0 ? wave - 1 : WAVES.length - REPEATED + (past % REPEATED)];
}

export function waveSquad(wave: number): HunterSquad {
	const [leader, ...wings] = waveAt(wave);
	return {
		id: 'arena',
		leader: { name: 'Contender 1', ship: leader, kit: 'stock' },
		wings: wings.map((ship) => ({ ship, kit: 'stock', count: [1, 1] })),
		callsign: 'Contender'
	};
}

/** The points for clearing a wave in so many seconds. */
export function pointsFor(wave: number, seconds: number): number {
	const base = waveAt(wave).reduce((sum, ship) => sum + strengthOf(ship), 0) * ARENA.points;
	return Math.round(base * (1 + Math.max(0, 1 - Math.max(0, seconds) / ARENA.fast)));
}

export const isArenaShip = (value: unknown): value is ShipClassId =>
	ARENA_SHIPS.some(({ shipClass }) => shipClass === value);

/** A pilot's counts after a bout, which keep the best wave and score. */
export const withBout = (record: PilotRecord, { wave, score }: ArenaBout): PilotRecord =>
	wave
		? {
				...record,
				arenaWave: Math.max(record.arenaWave ?? 0, wave),
				arenaScore: Math.max(record.arenaScore ?? 0, score)
			}
		: record;

/** Where the bouts are. It's on no map, and each pilot is alone in it. */
export const ARENA_SYSTEM: StarSystem = {
	id: 'arena',
	name: 'Arena',
	map: { x: 0, y: 0 },
	links: [],
	radius: SYSTEM_RADIUS,
	objects: [],
	light: { ...DEFAULT_LIGHT, global: true },
	traffic: null,
	classes: savedClasses({}),
	sky: {
		seed: 88,
		nebula: {
			brightness: 0.8,
			zoom: 1.8,
			softness: 0.35,
			cloud: [0.03, 0.01, 0.012],
			accent: [0.02, 0.012, 0.035],
			core: [0.16, 0.05, 0.03]
		},
		fog: 0.4,
		starDensity: 1
	},
	asteroids: null
};
