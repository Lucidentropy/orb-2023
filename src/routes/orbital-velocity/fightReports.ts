import type { FightReport } from '$lib/types/orbitalVelocity';
import type { NpcCombat } from './npcCombat';
import type { Shots } from './shots';

/** The least time between two reports, and between two lists of ships while nothing about it changes, in ms. */
const REPORT_MS = 90;
const LIST_MS = 3000;

/** What the others in the system are told about the fights that this browser runs. */
export class FightReports {
	private list = Date.now();
	private listed = '';
	private listedAt = -Infinity;
	private sentAt = -Infinity;

	/** What to send now, if there's anything. */
	next(
		now: number,
		combat: NpcCombat,
		shots: Shots,
		aim: string | null,
		out: boolean
	): FightReport | undefined {
		if (now - this.sentAt < REPORT_MS) return undefined;
		const { ships, moves, shots: fired, plots, broadsides } = combat.report();
		const own = shots.takeFired();
		const plotted = shots.takePlotted();
		const broadside = shots.takeBroadside();
		const hits = combat.takeHits();
		const listed = JSON.stringify(ships);
		const changed = listed !== (this.listed || '[]');
		if (!changed && !ships.length && !own.length && !hits.length && !combat.chased)
			return undefined;
		this.sentAt = now;
		const relist = changed || (ships.length > 0 && now - this.listedAt > LIST_MS);
		if (relist) {
			this.list++;
			this.listed = listed;
			this.listedAt = now;
		}
		return {
			list: this.list,
			...(relist ? { ships } : {}),
			...(hits.length ? { hits } : {}),
			moves,
			shots: fired,
			own,
			...(plotted.length ? { plotted } : {}),
			...(broadside ? { broadside } : {}),
			...(plots.length ? { plots } : {}),
			...(broadsides.length ? { broadsides } : {}),
			aim,
			out
		};
	}

	/** Starts over, as in another system or with nobody else around. */
	forget(combat: NpcCombat, shots: Shots): void {
		this.listed = '';
		shots.takeFired();
		shots.takePlotted();
		shots.takeBroadside();
		combat.takeHits();
	}
}
