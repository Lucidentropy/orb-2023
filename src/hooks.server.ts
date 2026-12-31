// src/hooks.server.ts
console.log('[hooks.server.ts] loaded');

import { building, dev } from '$app/environment';
import { redirect, type Handle, type HandleServerError, type ServerInit } from '@sveltejs/kit';
import { startWowRefreshSchedule } from '$lib/server/wow/schedule';
import { startScreenshotSyncSchedule } from '$lib/server/steamScreenshots';
import { ensureAnalyticsTable } from '$lib/server/analytics';
import { startCachePurgeSchedule } from '$lib/server/cacheHandler';
import { isAdminPath, isLocalOnlyPath, isLocalRequest, isLocalhostRequest, isOwner, isOwnerPath, pathPermission } from '$lib/server/adminAccess';
import { SANDBOX_PATH, SHIP_CREATOR_PATH, SHIP_STUDIO_PATH } from '$lib/data/orbitalVelocity/screens';
import { ovRights } from '$lib/server/games/ovRights';
import { UUID } from '$lib/server/inputs';
import { isCrossSiteForm } from '$lib/server/crossSite';
import { notFound } from '$lib/server/notFound';
import { can } from '$lib/types/auth';
import { runMigrations } from '$lib/server/migrate';
import { purgeSessionsAndGuests } from '$lib/server/admin/jobsPanel';
import { runJob } from '$lib/server/jobs';
import { orbotAutostart, startOrbot, stopOrbot } from '$lib/server/orbot/client';
import { tribesMapGuide } from '$lib/server/tribesMapGuide';
import { attachGameHubOnListen, closeGameConnections } from '$lib/server/games/hub';
import {
    SESSION_COOKIE,
    deleteSessionCookie,
    setSessionCookie,
    validateSessionToken
} from '$lib/server/auth/session';

const SESSION_PURGE_MS = 6 * 60 * 60 * 1000;

export const init: ServerInit = async () => {
    if (building) return;
    attachGameHubOnListen();
    ensureAnalyticsTable().catch((err) => console.error('[analytics] table setup failed:', err));
    await runMigrations();
    startWowRefreshSchedule();
    startScreenshotSyncSchedule();
    startCachePurgeSchedule();
    setInterval(() => void runJob('session-purge', purgeSessionsAndGuests), SESSION_PURGE_MS).unref();
    if (orbotAutostart()) void startOrbot('autostart');
    // adapter-node emits this on SIGINT/SIGTERM, so Orbot leaves Discord cleanly when the site stops.
    process.once('sveltekit:shutdown', () => void stopOrbot('Site shutting down'));
    process.once('sveltekit:shutdown', closeGameConnections);
};

export const handle: Handle = async ({ event, resolve }) => {
    if (isCrossSiteForm(event.request, event.url)) return new Response('Cross-site form submissions are forbidden', { status: 403 });
    // Old PHP-era links: /about.php -> /about, /index.php -> /, query string kept.
    const { pathname, search } = event.url;
    if (pathname.endsWith('.php') && !/^\/forums(?:\/|$)/.test(pathname)) {
        const base = pathname.slice(0, -4).replace(/\/index$/, '') || '/';
        redirect(301, base + search);
    }

    const mapGuide = await tribesMapGuide(event);
    if (mapGuide) return mapGuide;

    event.locals.user = null;
    event.locals.session = null;
    const token = event.cookies.get(SESSION_COOKIE);
    if (token) {
        try {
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
    if (event.route.id === '/admin/dashboard/users/[id]' && !UUID.test(event.params.id ?? '')) return notFound(event);
    // Answered as missing rather than forbidden, so the admin pages don't show up to outsiders.
    // Reading needs admin.view; anything else (form actions, API writes) needs admin.manage.
    if (isAdminPath(event.route.id ?? '')) {
        const read = event.request.method === 'GET' || event.request.method === 'HEAD';
        const { user } = event.locals;
        const allowed = read ? isLocalRequest(event) || can(user, 'admin.view') : can(user, 'admin.manage');
        if (!allowed) return notFound(event);
    }

    if (isOwnerPath(event.route.id ?? '') && !isOwner(event)) return notFound(event);
    if (isLocalOnlyPath(event.route.id ?? '') && !isLocalhostRequest(event)) return notFound(event);
    if (pathname === SANDBOX_PATH && !isLocalhostRequest(event)) return notFound(event);
    if ((event.route.id === SHIP_CREATOR_PATH || event.route.id === SHIP_STUDIO_PATH) && !ovRights(event).create) return notFound(event);
    const needed = pathPermission(event.route.id ?? '');
    if (needed && !isLocalhostRequest(event) && !can(event.locals.user, needed)) return notFound(event);
    if (event.route.id === '/api/wow/character/refresh' && !isLocalRequest(event)) return notFound(event);

    if (/^\/(?:reset-password|verify-email|auth)(?:\/|$)/.test(event.route.id ?? '')) {
        event.setHeaders({ 'referrer-policy': 'no-referrer', 'cache-control': 'no-store' });
    }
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
