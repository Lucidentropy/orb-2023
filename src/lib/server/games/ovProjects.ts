import { randomUUID } from 'node:crypto';
import {
	deliveriesTo,
	isFinished,
	PROJECT_IDS,
	setDeliveries
} from '$lib/data/orbitalVelocity/projects';
import { sql } from '$lib/server/db';
import { runMigrations } from '$lib/server/migrate';
import type { ProjectId } from '$lib/types/orbitalVelocity';

interface Delivery {
	id: string;
	project: ProjectId;
	pilot: string | null;
	delivered_at: Date;
}

/** How long it waits before trying the database again after that failed, in ms. */
const RETRY_MS = 30_000;

/**
 * What all pilots have delivered to the shared projects. Each delivery is a row in
 * `ov_project_deliveries`. Ones made while the database can't be reached count at once and are
 * written when it can.
 */
export class Projects {
	private unsaved: Delivery[] = [];
	private loaded = false;
	private busy = false;
	private triedAt = 0;

	constructor(private onloaded: () => void) {
		void this.sync();
	}

	/** Reads the deliveries if that hasn't worked yet, and writes the new ones. One at a time. */
	async sync(now = Date.now()): Promise<void> {
		if (this.busy || (this.loaded && !this.unsaved.length)) return;
		if (now - this.triedAt < RETRY_MS) return;
		this.busy = true;
		try {
			if (!this.loaded) await this.load();
			while (this.unsaved.length) await this.write(this.unsaved[0]);
			this.triedAt = 0;
		} catch (err) {
			this.triedAt = now;
			console.error('[orbital-velocity] saving or reading project deliveries failed:', err);
		} finally {
			this.busy = false;
		}
	}

	private async load(): Promise<void> {
		await runMigrations();
		const rows = await sql<{ project: string }[]>`
			SELECT project FROM ov_project_deliveries
		`;
		this.loaded = true;
		const made = [...rows, ...this.unsaved];
		for (const id of PROJECT_IDS)
			setDeliveries(id, made.filter(({ project }) => project === id).length);
		this.onloaded();
	}

	private async write(delivery: Delivery): Promise<void> {
		await sql`
			INSERT INTO ov_project_deliveries ${sql([delivery])}
			ON CONFLICT (id) DO NOTHING
		`;
		this.unsaved.shift();
	}

	/** Counts a pilot's delivery, unless the project is finished already. Says if this one finished it. */
	deliver(project: ProjectId, pilot: string): 'late' | 'counted' | 'finished' {
		if (isFinished(project)) return 'late';
		this.unsaved.push({ id: randomUUID(), project, pilot, delivered_at: new Date() });
		setDeliveries(project, deliveriesTo(project) + 1);
		void this.sync();
		return isFinished(project) ? 'finished' : 'counted';
	}

	get delivered(): Partial<Record<ProjectId, number>> {
		return Object.fromEntries(PROJECT_IDS.map((id) => [id, deliveriesTo(id)]));
	}
}
