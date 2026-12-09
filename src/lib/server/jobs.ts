import { sql } from '$lib/server/db';

/** The site's scheduled jobs, as the admin Jobs page lists them. */
export const JOBS = {
	'wow-refresh': { label: 'WoW guild refresh', about: 'Checks at startup and after midnight Pacific. Refreshes missing or stale guild data once per day.', schedule: 'Daily' },
	'screenshot-sync': { label: 'Steam screenshot sync', about: 'Checks for new public screenshots at startup and hourly, using fresh cached responses.', schedule: 'Hourly' },
	'cache-purge': { label: 'Cache purge', about: 'Deletes cache entries 30 days past their TTL, and remembered 404s after a day.', schedule: 'Daily' },
	'session-purge': { label: 'Session and guest cleanup', about: 'Deletes expired sessions, guest accounts unused for 30 days and audit entries over a year old.', schedule: 'Every 6 hours' }
} as const;

export type JobId = keyof typeof JOBS;

const KEEP_RUNS = 50;

/**
 * Runs a job and records the run. Never throws: a failure is logged and stored with the run.
 * The job can return details (counts and the like) to keep with the run.
 */
export async function runJob(
	job: JobId,
	work: () => Promise<Record<string, unknown> | void>,
	trigger: 'schedule' | 'manual' = 'schedule'
): Promise<{ ok: boolean; error?: string }> {
	let runId: string | null = null;
	try {
		const [row] = await sql<{ id: string }[]>`INSERT INTO job_runs (job, trigger) VALUES (${job}, ${trigger}) RETURNING id::text`;
		runId = row.id;
	} catch (err) {
		console.error(`[jobs] couldn't record the start of ${job}:`, err);
	}

	let ok = true;
	let error: string | undefined;
	let details: Record<string, unknown> = {};
	try {
		details = (await work()) ?? {};
	} catch (err) {
		ok = false;
		error = err instanceof Error ? err.message : String(err);
		console.error(`[jobs] ${job} failed:`, err);
	}

	if (runId) {
		try {
			await sql`
				UPDATE job_runs SET finished_at = now(), ok = ${ok}, error = ${error ?? null},
					details = ${sql.json(details as Parameters<typeof sql.json>[0])}
				WHERE id = ${runId}
			`;
			await sql`
				DELETE FROM job_runs WHERE job = ${job} AND id NOT IN (
					SELECT id FROM job_runs WHERE job = ${job} ORDER BY started_at DESC LIMIT ${KEEP_RUNS}
				)
			`;
		} catch (err) {
			console.error(`[jobs] couldn't record the end of ${job}:`, err);
		}
	}
	return { ok, error };
}
