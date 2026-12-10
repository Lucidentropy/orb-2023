import { HIDDEN_CATEGORY_IDS } from '$lib/data/forums/board';
import { getIndex } from '$lib/server/forums/archive';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const board = await getIndex();
	const showHidden = url.searchParams.get('show') === 'hidden';
	if (!showHidden) {
		board.categories = board.categories.filter((c) => !HIDDEN_CATEGORY_IDS.includes(c.id));
	}
	return { board, showHidden };
};
