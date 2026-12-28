import type { ConnectionReport } from '$lib/client/connectionMeter';
import { GRAPH_HEIGHT, GRAPH_WIDTH, OTHER, SCRIPT, STEADY } from './frameGraph';

const SECONDS = 30;
const SLICE_MS = (SECONDS * 1000) / GRAPH_WIDTH;

interface Slice {
	at: number;
	trip: number;
	color: string;
}

/**
 * Graphs how long each answer took over the last 30 seconds, higher being slower. It's orange when
 * clearly above usual, and red while an answer is overdue or the connection is down.
 */
export class LatencyGraph {
	private slices = new Array<Slice | undefined>(GRAPH_WIDTH);
	private filled = -1;
	private last: ConnectionReport | null = null;
	private color = OTHER;
	private usual: number | null = null;

	/** Fills the graph up to now. It stays empty until there's been a connection. */
	record(now: number, connection: ConnectionReport | null): void {
		if (connection !== this.last) {
			this.last = connection;
			this.color = connection && !connection.overdue ? this.judge(connection.latest) : OTHER;
		}
		if (this.usual === null) return;
		const trip = connection?.latest ?? Infinity;
		const last = Math.floor(now / SLICE_MS);
		for (let at = Math.max(this.filled + 1, last - GRAPH_WIDTH + 1, 0); at <= last; at++)
			this.slices[at % GRAPH_WIDTH] = { at, trip, color: this.color };
		this.filled = last;
	}

	private judge(trip: number): string {
		this.usual ??= trip;
		const high = trip > this.usual * 1.5 + 10;
		this.usual += (trip - this.usual) * (high ? 0.01 : 0.05);
		return high ? SCRIPT : STEADY;
	}

	draw(ctx: CanvasRenderingContext2D, x: number, y: number, now: number): void {
		const top = Math.max(100, (this.usual ?? 0) * 3);
		const last = Math.floor(now / SLICE_MS);
		for (const slice of this.slices) {
			if (!slice || last - slice.at >= GRAPH_WIDTH) continue;
			const height = Math.max(1, Math.min(1, slice.trip / top) * GRAPH_HEIGHT);
			ctx.fillStyle = slice.color;
			ctx.fillRect(x + GRAPH_WIDTH - 1 - (last - slice.at), y + GRAPH_HEIGHT - height, 1, height);
		}
		ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
		for (const ms of [50, 100])
			if (ms < top - 5)
				ctx.fillRect(x, Math.round(y + GRAPH_HEIGHT * (1 - ms / top)), GRAPH_WIDTH, 1);
	}
}
