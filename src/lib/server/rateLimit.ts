/**
 * Allows `limit` calls per key in each `windowMs`, counted in memory. Returns a check that is
 * true while the key is under its limit. Counts reset when the server restarts.
 */
export function rateLimiter(limit: number, windowMs: number) {
	const windows = new Map<string, { count: number; resetAt: number }>();
	let nextSweep = 0;

	return (key: string): boolean => {
		const now = Date.now();
		// Finished windows are dropped now and then, so the map only holds recent keys.
		if (now >= nextSweep) {
			for (const [k, w] of windows) if (w.resetAt <= now) windows.delete(k);
			nextSweep = now + windowMs;
		}

		const current = windows.get(key);
		if (!current || current.resetAt <= now) {
			windows.set(key, { count: 1, resetAt: now + windowMs });
			return true;
		}
		current.count++;
		return current.count <= limit;
	};
}
