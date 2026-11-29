// src/hooks.server.ts
console.log('[hooks.server.ts] loaded');

import { building } from '$app/environment';
import type { HandleServerError, ServerInit } from '@sveltejs/kit';
import { startWowRefreshSchedule } from '$lib/server/wow/schedule';

export const init: ServerInit = () => {
    if (!building) startWowRefreshSchedule();
};

export const handleError: HandleServerError = ({ error }) => {
    console.error('[handleError]', error);
    const err = error as any;
    return {
        message: err?.message ?? 'Unknown error',
        stack: err?.stack ?? 'no stack',
    };
};