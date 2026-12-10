import { randomUUID } from 'node:crypto';
import { hostname } from 'node:os';
import { dev } from '$app/environment';
import { sql } from '$lib/server/db';
import type { OrbotCopy, OrbotHolder } from '$lib/types/orbot';

// A copy that stops renewing its claim (crashed, laptop closed) loses it after this long.
const LEASE_SECONDS = 90;

// Kept on globalThis so a dev reload is still the same copy.
const store = globalThis as typeof globalThis & { orbotInstance?: string };
const instance = (store.orbotInstance ??= randomUUID());

/** This copy of the site. */
export const thisCopy: OrbotCopy = { host: hostname(), dev };

interface LeaseRow {
	instance: string;
	host: string;
	dev: boolean;
	startedAt: Date;
	seenAt: Date;
}

/** Another copy of the site that is running Orbot right now, if any. */
export async function otherHolder(): Promise<OrbotHolder | null> {
	const [row] = await sql<LeaseRow[]>`
		SELECT instance, host, dev, started_at AS "startedAt", seen_at AS "seenAt"
		FROM orbot_lease
		WHERE seen_at >= now() - ${LEASE_SECONDS} * interval '1 second'
	`;
	if (!row || row.instance === instance) return null;
	return {
		host: row.host,
		dev: row.dev,
		startedAt: row.startedAt.toISOString(),
		seenAt: row.seenAt.toISOString()
	};
}

/**
 * Claims Orbot for this copy. Returns the copy holding it instead when another one is live, unless taking over.
 * A claim left by an earlier run on the same machine in the same mode is taken over, since that run has restarted.
 */
export async function claimLease(takeOver: boolean): Promise<OrbotHolder | null> {
	const claimed = await sql`
		INSERT INTO orbot_lease (instance, host, dev) VALUES (${instance}, ${thisCopy.host}, ${dev})
		ON CONFLICT (id) DO UPDATE SET
			instance = EXCLUDED.instance, host = EXCLUDED.host, dev = EXCLUDED.dev,
			started_at = now(), seen_at = now()
		WHERE ${takeOver}
			OR orbot_lease.instance = ${instance}
			OR orbot_lease.seen_at < now() - ${LEASE_SECONDS} * interval '1 second'
			OR (orbot_lease.host = ${thisCopy.host} AND orbot_lease.dev = ${dev})
		RETURNING instance
	`;
	if (claimed.length) return null;
	const holder = await otherHolder();
	if (!holder)
		throw new Error('Another copy of the site was claiming Orbot at the same moment. Try again.');
	return holder;
}

/** Keeps this copy's claim fresh. False when another copy has taken over. */
export async function renewLease(): Promise<boolean> {
	const rows =
		await sql`UPDATE orbot_lease SET seen_at = now() WHERE instance = ${instance} RETURNING 1`;
	return rows.length > 0;
}

export async function releaseLease() {
	await sql`DELETE FROM orbot_lease WHERE instance = ${instance}`;
}

/** Whether this copy holds the claim, checked against the database rather than memory. */
export async function holdsLease(): Promise<boolean> {
	const rows = await sql`SELECT 1 FROM orbot_lease WHERE instance = ${instance}`;
	return rows.length > 0;
}

/** How a copy of the site is named in messages, such as "the development site on DESKTOP-1". */
export function copyName(copy: OrbotCopy): string {
	return `the ${copy.dev ? 'development' : 'production'} site on ${copy.host}`;
}
