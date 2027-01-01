import { sql } from '$lib/server/db';
import type { IssueReport, TopReporter } from '$lib/types/orbitalVelocity';

export interface StoredReport extends IssueReport {
	id: number;
	reporter: string;
	status: string;
	/** Whether whoever sent it said Orbot may message them on Discord about it. */
	mayMessage: boolean;
	createdAt: string;
	/** The message to whoever sent it that the fix is live, if one was queued. */
	fixMessage: { sentAt: string | null; problem: string | null } | null;
}

const fixMessage = sql`(
	SELECT json_build_object('sentAt', sent_at, 'problem', problem)
	FROM game_report_fixes WHERE report_id = game_reports.id
) AS "fixMessage"`;

export async function addReport(
	game: string,
	user: { id: string | null; name: string },
	report: IssueReport,
	mayMessage: boolean
): Promise<number> {
	const { kind, areas, severity, happens, summary, details, context } = report;
	const [row] = await sql<{ id: number }[]>`
		INSERT INTO game_reports
			(game, user_id, reporter, kind, areas, severity, happens, summary, details, context, may_message)
		VALUES (${game}, ${user.id}, ${user.name}, ${kind}, ${sql.array(areas)}, ${severity}, ${happens},
			${summary}, ${details}, ${sql.json(context as Parameters<typeof sql.json>[0])},
			${mayMessage})
		RETURNING id
	`;
	return row.id;
}

/** The newest reports first, only those with `status` if one is given. */
export async function listReports(
	game: string,
	status: string | null,
	limit: number
): Promise<StoredReport[]> {
	return sql<StoredReport[]>`
		SELECT id, reporter, kind, areas, severity, happens, summary, details, context, status,
			may_message AS "mayMessage", created_at AS "createdAt", ${fixMessage}
		FROM game_reports
		WHERE game = ${game} ${status ? sql`AND status = ${status}` : sql``}
		ORDER BY created_at DESC
		LIMIT ${limit}
	`;
}

export async function openReportIds(game: string): Promise<number[]> {
	const rows = await sql<{ id: number }[]>`
		SELECT id FROM game_reports WHERE game = ${game} AND status = 'open' ORDER BY id
	`;
	return rows.map(({ id }) => id);
}

/** Who sent the most reports, by the name on their newest one. Guests aren't counted. */
export async function topReporters(game: string, limit: number): Promise<TopReporter[]> {
	return sql<TopReporter[]>`
		SELECT (array_agg(reporter ORDER BY created_at DESC))[1] AS name, count(*)::int AS reports
		FROM game_reports
		WHERE game = ${game} AND user_id IS NOT NULL
		GROUP BY user_id
		ORDER BY reports DESC, max(created_at)
		LIMIT ${limit}
	`;
}

export async function getReport(game: string, id: number): Promise<StoredReport | null> {
	const [row] = await sql<StoredReport[]>`
		SELECT id, reporter, kind, areas, severity, happens, summary, details, context, status,
			may_message AS "mayMessage", created_at AS "createdAt", ${fixMessage}
		FROM game_reports
		WHERE game = ${game} AND id = ${id}
	`;
	return row ?? null;
}

/**
 * Sets a report's status. Marking it fixed queues a message to its sender, if they said Orbot may, that goes out
 * with the site's next update. Any other status drops it.
 */
export async function setReportStatus(game: string, id: number, status: string): Promise<boolean> {
	return sql.begin(async (tx) => {
		const rows = await tx`
			UPDATE game_reports SET status = ${status}, updated_at = now()
			WHERE game = ${game} AND id = ${id}
		`;
		if (!rows.count) return false;
		if (status !== 'fixed') await tx`DELETE FROM game_report_fixes WHERE report_id = ${id}`;
		else
			await tx`
				INSERT INTO game_report_fixes (report_id)
				SELECT id FROM game_reports WHERE id = ${id} AND may_message
				ON CONFLICT (report_id) DO NOTHING
			`;
		return true;
	});
}
