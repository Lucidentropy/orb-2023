// Refreshes both guilds shortly after midnight Pacific while the server is running.
import { refreshAndGetActivity } from './activity';
import { dayStamp, getDailyRoster } from './roster';
import type { WowEdition } from '$lib/types/wow';
import { INTERVAL } from '$lib/apiConfig';
import { runJob } from '$lib/server/jobs';
import { sql } from '$lib/server/db';

const CHECK_INTERVAL = INTERVAL.wowScheduleCheck;
const editions: WowEdition[] = ['retail', 'forever'];

// Kept on globalThis so that a dev server reload replaces the timer instead of adding one.
const store = globalThis as typeof globalThis & { wowRefreshTimer?: NodeJS.Timeout };

/** Rebuilds both rosters and the guild news. Throws after trying everything if any part failed. */
export async function refreshGuilds(force = true) {
	const failed: string[] = [];
	for (const edition of editions) {
		try {
			await getDailyRoster(edition, force, force);
			console.log(`[wowSchedule] ${edition} roster refreshed`);
		} catch (err) {
			failed.push(edition);
			console.error(`[wowSchedule] ${edition} roster refresh failed:`, err);
		}
	}
	await refreshAndGetActivity(force, force);
	if (failed.length) throw new Error(`Roster refresh failed for ${failed.join(' and ')}`);
	return { rosters: editions.length };
}

async function refreshGuildsIfDue() {
	await sql.begin(async (transaction) => {
		const [lock] = await transaction<{ acquired: boolean }[]>`
			SELECT pg_try_advisory_xact_lock(hashtext('clanorb:scheduled-wow-refresh')::bigint) AS acquired
		`;
		if (!lock.acquired) return;
		const [completed] = await transaction`
			SELECT 1 FROM job_runs WHERE job = 'wow-refresh' AND ok = true
			AND started_at >= (date_trunc('day', now() AT TIME ZONE 'America/Los_Angeles') AT TIME ZONE 'America/Los_Angeles')
			LIMIT 1
		`;
		if (!completed) await runJob('wow-refresh', () => refreshGuilds(false));
	});
}

export function startWowRefreshSchedule() {
	clearInterval(store.wowRefreshTimer);
	let lastDay = dayStamp();
	const check = () => void refreshGuildsIfDue().catch(err => console.error('[wowSchedule] scheduled refresh failed:', err));
	check();
	// Watching for the date to change avoids daylight saving arithmetic.
	store.wowRefreshTimer = setInterval(() => {
		const today = dayStamp();
		if (today === lastDay) return;
		lastDay = today;
		check();
	}, CHECK_INTERVAL);
	store.wowRefreshTimer.unref();
}
