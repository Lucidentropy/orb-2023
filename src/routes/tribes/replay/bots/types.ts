import type { ArmorName, ItemName } from '$lib/data/tribes/base/armors';
import type { WeaponName } from '$lib/data/tribes/base/weapons';

/** A point in game axes: x, y, height. */
export type Vec3 = [number, number, number];

/** What the bots know about the mission, all in game axes. */
export type BotWorld = {
	/** Ground height under a point, or the floor of a base when `height` stands on one. */
	ground: (x: number, y: number, height?: number) => number;
	/** Moves a body's centre from `from` towards `to`, sliding along base walls. */
	move: (from: Vec3, to: Vec3) => Vec3;
	/** Whether a point is inside the ground or a base. */
	solid: (p: Vec3) => boolean;
	/** Each team's flag. */
	flags: Vec3[];
	/** Each team's outdoor drop points. */
	spawns: Vec3[][];
	/** Hand-placed route nodes and the links between them, for paths through interiors. */
	nav?: { nodes: Vec3[]; links: [number, number][] };
	/** Plasma turrets: which mission placement each is, its team, where it stands and its rotation. */
	turrets: { placement: number; team: number; pos: Vec3; rot: number }[];
};

export type BotDeath = { time: number; end: number; move: string; duration: number };

/**
 * A bot's recent motion in the shape the scene animates replayed players from. Samples are
 * [ms, x, y, height, facing, jet, pitch].
 */
export type BotTrack = {
	name: string;
	model: string;
	samples: number[][];
	facing: number[];
	walked: number[];
	deaths: BotDeath[];
	equipment: [number, string][];
	firing: number[];
	gaps: [number, number][];
	landings: number[];
	aim: { time: number; yaw: number; pitch: number }[];
};

/** The goal a bot is working towards. More kinds (defend, escort, grab) slot in beside these. */
export type BotGoal = { kind: 'attack'; flag: number } | { kind: 'return'; flag: number };

export type Bot = {
	name: string;
	team: number;
	/** Body position (feet) and velocity, game axes, m and m/s. */
	pos: Vec3;
	vel: Vec3;
	facing: number;
	pitch: number;
	onGround: boolean;
	/** Jet thrust this tick, 0 to 1. */
	jet: number;
	/** The armor it spawned in and the weapons it carries. */
	armor: ArmorName;
	loadout: ItemName[];
	health: number;
	energy: number;
	alive: boolean;
	/** When it next appears on a drop point: its first entry, or its respawn after dying. */
	spawnAt: number;
	/** Whether it has entered the match yet; until then it has no body. */
	spawned: boolean;
	goal: BotGoal;
	/** Waypoints left on the way to the goal. */
	route: Vec3[];
	/** When the route was last planned. */
	routedAt: number;
	/** How far the bot got and when, to notice it has stopped making progress. */
	progress: { at: number; distance: number };
	target: Bot | null;
	weapon: WeaponName;
	/** When each weapon may next fire. */
	ready: number;
	/** When the chaingun started spinning, or null. */
	spinning: number | null;
	/** How sharp it is (the game's `iq`, 0 to 100) and how often it pulls the trigger (`triggerPct`). */
	iq: number;
	triggerPct: number;
	/** Steering side when blocked: 1 or -1. */
	dodge: number;
	nextThink: number;
	track: BotTrack;
};
