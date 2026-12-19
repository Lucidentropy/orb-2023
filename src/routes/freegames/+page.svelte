<PageMeta
	title="Free Games"
	description="Free PC games to keep, available right now on Epic, GOG, Steam, itch.io and more."
/>

<script lang="ts">
    // routes/free-games/+page.svelte
    import PageMeta from '$lib/components/PageMeta.svelte';
    import Container from '$lib/ThemeHandler.svelte';
    import PageHeader from '$lib/components/PageHeader.svelte';
    import Icon from 'svelte-awesome';
    import { faClock, faGift, faUsers } from '@fortawesome/free-solid-svg-icons';
    import { faAmazon, faItchIo, faSteam } from '@fortawesome/free-brands-svg-icons';
    import { faEpicGames, faGog, PLATFORM_ICONS } from '$lib/data/freegames/stores';
    import type { StoreGame } from '$lib/types/freegames';
    import { onMount } from 'svelte';

    let { data } = $props();

    let showDlc = $state(false);

    let brokenImages = $state(new Set<string>());
    const VISIT_KEY = 'freegames:visit';
    const VISIT_LENGTH_MS = 5 * 60 * 1000;
    let newIds = $state(new Set<string>());

    interface Visit {
        ids: string[];
        previous: string[];
        startedAt: number;
    }

    /**
     * Marks games missing from the previous visit as new. Reloads within five minutes count as the
     * same visit, so the tags stay until then.
     */
    onMount(() => {
        const ids = [data.epic, data.gog, data.steam, data.itch, data.amazon, data.other].flat().map((g) => g.id);
        try {
            const stored = localStorage.getItem(VISIT_KEY);
            const visit: Visit | null = stored ? JSON.parse(stored) : null;
            if (!visit) {
                localStorage.setItem(VISIT_KEY, JSON.stringify({ ids, previous: ids, startedAt: Date.now() }));
                return;
            }
            const ongoing = Date.now() - visit.startedAt < VISIT_LENGTH_MS;
            const previous = ongoing ? visit.previous : visit.ids;
            const seen = new Set(previous);
            newIds = new Set(ids.filter((id) => !seen.has(id)));
            if (!ongoing) {
                localStorage.setItem(VISIT_KEY, JSON.stringify({ ids, previous, startedAt: Date.now() }));
            }
        } catch {
            // Storage blocked or corrupt: nothing is marked new.
        }
    });

    interface Section {
        name: string;
        icon: typeof faSteam;
        games: StoreGame[];
        url: string | null;
        note?: string;
        source?: { name: string; url: string };
        hiddenDlc: number;
    }

    const sections = $derived(
        [
            { name: 'Epic Games Store', icon: faEpicGames, games: data.epic, url: 'https://store.epicgames.com/en-US/free-games' },
            { name: 'GOG', icon: faGog, games: data.gog, url: 'https://www.gog.com/' },
            { name: 'Steam', icon: faSteam, games: data.steam, url: 'https://store.steampowered.com/search/?maxprice=free&specials=1' },
            { name: 'Amazon Luna', icon: faAmazon, games: data.amazon, url: 'https://luna.amazon.com/claims/home', note: 'Available to anyone with Amazon Prime' },
            { name: 'itch.io', icon: faItchIo, games: data.itch, url: 'https://itch.io/games/on-sale' },
            { name: 'Other Games from', icon: faGift, games: data.other, url: null, source: { name: 'GamerPower', url: 'https://www.gamerpower.com' } }
        ].map((s): Section => ({
            ...s,
            games: s.games.filter((g) => showDlc || !g.dlc),
            hiddenDlc: showDlc ? 0 : s.games.filter((g) => g.dlc).length
        }))
    );

    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    /** An ISO timestamp as "Dec 2" in the viewer's time zone. */
    const shortDate = (value: string) => {
        const date = new Date(value);
        return `${MONTHS[date.getMonth()]} ${date.getDate()}`;
    };
</script>

{#snippet card(game: StoreGame)}
    <a class="orb-card relative flex w-full flex-col gap-1.5 p-2.5! no-underline {game.steamHeader ? 'sm:max-w-[480px] sm:flex-[1_1_400px]' : 'sm:max-w-[320px] sm:flex-[1_1_310px]'} {newIds.has(game.id) ? 'border-success/50!' : ''}" href={game.url} target="_blank" rel="noopener noreferrer">
        {#if newIds.has(game.id)}
            <span class="absolute -top-px -left-px z-10 size-16 overflow-hidden rounded-tl" title="New since your last visit">
                <span class="absolute top-2.5 -left-7 w-24 -rotate-45 bg-success py-1 text-center text-xs font-bold uppercase tracking-wide text-bg-deep">New</span>
            </span>
        {/if}
        {#if game.image && !brokenImages.has(game.id)}
            <img
                src={game.image}
                alt=""
                loading="lazy"
                class="{game.steamHeader ? 'aspect-[460/215]' : 'aspect-video'} w-full rounded object-cover"
                onerror={() => (brokenImages = new Set(brokenImages).add(game.id))}
            />
        {:else}
            <div class="flex {game.steamHeader ? 'aspect-[460/215]' : 'aspect-video'} w-full items-center justify-center rounded bg-bg-deep p-4 text-center font-display text-lg text-white opacity-40">
                {game.title}
            </div>
        {/if}

        <div class="flex items-baseline justify-between gap-3">
            <strong>{game.title}</strong>
            {#if game.worth}
                <span class="shrink-0 text-sm">
                    <s class="body-secondary" title="Usual price">{game.worth}</s>
                    <strong class="ml-1 text-white">Free</strong>
                </span>
            {/if}
        </div>

        {#if game.dlc}
            <span class="text-xs uppercase tracking-wide body-secondary">DLC</span>
        {/if}

        <div class="mt-auto flex items-center justify-between gap-3 text-xs body-secondary">
            <span class="flex flex-wrap items-center gap-2.5 text-white">
                {#each game.platforms ?? [] as p (p)}
                    {#if PLATFORM_ICONS[p]}
                        <span title={p}><Icon data={PLATFORM_ICONS[p]} scale={1.3} /></span>
                    {:else}
                        <span class="body-secondary">{p}</span>
                    {/if}
                {/each}
            </span>
            <span class="flex shrink-0 items-center gap-3">
                {#if game.endDate}
                    <span title="Ends {new Date(game.endDate).toLocaleString()}"><Icon data={faClock} /> Expires {shortDate(game.endDate)}</span>
                {/if}
                {#if game.users}
                    <span title="Claimed by {game.users.toLocaleString()} people"><Icon data={faUsers} /> {game.users.toLocaleString()}</span>
                {/if}
            </span>
        </div>
    </a>
{/snippet}

<Container>
    <PageHeader title="Cosmic's Free Games" effect="orbits" />

    <p class="text-sm body-secondary">
        All games on this page are free to own, prices are what each game normally costs. Claim it before it expires and it's yours to keep. <br>Look for the NEW tag for games have been added since your last visit.
    </p>

    <div class="flex flex-wrap items-center gap-3">
        {#if newIds.size}
            <span class="flex items-center gap-2 text-sm">
                <span class="badge-success">New</span> New since your last visit
            </span>
        {/if}
        <label class="check ml-auto flex w-fit">
            <input type="checkbox" class="check-input" bind:checked={showDlc} />
            Include DLC &amp; loot
        </label>
    </div>

    <div class="flex flex-wrap gap-x-3">
        {#each sections as section (section.name)}
            {#if !section.games.length}
                <section class="flex min-w-0 flex-auto flex-col items-center justify-center gap-2 py-10 text-center opacity-50">
                    <span class="flex items-center gap-3 font-display text-xl text-white">
                        <Icon data={section.icon} scale={1.5} />
                        {section.name}
                    </span>
                    <p class="body-secondary">No free games found right now, check back soon.</p>
                    {#if section.hiddenDlc}
                        <p class="text-sm body-secondary">
                            {section.hiddenDlc} DLC {section.hiddenDlc === 1 ? 'item' : 'items'} hidden
                        </p>
                    {/if}
                </section>
            {:else}
            <section class="min-w-0 flex-auto space-y-3!">
                <h2 class="flex items-center gap-3">
                    <Icon data={section.icon} scale={1.5} />
                    {#if section.url}
                        <a href={section.url} target="_blank" rel="noopener noreferrer">{section.name}</a>
                    {:else}
                        <span>
                            {section.name}
                            {#if section.source}
                                <a href={section.source.url} target="_blank" rel="noopener noreferrer">{section.source.name}</a>
                            {/if}
                        </span>
                    {/if}
                    {#if section.note}
                        <span class="ml-auto text-sm font-normal normal-case tracking-normal body-secondary">({section.note})</span>
                    {/if}
                </h2>
                <div class="flex flex-wrap justify-center gap-3">
                    {#each section.games as game (game.id)}
                        {@render card(game)}
                    {/each}
                </div>
            </section>
            {/if}
        {/each}
    </div>
</Container>
