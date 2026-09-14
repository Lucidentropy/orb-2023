<script lang="ts">
    // routes/free-games/+page.svelte
    import Container from '$lib/ThemeHandler.svelte';
</script>

<svelte:head>
    <title>Free Games | Clan Orb</title>
    <meta name="description" content="Where to find free PC games: Prime Gaming, Epic Games Store, Steam and more." />
</svelte:head>

<Container>
    <h1>
        Free Games
        <p>Build your backlog without spending a cent</p>
    </h1>

    <p class="body-secondary max-w-3xl">
        Three storefronts hand out real, keep-forever PC games on a regular schedule. None of them require a
        purchase, and once a game is in your library it stays there whether or not you keep claiming. Here is how
        each one works.
    </p>

    <section>
        <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 class="grow">Amazon Prime Gaming</h2>
            <span class="badge-primary">Weekly drops &middot; Prime required</span>
        </div>

        <p>
            Prime Gaming is bundled into an existing Amazon Prime membership at no extra cost. Amazon releases a
            batch of PC titles each month, rolled out in small waves week by week rather than all at once, and
            anything you claim while your membership is active remains yours permanently &mdash; even if you later
            cancel Prime.
        </p>

        <ul class="space-y-2 text-sm">
            <li>Games arrive one of three ways: a GOG key, an Epic Games Store key, or a direct install through the Amazon Games app.</li>
            <li>Link your Amazon account to GOG and Epic ahead of time so claims land in the right library automatically.</li>
            <li>Offers expire. Each title sits on the page for a limited window, so claim early rather than waiting for the end of the month.</li>
            <li>Prime also bundles in-game loot for free-to-play titles and access to the Amazon Luna streaming catalogue.</li>
        </ul>

        <a href="https://gaming.amazon.com/home" target="_blank" rel="noopener noreferrer">gaming.amazon.com</a>
    </section>

    <section>
        <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 class="grow">Epic Games Store</h2>
            <span class="badge-primary">Every Thursday &middot; Free account</span>
        </div>

        <p>
            Epic has run a weekly giveaway since the store launched in 2018 and it remains the most reliable source
            of free games anywhere. A new title goes live every Thursday at 8am PT / 11am ET and stays claimable for
            exactly one week. Quality ranges from small indies to genuine AAA releases.
        </p>

        <ul class="space-y-2 text-sm">
            <li>All you need is a free Epic account with two-factor authentication enabled.</li>
            <li>Frequently two or three games at once, and the December run switches to a daily giveaway.</li>
            <li>The store now lets developers run their own limited-time freebies outside the Thursday schedule, so it is worth checking between drops.</li>
            <li>Claimed games never expire and do not require an active anything to keep playing.</li>
        </ul>

        <a href="https://store.epicgames.com/en-US/free-games" target="_blank" rel="noopener noreferrer">store.epicgames.com/free-games</a>
    </section>

    <section>
        <div class="flex flex-wrap items-center justify-between gap-3 my-4">
            <h2 class="grow">Steam</h2>
            <span class="badge-neutral">No fixed schedule</span>
        </div>

        <p>
            Steam has no weekly giveaway programme, which trips people up. Instead free games show up in four
            distinct forms, and only two of them actually add a permanent title to your account.
        </p>

        <ul class="space-y-2 text-sm">
            <li><strong class="text-white">Free to play</strong> &mdash; a permanent catalogue of games that simply cost nothing. Always available, no claim window.</li>
            <li><strong class="text-white">Free to keep</strong> &mdash; a paid game discounted to 100% for a short period. Claim it during the window and it is yours forever. These are announced with little warning.</li>
            <li><strong class="text-white">Free weekends</strong> &mdash; the full game, playable for a few days only. Progress carries over if you buy it later, but you do not keep the game.</li>
            <li><strong class="text-white">Demos and playtests</strong> &mdash; increasingly common, especially during Steam Next Fest.</li>
        </ul>

        <div class="flex flex-wrap gap-x-6 gap-y-2">
            <a href="https://store.steampowered.com/genre/Free%20to%20Play/" target="_blank" rel="noopener noreferrer">Free to play catalogue</a>
            <a href="https://store.steampowered.com/search/?maxprice=free&specials=1" target="_blank" rel="noopener noreferrer">Current free promotions</a>
        </div>
    </section>

    <section>
        <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 class="grow">Also Worth Watching</h2>
            <span class="badge-neutral">Occasional</span>
        </div>

        <p>
            Smaller or less predictable sources. None of these run to a schedule, so a tracker is the practical way
            to catch them.
        </p>

        <ul class="space-y-2 text-sm">
            <li><a href="https://www.gog.com/games" target="_blank" rel="noopener noreferrer">GOG</a> runs periodic giveaways, usually tied to a sale event. DRM-free, yours outright.</li>
            <li><a href="https://itch.io/games/free" target="_blank" rel="noopener noreferrer">itch.io</a> hosts an enormous library of free and pay-what-you-want indie games.</li>
            <li><a href="https://gg.deals/" target="_blank" rel="noopener noreferrer">GG.deals</a> and <a href="https://isthereanydeal.com/" target="_blank" rel="noopener noreferrer">IsThereAnyDeal</a> aggregate every active giveaway across all storefronts.</li>
            <li><a href="https://www.reddit.com/r/FreeGameFindings/" target="_blank" rel="noopener noreferrer">r/FreeGameFindings</a> catches the short-notice ones fastest.</li>
        </ul>
    </section>

    <div class="alert-info">
        <span>
            A general rule: claim everything, even games you will never install. Claims are permanent, cost nothing,
            and take about ten seconds. Future you will find something worth playing in there.
        </span>
    </div>
</Container>