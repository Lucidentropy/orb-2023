<script lang="ts">
	// src/routes/+layout.svelte
	import '$lib/themes/ThemeSelector.css';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { hasPageMeta } from '$lib/components/PageMeta.svelte';
	import { SITE_TITLE } from '$lib/site';
	import Header from './Header.svelte';
	import Footer from './Footer.svelte';
	import DiscordModal from '$lib/components/DiscordModal.svelte';
	import DevMailModal from '$lib/components/DevMailModal.svelte';
	import AccountModal from '$lib/components/AccountModal.svelte';
	import { dev } from '$app/environment';
	let { children } = $props();

	// Svelte never resets document.title, so a page without PageMeta would keep the previous page's title.
	afterNavigate(() => {
		if (!hasPageMeta()) document.title = SITE_TITLE;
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

<div class="app flex min-h-screen flex-col">
    <div id="webamp-container" class="relative h-0 z-10"></div>
    {#if !page.data?.hideChrome}
        <Header />
    {/if}
    <div class="flex-1">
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