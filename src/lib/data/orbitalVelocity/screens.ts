/** Title screen panels that have their own address, such as /orbital-velocity/ships. */
export const SCREENS = [
	'options',
	'controls',
	'how-to-play',
	'ships',
	'objects',
	'outfitting',
	'helmets',
	'codex',
	'changes',
	'interface',
	'server-status'
] as const;

/** The dev-only Sandbox's own address, /orbital-velocity/test, which opens straight into it. */
export const SANDBOX_SCREEN = 'test';
export const SANDBOX_PATH = `/orbital-velocity/${SANDBOX_SCREEN}`;

export type Screen = (typeof SCREENS)[number];

export const isScreen = (name: unknown): name is Screen => SCREENS.includes(name as Screen);

export const screenPath = (screen: Screen | null) =>
	screen ? `/orbital-velocity/${screen}` : '/orbital-velocity';
