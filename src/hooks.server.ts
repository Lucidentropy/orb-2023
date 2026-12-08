// src/hooks.server.ts
console.log('[hooks.server.ts] loaded');

import { building, dev } from '$app/environment';
import { error, type Handle, type HandleServerError, type ServerInit } from '@sveltejs/kit';
import { startWowRefreshSchedule } from '$lib/server/wow/schedule';
import { startScreenshotSyncSchedule } from '$lib/server/steamScreenshots';
import { ensureAnalyticsTable } from '$lib/server/analytics';
import { startCachePurgeSchedule } from '$lib/server/cacheHandler';
import { isAdminPath, isLocalRequest } from '$lib/server/adminAccess';
import { roleAtLeast } from '$lib/types/auth';
import { runMigrations } from '$lib/server/migrate';
import { purgeSessionsAndGuests } from '$lib/server/admin/jobsPanel';
import { runJob } from '$lib/server/jobs';
import {
    SESSION_COOKIE,
    deleteSessionCookie,
    setSessionCookie,
    validateSessionToken
} from '$lib/server/auth/session';

const SESSION_PURGE_MS = 6 * 60 * 60 * 1000;

export const init: ServerInit = () => {
    if (building) return;
    ensureAnalyticsTable().catch((err) => console.error('[analytics] table setup failed:', err));
    // Jobs record their runs in the database, so they start once its tables are in place.
    runMigrations()
        .catch((err) => console.error('[migrate] failed:', err))
        .finally(() => {
            startWowRefreshSchedule();
            startScreenshotSyncSchedule();
            startCachePurgeSchedule();
            setInterval(() => void runJob('session-purge', purgeSessionsAndGuests), SESSION_PURGE_MS).unref();
        });
};

export const handle: Handle = async ({ event, resolve }) => {
    event.locals.user = null;
    event.locals.session = null;
    const token = event.cookies.get(SESSION_COOKIE);
    if (token) {
        try {
            await runMigrations();
            const result = await validateSessionToken(token);
            if (result) {
                event.locals.user = result.user;
                event.locals.session = result.session;
                setSessionCookie(event.cookies, token, result.session.expiresAt);
            } else {
                deleteSessionCookie(event.cookies);
            }
        } catch (err) {
            // A database outage shows the page signed out rather than failing it.
            console.error('[auth] session lookup failed:', err);
        }
    }
    // Answered as missing rather than forbidden, so the admin pages don't show up to outsiders.
    if (isAdminPath(event.url.pathname) && !isLocalRequest(event) && !roleAtLeast(event.locals.user?.role, 'admin'))
        error(404, 'Not Found');

    return resolve(event);
};

export const handleError: HandleServerError = ({ error, status, message }) => {
    // Unmatched routes come through here too; they aren't server faults.
    if (status === 404) return { message };
    console.error('[handleError]', error);
    // Stack traces show server paths and code, so visitors only get them in development.
    if (!dev) return { message: 'Internal error' };
    const err = error as Error | undefined;
    return {
        message: err?.message ?? 'Unknown error',
        stack: err?.stack ?? 'no stack',
    };
};
