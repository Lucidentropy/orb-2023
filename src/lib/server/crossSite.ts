import { dev } from '$app/environment';

const FORM_TYPES = [
	'application/x-www-form-urlencoded',
	'multipart/form-data',
	'text/plain',
	'application/x-sveltekit-formdata'
];
/** Takes forms from other servers. It reads no cookies, so a forged form gets nothing there. */
const OPEN_PATH = '/api/connect/token';

/**
 * True for a form sent from another site, which could be forged. This is SvelteKit's own check,
 * turned off in svelte.config.js because it can't leave out one path.
 */
export function isCrossSiteForm(request: Request, url: URL): boolean {
	if (dev || url.pathname === OPEN_PATH) return false;
	if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) return false;
	const type = request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() ?? '';
	return FORM_TYPES.includes(type) && request.headers.get('origin') !== url.origin;
}
