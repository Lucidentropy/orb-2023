import { json } from '@sveltejs/kit';
import { CONNECTOR_PATH } from '$lib/server/auth/connector';
import { notFound } from '$lib/server/notFound';

/** Tells Claude who lets it into the connector (RFC 9728). */
export const GET = (event) => {
	const { origin } = event.url;
	if (event.params.path && `/${event.params.path}` !== CONNECTOR_PATH) return notFound(event);
	return json({
		resource: origin + CONNECTOR_PATH,
		authorization_servers: [origin],
		bearer_methods_supported: ['header']
	});
};
