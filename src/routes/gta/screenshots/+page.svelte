<PageMeta
	title="GTA V Screenshots"
	description="Screenshots from Orb's crew in Grand Theft Auto V and GTA Online, from their Steam profiles."
/>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Lightbox from '$lib/components/Lightbox.svelte';
	import Pagination from '$lib/components/Pagination.svelte';
	import type { PageData } from './$types';

	const PER_PAGE = 20;

	let { data }: { data: PageData } = $props();

	let active = $state<number | null>(null);
	let page = $state(1);

	const totalPages = $derived(Math.ceil(data.screenshots.length / PER_PAGE));
	const offset = $derived((page - 1) * PER_PAGE);
	const visible = $derived(data.screenshots.slice(offset, offset + PER_PAGE));

	$effect(() => {
		if (active !== null) page = Math.floor(active / PER_PAGE) + 1;
	});
</script>

<div class="flex flex-col gap-6">
	<h3>GTA V — Crew Screenshots</h3>
	<p class="body-secondary -mt-4">Taken by crew members in GTA V, Legacy and Enhanced.</p>
	{#if data.screenshots.length}
		<Pagination bind:page {totalPages} label="Screenshot pages" />
		<ul
			class="grid list-none grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5 p-0"
		>
			{#each visible as item, i (item.steam_file_id)}
				<li>
					<button
						type="button"
						class="btn-ghost group block aspect-video w-full cursor-zoom-in overflow-hidden rounded border border-border-faint bg-black p-0 hover:border-orb-highlight"
						onclick={() => (active = offset + i)}
					>
						<img
							src={item.preview_url}
							alt={item.title || 'GTA V screenshot'}
							loading="lazy"
							class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
						/>
					</button>
				</li>
			{/each}
		</ul>
		<Pagination bind:page {totalPages} label="Screenshot pages (bottom)" />
	{:else}
		<p class="text-orb-muted">No GTA V screenshots from crew members yet.</p>
	{/if}
</div>

<Lightbox shots={data.screenshots} bind:index={active} alt="GTA V screenshot" />
