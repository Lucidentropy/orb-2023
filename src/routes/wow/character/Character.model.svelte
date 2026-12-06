<script lang="ts" module>
    // The viewer is Wowhead's own script. It expects jQuery and two helpers on window.WH,
    // all loaded once and only when a model is first shown.
    const SCRIPTS = [
        'https://code.jquery.com/jquery-3.7.1.min.js',
        'https://wow.zamimg.com/modelviewer/live/viewer/viewer.min.js'
    ];
    const CONTENT_PATH = '/api/wow/modelviewer/';

    interface ZamViewer {
        destroy(): void;
        renderer?: { actors?: { isLoaded?: () => boolean }[] };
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
        ready = $bindable(false)
    }: {
        realm?: string;
        name?: string;
        /** Shows an NPC in place of a character. */
        npcDisplayId?: number;
        fallbackUrl?: string | null;
        ready?: boolean;
    } = $props();

    const LOAD_TIMEOUT = 30000;
    const NPC_MODEL_TYPE = 8;

    let container: HTMLDivElement;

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
        // Pandaren share the neutral race's model files.
        const race = model.race === 25 || model.race === 26 ? 24 : model.race;
        const modelId = race * 2 - 1 + model.gender;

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

        function cleanup() {
            clearInterval(poll);
            try {
                viewer?.destroy();
            } catch {
                // A half-built viewer can throw while being torn down.
            }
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

            // Keep showing the static render until the model and its gear have arrived.
            const started = Date.now();
            poll = setInterval(() => {
                const actor = viewer?.renderer?.actors?.[0];
                if (actor?.isLoaded?.()) {
                    clearInterval(poll);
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
            cleanup();
        };
    });
</script>

<!-- Static render: shown while loading, and kept if the 3D model can't be shown -->
{#if !ready && fallbackUrl}
    <div
        class="absolute inset-0 pointer-events-none"
        style="background-image: url('{fallbackUrl}'); background-size: 120%; background-repeat: no-repeat; background-position: center 60%;"
    ></div>
{/if}

<div
    bind:this={container}
    class="absolute inset-0 overflow-hidden cursor-grab active:cursor-grabbing"
    class:invisible={!ready}
></div>
