import { error } from '@sveltejs/kit';

export const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function pageNumber(value: string | null): number {
	const n = Number(value);
	return Number.isSafeInteger(n) && n >= 1 ? Math.min(n, 1000000) : 1;
}

export async function jsonObject(request: Request): Promise<Record<string, unknown>> {
	if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json')
		error(415, 'Expected JSON');
	const body = await request.json().catch(() => null);
	if (!body || typeof body !== 'object' || Array.isArray(body)) error(400, 'Expected an object');
	return body;
}
