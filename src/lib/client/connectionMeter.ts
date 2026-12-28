/** How often `tick` has to be called. */
export const METER_TICK_MS = 25;
const PING_MS = 500;
/** About the last 5 seconds' worth. */
const KEPT = 10;
/** A tick this long after the last one means the page was busy in between. */
const LATE_MS = METER_TICK_MS * 2;
/** Answers can still come in this long after the page was busy. */
const CATCH_UP_MS = 150;

/** How long the server takes to answer, in milliseconds. */
export interface LatencyReport {
	/** The average round trip lately, or the wait for an answer once that's longer. */
	latency: number;
	/** The last answer's own round trip, or the wait for the next while it's overdue. */
	latest: number;
	/** How much one round trip differs from the next, on average. */
	jitter: number;
	/** The slowest round trip lately. */
	worst: number;
	/** Whether `latency` is the wait for an answer that hasn't come yet. */
	overdue: boolean;
}

/** How much goes one way each second. */
export interface TrafficRate {
	messages: number;
	characters: number;
}

export interface ConnectionReport extends LatencyReport {
	heard: TrafficRate;
	sent: TrafficRate;
	/** When this connection opened, by `performance.now()`. */
	openedAt: number;
	/** How often the connection has dropped since the page loaded. */
	drops: number;
}

const RATE_MS = 2000;

/** Counts the messages going one way. */
export class TrafficMeter {
	private messages = 0;
	private characters = 0;
	private last: TrafficRate = { messages: 0, characters: 0 };

	constructor(private since: number) {}

	count(text: string): void {
		this.messages++;
		this.characters += text.length;
	}

	/** The rate over the last 2 seconds or so. */
	rate(now: number): TrafficRate {
		const elapsed = now - this.since;
		if (elapsed < RATE_MS) return this.last;
		const seconds = elapsed / 1000;
		this.last = { messages: this.messages / seconds, characters: this.characters / seconds };
		this.since = now;
		this.messages = this.characters = 0;
		return this.last;
	}
}

const average = (all: number[]) => all.reduce((sum, one) => sum + one, 0) / (all.length || 1);

/** Times round trips to the server, leaving out what a slow or frozen page adds to them. */
export class ConnectionMeter {
	private trips: number[] = [];
	private last: LatencyReport = { latency: 0, latest: 0, jitter: 0, worst: 0, overdue: false };
	private sentAt: number | null = null;
	private due = 0;
	private waited = 0;
	private tellAt = 0;
	/** An answer from before this would have been seen by now. */
	private clearAt: number;
	private busyUntil = 0;

	constructor(
		private tickedAt: number,
		private ask: () => void,
		private tell: (report: LatencyReport) => void
	) {
		this.clearAt = tickedAt;
	}

	tick(now: number): void {
		const gap = now - this.tickedAt;
		if (gap > LATE_MS) {
			this.clearAt = this.tickedAt;
			this.busyUntil = now + CATCH_UP_MS;
		} else if (now >= this.busyUntil) this.clearAt = now;
		this.tickedAt = now;
		if (this.sentAt === null) {
			if (now < this.due) return;
			this.sentAt = now;
			this.due = now + PING_MS;
			this.waited = 0;
			this.tellAt = PING_MS;
			this.ask();
			return;
		}
		this.waited += Math.min(gap, LATE_MS);
		if (this.waited < this.tellAt) return;
		this.tellAt += PING_MS;
		const { waited, last } = this;
		if (waited > last.latency)
			this.report({
				...last,
				latency: waited,
				latest: waited,
				worst: Math.max(last.worst, waited),
				overdue: true
			});
	}

	answered(now: number): void {
		if (this.sentAt === null) return;
		const most = now - this.sentAt;
		const held = Math.max(0, now - this.clearAt - METER_TICK_MS);
		const least = Math.max(0, most - held);
		const usual = this.trips.length ? average(this.trips) : least;
		this.sentAt = null;
		const latest = Math.min(most, Math.max(least, usual));
		this.trips = [...this.trips, latest].slice(-KEPT);
		this.report({
			latency: average(this.trips),
			latest,
			jitter: average(this.trips.slice(1).map((one, i) => Math.abs(one - this.trips[i]))),
			worst: Math.max(...this.trips),
			overdue: false
		});
	}

	private report(report: LatencyReport): void {
		this.last = report;
		this.tell(report);
	}
}
