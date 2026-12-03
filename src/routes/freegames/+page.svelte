<PageMeta
	title="Free Games"
	description="Free PC games to keep, available right now on Epic, GOG, Steam, itch.io and more."
/>

<script lang="ts">
    // routes/free-games/+page.svelte
    import PageMeta from '$lib/components/PageMeta.svelte';
    import Container from '$lib/ThemeHandler.svelte';
    import Icon from 'svelte-awesome';
    import { faClock, faGift, faUsers } from '@fortawesome/free-solid-svg-icons';
    import { faItchIo, faSteam } from '@fortawesome/free-brands-svg-icons';
    import { faEpicGames, faGog, PLATFORM_ICONS } from '$lib/data/freegames/stores';
    import type { StoreGame } from '$lib/types/freegames';
    import { onMount } from 'svelte';

    let { data } = $props();

    let showDlc = $state(false);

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
        const ids = [data.epic, data.gog, data.steam, data.itch, data.other].flat().map((g) => g.id);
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

    const sections = $derived(
        [
            { name: 'Epic Games Store', icon: faEpicGames, games: data.epic, url: 'https://store.epicgames.com/en-US/free-games' },
            { name: 'GOG', icon: faGog, games: data.gog, url: 'https://www.gog.com/' },
            { name: 'Steam', icon: faSteam, games: data.steam, url: 'https://store.steampowered.com/search/?maxprice=free&specials=1' },
            { name: 'itch.io', icon: faItchIo, games: data.itch, url: 'https://itch.io/games/on-sale' },
            { name: 'Other', icon: faGift, games: data.other, url: null }
        ].map((s) => ({ ...s, games: s.games.filter((g) => showDlc || !g.dlc) }))
    );

    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    /** An ISO timestamp as "Dec 2" in the viewer's time zone. */
    const shortDate = (value: string) => {
        const date = new Date(value);
        return `${MONTHS[date.getMonth()]} ${date.getDate()}`;
    };
</script>

{#snippet card(game: StoreGame)}
    <a class="orb-card relative flex w-full flex-col gap-1.5 p-2.5! no-underline sm:w-[25.5rem]" href={game.url} target="_blank" rel="noopener noreferrer">
        {#if newIds.has(game.id)}
            <span class="badge-solid-primary absolute top-4 left-4 z-10 bg-bg-deep! px-2.5! py-1! text-sm! shadow-lg" title="New since your last visit">New</span>
        {/if}
        <img src={game.image} alt="" loading="lazy" class="aspect-video w-full rounded object-cover" />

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
    <h1>
        Free Games
    </h1>

    <p class="text-sm body-secondary">
        All games on this page are free to own, prices are what each game normally costs. Claim it before it expires and it's yours to keep. <br>Look for the NEW tag for games have been added since your last visit.
    </p>

    <div class="flex flex-wrap items-center gap-3">
        {#if newIds.size}
            <span class="flex items-center gap-2 text-sm">
                <span class="badge-solid-primary">New</span> New since your last visit
            </span>
        {/if}
        <label class="check ml-auto flex w-fit">
            <input type="checkbox" class="check-input" bind:checked={showDlc} />
            Include DLC &amp; loot
        </label>
    </div>

    <div class="flex flex-wrap gap-x-3">
        {#each sections as section (section.name)}
            <section class="min-w-0 flex-auto space-y-3!">
                <h2 class="flex items-center gap-3">
                    <Icon data={section.icon} scale={1.5} />
                    {#if section.url}
                        <a href={section.url} target="_blank" rel="noopener noreferrer">{section.name}</a>
                    {:else}
                        {section.name}
                    {/if}
                </h2>
                {#if section.games.length}
                    <div class="flex flex-wrap justify-center gap-3">
                        {#each section.games as game (game.id)}
                            {@render card(game)}
                        {/each}
                    </div>
                {:else}
                    <p class="body-secondary">Nothing free here right now. Check back soon.</p>
                {/if}
            </section>
        {/each}
    </div>

    <p class="text-xs body-secondary">
        Some listings from <a href="https://www.gamerpower.com" target="_blank" rel="noopener noreferrer">GamerPower</a>.
    </p>
</Container>
