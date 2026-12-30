import { BUILT_AT } from '$lib/server/builtAt';
import { sql } from '$lib/server/db';
import type { FixedReport } from '$lib/types/orbitalVelocity';

/** A player's reports whose fix is live and that haven't paid yet. */
export async function unpaidReports(userId: string, game: string): Promise<FixedReport[]> {
	if (!BUILT_AT.getTime()) return [];
	return sql<FixedReport[]>`
		SELECT id, summary FROM game_reports
		WHERE user_id = ${userId} AND game = ${game} AND status = 'fixed' AND NOT paid
			AND updated_at < ${BUILT_AT}
		ORDER BY id
	`;
}

export async function markPaid(reports: number[]): Promise<void> {
	await sql`UPDATE game_reports SET paid = true WHERE id = ANY(${reports}::int[])`;
}
