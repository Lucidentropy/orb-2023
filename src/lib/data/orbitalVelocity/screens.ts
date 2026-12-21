/** Title screen panels that have their own address, such as /orbital-velocity/ships. */
export const SCREENS = [
	'options',
	'help',
	'ships',
	'objects',
	'codex',
	'changes',
	'interface'
] as const;

export type Screen = (typeof SCREENS)[number];

export const isScreen = (name: unknown): name is Screen => SCREENS.includes(name as Screen);

export const screenPath = (screen: Screen | null) =>
	screen ? `/orbital-velocity/${screen}` : '/orbital-velocity';
