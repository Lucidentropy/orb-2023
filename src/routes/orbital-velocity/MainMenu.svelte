<script lang="ts">
	import { page } from '$app/state';
	import { tick, untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { fade } from 'svelte/transition';
	import { MENU_SEEDS } from '$lib/data/orbitalVelocity/menuSeeds';
	import { STAR_COLORS } from '$lib/data/orbitalVelocity/space';
	import { VERSION } from '$lib/data/orbitalVelocity/version';
	import { openDiscordModal } from '$lib/stores/discord.svelte';
	import type { OnlinePilot } from '$lib/types/orbitalVelocity';
	import { toneClass, type Tone } from './ui/tone';
	import { MENU_PLANET_ROOM, START_SIZE, menuPlanet, newMenuSeed } from './menuPlanet';
	import IconFlyout from './ui/IconFlyout.svelte';
	import LikePlanet from './ui/LikePlanet.svelte';
	import { loadingScreen } from './loadingScreen.svelte';
	import { seededRandom } from '$lib/orbitalVelocity/random';

	interface Item {
		label: string;
		/** The key that does the same in the game. */
		key?: string;
		disabled?: boolean;
		tone?: Tone;
		/** Settings to pick from, shown next to the label. */
		choices?: { label: string; on: boolean; pick: () => void }[];
		/** With choices, only the label does this, and Left and Right go through the choices. */
		action?: (event?: MouseEvent) => void;
		/** Makes the item a link, which opens in a new tab on a middle-click too. */
		href?: string;
		/** Asked first, with Yes and No to pick from, before it does anything. */
		confirm?: string;
		/** Makes the item a group, which shows these in place of the menu when it's picked. */
		items?: Item[];
	}

	interface Choice {
		label: string;
		on: boolean;
		pick: () => void;
	}

	interface Props {
		items: Item[];
		/** The title screen hides the game. Later on, the menu lies over it. */
		started: boolean;
		/** The loading screen is in front of the menu. */
		loading: boolean;
		/** The game is about to start, so the planet gives up its loading and makes room for it. */
		starting: boolean;
		/** Shown under the title. */
		note: string;
		/** Why the game can't start, shown in place of the note, or empty. */
		problem: string;
		/** A panel opened from the menu is in front of it. */
		behind: boolean;
		/** Everyone playing, as last asked from the title screen. Null while that isn't known, or for those who can't play. */
		online: OnlinePilot[] | null;
		/** Opens the list of who's online. */
		ononline: () => void;
		calm: boolean;
		/** How big the game is shown, in the top right corner. */
		view: Choice[];
		/** The graphics presets, next to it. None is on when the player's options match none of them. */
		graphics: Choice[];
		/** The site's header above the game, or null where it can't be hidden. */
		header: { hidden: boolean; toggle: () => void } | null;
		/** Opens the change log, from the corner of the menu. */
		changes: Pick<Item, 'action' | 'href'>;
		codex: Pick<Item, 'action' | 'href'>;
	}

	let {
		items,
		started,
		loading,
		starting,
		note,
		problem,
		behind,
		online = $bindable(),
		ononline,
		calm,
		view,
		graphics,
		header,
		changes,
		codex
	}: Props = $props();

	/** By label, what each view size does and its icon: solid where the game is, in the outline of a screen. */
	const VIEW_LOOKS: Record<string, { title: string; outline: string; game: string }> = {
		Small: {
			title: 'A small view, with the page around it',
			outline: 'M1.5 2.5h13v11h-13z',
			game: 'M5 6h6v4H5z'
		},
		Screen: {
			title: 'Fill the browser window',
			outline: 'M1.5 2.5h13v11h-13z',
			game: 'M3.5 6h9v5.5h-9z'
		},
		Full: {
			title: 'Fill the whole screen',
			outline: 'M1.5 5.5v-3h3M11.5 2.5h3v3M14.5 10.5v3h-3M4.5 13.5h-3v-3',
			game: 'M3.5 4.5h9v7h-9z'
		}
	};

	/** Tells the play server, which never refreshes by itself, from the usual dev server. */
	const edition = $derived.by(() => {
		if (!['localhost', '127.0.0.1', '[::1]'].includes(page.url.hostname)) return null;
		return page.url.port === '5175' ? 'Local play edition' : 'Localhost edition';
	});

	const ONLINE_MS = 15_000;
	/** How many are playing, or null while that isn't known. */
	let playing = $state<number | null>(null);

	$effect(() => {
		if (started) return;
		const count = async () => {
			if (document.hidden) return;
			try {
				const res = await fetch('/api/orbital-velocity/online', {
					signal: AbortSignal.timeout(5000)
				});
				if (!res.ok) throw new Error(`Status ${res.status}`);
				({ count: playing, pilots: online } = await res.json());
			} catch {
				playing = online = null;
			}
		};
		void count();
		const timer = setInterval(count, ONLINE_MS);
		document.addEventListener('visibilitychange', count);
		return () => {
			clearInterval(timer);
			document.removeEventListener('visibilitychange', count);
		};
	});

	const signedIn = $derived(!!page.data.account && !page.data.account.guest);
	const canPlay = $derived(signedIn && !!page.data.rights?.play);

	/** The site's modal can't be seen over the game in full screen, so that ends first. */
	function showDiscord() {
		if (view.some(({ label, on }) => on && label === 'Full'))
			view.find(({ label }) => label === 'Screen')?.pick();
		openDiscordModal();
	}

	/** The item waiting for Yes or No. */
	let confirming = $state<number | null>(null);

	/** The label of the group that is open, or null on the menu itself. */
	let group = $state<string | null>(null);

	/** The open group's items with a way back, or the menu itself. */
	let listed: Item[] = $derived.by(() => {
		const inside = items.find(({ label }) => label === group)?.items;
		if (inside) return [...inside, { label: 'Back', action: () => openGroup(null) }];
		return items.map((item) =>
			item.items ? { ...item, action: () => openGroup(item.label) } : item
		);
	});

	/** Goes into a group, or back out with null, which leaves the marker on the group. */
	function openGroup(label: string | null) {
		const from = items.findIndex((item) => item.label === group);
		group = label;
		confirming = null;
		void tick().then(() => focusItem(label === null ? Math.max(from, 0) : 0));
	}

	/** Whether a group is open. */
	export const inGroup = () => group !== null;

	/** Takes back a question or leaves the open group. Returns false on the menu itself. */
	export function goBack(): boolean {
		if (confirming !== null) confirming = null;
		else if (group !== null) openGroup(null);
		else return false;
		return true;
	}

	/** Items as shown, with Yes and No in place of the settings of the one being confirmed. */
	let shown: Item[] = $derived(
		listed.map((item, i) =>
			i === confirming && item.confirm
				? {
						...item,
						label: item.confirm,
						choices: [
							{ label: 'Yes', on: false, pick: () => item.action?.() },
							{ label: 'No', on: false, pick: () => (confirming = null) }
						],
						action: () => (confirming = null)
					}
				: item.confirm
					? { ...item, action: () => (confirming = i) }
					: item
		)
	);

	/** The title screen goes away at once, behind the loading screen. */
	const fadeMs = untrack(() => (started ? 150 : 0));

	/** Rem from one item to the next. */
	const STEP = 2.75;

	let section: HTMLElement;
	let list: HTMLUListElement;
	let active = $state(
		untrack(() =>
			Math.max(
				items.findIndex(({ disabled }) => !disabled),
				0
			)
		)
	);

	const heightOf = (index: number) => (index - (listed.length - 1) / 2) * STEP;

	$effect(() => {
		if (behind || loading) return;
		untrack(() => {
			// Leaves the focus alone if it's somewhere else on the page by now.
			if (started || document.activeElement === document.body) focusItem(active);
		});
	});

	function focusItem(index: number) {
		list.querySelectorAll<HTMLElement>('.entry')[index]?.focus({ preventScroll: true });
	}

	function pickBy(steps: number) {
		const choices = shown[active]?.choices;
		if (active === confirming) return choices?.[steps > 0 ? 1 : 0]?.pick();
		choices?.[choices.findIndex(({ on }) => on) + steps]?.pick();
	}

	/** Works wherever the focus is, apart from what uses the arrows itself. */
	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && group !== null && !behind && !event.defaultPrevented)
			return openGroup(null);
		const steps = { ArrowDown: 1, ArrowUp: -1 }[event.key];
		const across = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
		if (!(steps || across) || behind || event.defaultPrevented) return;
		const { target } = event;
		if (target instanceof Element && target.closest('input, textarea, select')) return;
		if (target instanceof Element && !section.contains(target))
			if (target.closest('dialog, [role="dialog"]')) return;
		if (!steps) {
			if (across && shown[active]?.choices) event.preventDefault();
			return pickBy(across ?? 0);
		}
		event.preventDefault();
		let next = active;
		do next = (next + steps + listed.length) % listed.length;
		while (listed[next].disabled && next !== active);
		focusItem(next);
	}

	/** The title screen's planet, or null until it's picked in the browser. */
	let seed = $state<number | null>(null);
	let planetShown = $state(false);
	let copied = $state(false);
	/** The menu makes way while the planet is zoomed in on. */
	let zoomed = $state(false);
	let showPlanet: (seed: number) => void = () => {};

	const phone = new MediaQuery('pointer: coarse');
	/** A planet that's already there stays until the loading screen hides it. */
	let planetWanted = $derived(
		!(behind && phone.current) && !(starting && (!planetShown || loadingScreen.phase === 'black'))
	);

	function planet(canvas: HTMLCanvasElement) {
		const first = untrack(() => seed) ?? newMenuSeed();
		seed = first;
		planetShown = false;
		const area = canvas.closest('section')!;
		const { show, dispose } = menuPlanet(canvas, {
			place: area.querySelector<HTMLElement>('.planet')!,
			area,
			seed: first,
			onshown: () => (planetShown = true),
			onseed: (now) => {
				seed = now;
				copied = false;
			},
			onzoom: (now) => (zoomed = now)
		});
		showPlanet = show;
		return dispose;
	}

	function pickSeed(input: HTMLInputElement) {
		const wanted = Number(input.value);
		const fine = /^\d+$/.test(input.value.trim()) && wanted < MENU_SEEDS;
		if (fine) showPlanet(wanted);
		else input.value = `${seed}`;
	}

	async function copySeed() {
		await navigator.clipboard.writeText(`${seed}`);
		copied = true;
	}

	/** Keeps the seed just under the planet, or at the bottom of the screen where the planet runs off it. */
	function underPlanet(node: HTMLElement) {
		const place = () => {
			const spot = section.querySelector<HTMLElement>('.planet');
			if (!spot) return;
			const area = section.getBoundingClientRect();
			const { left, top, width, height } = spot.getBoundingClientRect();
			const radius = (width * START_SIZE) / 2 / MENU_PLANET_ROOM;
			const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
			const x = left + width / 2 - area.left;
			const y = top + height / 2 + radius + rem / 2 - area.top;
			node.style.left = `${Math.min(area.width - 5 * rem, Math.max(5 * rem, x))}px`;
			node.style.top = `${Math.min(area.height - 2.25 * rem, y)}px`;
		};
		const observer = new ResizeObserver(place);
		observer.observe(section);
		return () => observer.disconnect();
	}

	function stars(canvas: HTMLCanvasElement) {
		const draw = () => {
			const { clientWidth: w, clientHeight: h } = canvas;
			const dpr = window.devicePixelRatio || 1;
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			const ctx = canvas.getContext('2d')!;
			ctx.scale(dpr, dpr);
			const random = seededRandom(2000);
			for (let i = 0; i < (w * h) / 2200; i++) {
				const brightness = random() ** 4;
				ctx.globalAlpha = 0.2 + brightness * 0.8;
				ctx.fillStyle = STAR_COLORS[Math.floor(random() * STAR_COLORS.length)];
				ctx.beginPath();
				ctx.arc(random() * w, random() * h, 0.5 + brightness * 0.9, 0, Math.PI * 2);
				ctx.fill();
			}
		};
		const observer = new ResizeObserver(draw);
		observer.observe(canvas);
		return () => observer.disconnect();
	}
</script>

<svelte:window {onkeydown} />

<section
	bind:this={section}
	class={[
		'menu absolute inset-0 z-10 m-0 overflow-hidden rounded-none border-0 p-0 font-sans text-sm',
		started ? 'over-game' : 'bg-black',
		calm && 'calm'
	]}
	aria-label="Main menu"
	inert={behind || loading}
	out:fade={{ duration: calm ? 0 : fadeMs }}
>
	{#if !started}
		<canvas class="absolute inset-0 h-full w-full" aria-hidden="true" {@attach stars}></canvas>
		<div
			class={['absolute inset-0 transition-opacity duration-200', behind && 'opacity-25']}
			aria-hidden="true"
		>
			{#if planetWanted}
				<canvas class="planet-view h-full w-full" {@attach planet}></canvas>
			{/if}
		</div>
	{/if}
	<div
		class={[
			'layout absolute inset-0 flex flex-col overflow-x-hidden overflow-y-auto transition-opacity duration-200',
			zoomed ? 'pointer-events-none opacity-0' : behind && 'opacity-25'
		]}
	>
		<header class="relative z-1 shrink-0 px-6 pt-8">
			<div class="title relative font-display text-white uppercase">
				{#if edition}
					<span class="absolute bottom-full left-0 mb-1 text-xs tracking-widest text-orb-muted">
						{edition}
					</span>
				{/if}
				<span class="orbital block">Orbital</span>
				<span class="velocity block">Velocity</span>
			</div>
			<div class="streak mt-3 max-w-xl" aria-hidden="true"></div>
			<div class="mt-4 flex min-h-10 max-w-xl flex-col gap-2 text-sm text-orb-muted">
				{#if problem}
					<p class="m-0 text-base text-(--orb-warning)" role="alert">{problem}</p>
				{:else}
					<div class="game-text flex justify-between gap-4 text-lg">
						<span class="text-white">{note}</span>
						{#if !started && playing !== null}
							{@const count = `${playing} ${playing === 1 ? 'player' : 'players'} online`}
							{#if online?.length}
								<button class="text-btn shrink-0" onclick={ononline}>{count}</button>
							{:else}
								<span class="shrink-0">{count}</span>
							{/if}
						{/if}
					</div>
				{/if}
			</div>
			{#if !started}
				<div class="intro mt-3 flex max-w-xl flex-col gap-3 text-sm text-orb-muted">
					<p class="m-0">
						Orbital Velocity is a passion project to recreate the spirit of Matt Burch’s
						<a
							class="text-btn"
							href="https://en.wikipedia.org/wiki/Escape_Velocity_(video_game)"
							target="_blank"
							rel="noopener noreferrer">Escape Velocity</a
						>
						(1996) as a 3D role-playing space trading and combat MMO. This is a browser based game and
						needs no download to play, with limited support on mobile devices. This game is in alpha,
						much of it is expected to change. The
						<button class="text-btn" onclick={() => openGroup('Star guides')}>star guide</button>
						and
						<a
							class="text-btn"
							href={codex.href}
							data-sveltekit-noscroll
							data-sveltekit-keepfocus
							data-sveltekit-preload-data="false"
							onclick={codex.action}>codex</a
						>
						is always updated to reflect current mechanics.
					</p>
					{#if !canPlay}
						<p class="m-0">
							{#if signedIn}
								To play now, you’ll need to be manually approved to play the alpha - access is
								limited.
							{:else}
								To play now, you’ll need both an Orb account and to be manually approved to play the
								alpha - access is limited.
							{/if}
							Please inquire in the
							<button class="text-btn" onclick={showDiscord}>Orb Discord</button>
							in #orbital-velocity for more info.
						</p>
					{/if}
				</div>
			{/if}
		</header>

		<div class="orbit relative shrink-0 grow" style:--rows={listed.length}>
			<div class="sky absolute inset-y-0" aria-hidden="true">
				<div class="center">
					{#if !started}
						<div class="planet" style:--room={MENU_PLANET_ROOM}></div>
					{/if}
					<div class="path"></div>
					<div class="path outer"><span class="moon"></span></div>
					<div class="marker" style:--y={heightOf(active)}></div>
				</div>
			</div>
			<ul bind:this={list} class="m-0 list-none p-0">
				{#each shown as { label, key, disabled, tone, choices, action, href }, i (i)}
					<li class="item absolute m-0 flex items-center p-0" style:--y={heightOf(i)}>
						<!-- svelte-ignore a11y_no_static_element_interactions -->
						<svelte:element
							this={href ? 'a' : 'button'}
							{href}
							data-sveltekit-noscroll={href ? '' : undefined}
							data-sveltekit-keepfocus={href ? '' : undefined}
							data-sveltekit-preload-data={href && action ? 'false' : undefined}
							class={['entry font-display uppercase', toneClass(tone)]}
							class:active={i === active}
							disabled={href ? undefined : disabled}
							data-start={!started && i === 0 ? '' : undefined}
							aria-keyshortcuts={key}
							aria-label={choices ? `${label}: ${choices.find(({ on }) => on)?.label}` : undefined}
							onclick={action}
							onfocus={() => {
								active = i;
								if (confirming !== i) confirming = null;
							}}
							onpointerenter={(e: PointerEvent) =>
								(e.currentTarget as HTMLElement).focus({ preventScroll: true })}
						>
							{label}
							{#if key}
								<span class="hidden font-sans text-xs text-orb-subtle md:inline" aria-hidden="true"
									>{key}</span
								>
							{/if}
						</svelte:element>
						{#if choices}
							<div class="flex" role="group" aria-label={label} onpointerenter={() => focusItem(i)}>
								{#each choices as { label, on, pick } (label)}
									<button
										class="choice game-text"
										class:on
										aria-pressed={on}
										tabindex="-1"
										onclick={pick}>{label}</button
									>
								{/each}
							</div>
						{/if}
					</li>
				{/each}
			</ul>
		</div>
	</div>
	<div
		class={[
			'absolute top-3 right-4 z-2 flex gap-2 transition-opacity duration-200',
			zoomed && 'pointer-events-none opacity-0'
		]}
	>
		<IconFlyout label="View size" options={view} title={({ label }) => VIEW_LOOKS[label].title}>
			{#snippet icon(size)}
				{@const { outline, game } = VIEW_LOOKS[size?.label ?? 'Screen']}
				<svg class="size-4 shrink-0" viewBox="0 0 16 16" fill="none" aria-hidden="true">
					<path d={outline} stroke="currentColor" />
					<path d={game} fill="currentColor" />
				</svg>
			{/snippet}
		</IconFlyout>
		<IconFlyout label="Graphics quality" options={graphics}>
			{#snippet icon(quality)}
				{@const lit = quality ? graphics.indexOf(quality) + 1 : 0}
				<svg class="size-4 shrink-0" viewBox="0 0 16 16" fill="none" aria-hidden="true">
					{#each ['M1.5 10.5h3v3h-3z', 'M6.5 6.5h3v7h-3z', 'M11.5 2.5h3v11h-3z'] as bar, at (bar)}
						<path d={bar} stroke="currentColor" fill={at < lit ? 'currentColor' : 'none'} />
					{/each}
				</svg>
			{/snippet}
		</IconFlyout>
		{#if header}
			{@const label = header.hidden ? 'Show header' : 'Hide header'}
			<button
				class={[
					'game-btn-secondary game-btn-icon game-btn-small',
					header.hidden ? 'inline-flex' : 'hidden md:inline-flex'
				]}
				aria-label={label}
				title={label}
				onclick={header.toggle}><span aria-hidden="true">{header.hidden ? '▼' : '▲'}</span></button
			>
		{/if}
	</div>
	{#if !started && planetShown}
		<div
			{@attach underPlanet}
			in:fade={{ duration: calm ? 0 : 800 }}
			class={[
				'absolute z-2 flex -translate-x-1/2 items-center gap-1 transition-opacity duration-200',
				zoomed && 'pointer-events-none opacity-0'
			]}
		>
			{#if seed !== null}<LikePlanet {seed} />{/if}
			<input
				class="seed tabular-nums"
				inputmode="numeric"
				maxlength="6"
				aria-label="Planet seed"
				title="Planet seed. Type one and press Enter to see its planet."
				value={seed}
				onfocus={(e) => e.currentTarget.select()}
				onchange={(e) => pickSeed(e.currentTarget)}
			/>
			<button
				class="choice seed-copy"
				aria-label={copied ? 'Seed copied' : 'Copy the seed'}
				title={copied ? 'Copied' : 'Copy'}
				onclick={copySeed}
			>
				<svg
					viewBox="0 0 16 16"
					width="14"
					height="14"
					fill="none"
					stroke="currentColor"
					stroke-width="1.5"
					aria-hidden="true"
				>
					{#if copied}
						<path d="M3 8.5l3.2 3.2L13 4.8" />
					{:else}
						<rect x="5.5" y="5.5" width="8" height="8" />
						<path d="M10.5 5.5v-3h-8v8h3" />
					{/if}
				</svg>
			</button>
		</div>
	{/if}
	<div
		class={[
			'absolute right-4 bottom-2 z-2 flex items-center gap-3 text-xs text-orb-subtle transition-opacity duration-200',
			zoomed && 'pointer-events-none opacity-0'
		]}
	>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<svelte:element
			this={changes.href ? 'a' : 'button'}
			href={changes.href}
			data-sveltekit-noscroll={changes.href ? '' : undefined}
			data-sveltekit-keepfocus={changes.href ? '' : undefined}
			data-sveltekit-preload-data={changes.href ? 'false' : undefined}
			class="text-btn"
			onclick={changes.action}>Change log</svelte:element
		>
		<span>v{VERSION}</span>
	</div>
</section>

<style>
	/* --ring, --planet, --middle and --y are in rem without the unit, so they can go in sqrt() and asin(). */
	.menu {
		container-type: size;
	}

	.layout {
		--ring: 12.5;
		--planet: 8.5;
		--middle: -5.5;
		/* How far the rings may reach outside the menu's own box. */
		--bleed: 0px;
	}

	.over-game {
		background: rgb(0 0 0 / 0.75);
	}

	.title {
		line-height: 0.9;
		text-shadow: 0 0 2.5rem color-mix(in srgb, var(--orb-highlight) 55%, transparent);
	}

	.orbital {
		font-size: clamp(1.25rem, 3.2cqw, 2.75rem);
		letter-spacing: 0.62em;
		color: var(--orb-highlight);
	}

	.velocity {
		width: fit-content;
		font-size: clamp(3.25rem, 9cqw, 8rem);
		letter-spacing: 0.02em;
		transform: skewX(-12deg);
		transform-origin: 0 100%;
	}

	.streak {
		height: 2px;
		background: linear-gradient(90deg, var(--orb-highlight), transparent);
	}

	.orbit {
		width: 100%;
		min-height: calc(var(--rows) * 2.75rem + 3rem);
	}

	/* Keeps the rings from making the menu scroll. */
	.sky {
		right: calc(min(var(--bleed), 10rem) * -1);
		left: calc(var(--bleed) * -1);
		overflow: clip;
		mask-image: linear-gradient(transparent, black 2rem);
	}

	.center {
		position: absolute;
		top: 50%;
		left: calc(var(--bleed) + var(--middle) * 1rem);
	}

	.center > * {
		position: absolute;
		border-radius: 50%;
	}

	.planet,
	.path {
		width: calc(var(--size) * 2 * 1rem);
		height: calc(var(--size) * 2 * 1rem);
		top: calc(var(--size) * -1 * 1rem);
		left: calc(var(--size) * -1 * 1rem);
	}

	.planet {
		--size: calc(var(--planet) * var(--room));
		touch-action: manipulation;
		user-select: none;
	}

	/* Where only the planet's right side shows, the light comes from there. */
	.planet-view {
		transform: scaleX(-1);
	}

	.path,
	.center > .marker {
		pointer-events: none;
	}

	.path {
		--size: var(--ring);
		border: 1px solid var(--orb-border);
	}

	.outer {
		--size: calc(var(--ring) * 1.9);
		border-color: var(--orb-border-faint);
		animation: circle 120s linear infinite;
	}

	.moon {
		position: absolute;
		top: 50%;
		right: -0.25rem;
		width: 0.5rem;
		height: 0.5rem;
		border-radius: 50%;
		background: var(--orb-link);
		box-shadow: 0 0 0.75rem var(--orb-highlight);
	}

	/* Turning before moving out takes it along the ring instead of straight to the next item. */
	.center > .marker {
		width: 1rem;
		height: 1rem;
		margin: -0.5rem;
		border-radius: 0;
		background: white;
		clip-path: polygon(0 0, 100% 50%, 0 100%, 28% 50%);
		transform: rotate(asin(var(--y) / var(--ring))) translateX(calc(var(--ring) * 1rem));
		transition: transform 0.25s ease-out;
	}

	/* A dark edge around the words, so they can be read over a bright planet. */
	.item,
	.intro {
		--edge: 0 0 2px black, 0 0 5px black, 0 0 0.75rem rgb(0 0 0 / 0.85);
	}

	.item {
		top: calc(50% + (var(--y) - 1.375) * 1rem);
		left: calc((var(--middle) + sqrt(var(--ring) * var(--ring) - var(--y) * var(--y)) + 1) * 1rem);
	}

	.entry,
	.item .choice,
	.intro {
		text-shadow: var(--edge);
	}

	.intro {
		background: rgb(0 0 0 / 0.5);
		box-shadow: 0 0 0.75rem 0.5rem rgb(0 0 0 / 0.5);
	}

	.intro .text-btn {
		text-shadow: inherit;
	}

	.entry {
		display: flex;
		height: 2.75rem;
		text-decoration: none;
		align-items: center;
		gap: 0.75rem;
		padding: 0 1rem 0 0.5rem;
		border: 0;
		border-radius: 0;
		background: none;
		color: var(--orb-highlight);
		font-size: 1.5rem;
		letter-spacing: 0.08em;
		white-space: nowrap;
		outline: none;
		transition:
			color 0.15s ease,
			translate 0.2s ease-out;
	}

	.entry.active:not(:disabled) {
		color: white;
		text-shadow:
			var(--edge),
			0 0 1rem var(--orb-highlight);
		translate: 0.5rem 0;
	}

	:global([data-early-start='wanted']) .menu:not(.calm) .entry[data-start] {
		animation: wait 0.5s ease-in-out infinite alternate;
	}

	.entry:has(+ div) {
		padding-right: 0.5rem;
	}

	.choice {
		padding: 0.25rem 0.375rem;
		border: 0;
		border-bottom: 2px solid transparent;
		border-radius: 0;
		background: none;
		color: var(--orb-muted);
		font-size: 1rem;
		outline: none;
	}

	.choice.seed-copy {
		display: flex;
		padding: 0.25rem;
		color: var(--orb-subtle);
	}

	.seed {
		width: 4rem;
		padding: 0.25rem 0;
		border: 0;
		border-bottom: 1px solid transparent;
		border-radius: 0;
		background: none;
		color: var(--orb-subtle);
		font-size: 0.75rem;
		letter-spacing: 0.08em;
		text-align: right;
	}

	.seed:hover {
		color: var(--orb-highlight);
	}

	.seed:focus {
		border-bottom-color: var(--orb-border);
		color: white;
		outline: none;
	}

	.text-btn {
		padding: 0;
		border: 0;
		border-radius: 0;
		background: none;
		color: var(--orb-muted);
		font-size: inherit;
		text-decoration: underline;
		outline: none;
	}

	.text-btn:is(:hover, :focus-visible) {
		color: white;
	}

	.choice:is(:hover, :focus-visible) {
		color: white;
	}

	.choice.on {
		border-bottom-color: var(--orb-highlight);
		color: white;
	}

	.calm .outer {
		animation: none;
	}

	.calm .marker,
	.calm .entry {
		transition: none;
	}

	@keyframes wait {
		to {
			opacity: 0.4;
		}
	}

	@keyframes circle {
		to {
			transform: rotate(1turn);
		}
	}

	@container (width >= 54rem) {
		.layout {
			--ring: 17;
			--planet: 11.5;
			--middle: 1;
			flex-direction: row;
			align-items: center;
		}

		.layout > header {
			flex: 1;
			order: 1;
			padding: 1.5rem 2.5rem 1.5rem 0;
		}

		.orbit {
			flex: none;
			width: 32.5rem;
			height: 100%;
		}
	}

	/* Wide enough for the whole planet: everything sits in the middle. */
	@container (width >= 70rem) {
		.layout {
			--ring: 25;
			--middle: 7.5;
			--bleed: 100cqw;
			justify-content: center;
		}

		.layout > header {
			flex: 0 1 33rem;
			padding-right: 0;
			padding-left: 2.5rem;
		}

		.orbit {
			width: 47rem;
		}

		.planet-view {
			transform: none;
		}
	}
</style>
