import { HEADER_COOKIE, HIDDEN_HEADER } from '$lib/data/orbitalVelocity/viewSize';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ cookies, depends }) => {
	depends('orbital-velocity:view');
	return { fillPage: true, hideHeader: cookies.get(HEADER_COOKIE) === HIDDEN_HEADER };
};
