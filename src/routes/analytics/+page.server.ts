import { dev } from '$app/environment';
import { analyticsLive, analyticsStats } from '$lib/server/analyticsStats';
import { addLiveDemoHit, ensureDemoHits } from '$lib/server/analyticsDemo';

const RANGES = [1, 7, 30, 90, 365];

export async function load({ url }) {
	const requested = Number(url.searchParams.get('days'));
	const days = RANGES.includes(requested) ? requested : 30;
	const demo = dev && url.searchParams.has('demo');
	if (demo) await ensureDemoHits().then(addLiveDemoHit);
	const table = demo ? 'page_hits_demo' : 'page_hits';
	const [stats, live] = await Promise.all([analyticsStats(days, table), analyticsLive(table)]);
	return { ranges: RANGES, demo, stats, live };
}
