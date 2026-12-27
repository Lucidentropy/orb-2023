import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import { audit } from '$lib/server/audit';
import {
	CONNECTOR_PERMISSION,
	connectAnswer,
	createConnectCode,
	readConnectRequest
} from '$lib/server/auth/connector';
import { requireUser } from '$lib/server/auth/guards';
import { can } from '$lib/types/auth';

function readRequest(event: Pick<RequestEvent, 'locals' | 'url'>) {
	const request = readConnectRequest(event.url);
	if (!request) error(404, 'Not Found');
	const user = requireUser(event);
	if (!can(user, CONNECTOR_PERMISSION)) error(404, 'Not Found');
	return { request, user };
}

export const load = (event) => {
	event.setHeaders({
		'cache-control': 'no-store',
		'referrer-policy': 'same-origin',
		'x-frame-options': 'DENY',
		'content-security-policy': "frame-ancestors 'none'"
	});
	return { name: readRequest(event).user.displayName };
};

export const actions = {
	allow: async (event) => {
		const { request, user } = readRequest(event);
		const code = await createConnectCode(user, request);
		await audit(event, { action: 'claude_connected' });
		redirect(303, connectAnswer(request, { code }));
	},
	cancel: (event) => {
		redirect(303, connectAnswer(readRequest(event).request, { error: 'access_denied' }));
	}
};
