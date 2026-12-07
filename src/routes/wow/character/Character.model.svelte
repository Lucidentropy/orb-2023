<script lang="ts" module>
    // The viewer is Wowhead's own script. It expects jQuery and two helpers on window.WH,
    // all loaded once and only when a model is first shown.
    const SCRIPTS = [
        'https://code.jquery.com/jquery-3.7.1.min.js',
        'https://wow.zamimg.com/modelviewer/live/viewer/viewer.min.js'
    ];
    const CONTENT_PATH = '/api/wow/modelviewer/';
    // Viewer model ids by race as [male, female], for races added after the numbering stopped lining up.
    const NEWER_RACE_MODELS: Record<number, [number, number]> = {
        84: [195, 196], // Earthen
        85: [195, 196],
        91: [200, 201] // Haranir
    };
    // Characters start turned slightly to one side; a pet beside them turns the same way.
    export const START_TURN = -0.35;

    interface ZamActor {
        isLoaded?: () => boolean;
        setAnimation?: (name: string) => void;
        setAnimPaused?: (paused: boolean) => void;
        getNumAnimations?: () => number;
        getAnimation?: (index: number) => string;
    }

    interface ZamRenderer {
        actors?: ZamActor[];
        azimuth: number;
        zenith: number;
        zoom?: { target: number; current: number };
    }

    interface ZamViewer {
        destroy(): void;
        renderer?: ZamRenderer;
    }

    type ViewerWindow = Window & {
        WH?: { debug?: () => void; WebP?: { getImageExtension: () => string } };
        ZamModelViewer?: new (options: object) => Promise<ZamViewer>;
        jQuery?: (el: HTMLElement) => unknown;
    };

    let scriptsReady: Promise<void> | null = null;

    function loadScript(src: string) {
        return new Promise<void>((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = () => resolve();
            script.onerror = () => {
                script.remove();
                reject(new Error(`Could not load ${src}`));
            };
            document.head.appendChild(script);
        });
    }

    function loadViewer() {
        scriptsReady ??= (async () => {
            // Wowhead's tooltips script shares window.WH, so only fill in what's missing.
            const w = window as ViewerWindow;
            w.WH ??= {};
            w.WH.debug ??= () => {};
            w.WH.WebP ??= { getImageExtension: () => '.webp' };
            for (const src of SCRIPTS) await loadScript(src);
        })().catch((e) => {
            scriptsReady = null;
            throw e;
        });
        return scriptsReady;
    }
</script>

<script lang="ts">
    let {
        realm,
        name,
        npcDisplayId,
        fallbackUrl = null,
        animation = 'Stand',
        paused = false,
        animations = $bindable([]),
        ready = $bindable(false),
        startTurn,
        startZoom
    }: {
        realm?: string;
        name?: string;
        /** Shows an NPC in place of a character. */
        npcDisplayId?: number;
        fallbackUrl?: string | null;
        animation?: string;
        paused?: boolean;
        /** Every animation the loaded model has, filled in once it is ready. */
        animations?: string[];
        ready?: boolean;
        /** Overrides the starting camera; NPCs otherwise keep the viewer's own framing. */
        startTurn?: number;
        startZoom?: number;
    } = $props();

    const LOAD_TIMEOUT = 30000;
    // Characters start a little closer than the viewer's default framing.
    const START_ZOOM = 0.75;
    const NPC_MODEL_TYPE = 8;

    let container: HTMLDivElement;
    let current: ZamViewer | null = null;
    let home: { azimuth: number; zenith: number; zoom: number } | null = null;
    let tween = 0;

    const actor = () => current?.renderer?.actors?.[0];

    /** Eases the camera to an angle and zoom over a short moment. */
    function easeCamera(to: { azimuth?: number; zenith?: number; zoom?: number }, ms = 450) {
        const r = current?.renderer;
        if (!r) return;
        cancelAnimationFrame(tween);
        const from = { azimuth: r.azimuth, zenith: r.zenith, zoom: r.zoom?.target ?? 0 };
        const start = performance.now();
        const step = (now: number) => {
            const t = Math.min(1, (now - start) / ms);
            const k = 1 - (1 - t) ** 3;
            if (to.azimuth !== undefined) r.azimuth = from.azimuth + (to.azimuth - from.azimuth) * k;
            if (to.zenith !== undefined) r.zenith = from.zenith + (to.zenith - from.zenith) * k;
            if (to.zoom !== undefined && r.zoom) r.zoom.target = from.zoom + (to.zoom - from.zoom) * k;
            if (t < 1) tween = requestAnimationFrame(step);
        };
        tween = requestAnimationFrame(step);
    }

    export function turn(radians: number) {
        const r = current?.renderer;
        if (r) easeCamera({ azimuth: r.azimuth + radians });
    }

    export function resetView() {
        if (home) easeCamera(home);
    }

    $effect(() => {
        if (ready) actor()?.setAnimation?.(animation);
    });

    $effect(() => {
        if (ready) actor()?.setAnimPaused?.(paused);
    });

    async function getJson(url: string, signal: AbortSignal) {
        const res = await fetch(url, { signal });
        if (!res.ok) throw new Error(`${res.status} ${url}`);
        return res.json();
    }

    async function characterOptions(query: string, signal: AbortSignal) {
        const [model] = await Promise.all([
            getJson(`/api/wow/character/model?${query}`, signal),
            loadViewer()
        ]);

        // The viewer's id for a race and gender pair. Alliance (25) and Horde (26)
        // Pandaren share the neutral race's model files; newer races break the pattern.
        const race = model.race === 25 || model.race === 26 ? 24 : model.race;
        const modelId = NEWER_RACE_MODELS[race]?.[model.gender] ?? race * 2 - 1 + model.gender;

        // Blizzard also lists options for other forms and mounts; keep this body's only.
        const meta = await getJson(`${CONTENT_PATH}meta/charactercustomization/${modelId}.json`, signal);
        const known = new Set((meta.data ?? meta).Options.map((o: { Id: number }) => o.Id));

        return {
            models: { id: modelId, type: 16 },
            charCustomization: {
                options: model.customizations.filter((c: { optionId: number }) => known.has(c.optionId))
            },
            items: model.items
        };
    }

    async function npcOptions(id: number) {
        await loadViewer();
        return { models: { id, type: NPC_MODEL_TYPE } };
    }

    $effect(() => {
        const npc = npcDisplayId;
        if (!npc && (!realm || !name)) return;
        const query = `realm=${encodeURIComponent(realm ?? '')}&name=${encodeURIComponent(name ?? '')}`;

        const ctrl = new AbortController();
        const host = document.createElement('div');
        let viewer: ZamViewer | null = null;
        let poll: ReturnType<typeof setInterval> | undefined;
        ready = false;
        animations = [];

        function cleanup() {
            clearInterval(poll);
            try {
                viewer?.destroy();
            } catch {
                // A half-built viewer can throw while being torn down.
            }
            if (current === viewer) current = null;
            viewer = null;
            host.remove();
        }

        (async () => {
            if (!document.createElement('canvas').getContext('webgl')) return;

            const options = await (npc ? npcOptions(npc) : characterOptions(query, ctrl.signal));

            const { clientWidth: width, clientHeight: height } = container;
            if (ctrl.signal.aborted || !width || !height) return;

            host.style.width = '100%';
            // The container is an empty div left to the viewer, so Svelte has nothing in it to lose track of.
            // eslint-disable-next-line svelte/no-dom-manipulating
            container.appendChild(host);

            const w = window as ViewerWindow;
            const Viewer = w.ZamModelViewer;
            if (!Viewer || !w.jQuery) throw new Error('Model viewer script did not load');
            viewer = await new Viewer({
                type: 2,
                contentPath: CONTENT_PATH,
                container: w.jQuery(host),
                aspect: width / height,
                hd: true,
                ...options
            });
            if (ctrl.signal.aborted) return cleanup();

            // Keep showing the static render until the model, its gear and textures have all
            // arrived and stayed that way for a moment, so it fades in whole rather than in pieces.
            const started = Date.now();
            let settled = 0;
            poll = setInterval(() => {
                const loaded = viewer?.renderer?.actors?.[0];
                const done = !!loaded?.isLoaded?.();
                settled = done ? settled + 1 : 0;
                if (settled >= 4 && viewer?.renderer && loaded) {
                    clearInterval(poll);
                    const r = viewer.renderer;
                    const turnBy = startTurn ?? (npc ? 0 : START_TURN);
                    const zoomBy = startZoom ?? (npc ? 0 : START_ZOOM);
                    r.azimuth += turnBy;
                    if (r.zoom) r.zoom.current = r.zoom.target += zoomBy;
                    current = viewer;
                    home = { azimuth: r.azimuth, zenith: r.zenith, zoom: r.zoom?.target ?? 0 };
                    const names = new Set<string>();
                    for (let i = 0; i < (loaded.getNumAnimations?.() ?? 0); i++) {
                        const anim = loaded.getAnimation?.(i);
                        if (anim) names.add(anim);
                    }
                    animations = [...names];
                    ready = true;
                } else if (Date.now() - started > LOAD_TIMEOUT) {
                    cleanup();
                }
            }, 250);
        })().catch((e) => {
            if (ctrl.signal.aborted) return;
            console.warn('3D model unavailable, showing the static render instead.', e);
            cleanup();
        });

        return () => {
            ctrl.abort();
            cancelAnimationFrame(tween);
            cleanup();
        };
    });
</script>

<!-- Static render: shown while loading, then faded out under the 3D model -->
{#if fallbackUrl}
    <div
        class="absolute inset-0 pointer-events-none transition-opacity duration-700 ease-out"
        class:opacity-0={ready}
        style="background-image: url('{fallbackUrl}'); background-size: auto 110%; background-repeat: no-repeat; background-position: center 60%;"
    ></div>
{/if}

<div
    bind:this={container}
    class="absolute inset-0 overflow-hidden cursor-grab active:cursor-grabbing transition-opacity duration-1000 ease-out"
    class:opacity-0={!ready}
    class:pointer-events-none={!ready}
></div>
