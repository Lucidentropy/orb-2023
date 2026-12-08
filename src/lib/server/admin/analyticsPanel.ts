import { dev } from '$app/environment';
import { addLiveDemoHit, ensureDemoHits } from '$lib/server/analyticsDemo';
import { analyticsLive, analyticsStats } from '$lib/server/analyticsStats';

export const ANALYTICS_RANGES = ['1', '7', '30', '90', '365', 'all'];

/** Data for the dashboard's Analytics tab. `?demo` in development uses generated visits instead of real ones. */
export async function analyticsPanel(url: URL) {
	const requested = url.searchParams.get('days') ?? '';
	const range = ANALYTICS_RANGES.includes(requested) ? requested : '30';
	const demo = dev && url.searchParams.has('demo');
	if (demo) await ensureDemoHits().then(addLiveDemoHit);
	const table = demo ? 'page_hits_demo' : 'page_hits';
	const [stats, live] = await Promise.all([
		analyticsStats(range === 'all' ? 'all' : Number(range), table),
		analyticsLive(table)
	]);
	return { ranges: ANALYTICS_RANGES, range, demo, stats, live };
}
