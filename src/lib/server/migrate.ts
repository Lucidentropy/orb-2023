import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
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
				await tx.unsafe(body);
				await tx`INSERT INTO schema_migrations (name) VALUES (${file})`;
			});
			console.log(`[migrate] applied ${file}`);
		}
	})().catch((err) => {
		ready = null;
		throw err;
	});
	return ready;
}
