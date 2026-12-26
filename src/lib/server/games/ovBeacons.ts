import { randomUUID } from 'node:crypto';
import { BEACON_MS, BEACONS } from '$lib/data/orbitalVelocity/beacons';
import { sql } from '$lib/server/db';
import { runMigrations } from '$lib/server/migrate';
import type { Beacon } from '$lib/types/orbitalVelocity';

interface Standing extends Beacon {
	system: string;
}

/** How long it waits before reading the beacons again after that failed, in ms. */
const RETRY_MS = 30_000;

/** Marks a beacon as removed. Returns whether it was still out. */
export async function writeRemoved(id: string, by: string | null): Promise<boolean> {
	const rows = await sql`
		UPDATE ov_beacons
		SET removed_at = now(), removed_by = (SELECT id FROM users WHERE id = ${by})
		WHERE id = ${id} AND removed_at IS NULL
	`;
	return rows.count > 0;
}

/**
 * Every message beacon that's out, in all systems. Kept in memory, with each change written to
 * `ov_beacons` first. Rows of removed ones stay, with who removed them.
 */
export class Beacons {
	private standing = new Map<string, Standing>();
	private loading = false;
	private triedAt = 0;
	private loaded = false;

	/** Ones that are `apart` are never written down. */
	constructor(
		private apart = false,
		private onload: () => void = () => {}
	) {
		if (apart) this.loaded = true;
		else void this.load();
	}

	private async load(): Promise<void> {
		this.loading = true;
		this.triedAt = Date.now();
		try {
			await runMigrations();
			const rows = await sql<(Omit<Standing, 'at'> & { at: Date })[]>`
				SELECT id, system, user_id AS by, author AS name, message AS text, x, y, created_at AS at
				FROM ov_beacons
				WHERE removed_at IS NULL AND created_at > ${new Date(Date.now() - BEACON_MS)}
			`;
			for (const row of rows) this.standing.set(row.id, { ...row, at: row.at.getTime() });
			this.loaded = true;
			this.onload();
		} catch (err) {
			console.error('[orbital-velocity] reading the beacons failed:', err);
		} finally {
			this.loading = false;
		}
	}

	/** Reads the beacons again if that failed a while ago. */
	async retry(now = Date.now()): Promise<void> {
		if (!this.loaded && !this.loading && now - this.triedAt >= RETRY_MS) await this.load();
	}

	private out(now: number): Standing[] {
		for (const { id, at } of this.standing.values())
			if (now - at >= BEACON_MS) this.standing.delete(id);
		return [...this.standing.values()];
	}

	/** The beacons in a system. */
	in(system: string, now = Date.now()): Beacon[] {
		return this.out(now).flatMap(({ system: at, ...beacon }) => (at === system ? [beacon] : []));
	}

	/**
	 * Puts a beacon out, in place of the pilot's oldest if they have as many as they can. Returns the
	 * systems where something changed, or why it can't be done.
	 */
	async leave(
		system: string,
		pilot: { id: string; name: string },
		text: string,
		{ x, y }: { x: number; y: number },
		now = Date.now()
	): Promise<string[] | string> {
		if (!this.loaded) return 'Beacons can’t be left just now. Try again in a moment';
		const out = this.out(now);
		const own = out.filter(({ by }) => by === pilot.id).toSorted((a, b) => a.at - b.at);
		const replaced = own.slice(0, Math.max(0, own.length - BEACONS.each + 1));
		const staying = out.filter((one) => one.system === system && !replaced.includes(one));
		if (staying.length >= BEACONS.inSystem)
			return 'There are too many beacons in this system already';
		const beacon = {
			id: randomUUID(),
			system,
			by: pilot.id,
			name: pilot.name,
			text,
			x,
			y,
			at: now
		};
		try {
			if (!this.apart)
				await sql`
					INSERT INTO ov_beacons (id, system, user_id, author, message, x, y, created_at)
					VALUES (${beacon.id}, ${system}, ${pilot.id}, ${pilot.name}, ${text}, ${x}, ${y},
						${new Date(now)})
				`;
			this.standing.set(beacon.id, beacon);
			for (const { id } of replaced) await this.take(id, pilot.id);
		} catch (err) {
			console.error('[orbital-velocity] saving a beacon failed:', err);
			if (!this.standing.has(beacon.id))
				return 'The beacon couldn’t be left. Try again in a moment';
		}
		return [...new Set([system, ...replaced.map((one) => one.system)])];
	}

	/** Takes a beacon away for the pilot who left it, or for an admin. Returns its system, or null if it stays. */
	async remove(id: unknown, by: string | null, admin: boolean): Promise<string | null> {
		const beacon = typeof id === 'string' ? this.standing.get(id) : undefined;
		if (!beacon || (beacon.by !== by && !admin)) return null;
		try {
			await this.take(beacon.id, by);
			return beacon.system;
		} catch (err) {
			console.error('[orbital-velocity] removing a beacon failed:', err);
			return null;
		}
	}

	private async take(id: string, by: string | null): Promise<void> {
		if (!this.apart) await writeRemoved(id, by);
		this.standing.delete(id);
	}
}
