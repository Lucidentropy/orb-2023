<script lang="ts">
	// src/routes/+layout.svelte
	import '$lib/themes/ThemeSelector.css';
	import { page, updated } from '$app/state';
	import { afterNavigate, beforeNavigate, onNavigate } from '$app/navigation';
	import { hasPageMeta } from '$lib/components/PageMeta.svelte';
	import { SITE_TITLE } from '$lib/site';
	import { pageTransition } from '$lib/pageTransition';
	import Header from './Header.svelte';
	import Footer from './Footer.svelte';
	import DiscordModal from '$lib/components/DiscordModal.svelte';
	import DevMailModal from '$lib/components/DevMailModal.svelte';
	import AccountModal from '$lib/components/AccountModal.svelte';
	import { dev } from '$app/environment';
	import { activeTheme } from '$lib/stores/themeStore';
	import { themeFilters } from '$lib/data/themes/themes';
	let { children } = $props();

	const bgFilter = $derived(themeFilters[$activeTheme]);

	// Svelte never resets document.title, so a page without PageMeta would keep the previous page's title.
	afterNavigate(() => {
		if (!hasPageMeta()) document.title = SITE_TITLE;
	});

	// After a deploy the server hands back the new build's pages, which break when mixed with this tab's old code,
	// so a tab on an old build loads the next page in full. The check runs while the page's data loads.
	let versionCheck: Promise<boolean> | null = null;
	beforeNavigate(({ willUnload, to }) => {
		versionCheck = !willUnload && to?.url ? updated.check() : null;
	});

	onNavigate(async (navigation) => {
		if (navigation.to && (await versionCheck)) {
			location.href = navigation.to.url.href;
			return new Promise<void>(() => {});
		}
		openedInPlace = true;
		return pageTransition(navigation);
	});

	// The play server can't tell open tabs that it restarted, so the next page they open brings a second copy of
	// Svelte, which fails with this error. Loading that page in full puts the tab back on one copy.
	let openedInPlace = false;
	function reloadOldTab(error: unknown) {
		if (dev && openedInPlace && String(error).includes('effect_orphan')) location.reload();
	}
</script>

<!-- eslint-disable-next-line svelte/no-at-html-tags -->
{@html `<!--
 ▒█████   ██▀███   ▄▄▄▄   
▒██▒  ██▒▓██ ▒ ██▒▓█████▄ 
▒██░  ██▒▓██ ░▄█ ▒▒██▒ ▄██
▒██   ██░▒██▀▀█▄  ▒██░█▀  
░ ████▓▒░░██▓ ▒██▒░▓█  ▀█▓
░ ▒░▒░▒░ ░ ▒▓ ░▒▓░░▒▓███▀▒
  ░ ▒ ▒░   ░▒ ░ ▒░▒░▒   ░ 
░ ░ ░ ▒    ░░   ░  ░    ░ 
    ░ ░     ░      ░      
                        ░ -->`}

<div class={['app relative flex flex-col', page.data?.fillPage ? 'h-dvh' : 'min-h-screen']}>
    {#if bgFilter}
        <!-- Repaints the body's background art above it so a theme can filter it without filtering the page. -->
        <div class="themed-bg-stars pointer-events-none absolute inset-0 -z-10" style:filter={bgFilter} aria-hidden="true"></div>
        <div class="themed-bg-footer pointer-events-none fixed inset-0 -z-10" style:filter={bgFilter} aria-hidden="true"></div>
    {/if}
    <div id="webamp-container" class="relative h-0 z-10"></div>
    {#if !page.data?.hideChrome}
        <Header hidden={page.data?.hideHeader} />
    {/if}
    <div class={['flex-1', page.data?.fillPage && 'min-h-96']} data-page-slot="">
        <svelte:boundary onerror={reloadOldTab}>
            {@render children()}
            {#snippet failed(error: unknown)}
                <div class="px-4">
                <div class="orb-card panel-danger mx-auto my-12 max-w-2xl">
                    <div class="mb-4 flex items-start gap-4">
                        <div class="icon-well icon-well-danger" aria-hidden="true">⚠</div>
                        <div>
                            <h3 class="text-xl">Something went wrong</h3>
                            <p class="mt-1 mb-0 text-sm text-orb-muted">This part of the page hit an error. Retrying usually sorts it out.</p>
                        </div>
                    </div>
                    <div class="mb-4 rounded border border-danger/30 bg-black/50 px-4 py-3 font-mono text-xs text-danger-muted break-all whitespace-pre-wrap">{error instanceof Error ? error.message : String(error)}</div>
                    <div class="flex justify-end">
                        <button type="button" class="btn-danger" onclick={() => location.reload()}>Retry</button>
                    </div>
                </div>
                </div>
            {/snippet}
        </svelte:boundary>
    </div>
    {#if !page.data?.hideChrome && !page.data?.fillPage && !page.data?.hideFooter}
        <Footer />
    {/if}
    <DiscordModal />
    <AccountModal />
    {#if dev}
        <DevMailModal />
    {/if}
</div>
<style>
    .themed-bg-stars {
        background: #000 url('/images/layout/star-bg.png') 50% 0 / 100% repeat-x;
    }

    .themed-bg-footer {
        background: url('/images/layout/footer-bg.png') bottom / 100% repeat-x;
    }
</style>
