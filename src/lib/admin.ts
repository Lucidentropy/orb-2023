import { page } from '$app/state';
import { can } from '$lib/types/auth';

/** True for anyone who can open the admin pages, and on the maintainer's machine. Browser only. */
export function isAdmin(): boolean {
	if (typeof location === 'undefined') return false;
	return page.data.localAdmin === true || can(page.data.user?.role, 'admin.view');
}

/** True when the visitor can run admin actions, not just look at the pages. */
export function canManageAdmin(): boolean {
	return can(page.data.user?.role, 'admin.manage');
}

/** True for a signed-in admin viewer: sees admin controls, but they're disabled. */
export function isAdminViewer(): boolean {
	const role = page.data.user?.role;
	return can(role, 'admin.view') && !can(role, 'admin.manage');
}
