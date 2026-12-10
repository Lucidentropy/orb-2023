import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getTaleboundProgress } from '$lib/server/wow/talebound';

export const GET: RequestHandler = async () => {
	try {
		return json(await getTaleboundProgress());
	} catch (error: unknown) {
		return json(
			{ error: true, message: error instanceof Error ? error.message : 'Unknown error' },
			{ status: 500 }
		);
	}
};
