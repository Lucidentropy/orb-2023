import { sql } from '$lib/server/db';
import type { CacheTable, CacheTreeNode } from '$lib/types/admin';

export const CACHE_TABLES = ['wow_cache', 'json_cache'] as const;

export function isCacheTable(value: string): value is CacheTable {
	return (CACHE_TABLES as readonly string[]).includes(value);
}

const EXPIRED = sql`fetched_at + ttl_ms * interval '1 millisecond' < now()`;

/** Entry count and total size of each cache table. */
export async function cacheTotals(): Promise<{ table: CacheTable; entries: number; bytes: number }[]> {
	return Promise.all(
		CACHE_TABLES.map(async (table) => {
			const [row] = await sql<{ entries: number; bytes: number }[]>`
				SELECT count(*)::int AS entries, coalesce(sum(pg_column_size(data)), 0)::float8 AS bytes FROM ${sql(table)}
			`;
			return { table, ...row };
		})
	);
}

/** Deletes one cache entry by its exact key. Returns how many went. */
export async function clearCacheKey(table: CacheTable, key: string): Promise<number> {
	return (await sql`DELETE FROM ${sql(table)} WHERE key = ${key}`).count;
}

// Keys with several ":" already separate their parts that way ("wow:char:us:altar-of-storms:name"),
// so hyphens inside a part stay put. Keys with one ":" ("steam:info-12345") split on "-" as well.
const PARTS_SQL = sql`
	CASE WHEN array_length(string_to_array(key, ':'), 1) > 2 THEN string_to_array(key, ':')
	ELSE regexp_split_to_array(key, '[:-]') END
`;

/**
 * One folder of the cache tree: the next part of every key under `path`, grouped, in name order.
 * A child holding exactly one key that ends there is a file (it carries `key`); the rest are folders.
 */
export async function cacheTreeLevel(
	table: CacheTable,
	path: string[],
	offset: number,
	limit: number
): Promise<{ children: CacheTreeNode[]; total: number }> {
	const depth = path.length;
	const rows = sql`
		SELECT key, ${PARTS_SQL} AS parts, pg_column_size(data) AS bytes, fetched_at, ttl_ms,
			${EXPIRED} AS expired
		FROM ${sql(table)}
	`;
	const under = sql`(${PARTS_SQL})[1:${depth}] = ${path}::text[]`;
	const [children, [count]] = await Promise.all([
		sql<CacheTreeNode[]>`
			SELECT coalesce(parts[${depth + 1}], '') AS segment, count(*)::int AS entries,
				sum(bytes)::float8 AS bytes, count(*) FILTER (WHERE expired)::int AS expired,
				max(fetched_at) AS "fetchedAt",
				CASE WHEN count(*) = 1 AND bool_and(array_length(parts, 1) = ${depth + 1} OR parts[${depth + 1}] IS NULL)
					THEN min(key) END AS key,
				CASE WHEN count(*) = 1 THEN min(ttl_ms)::float8 END AS "ttlMs"
			FROM (${rows} WHERE ${depth} = 0 OR ${under}) k
			GROUP BY 1
			ORDER BY 1
			LIMIT ${limit} OFFSET ${offset}
		`,
		sql<{ total: number }[]>`
			SELECT count(DISTINCT coalesce(parts[${depth + 1}], ''))::int AS total
			FROM (${rows} WHERE ${depth} = 0 OR ${under}) k
		`
	]);
	return { children, total: count.total };
}

/** Deletes every key under a folder of the cache tree. Returns how many went. */
export async function clearCacheFolder(table: CacheTable, path: string[]): Promise<number> {
	if (!path.length) return (await sql`DELETE FROM ${sql(table)}`).count;
	return (await sql`DELETE FROM ${sql(table)} WHERE (${PARTS_SQL})[1:${path.length}] = ${path}::text[]`).count;
}
