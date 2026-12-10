import { page } from '$app/state';
import { roleAtLeast } from '$lib/types/auth';

/** True for signed-in admins, and on the maintainer's machine. Browser only. */
export function isAdmin(): boolean {
	if (typeof location === 'undefined') return false;
	return page.data.localAdmin === true || roleAtLeast(page.data.user?.role, 'admin');
}
