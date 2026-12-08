import { rateLimiter } from '$lib/server/rateLimit';

const MINUTE = 60 * 1000;

export const loginByIp = rateLimiter(20, 15 * MINUTE);
export const loginByEmail = rateLimiter(8, 15 * MINUTE);
export const signupByIp = rateLimiter(5, 60 * MINUTE);
export const emailByIp = rateLimiter(10, 60 * MINUTE);
export const emailByAddress = rateLimiter(3, 60 * MINUTE);
