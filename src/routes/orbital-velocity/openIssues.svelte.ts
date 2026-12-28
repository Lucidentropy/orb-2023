import type { StoredReport } from '$lib/server/games/reports';
import { browserStorage } from './browserStorage';

const STORAGE_KEY = 'orbital-velocity-issues-seen';
const TIMEOUT_MS = 15_000;

/** The open issue reports, and which of them came in since this browser last showed the Issues window. */
class OpenIssues {
	private ids = $state.raw<number[] | null>(null);
	private seen = $state(0);
	count = $derived(this.ids?.length ?? null);
	fresh = $derived(this.ids?.filter((id) => id > this.seen).length ?? 0);

	/** Asks the server. When it doesn't answer, the last count stays. */
	async check(): Promise<void> {
		try {
			const res = await fetch('/api/orbital-velocity/reports/open', {
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			if (!res.ok) return;
			const ids: number[] = await res.json();
			const stored = browserStorage().getItem(STORAGE_KEY);
			if (stored === null) this.see(ids);
			else this.seen = Number(stored) || 0;
			this.ids = ids;
		} catch {
			return;
		}
	}

	/** Takes over the list that the Issues window shows, so nothing in it counts as new any more. */
	show(reports: StoredReport[]): void {
		this.see(reports.map(({ id }) => id));
		this.ids = reports.filter(({ status }) => status === 'open').map(({ id }) => id);
	}

	private see(ids: number[]): void {
		this.seen = Math.max(this.seen, ...ids);
		browserStorage().setItem(STORAGE_KEY, String(this.seen));
	}
}

export const openIssues = new OpenIssues();
