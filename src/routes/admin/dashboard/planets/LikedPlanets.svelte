<script lang="ts">
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { globe, heart } from 'svelte-awesome/icons';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import { PLANET_SORTS, type PlanetLikes, type PlanetSort } from '$lib/types/planetLikes';
	import { drawPlanets } from '../../../orbital-velocity/planetPictures';

	let {
		data
	}: {
		data: {
			liked: PlanetLikes[];
			totals: { planets: number; likes: number };
			sort: PlanetSort;
			page: number;
			pages: number;
		};
	} = $props();

	const SORT_LABELS: Record<PlanetSort, string> = {
		likes: 'Most liked',
		recent: 'Latest likes'
	};

	let grid = $state<HTMLUListElement>();
	let failed = $state(false);

	$effect(() => {
		if (!grid || !data.liked.length) return;
		const stop = new AbortController();
		const canvases = [...grid.querySelectorAll('canvas')];
		failed = false;
		drawPlanets(
			data.liked.map(({ seed }, i) => ({ seed, canvas: canvases[i] })),
			stop.signal
		).catch((err) => {
			console.error('[admin] planet pictures failed:', err);
			failed = true;
		});
		return () => stop.abort();
	});

	const when = (date: Date) =>
		date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
</script>

<div class="flex flex-col gap-6">
	<AdminSectionTitle
		icon={globe}
		title="Liked planets"
		about="Seeds that visitors liked on Orbital Velocity's title screen or in the Planet Creator. Pick one to see it up close."
	/>

	<div class="flex flex-wrap items-center gap-2">
		<nav class="tabs" aria-label="Sort">
			{#each PLANET_SORTS as sort (sort)}
				<a
					href="?sort={sort}"
					class="tab no-underline"
					class:active={data.sort === sort}
					aria-current={data.sort === sort ? 'page' : undefined}
					data-sveltekit-noscroll>{SORT_LABELS[sort]}</a
				>
			{/each}
		</nav>
		<p class="m-0 ml-auto text-sm text-orb-muted">
			<span class="text-white tabular-nums">{data.totals.likes.toLocaleString()}</span>
			{data.totals.likes === 1 ? 'like' : 'likes'} on
			<span class="text-white tabular-nums">{data.totals.planets.toLocaleString()}</span>
			{data.totals.planets === 1 ? 'planet' : 'planets'}
		</p>
	</div>

	{#if failed}
		<p class="m-0 text-sm text-orb-muted">The planets couldn't be drawn in this browser.</p>
	{/if}

	{#if data.liked.length}
		<ul
			bind:this={grid}
			class="m-0 grid list-none grid-cols-2 gap-4 p-0 sm:grid-cols-3 lg:grid-cols-4"
		>
			{#each data.liked as { seed, likes, firstLikedAt, lastLikedAt } (seed)}
				<li class="m-0 border border-border-faint bg-black p-3">
					<canvas
						class="aspect-square w-full opacity-0 transition-opacity duration-500 motion-reduce:transition-none"
						aria-hidden="true"
					></canvas>
					<div class="mt-2 flex items-center justify-between gap-2">
						<a
							class="min-w-0 truncate tabular-nums"
							href="/orbital-velocity/planet-creator?seed={seed}"
							title={seed}>{seed}</a
						>
						<span class="inline-flex items-center gap-2 text-danger tabular-nums">
							<Icon data={heart} aria-hidden="true" />
							{likes.toLocaleString()}
						</span>
					</div>
					<p class="m-0 text-xs text-orb-subtle" title="First liked {when(firstLikedAt)}">
						{when(lastLikedAt)}
					</p>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="m-0 text-sm text-orb-muted">No likes yet.</p>
	{/if}

	{#if data.pages > 1}
		<nav class="pager" aria-label="Liked planets pages">
			<a
				class="pager-btn"
				href="?sort={data.sort}&page={data.page - 1}"
				aria-disabled={data.page === 1}
				aria-label="Previous page"
				data-sveltekit-noscroll>◀</a
			>
			<span class="px-2 text-sm text-orb-muted">Page {data.page} of {data.pages}</span>
			<a
				class="pager-btn"
				href="?sort={data.sort}&page={data.page + 1}"
				aria-disabled={data.page === data.pages}
				aria-label="Next page"
				data-sveltekit-noscroll>▶</a
			>
		</nav>
	{/if}
</div>
