<script lang="ts">
	import { page, navigating } from '$app/state';
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { arrowCircleOLeft, angleDown, bars, times } from 'svelte-awesome/icons';
	import NavDiscord from '$lib/components/NavDiscord.svelte';

	interface NavItem {
		text: string;
		url?: string;
		icon?: string;
		subItems?: NavItem[];
		devOnly?: boolean;
		divider?: boolean;
	}

	const navText = 'font-display text-xs font-bold uppercase tracking-widest';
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
		const active = el.querySelector('[data-sub][aria-current="page"]') as HTMLElement | null;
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
		const path = page.url.pathname;
		const group = activeItem;
		void path;
		const center = measureCaretCenter();
		if (center === null) {
			caretVisible = false;
			prevGroup = group;
			return;
		}
		const sameGroup = group === prevGroup;
		prevGroup = group;
		if (sameGroup) {
			caretLeft = center;
		} else {
			caretAnimate = false;
			caretLeft = center;
			requestAnimationFrame(() => (caretAnimate = true));
		}
		caretVisible = true;
	});

	const navItems: NavItem[] = [
		{ text: 'Home', url: '/' },
		{
			text: 'The Community',
			subItems: [
				{ text: 'About Orb', url: '/about' },
				{ text: 'Image Gallery', url: '/gallery' },
				{ text: 'Joining Orb', url: '/join' },
				{ text: 'Links', url: '/links' },
				{ text: 'Steam', url: '/steam' }
			]
		},
		{
			text: 'Games',
			subItems: [
				{ text: 'GTA Online', url: '/gta' },
				{ text: 'Elite', url: '/elite' },
				{ text: 'Palia', url: '/palia' },
				{ text: 'Tribes', url: '/tribes' },
				{ text: 'WoW', url: '/wow' },
				{ text: 'Warframe', url: '/warframe' },
				{ text: 'Free Games', url: '/freegames', divider: true }
			]
		},
		// { text: 'Login', url: '/login' },
		{
			text: 'Admin',
			devOnly: true,
			subItems: [
				{ text: 'Style Guide', url: '/styleguide' },
				{ text: 'Misc', url: '/misc' },
				{ text: 'Site Map', url: '/site-map' },
				{ text: 'Analytics', url: '/analytics' }
			]
		}
	];

	let isDev = $state(false);
	let mobileOpen = $state(false);
	let discordOpen = $state(false);
	let activeItem = $state<NavItem | null>(
		navItems.find((item) =>
			item.subItems?.some((sub) => page.url.pathname.startsWith(sub.url ?? ''))
		) ?? null
	);

	const visibleItems = $derived(navItems.filter((item) => !item.devOnly || isDev));
	const pendingPath = $derived(navigating.to?.url.pathname ?? null);

	onMount(() => {
		isDev = location.hostname === 'localhost';
		const onResize = () => repositionCaret();
		window.addEventListener('resize', onResize);
		return () => window.removeEventListener('resize', onResize);
	});

	function toggleSubMenu(item: NavItem | null) {
		activeItem = activeItem === item ? null : item;
		mobileOpen = true;
	}

	function toggleDiscord() {
		discordOpen = !discordOpen;
	}

	function closeMobile() {
		mobileOpen = false;
		activeItem = null;
	}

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
</script>

<nav class="relative flex w-screen justify-center border-t border-b border-t-transparent border-b-black bg-black/40 shadow-[0_0_40px_#000]">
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
				{#each activeItem.subItems ?? [] as subItem (subItem.url)}
					{#if subItem.divider}
						<li class="mx-2 h-4 w-px bg-white/20" aria-hidden="true"></li>
					{/if}
					<li class="relative h-full" data-sub aria-current={isActive(subItem.url) ? 'page' : undefined}>
						<a
							href={subItem.url}
							aria-busy={isPending(subItem.url)}
							class="flex h-full items-center px-2 {navText} no-underline transition-colors duration-200 {linkState(isActive(subItem.url), subItem.url)}"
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
						onclick={toggleDiscord}
						aria-expanded={discordOpen}
						class="btn-link flex h-full items-center gap-2 px-2 {navText} {discordOpen ? 'text-white' : 'text-orb-highlight hover:text-white'}"
					>
						<img src="/images/discord.svg" alt="" class="size-4" />
						Discord
						<span class="inline-flex transition-transform duration-200 {discordOpen ? 'rotate-180' : ''}">
							<Icon data={angleDown} class="opacity-60" />
						</span>
					</button>
				</li>
			</ul>
		{/if}
	</div>

	<NavDiscord open={discordOpen} />
</nav>

{#if mobileOpen}
	<div in:fly={{ y: -8, duration: 200 }} out:fly={{ y: -8, duration: 200 }} class="relative z-40 w-screen border-b border-border-faint bg-black/90 md:hidden">
		{#if activeItem !== null}
			<ul class="m-0 flex list-none flex-col p-0">
				<li class="border-b border-white/10 opacity-60 hover:opacity-100">
					<button
						type="button"
						onclick={() => toggleSubMenu(null)}
						class="btn-link flex w-full items-center gap-2 px-4 py-3 {navText} text-orb-highlight hover:text-white"
					>
						<Icon data={arrowCircleOLeft} /> {activeItem.text}
					</button>
				</li>
				{#each activeItem.subItems ?? [] as subItem (subItem.url)}
					<li class="border-b border-white/10 {subItem.divider ? 'border-t-4 border-t-white/10' : ''}">
						<a
							href={subItem.url}
							onclick={closeMobile}
							aria-busy={isPending(subItem.url)}
							class="flex items-center px-4 py-3 {navText} no-underline {linkState(isActive(subItem.url), subItem.url)}"
						>
							{subItem.text}
						</a>
					</li>
				{/each}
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
						onclick={() => { toggleDiscord(); mobileOpen = false; }}
						aria-expanded={discordOpen}
						class="btn-link flex w-full items-center justify-between px-4 py-3 {navText} text-orb-highlight hover:text-white"
					>
						<span class="flex items-center gap-2"><img src="/images/discord.svg" alt="" class="size-4" /> Discord</span>
						<span class="inline-flex transition-transform duration-200 {discordOpen ? 'rotate-180' : ''}"><Icon data={angleDown} class="opacity-50" /></span>
					</button>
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