import { error, json } from '@sveltejs/kit';
import { cacheTreeLevel, isCacheTable } from '$lib/server/admin/cachePanel';
import { CACHE_SORT_COLUMNS } from '$lib/types/admin';

const PAGE_SIZE = 50;

/** One folder of the admin cache tree: `?table=wow_cache&path=["wow","char"]&offset=0`. */
export const GET = async ({ url }) => {
	const table = url.searchParams.get('table') ?? '';
	if (!isCacheTable(table)) error(400, 'Unknown cache table');
	let path: unknown;
	try {
		path = JSON.parse(url.searchParams.get('path') ?? '[]');
	} catch {
		error(400, 'Bad path');
	}
	if (!Array.isArray(path) || path.length > 20 || !path.every((p) => typeof p === 'string')) error(400, 'Bad path');
	const offset = Math.max(0, Number.parseInt(url.searchParams.get('offset') ?? '0', 10) || 0);
	const column = CACHE_SORT_COLUMNS.find((value) => value === url.searchParams.get('sort')) ?? 'name';
	const direction = url.searchParams.get('direction') === 'desc' ? 'desc' : 'asc';
	const level = await cacheTreeLevel(table, path, offset, PAGE_SIZE, column, direction);
	return json({ ...level, offset, pageSize: PAGE_SIZE }, { headers: { 'cache-control': 'no-store' } });
};
