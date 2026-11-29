// src/lib/gallerySlug.ts
export const ALL_GAMES_SLUG = 'all';

/** URL slug for a game name, e.g. "No Man's Sky" becomes "no-mans-sky". */
export function gameSlug(name: string): string {
	return name
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/['’®™©]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}

export function galleryGameUrl(name: string | null | undefined): string {
	const slug = name ? gameSlug(name) : '';
	return `/gallery/${slug || ALL_GAMES_SLUG}`;
}
