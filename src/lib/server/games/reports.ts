import { sql } from '$lib/server/db';
import type { IssueReport } from '$lib/types/orbitalVelocity';

export interface StoredReport extends IssueReport {
	id: number;
	reporter: string;
	status: string;
	/** Whether whoever sent it said Orbot may message them on Discord about it. */
	mayMessage: boolean;
	createdAt: string;
}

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
			may_message AS "mayMessage", created_at AS "createdAt"
		FROM game_reports
		WHERE game = ${game} ${status ? sql`AND status = ${status}` : sql``}
		ORDER BY created_at DESC
		LIMIT ${limit}
	`;
}

export async function getReport(game: string, id: number): Promise<StoredReport | null> {
	const [row] = await sql<StoredReport[]>`
		SELECT id, reporter, kind, areas, severity, happens, summary, details, context, status,
			may_message AS "mayMessage", created_at AS "createdAt"
		FROM game_reports
		WHERE game = ${game} AND id = ${id}
	`;
	return row ?? null;
}

export async function setReportStatus(game: string, id: number, status: string): Promise<boolean> {
	const rows = await sql`
		UPDATE game_reports SET status = ${status}, updated_at = now()
		WHERE game = ${game} AND id = ${id}
	`;
	return rows.count > 0;
}
