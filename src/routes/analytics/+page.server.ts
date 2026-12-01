import { dev } from '$app/environment';
import { analyticsStats } from '$lib/server/analytics';
import { demoStats } from '$lib/server/analyticsDemo';

const RANGES = [7, 30, 90, 365];

export async function load({ url }) {
	const requested = Number(url.searchParams.get('days'));
	const days = RANGES.includes(requested) ? requested : 30;
	const demo = dev && url.searchParams.has('demo');
	return { ranges: RANGES, demo, stats: demo ? demoStats(days) : await analyticsStats(days) };
}
