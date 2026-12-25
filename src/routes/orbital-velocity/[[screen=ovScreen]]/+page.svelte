<script lang="ts">
	import { goto, invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import {
		HEADER_COOKIE,
		HIDDEN_HEADER,
		SMALL_VIEW,
		VIEW_COOKIE
	} from '$lib/data/orbitalVelocity/viewSize';
	import { NEW_PILOT } from '$lib/data/orbitalVelocity/pilotSave';
	import { SANDBOX_SYSTEM } from '$lib/data/orbitalVelocity/sandbox';
	import { SANDBOX_SCREEN } from '$lib/data/orbitalVelocity/screens';
	import type { PilotSave } from '$lib/types/orbitalVelocity';
	import GameCanvas from '../GameCanvas.svelte';

	const TITLE_FONTS = [
		'https://fonts.gstatic.com/s/ropasans/v16/EYqxmaNOzLlWtsZSScy6XTNpcZGf2w.woff2',
		'https://fonts.gstatic.com/s/notosans/v42/o-0bIpQlx3QUlC5A4PNB6Ryti20_6n1iPHjc5a7du3mhPy0.woff2'
	];

	let { data } = $props();

	/** Goes up each time a player returns to the title screen, which starts over with a fresh game. */
	let visit = $state(0);
	/** Back on the title screen from a game. */
	let returned = $state(false);
	/** Where the player was when they returned to the title screen, as `data` is from before that. */
	let left = $state.raw<PilotSave | null>(null);
	/** An admin is playing as a new pilot, which isn't saved. */
	let trial = $state(false);

	/** A developer is in the Sandbox, with a copy of their own ship. */
	let sandbox = $derived(page.params.screen === SANDBOX_SCREEN);

	/** Who's playing: the saved pilot, a new one, or whoever visits the Sandbox. */
	function pilotNow(own: PilotSave): PilotSave {
		if (trial) return NEW_PILOT;
		const pilot = data.session ? NEW_PILOT : (left ?? own);
		if (!sandbox) return pilot;
		const ship = { ...pilot.ship };
		delete ship.fuel;
		return { ...NEW_PILOT, system: SANDBOX_SYSTEM, landed: null, introduced: true, ship };
	}

	/** Set while reloading after a code change, which only happens on the dev server. */
	const RELOADED = 'ov-reloaded';
	const FADE_MS = 600;
	let curtain = $state<HTMLDivElement>();

	/** Fades to black before the dev server reloads the page, and back in after, instead of a sudden jump. */
	$effect(() => {
		const hot = import.meta.hot;
		if (!hot || !curtain) return;
		const shade = curtain;
		const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (sessionStorage.getItem(RELOADED)) {
			sessionStorage.removeItem(RELOADED);
			shade.style.opacity = '1';
			requestAnimationFrame(() => requestAnimationFrame(() => (shade.style.opacity = '0')));
		}
		const leave = () => {
			sessionStorage.setItem(RELOADED, '1');
			if (calm) return;
			shade.style.opacity = '1';
			return new Promise<void>((resolve) => setTimeout(resolve, FADE_MS));
		};
		hot.on('vite:beforeFullReload', leave);
		return () => hot.off('vite:beforeFullReload', leave);
	});

	function resize() {
		const view = data.fillPage ? SMALL_VIEW : 'full';
		document.cookie = `${VIEW_COOKIE}=${view}; path=/orbital-velocity; max-age=31536000; samesite=lax`;
		void invalidate('orbital-velocity:view');
	}

	function toggleHeader() {
		const value = data.hideHeader ? '' : HIDDEN_HEADER;
		document.cookie = `${HEADER_COOKIE}=${value}; path=/orbital-velocity; max-age=${value ? 31536000 : 0}; samesite=lax`;
		void invalidate('orbital-velocity:view');
	}
</script>

<PageMeta
	title={sandbox ? 'Orbital Velocity Sandbox' : 'Orbital Velocity'}
	description="A small space-flight game in the browser. Fly around, jump between systems and see other players' ships."
	noindex={sandbox}
/>

<svelte:head>
	{#each TITLE_FONTS as href (href)}
		<link rel="preload" as="font" type="font/woff2" crossorigin="anonymous" {href} />
	{/each}
	<link
		href="https://fonts.googleapis.com/css2?family=Rajdhani:wght@600&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

<!-- The game keeps running when the size changes, so it can't move in or out of a Container. -->
<main class={data.fillPage ? 'h-full' : 'mx-auto mt-2 max-w-[1440px] px-2 sm:px-4 md:px-6'}>
	<div
		class={data.fillPage
			? 'h-full'
			: 'orb-theme-panel relative rounded-[4.5px] p-3 text-orb-highlight sm:p-6 md:p-10'}
	>
		{#if data.fillPage}
			<h1 class="sr-only">Orbital Velocity</h1>
		{:else}
			<PageHeader title="Orbital Velocity" effect="orbits" />
		{/if}
		{#key `${visit} ${sandbox} ${data.session}`}
			<GameCanvas
				account={data.account && { ...data.account, pilot: pilotNow(data.account.pilot) }}
				rights={data.rights}
				small={!data.fillPage}
				{returned}
				{trial}
				ontrial={() => {
					trial = true;
					visit++;
				}}
				{sandbox}
				session={data.session}
				onresize={resize}
				header={data.fillPage ? { hidden: data.hideHeader, toggle: toggleHeader } : null}
				onquit={(pilot) => {
					returned = true;
					if (sandbox) {
						void goto('/orbital-velocity');
						return;
					}
					if (!trial) left = pilot;
					trial = false;
					visit++;
				}}
			/>
		{/key}
	</div>
</main>
{#if import.meta.hot}
	<div
		bind:this={curtain}
		class="pointer-events-none fixed inset-0 z-50 bg-black opacity-0 transition-opacity duration-600 motion-reduce:transition-none"
		aria-hidden="true"
	></div>
{/if}
