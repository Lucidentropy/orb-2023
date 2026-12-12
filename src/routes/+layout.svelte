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
		return pageTransition(navigation);
	});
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

<div class="app relative flex min-h-screen flex-col">
    {#if bgFilter}
        <!-- Repaints the body's background art above it so a theme can filter it without filtering the page. -->
        <div class="themed-bg-stars pointer-events-none absolute inset-0 -z-10" style:filter={bgFilter} aria-hidden="true"></div>
        <div class="themed-bg-footer pointer-events-none fixed inset-0 -z-10" style:filter={bgFilter} aria-hidden="true"></div>
    {/if}
    <div id="webamp-container" class="relative h-0 z-10"></div>
    {#if !page.data?.hideChrome}
        <Header />
    {/if}
    <div class="flex-1" data-page-slot="">
        <svelte:boundary>
            {@render children()}
            {#snippet failed(error: unknown)}
                <div class="mx-auto max-w-2xl my-12 rounded border border-red-500/40 bg-red-950/30 p-6 space-y-3">
                    <div class="flex items-center gap-3">
                        <span class="font-mono text-xl">⛔</span>
                        <p class="font-semibold text-red-300 mb-0">Something went wrong</p>
                    </div>
                    <div class="rounded border border-red-500/20 bg-black/40 px-4 py-3 font-mono text-xs text-red-200/80 break-all whitespace-pre-wrap">{error instanceof Error ? error.message : String(error)}</div>
                    <button type="button" class="btn-ghost rounded border border-border-faint/60 px-3 py-2 text-xs uppercase tracking-wider" onclick={() => location.reload()}>Retry</button>
                </div>
            {/snippet}
        </svelte:boundary>
    </div>
    {#if !page.data?.hideChrome}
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
