import { rateLimiter } from '$lib/server/rateLimit';

const MINUTE = 60 * 1000;

export const loginByIp = rateLimiter(20, 15 * MINUTE);
export const securityByUser = rateLimiter(10, 15 * MINUTE);
export const loginByEmail = rateLimiter(8, 15 * MINUTE);
export const providerStarts = rateLimiter(30, 15 * MINUTE);
export const signupByIp = rateLimiter(5, 60 * MINUTE);
export const guestByIp = rateLimiter(10, 60 * MINUTE);
export const emailByIp = rateLimiter(10, 60 * MINUTE);
export const emailByAddress = rateLimiter(3, 60 * MINUTE);

/** Like rateLimiter, but only wrong attempts count, so signing in often never locks anyone out. */
function failureLimiter(limit: number, windowMs: number) {
	const failures = new Map<string, { count: number; resetAt: number }>();
	return {
		blocked(key: string): boolean {
			const entry = failures.get(key);
			return !!entry && entry.resetAt > Date.now() && entry.count >= limit;
		},
		fail(key: string): void {
			const now = Date.now();
			if (failures.size > 1000) for (const [k, e] of failures) if (e.resetAt <= now) failures.delete(k);
			const entry = failures.get(key);
			if (!entry || entry.resetAt <= now) failures.set(key, { count: 1, resetAt: now + windowMs });
			else entry.count++;
		}
	};
}

export const twoStepByUser = failureLimiter(6, 15 * MINUTE);
