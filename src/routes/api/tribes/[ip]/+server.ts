// routes/api/tribes/[ip]/+server.ts
import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { cacheFetch } from '$lib/server/cacheHandler';
import { isKnownServer, queryServer, toLegacyDetail } from '$lib/server/tribes';
import { TTL } from '$lib/apiConfig';

const DEFAULT_PORT = 28001;

/** Accepts `ip` or `ip:port` for a public IPv4 address, so the endpoint can't be aimed at private networks. */
function parseAddress(param: string): string | null {
    const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?::(\d{1,5}))?$/.exec(param);
    if (!match) return null;

    const octets = match.slice(1, 5).map(Number);
    if (octets.some((o) => o > 255)) return null;

    const [a, b] = octets;
    const isPrivate =
        a === 0 ||
        a === 10 ||
        a === 127 ||
        a >= 224 ||
        (a === 100 && b >= 64 && b <= 127) ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168);
    if (isPrivate) return null;

    const port = match[5] ? Number(match[5]) : DEFAULT_PORT;
    if (port < 1 || port > 65535) return null;

    return `${octets.join('.')}:${port}`;
}

export const GET: RequestHandler = async ({ params }) => {
    const address = parseAddress(params.ip);
    if (!address) error(400, 'Invalid server address');
    if (!(await isKnownServer(address).catch(() => false))) error(404, 'Not a listed server');

    try {
        const server = await cacheFetch(
            'tribes',
            ['server', address],
            TTL.tribes.server,
            () => queryServer(address),
            false
        );
        return json(toLegacyDetail(server));
    } catch (err) {
        return json(
            { error: true, message: err instanceof Error ? err.message : 'Server query failed' },
            { status: 502 }
        );
    }
};