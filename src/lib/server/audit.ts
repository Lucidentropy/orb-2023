import type { RequestEvent } from '@sveltejs/kit';
import type { AuditAction } from '$lib/data/admin/auditActions';
import { sql } from '$lib/server/db';
import { clientMeta } from '$lib/server/auth/guards';
import type { AuditEntry } from '$lib/types/admin';

interface AuditInput {
	action: AuditAction;
	/** Who did it. Defaults to the signed-in user. */
	actor?: { id: string; displayName: string } | null;
	/** Whose account it was done to. Defaults to the actor. */
	target?: { id: string; displayName: string } | null;
	details?: Record<string, unknown>;
}

/**
 * Records an audit entry. Never throws: a failed write is logged, and the action it describes goes ahead.
 */
export async function audit(event: Pick<RequestEvent, 'locals' | 'getClientAddress' | 'request'>, input: AuditInput): Promise<void> {
	const actor = input.actor === undefined ? event.locals.user : input.actor;
	const target = input.target === undefined ? actor : input.target;
	// The localhost admin fallback lets admin pages work without signing in; those actions still get a name.
	const actorName = actor?.displayName ?? (input.action.startsWith('admin_') ? 'Local admin (not signed in)' : null);
	try {
		await sql`
			INSERT INTO audit_log (action, actor_id, actor_name, target_id, target_name, ip, details)
			VALUES (${input.action}, ${actor?.id ?? null}, ${actorName},
				${target?.id ?? null}, ${target?.displayName ?? null}, ${clientMeta(event).ip},
				${sql.json((input.details ?? {}) as Parameters<typeof sql.json>[0])})
		`;
	} catch (err) {
		console.error(`[audit] couldn't record ${input.action}:`, err);
	}
}

/** Deletes audit entries older than a year. Returns how many went. */
export async function pruneAudit(): Promise<number> {
	return (await sql`DELETE FROM audit_log WHERE at < now() - interval '1 year'`).count;
}

const PAGE_SIZE = 50;

/** One page of the audit log, newest first, optionally narrowed to an action, an account or a name search. */
export async function listAudit(options: {
	action?: string | null;
	userId?: string | null;
	search?: string;
	page?: number;
	pageSize?: number;
	/** Also match the search against IPs. */
	searchIp?: boolean;
}): Promise<{ entries: AuditEntry[]; total: number }> {
	const pageSize = options.pageSize ?? PAGE_SIZE;
	const page = Math.max(1, options.page ?? 1);
	const search = (options.search ?? '').trim();
	const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
	const where = sql`
		WHERE (${options.action ?? null}::text IS NULL OR action = ${options.action ?? null})
		AND (${options.userId ?? null}::uuid IS NULL OR actor_id = ${options.userId ?? null} OR target_id = ${options.userId ?? null})
		AND (${search} = '' OR actor_name ILIKE ${pattern} OR target_name ILIKE ${pattern} ${options.searchIp === false ? sql`` : sql`OR ip ILIKE ${pattern}`})
	`;
	const [entries, [count]] = await Promise.all([
		sql<AuditEntry[]>`
			SELECT id::text, at, action, actor_id AS "actorId", actor_name AS "actorName",
				target_id AS "targetId", target_name AS "targetName", ip, details
			FROM audit_log ${where}
			ORDER BY at DESC, id DESC
			LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
		`,
		sql<{ total: number }[]>`SELECT count(*)::int AS total FROM audit_log ${where}`
	]);
	return { entries, total: count.total };
}
