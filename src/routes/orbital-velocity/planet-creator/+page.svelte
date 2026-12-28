<script lang="ts">
	import { goto, invalidate, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import GameFrame from '$lib/components/GameFrame.svelte';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import { HEADER_COOKIE, HIDDEN_HEADER } from '$lib/data/orbitalVelocity/viewSize';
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
		replaceState(`?seed=${seed}${system && `&system=${system}`}`, page.state);
	}
</script>

<PageMeta
	title="Planet Creator"
	description="Make your own planet, star or black hole with the same controls Orbital Velocity's planets are made with. Every seed is a different planet."
/>

<GameFrame>
	<PlanetCreator
		header={{ hidden: data.hideHeader, toggle: toggleHeader }}
		{opened}
		onseed={keepSeed}
		onclose={() => void goto('/orbital-velocity')}
	/>
</GameFrame>
