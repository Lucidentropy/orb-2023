export const themes = [
	{ value: '', label: 'Default' },
	{ value: 'matrix', label: 'Matrix' },
	{ value: 'halflife', label: 'Half-Life' },
	{ value: 'crimson', label: 'Crimson' },
	{ value: 'vapor', label: 'Vapor' },
	{ value: 'wasteland', label: 'Wasteland' },
	{ value: 'gameboy', label: 'Game Boy' },
	{ value: 'frost', label: 'Frost' },
	{ value: 'abyss', label: 'Abyss' },
	{ value: 'arcade', label: 'Arcade' },
	{ value: 'mono', label: 'Monochrome' }
];

/** CSS filters that recolor the blue header and page background art to match each theme. */
export const themeFilters: Record<string, string> = {
	matrix: 'hue-rotate(-95deg) saturate(1.1)',
	halflife: 'hue-rotate(170deg) saturate(1.2)',
	crimson: 'hue-rotate(145deg) saturate(1.2)',
	vapor: 'hue-rotate(80deg)',
	wasteland: 'hue-rotate(195deg) saturate(1.2)',
	gameboy: 'hue-rotate(-125deg) saturate(0.8) sepia(0.2)',
	frost: 'saturate(0.45) brightness(1.15)',
	abyss: 'hue-rotate(-35deg) saturate(1.1)',
	arcade: 'hue-rotate(105deg) saturate(1.2)',
	mono: 'grayscale(1)'
};
