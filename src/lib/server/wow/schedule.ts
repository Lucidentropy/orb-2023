// Refreshes both guilds shortly after midnight Pacific while the server is running.
import { refreshAndGetActivity } from './activity';
import { dayStamp, getDailyRoster } from './roster';
import type { WowEdition } from '$lib/types/wow';
import { INTERVAL } from '$lib/apiConfig';
import { runJob } from '$lib/server/jobs';

const CHECK_INTERVAL = INTERVAL.wowScheduleCheck;

// Kept on globalThis so that a dev server reload replaces the timer instead of adding one.
const store = globalThis as typeof globalThis & { wowRefreshTimer?: NodeJS.Timeout };

/** Rebuilds both rosters and the guild news. Throws after trying everything if any part failed. */
export async function refreshGuilds() {
	const editions: WowEdition[] = ['retail', 'forever'];
	const failed: string[] = [];
	for (const edition of editions) {
		try {
			await getDailyRoster(edition, true);
			console.log(`[wowSchedule] ${edition} roster refreshed`);
		} catch (err) {
			failed.push(edition);
			console.error(`[wowSchedule] ${edition} roster refresh failed:`, err);
		}
	}
	await refreshAndGetActivity(true);
	if (failed.length) throw new Error(`Roster refresh failed for ${failed.join(' and ')}`);
	return { rosters: editions.length };
}

export function startWowRefreshSchedule() {
	clearInterval(store.wowRefreshTimer);
	let lastDay = dayStamp();
	// Watching for the date to change avoids daylight saving arithmetic.
	store.wowRefreshTimer = setInterval(() => {
		const today = dayStamp();
		if (today === lastDay) return;
		lastDay = today;
		void runJob('wow-refresh', refreshGuilds);
	}, CHECK_INTERVAL);
	store.wowRefreshTimer.unref();
}
