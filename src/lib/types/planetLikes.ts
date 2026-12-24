export interface PlanetLikes {
	seed: number;
	likes: number;
	firstLikedAt: Date;
	lastLikedAt: Date;
}

export const PLANET_SORTS = ['likes', 'recent'] as const;
export type PlanetSort = (typeof PLANET_SORTS)[number];
