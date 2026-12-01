// src/hooks.server.ts
console.log('[hooks.server.ts] loaded');

import { building, dev } from '$app/environment';
import type { HandleServerError, ServerInit } from '@sveltejs/kit';
import { startWowRefreshSchedule } from '$lib/server/wow/schedule';
import { startScreenshotSyncSchedule } from '$lib/server/steamScreenshots';
import { ensureAnalyticsTable } from '$lib/server/analytics';

export const init: ServerInit = () => {
    if (building) return;
    startWowRefreshSchedule();
    startScreenshotSyncSchedule();
    ensureAnalyticsTable().catch((err) => console.error('[analytics] table setup failed:', err));
};

export const handleError: HandleServerError = ({ error }) => {
    console.error('[handleError]', error);
    // Stack traces show server paths and code, so visitors only get them in development.
    if (!dev) return { message: 'Internal error' };
    const err = error as Error | undefined;
    return {
        message: err?.message ?? 'Unknown error',
        stack: err?.stack ?? 'no stack',
    };
};