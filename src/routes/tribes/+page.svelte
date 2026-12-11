<PageMeta
	title="Starsiege: Tribes"
	description="Orb in Starsiege: Tribes, the original game we were founded in. Live server browser, downloads and community links."
/>

<script lang="ts">
	// routes/tribes/+page.svelte
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import VgsMenu from './vgsMenu.svelte';
	import Downloads from './Downloads.svelte';
	import ServerBrowser from './ServerBrowser.svelte';
	import Icon from 'svelte-awesome';
	import { faArrowUpRightFromSquare, faBan } from '@fortawesome/free-solid-svg-icons';
	import type { TribesPageData } from '$lib/types/tribes';

	let { data }: { data: TribesPageData } = $props();
</script>

<Container>
	<div class="relative">
		<PageHeader title="Tribes" subtitle="the original" effect="terrain" />
		<div
			class="pointer-events-none absolute top-[10px] left-1/2 -translate-x-1/2 -translate-y-1/2 [&_*]:pointer-events-auto"
		>
			<VgsMenu />
		</div>
	</div>

	<p>
		Orb was founded in Tribes as well as contributed to several of the game's several widely used
		mods such as Annhilation, Tribes RPG, and Shifter. There is not a lot of servers still online,
		but the game is freeware and available to all to download and play.
	</p>

	<section class="mt-4">
		<h2>Tribes 1 Realtime Master Server List</h2>
		<ServerBrowser />
	</section>

	<Downloads />

	<section class="space-y-4">
		<h2>Links</h2>
		<p class="text-orb-highlight/75">
			Please note - Tribes is a game from 1998, many of these sites will fade away over time. I've
			attempted to keep as many links to old resources here as possible.
		</p>
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
			{#each data.links as link (link.href)}
				{#if link.defunct}
					<span
						class="flex items-center gap-3 rounded border border-border-faint/30 bg-bg-deep/10 px-4 py-3 text-orb-highlight/25 line-through cursor-not-allowed select-none"
					>
						<Icon data={faBan} class="shrink-0 text-[0.8rem]" />
						{link.label}
					</span>
				{:else}
					<a
						href={link.href}
						target="_blank"
						rel="noopener noreferrer"
						class="flex items-center gap-3 rounded border border-border-faint/60 bg-bg-deep/20 px-4 py-3 text-orb-link no-underline transition hover:border-border hover:text-white"
					>
						<Icon data={faArrowUpRightFromSquare} class="shrink-0 text-[0.8rem] opacity-50" />
						{link.label}
					</a>
				{/if}
			{/each}
		</div>
	</section>
</Container>