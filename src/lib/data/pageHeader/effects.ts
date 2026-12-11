export const HEADER_EFFECTS = [
	'stars',
	'waves',
	'dust',
	'constellation',
	'aurora',
	'contours',
	'dotgrid',
	'circuit',
	'grid',
	'hexes',
	'orbits',
	'galaxy',
	'planet',
	'radar',
	'equalizer',
	'terrain',
	'tunnel',
	'knot',
	'cubes',
	'squadron',
	'plasma',
	'copper'
] as const;

/** Left out of the random rotation until switched back on from the style guide. */
export const DEFAULT_DISABLED_HEADER_EFFECTS: readonly HeaderEffectName[] = ['equalizer'];

export type HeaderEffectName = (typeof HEADER_EFFECTS)[number];
