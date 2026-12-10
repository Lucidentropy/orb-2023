import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { env } from '$env/dynamic/private';
import { openSeed, sealSeed } from './auth/totpSeed';
import { sql } from '$lib/server/db';

const MIGRATIONS_DIR = join(process.cwd(), 'migrations');

let ready: Promise<void> | null = null;

/** Applies each unapplied .sql file in /migrations once, in name order, each in its own transaction. */
export function runMigrations(): Promise<void> {
	ready ??= (async () => {
		await sql`
			CREATE TABLE IF NOT EXISTS schema_migrations (
				name text PRIMARY KEY,
				applied_at timestamptz NOT NULL DEFAULT now()
			)
		`;
		const applied = new Set(
			(await sql<{ name: string }[]>`SELECT name FROM schema_migrations`).map((row) => row.name)
		);
		const files = (await readdir(MIGRATIONS_DIR)).filter((f) => f.endsWith('.sql')).sort();

		for (const file of files) {
			if (applied.has(file)) continue;
			const body = await readFile(join(MIGRATIONS_DIR, file), 'utf8');
			await sql.begin(async (tx) => {
				await tx`SELECT pg_advisory_xact_lock(hashtext('clanorb:migrations'))`;
				if ((await tx`SELECT name FROM schema_migrations WHERE name = ${file}`).length) return;
				await tx.unsafe(body);
				if (file === '010_account_security.sql') {
					const rows = await tx<{ id: string; seed: string }[]>`SELECT id, totp_secret AS seed FROM users WHERE totp_secret IS NOT NULL FOR UPDATE`;
					for (const row of rows) await tx`UPDATE users SET totp_secret = ${sealSeed(row.seed, row.id)} WHERE id = ${row.id}`;
				}
				await tx`INSERT INTO schema_migrations (name) VALUES (${file})`;
			});
			console.log(`[migrate] applied ${file}`);
		}
		if (env.TOTP_PREVIOUS_KEY) {
			await sql.begin(async (tx) => {
				const rows = await tx<{ id: string; seed: string }[]>`SELECT id, totp_secret AS seed FROM users WHERE totp_secret IS NOT NULL FOR UPDATE`;
				for (const row of rows) {
					try { openSeed(row.seed, row.id); } catch {
						const seed = openSeed(row.seed, row.id, env.TOTP_PREVIOUS_KEY);
						await tx`UPDATE users SET totp_secret = ${sealSeed(seed, row.id)} WHERE id = ${row.id}`;
					}
				}
			});
		}
	})().catch((err) => {
		ready = null;
		throw err;
	});
	return ready;
}
