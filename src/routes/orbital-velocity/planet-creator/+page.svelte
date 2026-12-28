<script lang="ts">
	import { afterNavigate, goto, invalidate, pushState, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import GameFrame from '$lib/components/GameFrame.svelte';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import { HEADER_COOKIE, HIDDEN_HEADER } from '$lib/data/orbitalVelocity/viewSize';
	import { BACK_ENTRY, onBackEntry } from '../backEntry';
	import PlanetCreator from '../PlanetCreator.svelte';

	let { data } = $props();

	function toggleHeader() {
		const value = data.hideHeader ? '' : HIDDEN_HEADER;
		document.cookie = `${HEADER_COOKIE}=${value}; path=/orbital-velocity; max-age=${value ? 31536000 : 0}; samesite=lax`;
		void invalidate('orbital-velocity:view');
	}

	const { searchParams } = page.url;
	const opened = {
		seed: searchParams.get('seed') ?? '',
		system: searchParams.get('system') ?? ''
	};

	function keepSeed(seed: string, system: string) {
		replaceState(`?seed=${seed}${system && `&system=${system}`}`, onBackEntry() ? BACK_ENTRY : {});
	}

	const HOME = '/orbital-velocity';
	/** Opened from the title screen, which is where Back goes by itself. */
	let fromTitle = false;

	afterNavigate(
		({ from }) => (fromTitle = from?.route.id === '/orbital-velocity/[[screen=ovScreen]]')
	);

	function close() {
		if (fromTitle || onBackEntry()) history.back();
		else void goto(HOME, { replaceState: true });
	}

	/** Browsers skip history entries that were left without a click or key press on them. */
	function onTouched() {
		if (!fromTitle && !onBackEntry()) pushState(location.href, BACK_ENTRY);
	}

	/** Back goes to the title screen, also for someone who came straight here. */
	function onHistory() {
		if (fromTitle || onBackEntry() || location.pathname !== page.url.pathname) return;
		setTimeout(() => void goto(HOME, { replaceState: true }));
	}
</script>

<svelte:window onpopstate={onHistory} onpointerup={onTouched} onkeyup={onTouched} />

<PageMeta
	title="Planet Creator"
	description="Make your own planet, star or black hole with the same controls Orbital Velocity's planets are made with. Every seed is a different planet."
/>

<GameFrame>
	<PlanetCreator
		header={{ hidden: data.hideHeader, toggle: toggleHeader }}
		{opened}
		onseed={keepSeed}
		onclose={close}
	/>
</GameFrame>
