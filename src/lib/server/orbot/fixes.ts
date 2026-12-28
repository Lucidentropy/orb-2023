import { dev, version } from '$app/environment';
import { escapeMarkdown } from 'discord.js';
import { sql } from '$lib/server/db';
import type { OrbotContext } from '$lib/server/orbot/context';
import { sendDirect } from '$lib/server/orbot/direct';

/** When this copy of the site was built. A dev server isn't the live site, so nothing counts as deployed by it. */
const BUILT_AT = new Date(dev ? 0 : Number(version) || 0);

let delivering = false;

/** The next message whose fix is live, marked as sent before it goes out, so nobody ever gets it twice. */
async function nextFix() {
	const [fix] = await sql<
		{ id: number; summary: string; reporter: string; discordId: string | null }[]
	>`
		WITH next AS (
			SELECT f.report_id FROM game_report_fixes f
			JOIN game_reports r ON r.id = f.report_id AND r.status = 'fixed' AND r.may_message
			WHERE f.sent_at IS NULL AND f.problem IS NULL
				AND f.queued_at < ${BUILT_AT}
			ORDER BY f.queued_at LIMIT 1
		)
		UPDATE game_report_fixes f SET sent_at = now()
		FROM next JOIN game_reports r ON r.id = next.report_id
		LEFT JOIN oauth_accounts o ON o.user_id = r.user_id AND o.provider = 'discord'
		WHERE f.report_id = next.report_id
		RETURNING r.id, r.summary, r.reporter, o.provider_user_id AS "discordId"
	`;
	return fix ?? null;
}

/** Sends every message whose fix is live. Orbot connects after every update, so that's when they go out. */
export async function syncFixes(ctx: OrbotContext) {
	if (delivering) return;
	delivering = true;
	try {
		while (ctx.live()) {
			const fix = await nextFix();
			if (!fix) return;
			const content = [
				`**About your Orbital Velocity report #${fix.id}:** ${escapeMarkdown(fix.summary)}`,
				'A fix regarding an issue you submitted has been deployed to the live site.'
			].join('\n\n');
			const sent = fix.discordId
				? await sendDirect(ctx, fix.discordId, [content])
				: { refused: "They don't have Discord linked.", status: 409 };
			if (!('refused' in sent)) {
				ctx.log('info', `Told ${fix.reporter} that report #${fix.id} is fixed`);
				continue;
			}
			const moving = sent.status === 503;
			await sql`
				UPDATE game_report_fixes SET sent_at = NULL, problem = ${moving ? null : sent.refused}
				WHERE report_id = ${fix.id}
			`;
			if (moving) return;
			ctx.log('warn', `Couldn't say that report #${fix.id} is fixed: ${sent.refused}`);
		}
	} catch (err) {
		ctx.log(
			'warn',
			`Couldn't send word of fixes: ${err instanceof Error ? err.message : String(err)}`
		);
	} finally {
		delivering = false;
	}
}
