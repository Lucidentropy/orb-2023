import type { RequestEvent } from '@sveltejs/kit';
import { navItems } from '$lib/data/nav/navItems';
import { isLocalhostRequest, isLocalRequest } from '$lib/server/adminAccess';
import { can } from '$lib/types/auth';
import type { NavItem } from '$lib/types/nav';

/** The nav as this visitor may see it, built here so hidden links never reach the browser. */
export function visibleNav(event: RequestEvent): NavItem[] {
	const admin = isLocalRequest(event) || can(event.locals.user, 'admin.view');
	const local = isLocalhostRequest(event);
	return navItems
		.filter((item) => !item.devOnly || admin)
		.map((item) =>
			item.subItems
				? {
						...item,
						subItems: item.subItems.filter(
							(sub) =>
								(!sub.localOnly || local) &&
								(!sub.permission || local || can(event.locals.user, sub.permission))
						)
					}
				: item
		);
}
