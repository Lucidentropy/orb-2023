import { HEADER_COOKIE, HIDDEN_HEADER } from '$lib/data/orbitalVelocity/viewSize';
import { readShipSettings } from '$lib/data/orbitalVelocity/shipCreator/settings';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ cookies, depends, setHeaders, url }) => {
	depends('orbital-velocity:view');
	setHeaders({ 'cache-control': 'private, no-store' });
	return {
		fillPage: true,
		hideHeader: cookies.get(HEADER_COOKIE) === HIDDEN_HEADER,
		opened: readShipSettings(url.searchParams)
	};
};
