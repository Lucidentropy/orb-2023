import { pageNumber } from '$lib/server/inputs';
import { likedPlanets, planetLikeTotals } from '$lib/server/planetLikes';
import type { PlanetSort } from '$lib/types/planetLikes';

const PAGE_SIZE = 24;

export const load = async ({ url }) => {
	const sort: PlanetSort = url.searchParams.get('sort') === 'recent' ? 'recent' : 'likes';
	const totals = await planetLikeTotals();
	const pages = Math.max(1, Math.ceil(totals.planets / PAGE_SIZE));
	const page = Math.min(pageNumber(url.searchParams.get('page')), pages);
	return { liked: await likedPlanets(sort, page, PAGE_SIZE), totals, sort, page, pages };
};
