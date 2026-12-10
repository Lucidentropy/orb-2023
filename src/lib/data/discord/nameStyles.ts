import type { DiscordNameStyle } from '$lib/types/discord';

/**
 * Google Fonts families for Discord's name fonts, by font_id. The rest (Néo-Castel, Sinistre, Pricedown and the
 * retired Compagnon and Ribes) aren't on Google Fonts or aren't licensed for the web, so those names keep the site font.
 */
export const NAME_FONTS: Record<number, string> = {
	1: 'Bangers',
	2: 'BioRhyme',
	3: 'Cherry Bomb One',
	4: 'Chicle',
	6: 'MuseoModerno',
	8: 'Pixelify Sans',
	12: 'Zilla Slab',
	13: 'Playpen Sans',
	14: 'Orbitron',
	15: 'New Rocker',
	16: 'Kalam'
};

const SOLID = 1;
const GRADIENT = 2;
const NEON = 3;
const TOON = 4;
const POP = 5;
const GLOW = 6;
const PRISM = 7;
const GUMMY = 8;

// Discord's own colours for an effect when the member hasn't picked any.
const DEFAULT_COLORS: Record<number, number[]> = {
	[GRADIENT]: [0x2aaea6, 0xffc490],
	[GLOW]: [0x2aaea6, 0xffc490],
	[GUMMY]: [0xe9a9d5, 0xa9ddf0, 0xb9a7ee, 0xb9eacb],
	[PRISM]: [0xfe9242, 0x35ec7e, 0xffe047, 0xff4cd2, 0x5865f2],
	[TOON]: [0xf42098],
	[NEON]: [0x691ded],
	[POP]: [0x0fcf86]
};

const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

/** The Google Fonts stylesheet for the name fonts these styles use, or null when none need one. */
export function nameFontsHref(styles: (DiscordNameStyle | null | undefined)[]): string | null {
	const families = [...new Set(styles.map((s) => s && NAME_FONTS[s.font]).filter(Boolean))].sort();
	if (!families.length) return null;
	const query = families.map((f) => `family=${f!.replaceAll(' ', '+')}`).join('&');
	return `https://fonts.googleapis.com/css2?${query}&display=swap`;
}

/** Inline CSS for a name in a Discord name style, plus per-letter colours for the Gummy effect. */
export function nameStyleCss(
	style: DiscordNameStyle,
	name: string
): { css: string; letters: { char: string; color: string | null }[] | null } {
	const colors = (style.colors.length ? style.colors : (DEFAULT_COLORS[style.effect] ?? [])).map(
		hex
	);
	const font = NAME_FONTS[style.font];
	const rules: string[] = font ? [`font-family: '${font}', var(--font-sans)`] : [];
	const [first, second] = colors;
	const fill = (stops: string[]) =>
		stops.length > 1
			? `background-image: linear-gradient(90deg, ${stops.join(', ')}); -webkit-background-clip: text; background-clip: text; color: transparent`
			: stops.length
				? `color: ${stops[0]}`
				: '';
	let letters: { char: string; color: string | null }[] | null = null;

	switch (style.effect) {
		case GRADIENT:
			rules.push(fill(colors));
			break;
		case PRISM:
			rules.push(fill(first ? [...colors, first] : colors));
			break;
		case GLOW:
			rules.push(fill(colors));
			if (first) rules.push(`filter: drop-shadow(0 0 3px ${first})`);
			break;
		case NEON:
			if (first)
				rules.push(
					`color: color-mix(in srgb, ${first} 35%, white)`,
					`text-shadow: 0 0 2px ${first}, 0 0 6px ${first}`
				);
			break;
		case TOON:
			if (first) rules.push(`color: ${first}`);
			rules.push(
				'text-shadow: -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000, 2px 2px 0 #000'
			);
			break;
		case POP:
			if (first)
				rules.push(
					`color: ${first}`,
					`text-shadow: 1.5px 1.5px 0 ${second ?? `color-mix(in srgb, ${first} 45%, black)`}`
				);
			break;
		case GUMMY: {
			rules.push('text-shadow: 1px 1px 0 rgb(0 0 0 / 0.6)');
			let i = 0;
			letters = [...name].map((char) => ({
				char,
				color: char.trim() && colors.length ? colors[i++ % colors.length] : null
			}));
			break;
		}
		case SOLID:
		default:
			if (first) rules.push(`color: ${first}`);
	}
	return { css: rules.filter(Boolean).join('; '), letters };
}
