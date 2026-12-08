import { BATCH, INTERVAL, POLL, TIMEOUT, TTL, USER_AGENT } from '$lib/apiConfig';
import type { ApiSettingGroup } from '$lib/types/admin';

type Tree = { [key: string]: number | Tree };

/** Flattens nested settings like `{ wow: { character: … } }` into `wow.character` rows. */
function flatten(tree: Tree, prefix = ''): { key: string; value: number }[] {
	return Object.entries(tree).flatMap(([key, value]) =>
		typeof value === 'number' ? [{ key: prefix + key, value }] : flatten(value, `${prefix}${key}.`)
	);
}

/** Every outbound API setting from $lib/apiConfig, grouped for the dashboard's API settings page. */
export function apiSettings(): { groups: ApiSettingGroup[]; userAgent: string } {
	return {
		userAgent: USER_AGENT,
		groups: [
			{ id: 'ttl', label: 'Cache times', about: 'How long a cached response stays fresh before the API is asked again.', unit: 'ms', rows: flatten(TTL) },
			{ id: 'timeout', label: 'Timeouts', about: 'How long a request may take before it is abandoned and the cached copy is used.', unit: 'ms', rows: flatten(TIMEOUT) },
			{ id: 'interval', label: 'Background jobs', about: 'How often scheduled jobs run, and the shortest gap between forced refreshes.', unit: 'ms', rows: flatten(INTERVAL) },
			{ id: 'poll', label: 'Browser polling', about: "How often pages poll the site's own API. Kept at or above the matching cache time.", unit: 'ms', rows: flatten(POLL) },
			{ id: 'batch', label: 'Batch sizes', about: 'How many items are requested per page or batch.', unit: 'count', rows: flatten(BATCH) }
		]
	};
}
