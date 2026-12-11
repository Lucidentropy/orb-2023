import { requirePermission } from '$lib/server/auth/guards';
import { fail } from '@sveltejs/kit';
import { audit } from '$lib/server/audit';
import { apiSettings } from '$lib/server/admin/apiSettingsPanel';
import { cacheSnapshot, cacheTotals, clearCacheFolder, clearCacheKey, isCacheTable } from '$lib/server/admin/cachePanel';

export const load = async ({ url }) => {
	const tableParam = url.searchParams.get('table') ?? '';
	const table = isCacheTable(tableParam) ? tableParam : 'wow_cache';
	if (url.searchParams.get('tab') === 'api-settings') {
		return { table, rows: [], totals: [], settings: apiSettings() };
	}
	const [rows, totals] = await Promise.all([cacheSnapshot(table), cacheTotals()]);
	return { table, rows, totals, settings: null };
};

export const actions = {
	clear: async (event) => {
		requirePermission(event, 'admin.manage');
		const form = await event.request.formData();
		const table = String(form.get('table') ?? '');
		if (!isCacheTable(table)) return fail(400, { message: 'Unknown cache table.' });
		const key = String(form.get('key') ?? '');
		const all = form.get('all') === '1';
		let path: string[] = [];
		if (!key && !all) {
			try {
				const parsed: unknown = JSON.parse(String(form.get('path') ?? ''));
				if (!Array.isArray(parsed) || !parsed.length || !parsed.every((p) => typeof p === 'string')) throw new Error();
				path = parsed;
			} catch {
				return fail(400, { message: 'Say which entry or folder to clear.' });
			}
		}
		const cleared = key ? await clearCacheKey(table, key) : await clearCacheFolder(table, path);
		await audit(event, {
			action: 'admin_cache_cleared',
			target: null,
			details: { table, ...(key ? { key } : path.length ? { folder: path.join(' › ') } : { all: true }), entries: cleared }
		});
		return {
			done:
				cleared === 1
					? "Cleared 1 entry. It'll be fetched again when next needed."
					: `Cleared ${cleared.toLocaleString()} entries. They'll be fetched again when next needed.`
		};
	}
};
