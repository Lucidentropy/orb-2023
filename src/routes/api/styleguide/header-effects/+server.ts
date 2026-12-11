import { json, error } from '@sveltejs/kit';
import { setDisabledHeaderEffects } from '$lib/server/siteSettings';

export const PUT = async ({ request }) => {
	const body = await request.json().catch(() => null);
	if (!body || !Array.isArray(body.disabled)) error(400, 'Expected { disabled: string[] }');
	return json({ disabled: await setDisabledHeaderEffects(body.disabled) });
};
