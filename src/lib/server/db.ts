import postgres, { type TransactionSql } from 'postgres';
import { DATABASE_URL } from '$env/static/private';

export type Query = typeof sql | TransactionSql;

// One pool for the whole server, kept on globalThis so dev reloads don't open new ones.
const store = globalThis as typeof globalThis & { orbSql?: postgres.Sql };

// Notices are informational, such as "already exists, skipping" from the table setup on each start.
export const sql = (store.orbSql ??= postgres(DATABASE_URL, { max: 10, onnotice: () => {} }));
