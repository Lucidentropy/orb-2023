import { json } from '@sveltejs/kit';
import { connectorUser, CONNECTOR_PATH } from '$lib/server/auth/connector';
import { answerConnector } from '$lib/server/games/ovConnector';
import { rateLimiter } from '$lib/server/rateLimit';

const withinLimit = rateLimiter(120, 60_000);
const headers = { 'cache-control': 'no-store' };

/** Orbital Velocity's connector for Claude: MCP over HTTP, one JSON answer to each request. */
export const POST = async ({ request, url }) => {
	const user = await connectorUser(request.headers.get('authorization'));
	if (!user) {
		const about = `${url.origin}/.well-known/oauth-protected-resource${CONNECTOR_PATH}`;
		return json(
			{ error: 'invalid_token' },
			{
				status: 401,
				headers: { ...headers, 'www-authenticate': `Bearer resource_metadata="${about}"` }
			}
		);
	}
	if (!withinLimit(user.id)) return json({ error: 'slow_down' }, { status: 429, headers });
	const answer = await answerConnector(await request.json().catch(() => null));
	return answer ? json(answer, { headers }) : new Response(null, { status: 202, headers });
};
