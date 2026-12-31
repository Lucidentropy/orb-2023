/** Title screen panels that have their own address, such as /orbital-velocity/ship-catalog. */
export const SCREENS = [
	'options',
	'controls',
	'how-to-play',
	'ship-catalog',
	'special-ships',
	'ship-classes',
	'objects',
	'outfitting',
	'helmets',
	'codex',
	'changes',
	'server',
	'issues',
	'users'
] as const;

/** The dev-only Sandbox's own address, /orbital-velocity/test, which opens straight into it. */
export const SANDBOX_SCREEN = 'test';
export const SANDBOX_PATH = `/orbital-velocity/${SANDBOX_SCREEN}`;
export const SHIP_STUDIO_PATH = '/orbital-velocity/ship-studio';
/** Procedural ships, a section of the Ship Studio with a page of its own. */
export const SHIP_CREATOR_PATH = '/orbital-velocity/ship-creator';

export type Screen = (typeof SCREENS)[number];

export const isScreen = (name: unknown): name is Screen => SCREENS.includes(name as Screen);

const HOME = '/orbital-velocity';

export const screenPath = (screen: Screen | null) => (screen ? `${HOME}/${screen}` : HOME);

/** The screen an address names, null on the title screen, or undefined on any other page. */
export function screenAt(pathname: string): Screen | null | undefined {
	if (pathname === HOME) return null;
	const name = pathname.slice(HOME.length + 1);
	return isScreen(name) && pathname === screenPath(name) ? name : undefined;
}
