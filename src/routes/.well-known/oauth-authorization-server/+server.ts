import { json } from '@sveltejs/kit';

/** Tells Claude where to send people to connect it (RFC 8414). */
export const GET = ({ url: { origin } }) =>
	json({
		issuer: origin,
		authorization_endpoint: `${origin}/connect`,
		token_endpoint: `${origin}/api/connect/token`,
		response_types_supported: ['code'],
		grant_types_supported: ['authorization_code', 'refresh_token'],
		token_endpoint_auth_methods_supported: ['none'],
		code_challenge_methods_supported: ['S256'],
		client_id_metadata_document_supported: true
	});
