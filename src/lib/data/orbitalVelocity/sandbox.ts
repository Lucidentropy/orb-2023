import type {
	AsteroidField,
	FactionId,
	SandboxDoing,
	SandboxPilot,
	SandboxScene,
	ShownSandbox,
	StarSystem,
	SystemTraffic
} from '$lib/types/orbitalVelocity';
import { DEFAULT_LIGHT } from './lighting';
import { savedClasses } from './systemClasses';
import { FACTIONS } from './factions';
import { SANDBOX_RULES } from './gameRules';
import { NEW_PILOT } from './pilotSave';
import { SYSTEM_RADIUS } from './space';
import { HOME_SYSTEM } from './systems/home';
import { DEFAULT_TRAFFIC } from './traffic';

export const SANDBOX_SYSTEM = 'sandbox';

/** The game on the hub that the Sandbox connects to, with the real one's rules but nothing saved. */
export const SANDBOX_GAME = 'orbital-velocity-sandbox';

/** In the address of the Sandbox and its API, names a session of its own instead of the shared one. */
export const SESSION_PARAM = 'session';
const SESSION_GAME = 'ov-sandbox-';
const SESSION_NAME = /^[a-z0-9-]{1,20}$/;
export const SESSION_RULE = `"${SESSION_PARAM}" has to be 1 to 20 of a-z, 0-9 and -`;

/** The session an address names, null for the shared Sandbox, or undefined if the name isn't allowed. */
export function sessionIn({ searchParams }: URL): string | null | undefined {
	const name = searchParams.get(SESSION_PARAM);
	return name === null || SESSION_NAME.test(name) ? name : undefined;
}

/** The game on the hub for a session, which has its own server room, or for the shared Sandbox. */
export const sandboxGame = (session: string | null) =>
	session === null ? SANDBOX_GAME : SESSION_GAME + session;

/** The session a game on the hub is for, null for the shared Sandbox, or undefined for other games. */
export function sessionOf(game: string): string | null | undefined {
	if (game === SANDBOX_GAME) return null;
	const name = game.startsWith(SESSION_GAME) ? game.slice(SESSION_GAME.length) : '';
	return SESSION_NAME.test(name) ? name : undefined;
}

/** Where the Sandbox's scene is read and changed. */
export const sandboxApi = (session: string | null) =>
	`/api/orbital-velocity/sandbox${session === null ? '' : `?${SESSION_PARAM}=${session}`}`;

export type SandboxTest = 'planets' | 'stations' | 'phenomena';

export const SANDBOX_TESTS: { id: SandboxTest; label: string; title: string }[] = [
	{ id: 'planets', label: 'Planets', title: 'One of each kind of planet and star' },
	{ id: 'stations', label: 'Stations', title: 'One of each kind of station, and a wrecked one' },
	{ id: 'phenomena', label: 'Phenomena', title: 'One of each kind of phenomenon' }
];

/** Busy, with every kind of ship in it and plenty of fleets and named pilots. */
export const SANDBOX_TRAFFIC: SystemTraffic = {
	...DEFAULT_TRAFFIC,
	most: 12,
	every: [3, 8],
	fleets: 0.3,
	pilots: 0.15,
	groups: {}
};

/** What simulated players can do. */
export const SANDBOX_DOINGS: Record<SandboxDoing, string> = {
	circle: 'Fly in circles',
	follow: 'Follow you',
	wander: 'Wander around',
	dock: 'Dock and take off',
	cards: 'Play cards in your bar',
	duel: 'Play cards with each other',
	bar: 'Hang around your bar',
	jump: 'Jump out and back',
	wait: 'Stay put'
};

/** Everyone but the real player, as the game takes 32 at once. */
export const MOST_SIMULATED = 31;

/** What a new pilot has, with a standing for every faction. */
export const usualPilot = (): SandboxPilot => ({
	credits: NEW_PILOT.credits,
	standing: Object.fromEntries(
		Object.keys(FACTIONS).map((id) => [id, NEW_PILOT.standing[id as FactionId] ?? 0])
	),
	licenses: [],
	day: NEW_PILOT.day,
	cargo: {},
	record: {},
	escorts: [],
	surveys: [],
	dominated: [],
	languages: {},
	spares: [],
	helmets: [],
	deeds: [],
	runs: {},
	bits: [],
	cards: NEW_PILOT.cards,
	crew: NEW_PILOT.crew,
	mail: NEW_PILOT.mail,
	cosmetics: NEW_PILOT.cosmetics,
	grudge: null
});

/** What a change to the pilot leaves them with. Counts and levels that aren't in it stay as they are. */
export function changedPilot(
	before: SandboxPilot,
	{ pilot, reset }: { pilot: Partial<SandboxPilot>; reset?: boolean }
): Partial<SandboxPilot> {
	if (reset) return pilot;
	const after = { ...pilot };
	for (const key of ['standing', 'cargo', 'record', 'runs', 'languages'] as const)
		if (pilot[key]) Object.assign(after, { [key]: { ...before[key], ...pilot[key] } });
	return after;
}

export const shownSandbox = (scene: SandboxScene): ShownSandbox => ({
	...scene,
	saved: Object.keys(scene.saved)
});

export const emptySandbox = (): SandboxScene => ({
	count: 0,
	objects: {},
	ships: [],
	rocks: {},
	asteroids: null,
	light: { ...DEFAULT_LIGHT, global: true },
	gravity: 0,
	sky: structuredClone(HOME_SYSTEM.sky),
	clouds: null,
	sector: null,
	settled: false,
	view: null,
	hidePlayer: false,
	traffic: null,
	raid: false,
	law: false,
	rules: { ...SANDBOX_RULES },
	faction: null,
	events: [],
	mission: null,
	players: [],
	pilot: usualPilot(),
	status: null,
	flags: {},
	saved: {},
	actions: []
});

/** The rocks in the Sandbox: those put in a place, or else those scattered about. */
export function sandboxRocks({
	rocks,
	asteroids
}: Pick<SandboxScene, 'rocks' | 'asteroids'>): AsteroidField | null {
	const placed = Object.values(rocks);
	if (!placed.length) return asteroids;
	return { seed: 5, counts: { huge: 0, large: 1, medium: 1, small: 1 }, materials: {}, placed };
}

/**
 * The Sandbox as a system, still empty. It isn't one of `SYSTEMS`, so the map, saves and other
 * players never come across it. `setApart` lets it be found by its ID.
 */
export function sandboxSystem(): StarSystem {
	const { light, sky } = emptySandbox();
	return {
		id: SANDBOX_SYSTEM,
		name: 'Sandbox',
		map: { x: 0, y: 0 },
		links: [],
		radius: SYSTEM_RADIUS,
		objects: [],
		light,
		traffic: null,
		classes: savedClasses({}),
		sky,
		asteroids: null,
		clouds: null
	};
}
