<script lang="ts">
	import { untrack } from 'svelte';
	import { goto, invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import GameFrame from '$lib/components/GameFrame.svelte';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import {
		HEADER_COOKIE,
		HIDDEN_HEADER,
		SMALL_VIEW,
		VIEW_COOKIE
	} from '$lib/data/orbitalVelocity/viewSize';
	import { setSharedEdits } from '$lib/data/orbitalVelocity/gameEdits';
	import { NEW_PILOT, newPilot } from '$lib/data/orbitalVelocity/pilotSave';
	import { SANDBOX_SYSTEM } from '$lib/data/orbitalVelocity/sandbox';
	import { SANDBOX_PATH, SANDBOX_SCREEN } from '$lib/data/orbitalVelocity/screens';
	import { STARTING_SHIP, STARTING_SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type { PilotSave } from '$lib/types/orbitalVelocity';
	import GameCanvas from '../GameCanvas.svelte';
	import { isCalm } from '../graphics';

	const TITLE_FONTS = [
		'https://fonts.gstatic.com/s/ropasans/v16/EYqxmaNOzLlWtsZSScy6XTNpcZGf2w.woff2',
		'https://fonts.gstatic.com/s/notosans/v42/o-0bIpQlx3QUlC5A4PNB6Ryti20_6n1iPHjc5a7du3mhPy0.woff2'
	];

	let { data } = $props();
	untrack(() => setSharedEdits(data.edits));

	/** Goes up each time a player returns to the title screen, which starts over with a fresh game. */
	let visit = $state(0);
	/** Back on the title screen from a game. */
	let returned = $state(false);
	/** Where the player was when they returned to the title screen, as `data` is from before that. */
	let left = $state.raw<PilotSave | null>(null);
	/** An admin is playing as a new pilot, which isn't saved. */
	let trial = $state(false);
	let trialShip = $state(STARTING_SHIP);

	/** A developer is in the Sandbox, with a copy of their own ship. */
	let sandbox = $derived(page.params.screen === SANDBOX_SCREEN);

	/** Who's playing: the saved pilot, a new one, or whoever visits the Sandbox. */
	function pilotNow(own: PilotSave): PilotSave {
		if (trial && !sandbox) return newPilot(trialShip);
		const pilot = data.session ? NEW_PILOT : (left ?? own);
		if (!sandbox) return pilot;
		const ship = { ...pilot.ship };
		delete ship.fuel;
		return { ...NEW_PILOT, system: SANDBOX_SYSTEM, landed: null, introduced: true, ship };
	}

	const FADE_MS = 1500;
	/** How long the message stays once the screen is black. */
	const READ_MS = 2500;
	let curtain = $state<HTMLDivElement>();

	/** Fades to black with a message before the dev server reloads the page, which it also does after a restart. */
	$effect(() => {
		const hot = import.meta.hot;
		if (!hot || !curtain) return;
		const shade = curtain;
		let left: Promise<void> | null = null;
		const leave = () =>
			(left ??= new Promise((resolve) => {
				const fade = isCalm() ? 0 : FADE_MS;
				shade.showPopover();
				shade.animate({ opacity: [0, 1] }, fade);
				setTimeout(resolve, fade + READ_MS);
			}));
		const events = ['vite:beforeFullReload', 'vite:ws:disconnect'];
		for (const event of events) hot.on(event, leave);
		return () => events.forEach((event) => hot.off(event, leave));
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
	<!-- Remembers a click on Start game from before the page's own code runs, for `takeEarlyStart`. -->
	<script>
		if (document.readyState === 'loading')
			addEventListener('click', ({ target }) => {
				const { dataset } = document.documentElement;
				if (!dataset.earlyStart && target.closest('[data-start]')) dataset.earlyStart = 'wanted';
			});
	</script>
</svelte:head>

<GameFrame title="Orbital Velocity" small={!data.fillPage}>
	{#key `${visit} ${sandbox} ${data.session}`}
		<GameCanvas
			account={data.account && { ...data.account, pilot: pilotNow(data.account.pilot) }}
			rights={data.rights}
			small={!data.fillPage}
			{returned}
			{trial}
			ontrial={() => {
				trialShip = STARTING_SHIPS[Math.floor(Math.random() * STARTING_SHIPS.length)];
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
			onsandbox={async (pilot) => {
				returned = true;
				if (!trial) left = pilot;
				await goto(SANDBOX_PATH);
				trial = false;
			}}
		/>
	{/key}
</GameFrame>
{#if import.meta.hot}
	<!-- A popover, so it lies over the site's header and works in full screen too. -->
	<div
		bind:this={curtain}
		class="game-ui fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-black p-6"
		popover="manual"
		role="alert"
	>
		<p
			class="m-0 flex h-full items-center justify-center text-center font-display text-2xl text-balance text-white"
		>
			Server has updated to new version and is restarting. Returning you to menu
		</p>
	</div>
{/if}
