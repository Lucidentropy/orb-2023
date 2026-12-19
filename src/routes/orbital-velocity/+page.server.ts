import { SMALL_VIEW, VIEW_COOKIE } from '$lib/data/orbitalVelocity/viewSize';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ cookies, depends }) => {
	depends('orbital-velocity:view');
	return { fillPage: cookies.get(VIEW_COOKIE) !== SMALL_VIEW };
};
