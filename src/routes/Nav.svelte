<script lang="ts">
	import { page, navigating } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { onMount, untrack } from 'svelte';
	import { fly } from 'svelte/transition';
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { arrowCircleOLeft, angleDown, bars, times } from 'svelte-awesome/icons';
	import { DISCORD_INVITE, openDiscordModal } from '$lib/stores/discord.svelte';
	import { openAccountModal } from '$lib/stores/account.svelte';
	import { can } from '$lib/types/auth';
	import type { NavItem } from '$lib/types/nav';
	import { navItems } from '$lib/data/nav/navItems';
	import Webamp from '$lib/components/Webamp.svelte';
	import { activeTheme } from '$lib/stores/themeStore';
	import { themes } from '$lib/data/themes/themes';

	let extrasOpen = $state(false);
	let isWebampLoaded = $state(false);

	// Ropa Sans has no bold weight; a stroke fakes it the same way in every browser
	const navText =
		'font-display text-sm uppercase tracking-widest [-webkit-text-stroke:0.55px_currentColor]';
	const desktopList =
		'absolute inset-0 m-0 hidden list-none items-center justify-center p-0 will-change-[transform,opacity] backface-hidden transform-gpu md:flex motion-reduce:will-change-auto';
	const pendingSpinner =
		'after:ml-2 after:size-[0.7em] after:rounded-full after:border-2 after:border-orb-highlight/30 after:border-t-orb-highlight after:animate-[spin_0.6s_linear_infinite] motion-reduce:after:animate-none';

	let subListEl = $state<HTMLUListElement | null>(null);
	let caretLeft = $state(0);
	let caretVisible = $state(false);
	let caretAnimate = $state(false);
	let prevGroup: NavItem | null = null;

	function measureCaretCenter(): number | null {
		const el = subListEl;
		if (!el || activeItem === null) return null;
		const active = el.querySelector('[data-sub][data-caret]') as HTMLElement | null;
		if (!active) return null;
		return active.offsetLeft + active.offsetWidth / 2;
	}

	function repositionCaret() {
		const center = measureCaretCenter();
		if (center === null) {
			caretVisible = false;
			return;
		}
		caretLeft = center;
		caretVisible = true;
	}

	$effect(() => {
		const path = caretPath;
		const group = activeItem;
		void path;
		const center = measureCaretCenter();
		const wasVisible = untrack(() => caretVisible);
		if (center === null) {
			caretVisible = false;
			prevGroup = group;
			return;
		}
		const sameGroup = group === prevGroup;
		prevGroup = group;
		if (sameGroup && wasVisible) {
			caretLeft = center;
		} else {
			caretAnimate = false;
			caretLeft = center;
			requestAnimationFrame(() => (caretAnimate = true));
		}
		caretVisible = true;
	});

	$effect(() => {
		const el = subListEl;
		if (!el) return;
		const observer = new ResizeObserver(() => repositionCaret());
		el.querySelectorAll('[data-sub]').forEach((li) => observer.observe(li));
		document.fonts?.ready.then(() => repositionCaret());
		return () => observer.disconnect();
	});

	let mobileOpen = $state(false);
	function groupFor(pathname: string) {
		return (
			navItems.find((item) => item.subItems?.some((sub) => pathname.startsWith(sub.url ?? ''))) ??
			null
		);
	}

	let activeItem = $state.raw<NavItem | null>(groupFor(page.url.pathname));

	afterNavigate(({ to }) => {
		if (to) activeItem = groupFor(to.url.pathname);
	});

	const visibleItems = $derived(navItems.filter((item) => !item.devOnly || page.data.localAdmin || can(page.data.user?.role, 'admin.view')));
	const visibleSubItems = $derived((activeItem?.subItems ?? []).filter((sub) => !sub.localOnly || page.data.localhost));
	const pendingPath = $derived(navigating.to?.url.pathname ?? null);
	const caretPath = $derived(pendingPath ?? page.url.pathname);

	onMount(() => {
		const onResize = () => repositionCaret();
		window.addEventListener('resize', onResize);
		return () => window.removeEventListener('resize', onResize);
	});

	function toggleSubMenu(item: NavItem | null) {
		activeItem = activeItem === item ? null : item;
		extrasOpen = false;
		mobileOpen = true;
	}

	function toggleExtras() {
		extrasOpen = !extrasOpen;
		activeItem = null;
		mobileOpen = true;
	}

	function closeMobile() {
		mobileOpen = false;
		activeItem = null;
		extrasOpen = false;
	}

	const accountHref = $derived(page.data.user ? '#account' : '/login');
	const accountLabel = $derived(page.data.user?.displayName ?? 'Login');

	function isActive(url: string | undefined) {
		return url ? page.url.pathname.startsWith(url) : false;
	}

	function isPending(url: string | undefined) {
		return !!url && pendingPath === url;
	}

	function linkState(active: boolean, url: string | undefined) {
		if (isPending(url)) return `text-white ${pendingSpinner}`;
		return active ? 'text-white' : 'text-orb-highlight hover:text-white';
	}

	function subLinkState(item: NavItem) {
		const state = linkState(isActive(item.url), item.url);
		return item.localOnly ? state.replace('text-orb-highlight', 'text-gray-400') : state;
	}
</script>

{#if isWebampLoaded}
	<div class="pointer-events-none fixed top-0 left-0 z-50 h-screen w-screen">
		<Webamp />
	</div>
{/if}

<nav class="relative flex w-screen justify-center border-t border-b border-t-transparent border-b-black bg-black/60 shadow-[0_0_40px_#000]">
	{#if navigating.to}
		<div
			class="loading-bar pointer-events-none absolute top-0 left-0 h-0.5 w-full origin-left bg-linear-to-r from-transparent to-orb-highlight shadow-[0_0_8px_var(--orb-highlight)] will-change-transform"
			aria-hidden="true"
		></div>
	{/if}

	<button
		type="button"
		class="btn-icon absolute top-1/2 right-3 z-10 -translate-y-1/2 border-none bg-transparent p-2 text-orb-highlight hover:text-white md:hidden"
		onclick={() => (mobileOpen = !mobileOpen)}
		aria-label="Toggle menu"
		aria-expanded={mobileOpen}
	>
		<Icon data={mobileOpen ? times : bars} scale={1.2} />
	</button>

	<div class="relative h-12 w-full">
		{#if activeItem !== null}
			<ul bind:this={subListEl} in:fly={{ x: 24, duration: 220 }} out:fly={{ x: 24, duration: 180 }} class={desktopList}>
				<li class="relative h-full opacity-60 hover:opacity-100">
					<button
						type="button"
						onclick={() => toggleSubMenu(null)}
						class="btn-link flex h-full items-center gap-2 pr-3 pl-1 {navText} text-orb-highlight hover:text-white"
					>
						<Icon data={arrowCircleOLeft} /> {activeItem.text}
					</button>
				</li>
				<li class="mr-2 h-4 w-px bg-white/20" aria-hidden="true"></li>
				{#each visibleSubItems as subItem (subItem.url)}
					{#if subItem.divider}
						<li class="mx-2 h-4 w-px bg-white/20" aria-hidden="true"></li>
					{/if}
					<li class="relative h-full" data-sub data-caret={subItem.url && caretPath.startsWith(subItem.url) ? '' : undefined} aria-current={isActive(subItem.url) ? 'page' : undefined}>
						<a
							href={subItem.url}
							aria-busy={isPending(subItem.url)}
							class="flex h-full items-center px-2 {navText} no-underline transition-colors duration-200 {subLinkState(subItem)}"
						>
							{subItem.text}
						</a>
					</li>
				{/each}
				<span
					class="pointer-events-none absolute top-0 left-0 -ml-1.5 size-0 border-6 border-transparent border-t-white will-change-transform motion-reduce:transition-none {caretAnimate ? 'transition-[transform,opacity] duration-280 ease-in-out' : ''} {caretVisible ? 'opacity-100' : 'opacity-0'}"
					style="transform: translateX({caretLeft}px)"
					aria-hidden="true"
				></span>
			</ul>
		{:else if extrasOpen}
			<ul in:fly={{ x: 24, duration: 220 }} out:fly={{ x: 24, duration: 180 }} class={desktopList}>
				<li class="relative h-full opacity-60 hover:opacity-100">
					<button
						type="button"
						onclick={toggleExtras}
						class="btn-link flex h-full items-center gap-2 pr-3 pl-1 {navText} text-orb-highlight hover:text-white"
					>
						<Icon data={arrowCircleOLeft} /> Extras
					</button>
				</li>
				<li class="mr-2 h-4 w-px bg-white/20" aria-hidden="true"></li>
				<li class="relative h-full">
					<button
						type="button"
						onclick={() => (isWebampLoaded = !isWebampLoaded)}
						title="A relic of an ancient time."
						class="btn-link flex h-full items-center gap-2 px-2 {navText} {isWebampLoaded ? 'text-white' : 'text-orb-highlight hover:text-white'}"
					>
						<img src="/images/layout/winamp-icon.svg" alt="" class="size-4 object-contain saturate-50" />
						Llama Time
					</button>
				</li>
				<li class="relative flex h-full items-center gap-2 px-2">
					<label for="nav-theme-select" class="field-label m-0 {navText}">Theme</label>
					<select id="nav-theme-select" class="field-input min-w-28 px-2 py-1 text-xs" bind:value={$activeTheme}>
						{#each themes as option (option.value)}
							<option value={option.value}>{option.label}</option>
						{/each}
					</select>
				</li>
			</ul>
		{:else}
			<ul in:fly={{ x: -24, duration: 220 }} out:fly={{ x: -24, duration: 180 }} class={desktopList}>
				{#each visibleItems as item (item.text)}
					<li class="relative h-full">
						{#if item.subItems}
							<button
								type="button"
								onclick={() => toggleSubMenu(item)}
								class="btn-link flex h-full items-center gap-1 px-2 {navText} text-orb-highlight hover:text-white"
							>
								{item.text}
								<Icon data={angleDown} class="opacity-60" />
							</button>
						{:else if item.url}
							<a
								href={item.url}
								aria-busy={isPending(item.url)}
								class="flex h-full items-center px-2 {navText} no-underline transition-colors duration-200 {linkState(page.url.pathname === item.url, item.url)}"
							>
								{item.text}
							</a>
						{/if}
					</li>
				{/each}
				<li class="relative h-full">
					<button
						type="button"
						onclick={toggleExtras}
						class="btn-link flex h-full items-center gap-1 px-2 {navText} text-orb-highlight hover:text-white"
					>
						Extras
						<Icon data={angleDown} class="opacity-60" />
					</button>
				</li>
				<li class="relative h-full">
					<a
						href={DISCORD_INVITE}
						onclick={openDiscordModal}
						class="flex h-full items-center gap-2 px-2 {navText} text-orb-highlight no-underline hover:text-white"
					>
						<img src="/images/discord.svg" alt="" class="size-4" />
						Discord
					</a>
				</li>
				<li class="relative h-full">
					<a
						href={accountHref}
						onclick={(event) => page.data.user && openAccountModal(event)}
						class="flex h-full items-center px-2 {navText} no-underline transition-colors duration-200 {linkState(page.url.pathname === accountHref, accountHref)}"
					>
						{accountLabel}
					</a>
				</li>
			</ul>
		{/if}
	</div>
</nav>

{#if mobileOpen}
	<div in:fly={{ y: -8, duration: 200 }} out:fly={{ y: -8, duration: 200 }} class="relative z-40 w-screen border-b border-border-faint bg-black/90 md:hidden">
		{#if activeItem !== null}
			<ul class="m-0 flex list-none flex-col p-0">
				<li class="border-b-4 border-white/10 opacity-60 hover:opacity-100">
					<button
						type="button"
						onclick={() => toggleSubMenu(null)}
						class="btn-link flex w-full items-center gap-2 px-4 py-3 {navText} text-orb-highlight hover:text-white"
					>
						<Icon data={arrowCircleOLeft} /> {activeItem.text}
					</button>
				</li>
				{#each visibleSubItems as subItem (subItem.url)}
					<li class="border-b border-white/10 {subItem.divider ? 'border-t-4 border-t-white/10' : ''}">
						<a
							href={subItem.url}
							onclick={closeMobile}
							aria-busy={isPending(subItem.url)}
							class="flex items-center px-4 py-3 {navText} no-underline {subLinkState(subItem)}"
						>
							{subItem.text}
						</a>
					</li>
				{/each}
			</ul>
		{:else if extrasOpen}
			<ul class="m-0 flex list-none flex-col p-0">
				<li class="border-b-4 border-white/10 opacity-60 hover:opacity-100">
					<button
						type="button"
						onclick={toggleExtras}
						class="btn-link flex w-full items-center gap-2 px-4 py-3 {navText} text-orb-highlight hover:text-white"
					>
						<Icon data={arrowCircleOLeft} /> Extras
					</button>
				</li>
				<li class="border-b border-white/10">
					<button
						type="button"
						onclick={() => (isWebampLoaded = !isWebampLoaded)}
						class="btn-link flex w-full items-center gap-2 px-4 py-3 {navText} {isWebampLoaded ? 'text-white' : 'text-orb-highlight hover:text-white'}"
					>
						<img src="/images/layout/winamp-icon.svg" alt="" class="size-4 object-contain saturate-50" />
						Llama Time
					</button>
				</li>
				<li class="flex items-center gap-3 border-b border-white/10 px-4 py-3">
					<label for="nav-theme-select-mobile" class="field-label m-0 {navText}">Theme</label>
					<select id="nav-theme-select-mobile" class="field-input flex-1 px-2 py-1 text-xs" bind:value={$activeTheme}>
						{#each themes as option (option.value)}
							<option value={option.value}>{option.label}</option>
						{/each}
					</select>
				</li>
			</ul>
		{:else}
			<ul class="m-0 flex list-none flex-col p-0">
				{#each visibleItems as item (item.text)}
					<li class="border-b border-white/10">
						{#if item.subItems}
							<button
								type="button"
								onclick={() => toggleSubMenu(item)}
								class="btn-link flex w-full items-center justify-between px-4 py-3 {navText} text-orb-highlight hover:text-white"
							>
								{item.text}
								<Icon data={angleDown} class="opacity-50" />
							</button>
						{:else if item.url}
							<a
								href={item.url}
								onclick={closeMobile}
								aria-busy={isPending(item.url)}
								class="flex items-center px-4 py-3 {navText} no-underline {linkState(false, item.url)}"
							>
								{item.text}
							</a>
						{/if}
					</li>
				{/each}
				<li class="border-b border-white/10">
					<button
						type="button"
						onclick={toggleExtras}
						class="btn-link flex w-full items-center justify-between px-4 py-3 {navText} text-orb-highlight hover:text-white"
					>
						Extras
						<Icon data={angleDown} class="opacity-50" />
					</button>
				</li>
				<li class="border-b border-white/10">
					<a
						href={DISCORD_INVITE}
						onclick={(event) => { openDiscordModal(event); mobileOpen = false; }}
						class="flex items-center gap-2 px-4 py-3 {navText} text-orb-highlight no-underline hover:text-white"
					>
						<img src="/images/discord.svg" alt="" class="size-4" /> Discord
					</a>
				</li>
				<li class="border-b border-white/10">
					<a
						href={accountHref}
						onclick={(event) => { if (page.data.user) openAccountModal(event); closeMobile(); }}
						class="flex items-center px-4 py-3 {navText} no-underline {linkState(false, accountHref)}"
					>
						{accountLabel}
					</a>
				</li>
			</ul>
		{/if}
	</div>
{/if}

<style>
	.loading-bar {
		animation: loadingBar 12s cubic-bezier(0.1, 0.7, 0.1, 1) forwards;
	}

	@media (prefers-reduced-motion: reduce) {
		.loading-bar {
			animation: none;
		}
	}
</style>