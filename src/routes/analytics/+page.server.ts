import { dev } from '$app/environment';
import { analyticsLive, analyticsStats } from '$lib/server/analyticsStats';
import { addLiveDemoHit, ensureDemoHits } from '$lib/server/analyticsDemo';

const RANGES = ['1', '7', '30', '90', '365', 'all'];

export async function load({ url }) {
	const requested = url.searchParams.get('days') ?? '';
	const range = RANGES.includes(requested) ? requested : '30';
	const demo = dev && url.searchParams.has('demo');
	if (demo) await ensureDemoHits().then(addLiveDemoHit);
	const table = demo ? 'page_hits_demo' : 'page_hits';
	const [stats, live] = await Promise.all([
		analyticsStats(range === 'all' ? 'all' : Number(range), table),
		analyticsLive(table)
	]);
	return { ranges: RANGES, range, demo, stats, live };
}
