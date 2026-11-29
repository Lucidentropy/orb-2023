/** True when the site is opened from the maintainer's machine. Browser only. */
export function isAdmin(): boolean {
	return typeof location !== 'undefined' && location.hostname === 'localhost';
}
