import { sql } from '$lib/server/db';
import type { CacheSnapshotRow, CacheSortColumn, CacheSortDirection, CacheTable, CacheTreeNode } from '$lib/types/admin';

export const CACHE_TABLES = ['wow_cache', 'json_cache'] as const;

export function isCacheTable(value: string): value is CacheTable {
	return (CACHE_TABLES as readonly string[]).includes(value);
}

// Older writers stored responses from every service in wow_cache.
function cacheScope(table: CacheTable) {
	return table === 'wow_cache' ? sql`key LIKE 'wow:%'` : sql`true`;
}

/** Entry count and total size of each cache tab. */
export async function cacheTotals(): Promise<{ table: CacheTable; entries: number; bytes: number }[]> {
	return Promise.all(
		CACHE_TABLES.map(async (table) => {
			const [row] = await sql<{ entries: number; bytes: number }[]>`
				SELECT count(*)::int AS entries, coalesce(sum(pg_column_size(data)), 0)::float8 AS bytes FROM ${sql(table)}
				WHERE ${cacheScope(table)}
			`;
			return { table, ...row };
		})
	);
}

/** Deletes one cache entry by its exact key. Returns how many went. */
export async function clearCacheKey(table: CacheTable, key: string): Promise<number> {
	return (await sql`DELETE FROM ${sql(table)} WHERE key = ${key} AND ${cacheScope(table)}`).count;
}

// Ordinary legacy character keys separated fields with dashes. Split from the right
// where there is no character identity available to recover an accented name.
const PARTS_SQL = sql`
	CASE WHEN array_length(string_to_array(key, ':'), 1) > 2 THEN string_to_array(key, ':')
	-- The cache writer flattens a Tribes IPv4:port address into five dash-separated numbers.
	WHEN key ~ '^tribes:server-([0-9]{1,3}-){4}[0-9]{1,5}$' THEN
		ARRAY['tribes', 'server', replace(substring(key FROM '^tribes:server-(.*)-[0-9]+$'), '-', '.') || ':' || substring(key FROM '([0-9]+)$')]
	ELSE coalesce(
		regexp_match(key, '^(wow):(char)-([a-z]+)-([a-z0-9_-]+)-([a-z0-9_]+)-([a-z0-9_]+)$'),
		regexp_split_to_array(key, '[:-]')
	) END
`;

// The old appearance route passed encodeURIComponent(name) to the cache writer,
// which replaced each percent sign with a dash. Match complete UTF-8 scalars so
// decoding a malformed key cannot fail the tree query.
const utf8Tail = '-[89ab][0-9a-f]';
const escapedLetter = [
	`-(?:c[2-9a-f]|d[0-9a-f])${utf8Tail}`,
	`(?:-e0-[ab][0-9a-f]|-e[1-9a-ce-f]${utf8Tail}|-ed-[89][0-9a-f])${utf8Tail}`,
	`(?:-f0-[9ab][0-9a-f]|-f[1-3]${utf8Tail}|-f4-8[0-9a-f])${utf8Tail}${utf8Tail}`
].join('|');
const escapedName = `^([a-z0-9_-]+?)-([a-z0-9_]*(?:${escapedLetter})(?:[a-z0-9_]|${escapedLetter})*)$`;
const escapedTokens = `(${escapedLetter}|[a-z0-9_]+)`;

function cachePaths(table: CacheTable) {
	if (table !== 'wow_cache') return sql`SELECT key, ${PARTS_SQL} AS parts FROM ${sql(table)}`;

	return sql`
		WITH legacy AS (
			SELECT key, fields[1] AS region, fields[2] AS identity, fields[3] AS endpoint,
				lower(coalesce(data #>> '{character,realm,slug}', CASE WHEN fields[3] = 'profile' THEN data #>> '{realm,slug}' END)) AS realm,
				lower(coalesce(data #>> '{character,name}', CASE WHEN fields[3] = 'profile' THEN data ->> 'name' END)) AS name
			FROM wow_cache
			CROSS JOIN LATERAL regexp_match(key, '^wow:char-([a-z]+)-([a-z0-9_-]+)-([a-z0-9_]+)$') AS match(fields)
			WHERE key LIKE 'wow:char-%' AND fields IS NOT NULL
		), recovered AS (
			SELECT key, region, identity, endpoint,
				CASE WHEN identity = realm || '-' || regexp_replace(name, '[^a-z0-9_-]', '-', 'g')
					THEN ARRAY[realm, name]
					WHEN encoded IS NOT NULL THEN ARRAY[encoded[1], lower((
						SELECT convert_from(decode(string_agg(
							CASE WHEN token[1] LIKE '-%' THEN replace(token[1], '-', '')
								ELSE encode(convert_to(token[1], 'UTF8'), 'hex') END, '' ORDER BY position
						), 'hex'), 'UTF8')
						FROM regexp_matches(encoded[2], ${escapedTokens}, 'g') WITH ORDINALITY AS pieces(token, position)
					))]
				END AS character
			FROM legacy
			CROSS JOIN LATERAL (
				SELECT CASE WHEN endpoint = 'appearance' THEN regexp_match(identity, ${escapedName}) END AS encoded
			) AS appearance
		), characters AS (
			SELECT region, character[1] AS realm, character[2] AS name FROM recovered WHERE character IS NOT NULL
			UNION
			SELECT split_part(key, ':', 3), split_part(key, ':', 4), split_part(key, ':', 5)
			FROM wow_cache WHERE key LIKE 'wow:char:%' AND split_part(key, ':', 5) <> ''
		), aliases AS (
			SELECT region, realm || '-' || regexp_replace(name, '[^a-z0-9_-]', '-', 'g') AS identity,
				CASE WHEN count(*) = 1 THEN ARRAY[min(realm), min(name)] END AS character
			FROM characters
			GROUP BY 1, 2
		)
		SELECT stored.key, CASE
			WHEN coalesce(recovered.character, aliases.character) IS NOT NULL THEN
				ARRAY['wow', 'char', recovered.region] || coalesce(recovered.character, aliases.character) || ARRAY[recovered.endpoint]
			WHEN aliases.identity IS NOT NULL THEN
				ARRAY['wow', 'char', recovered.region, '(ambiguous legacy keys)', recovered.identity, recovered.endpoint]
			ELSE ${PARTS_SQL}
		END AS parts
		FROM wow_cache AS stored
		LEFT JOIN recovered USING (key)
		LEFT JOIN aliases ON aliases.region = recovered.region AND aliases.identity = recovered.identity
		WHERE ${cacheScope(table)}
	`;
}

export async function cacheSnapshot(table: CacheTable): Promise<CacheSnapshotRow[]> {
	return sql<CacheSnapshotRow[]>`
		WITH parsed AS (${cachePaths(table)})
		SELECT key, parts AS path, pg_column_size(data) AS bytes, to_json(fetched_at) AS "fetchedAt",
			ttl_ms::float8 AS "ttlMs", fetched_at + ttl_ms * interval '1 millisecond' < now() AS expired
		FROM parsed JOIN ${sql(table)} USING (key)
	`;
}

/** Page through the children of a folder, folding each shared path up to its next branch. */
export async function cacheTreeLevel(
	table: CacheTable,
	path: string[],
	offset: number,
	limit: number,
	column: CacheSortColumn,
	direction: CacheSortDirection
): Promise<{ children: CacheTreeNode[]; total: number }> {
	const depth = path.length;
	const expired = sql`stored.fetched_at + stored.ttl_ms * interval '1 millisecond' < now()`;
	const sortFields = {
		name: sql`coalesce(grouped.segment, grouped.terminal_key)`,
		items: sql`nullif(grouped.entries, 1)`,
		size: sql`grouped.bytes`,
		ttl: sql`stored.ttl_ms`,
		expired,
		fetched: sql`stored.fetched_at`
	};
	const order = direction === 'desc' ? sql`DESC` : sql`ASC`;
	const foldersFirst = column === 'ttl' || column === 'expired' || column === 'fetched'
		? sql`(grouped.leaf_key IS NOT NULL),`
		: sql``;
	const sort = sql`${foldersFirst} ${sortFields[column]} ${order} NULLS LAST`;
	const [{ groups, total }] = await sql<{
		groups: {
			first: string[];
			last: string[];
			entries: number;
			bytes: number;
			entry: CacheTreeNode['entry'];
		}[];
		total: number;
	}[]>`
		WITH parsed AS (${cachePaths(table)}), grouped AS (
			SELECT parts[${depth + 1}] AS segment,
				CASE WHEN parts[${depth + 1}] IS NULL THEN key END AS terminal_key,
				count(*)::int AS entries, CASE WHEN count(*) = 1 THEN min(key) END AS leaf_key,
				coalesce(sum(pg_column_size(stored.data)), 0)::float8 AS bytes,
				min(array_to_json(parts)::text COLLATE "C")::json AS first,
				max(array_to_json(parts)::text COLLATE "C")::json AS last
			FROM parsed JOIN ${sql(table)} AS stored USING (key)
			WHERE ${depth} = 0 OR parts[1:${depth}] = ${path}::text[]
			GROUP BY 1, 2
		)
		SELECT (SELECT count(*)::int FROM grouped) AS total,
			to_json(ARRAY(
				SELECT json_build_object('first', grouped.first, 'last', grouped.last, 'entries', grouped.entries, 'bytes', grouped.bytes,
					'entry', CASE WHEN stored.key IS NOT NULL THEN json_build_object(
						'key', stored.key, 'fetchedAt', stored.fetched_at,
						'ttlMs', stored.ttl_ms, 'expired', ${expired}
					) END)
				FROM grouped LEFT JOIN ${sql(table)} AS stored ON stored.key = grouped.leaf_key
				ORDER BY ${sort}, grouped.segment NULLS FIRST, grouped.terminal_key
				LIMIT ${limit} OFFSET ${offset}
			)) AS groups
	`;
	return {
		total,
		children: groups.map(({ first, last, entries, bytes, entry }) => {
			// Parts with a common prefix sort together, so the endpoints determine the shared path.
			const difference = first.findIndex((part, i) => part !== last[i]);
			return { path: difference === -1 ? first : first.slice(0, difference), entries, bytes, entry };
		})
	};
}

/** Deletes every key under a folder of the cache tree. Returns how many went. */
export async function clearCacheFolder(table: CacheTable, path: string[]): Promise<number> {
	if (!path.length) return (await sql`DELETE FROM ${sql(table)} WHERE ${cacheScope(table)}`).count;
	return (await sql`
		WITH parsed AS (${cachePaths(table)})
		DELETE FROM ${sql(table)} USING parsed
		WHERE ${sql(table)}.key = parsed.key AND parsed.parts[1:${path.length}] = ${path}::text[]
	`).count;
}
