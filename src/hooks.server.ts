// src/hooks.server.ts
console.log('[hooks.server.ts] loaded');

import { building, dev } from '$app/environment';
import { error, type Handle, type HandleServerError, type ServerInit } from '@sveltejs/kit';
import { startWowRefreshSchedule } from '$lib/server/wow/schedule';
import { startScreenshotSyncSchedule } from '$lib/server/steamScreenshots';
import { ensureAnalyticsTable } from '$lib/server/analytics';
import { startCachePurgeSchedule } from '$lib/server/cacheHandler';
import { isAdminPath, isLocalRequest } from '$lib/server/adminAccess';

export const init: ServerInit = () => {
    if (building) return;
    startWowRefreshSchedule();
    startScreenshotSyncSchedule();
    startCachePurgeSchedule();
    ensureAnalyticsTable().catch((err) => console.error('[analytics] table setup failed:', err));
};

export const handle: Handle = ({ event, resolve }) => {
    // Answered as missing rather than forbidden, so the admin pages don't show up to outsiders.
    if (isAdminPath(event.url.pathname) && !isLocalRequest(event)) error(404, 'Not Found');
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