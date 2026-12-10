import { redirect } from '@sveltejs/kit';
import { FORUM_BASE } from '$lib/data/forums/board';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () => redirect(301, FORUM_BASE);
