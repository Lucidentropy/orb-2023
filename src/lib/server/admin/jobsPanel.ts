import { INTERVAL } from '$lib/apiConfig';
import { deleteExpiredSessions } from '$lib/server/auth/session';
import { deleteAbandonedGuests } from '$lib/server/auth/users';
import { pruneAudit } from '$lib/server/audit';
import { purgeExpiredCache } from '$lib/server/cacheHandler';
import { sql } from '$lib/server/db';
import { JOBS, runJob, type JobId } from '$lib/server/jobs';
import { syncMemberScreenshots } from '$lib/server/steamScreenshots';
import { refreshGuilds } from '$lib/server/wow/schedule';
import type { JobRun, JobSummary } from '$lib/types/admin';

/** Deletes expired sessions and email links, guest accounts left unused for 30 days, and audit entries over a year old. */
export async function purgeSessionsAndGuests() {
	const { sessions, emailTokens } = await deleteExpiredSessions();
	return { sessions, emailTokens, guests: await deleteAbandonedGuests(), auditEntries: await pruneAudit() };
}

const RUNNERS: Record<JobId, () => Promise<Record<string, unknown> | void>> = {
	'wow-refresh': refreshGuilds,
	'screenshot-sync': () => syncMemberScreenshots(true),
	'cache-purge': purgeExpiredCache,
	'session-purge': purgeSessionsAndGuests
};

// A manual run is refused this soon after the last one, so the button can't hammer Blizzard or Steam.
const MIN_GAP_MS = INTERVAL.wowMinRosterRebuild;

export function isJobId(value: string): value is JobId {
	return value in JOBS;
}

/** Every job with its recent runs, newest first. */
export async function listJobs(): Promise<JobSummary[]> {
	const runs = await sql<(JobRun & { job: string })[]>`
		SELECT job, id::text, trigger, started_at AS "startedAt", finished_at AS "finishedAt", ok, error, details
		FROM (
			SELECT *, row_number() OVER (PARTITION BY job ORDER BY started_at DESC) AS n FROM job_runs
		) r
		WHERE n <= 10
		ORDER BY started_at DESC
	`;
	return (Object.keys(JOBS) as JobId[]).map((id) => ({ id, ...JOBS[id], runs: runs.filter((r) => r.job === id) }));
}

// Jobs started from the admin page that haven't finished, so a double click can't start one twice.
const starting = new Set<JobId>();

/** Starts a job in the background. Returns a reason when it's refused. */
export async function startJobNow(id: JobId): Promise<string | null> {
	if (starting.has(id)) return 'That job is already running.';
	starting.add(id);
	try {
		return await checkAndStart(id);
	} catch (err) {
		starting.delete(id);
		throw err;
	}
}

async function checkAndStart(id: JobId): Promise<string | null> {
	const [last] = await sql<{ startedAt: Date; finishedAt: Date | null }[]>`
		SELECT started_at AS "startedAt", finished_at AS "finishedAt" FROM job_runs
		WHERE job = ${id}
		ORDER BY started_at DESC LIMIT 1
	`;
	const refuse = (reason: string) => {
		starting.delete(id);
		return reason;
	};
	if (last && !last.finishedAt && Date.now() - last.startedAt.getTime() < 60 * 60 * 1000) return refuse('That job is already running.');
	const [lastManual] = await sql<{ startedAt: Date }[]>`
		SELECT started_at AS "startedAt" FROM job_runs WHERE job = ${id} AND trigger = 'manual'
		ORDER BY started_at DESC LIMIT 1
	`;
	if (lastManual && Date.now() - lastManual.startedAt.getTime() < MIN_GAP_MS) {
		return refuse(`That job ran in the last ${Math.round(MIN_GAP_MS / 60000)} minutes. Try again a little later.`);
	}
	void runJob(id, RUNNERS[id], 'manual').finally(() => starting.delete(id));
	return null;
}
