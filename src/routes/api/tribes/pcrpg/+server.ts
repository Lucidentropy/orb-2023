// routes/api/tribes/pcrpg/+server.ts
import type { RequestHandler } from './$types';
import { cacheFetch } from '$lib/server/cacheHandler';
import { TRIBES_EMBEDS, queryServer } from '$lib/server/tribes';
import type { TribesEmbedConfig, TribesEmbedStatus } from '$lib/types/tribes';
import { TTL } from '$lib/apiConfig';

const EMBED = TRIBES_EMBEDS.pcrpg;

/**
 * Runs on the host site: draws the server status button and opens the server modal in a full-screen iframe.
 * Serialized with toString(), so it must not reference anything outside its own body.
 */
function embed(cfg: TribesEmbedConfig) {
    const script = document.currentScript as HTMLScriptElement | null;
    const origin = script?.src ? new URL(script.src).origin : cfg.origin;

    let mount = document.getElementById(cfg.mountId);
    if (!mount) {
        mount = document.createElement('div');
        if (script?.parentNode) script.after(mount);
        else document.body.append(mount);
    }

    const css = [
        ':host{display:inline-block}',
        'button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:10px;padding:8px 14px;',
        'background:#000;color:#d88e00;border:1px solid #3cec07;box-shadow:0 0 8px #000;',
        'font:bold 14px/1.3 Arial,Helvetica,sans-serif;cursor:pointer}',
        'button:hover:not([disabled]),button:focus-visible{color:#fff;outline:1px dashed #ffd07b;outline-offset:2px}',
        'button[disabled]{cursor:default;opacity:.75}',
        '.dot{width:10px;height:10px;border-radius:50%;background:#3cec07;flex:none}',
        '.dot.off{background:#c00}',
        '.count{color:#ffd07b;font-weight:normal}'
    ].join('');

    const root = mount.shadowRoot ?? mount.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${css}</style><button type="button"><span class="dot"></span><span class="name"></span><span class="count"></span></button>`;

    const button = root.querySelector('button') as HTMLButtonElement;
    const dot = root.querySelector('.dot') as HTMLSpanElement;
    const nameEl = root.querySelector('.name') as HTMLSpanElement;
    const countEl = root.querySelector('.count') as HTMLSpanElement;

    function setUnavailable(label: string) {
        dot.classList.add('off');
        nameEl.textContent = cfg.name;
        countEl.textContent = label;
        button.disabled = true;
        button.setAttribute('aria-label', `${cfg.name} ${label}`);
    }

    if (!cfg.status) {
        setUnavailable('offline');
        return;
    }

    const serverName = cfg.status.name || cfg.name;
    nameEl.textContent = serverName;
    countEl.textContent = `${cfg.status.players} online`;
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute(
        'aria-label',
        `${serverName}, ${cfg.status.players} players online. Open server browser`
    );

    let overlay: HTMLDivElement | null = null;
    let frame: HTMLIFrameElement | null = null;
    let timer = 0;

    function close() {
        clearTimeout(timer);
        const current = overlay;
        overlay = null;
        frame = null;
        if (current) setTimeout(() => current.remove(), 150);
        button.focus();
    }

    function fail() {
        close();
        setUnavailable('server browser unavailable');
    }

    window.addEventListener('message', (event) => {
        if (event.origin !== origin || !frame || event.source !== frame.contentWindow) return;
        const data = event.data as { source?: string; type?: string } | null;
        if (!data || data.source !== 'orb-tribes') return;

        if (data.type === 'ready') {
            clearTimeout(timer);
            if (overlay) overlay.style.background = 'transparent';
            frame.focus();
        } else if (data.type === 'close') {
            close();
        } else if (data.type === 'error') {
            fail();
        }
    });

    window.addEventListener('keydown', (event) => {
        if (overlay && event.key === 'Escape') close();
    });

    button.addEventListener('click', () => {
        if (overlay) return;

        overlay = document.createElement('div');
        overlay.style.cssText =
            'position:fixed!important;inset:0!important;z-index:2147483647!important;margin:0!important;padding:0!important;border:0!important;' +
            'background:rgba(0,0,0,.6);transition:background .2s';
        overlay.addEventListener('click', close);

        frame = document.createElement('iframe');
        frame.src = origin + cfg.framePath;
        frame.title = `${cfg.name} server browser`;
        frame.setAttribute('allowtransparency', 'true');
        frame.style.cssText =
            'display:block!important;width:100%!important;height:100%!important;border:0!important;margin:0!important;' +
            'background:transparent!important;color-scheme:normal!important';
        frame.addEventListener('error', fail);

        overlay.append(frame);
        document.body.append(overlay);
        timer = window.setTimeout(fail, 10000);
    });
}

export const GET: RequestHandler = async ({ url }) => {
    let status: TribesEmbedStatus | null = null;
    try {
        const server = await cacheFetch(
            'tribes',
            ['server', EMBED.address],
            TTL.tribes.server,
            () => queryServer(EMBED.address),
            false
        );
        status = { name: server.name, players: server.numPlayers, maxPlayers: server.maxPlayers };
    } catch {
        status = null;
    }

    const config: TribesEmbedConfig = {
        origin: url.origin,
        framePath: EMBED.framePath,
        mountId: EMBED.mountId,
        name: EMBED.name,
        status
    };

    return new Response(`(${embed.toString()})(${JSON.stringify(config)});`, {
        headers: {
            'content-type': 'application/javascript; charset=utf-8',
            'cache-control': 'public, max-age=30',
            'access-control-allow-origin': '*'
        }
    });
};