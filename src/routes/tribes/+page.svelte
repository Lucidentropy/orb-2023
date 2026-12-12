<script lang="ts">
	// routes/tribes/+page.svelte
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import VgsMenu from './vgsMenu.svelte';
	import { broadside, tribesMaps, tribesReplays } from '$lib/data/tribes/maps';
	import { page } from '$app/state';
	import Downloads from './Downloads.svelte';
	import ServerBrowser from './ServerBrowser.svelte';
	import Icon from 'svelte-awesome';
	import { faArrowUpRightFromSquare, faBan } from '@fortawesome/free-solid-svg-icons';
	import type { TribesPageData } from '$lib/types/tribes';

	let { data }: { data: TribesPageData } = $props();

	// ?map=<id> shows another map in the header, with its recording if there is one; otherwise a random one.
	const mapId = $derived(page.url.searchParams.get('map') ?? data.randomMap);
	const map = $derived(Object.hasOwn(tribesMaps, mapId) ? tribesMaps[mapId] : broadside);
	const recording = $derived.by(() => {
		const choices = tribesReplays.filter((r) => r.map === map.id);
		return choices[Math.floor(data.replayPick * choices.length)];
	});
</script>

<PageMeta
	title="Starsiege: Tribes"
	description="Orb in Starsiege: Tribes, the original game we were founded in. Live server browser, downloads and community links."
/>

<Container className="tribes-page">
	<VgsMenu title="Tribes" logo="/images/tribes/tribes-logo.png" {map} {recording} />

	<p>
		Orb was founded in Tribes as well as contributed to several of the game's several widely used
		mods such as Annhilation, Tribes RPG, and Shifter. There is not a lot of servers still online,
		but the game is freeware and available to all to download and play.
	</p>

	<section class="server-list tribes-brackets mt-4">
		<h2>Tribes 1 Realtime Master Server List</h2>
		<ServerBrowser />
	</section>

	<Downloads />

	<section class="tribes-brackets space-y-4">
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
						class="flex items-center gap-3 rounded border border-border-faint/60 bg-bg-deep/20 px-4 py-3 text-orb-link no-underline transition hover:border-(--tribes-gold) hover:text-white"
					>
						<Icon
							data={faArrowUpRightFromSquare}
							class="shrink-0 text-[0.8rem] text-(--tribes-gold)"
						/>
						{link.label}
					</a>
				{/if}
			{/each}
		</div>
	</section>
</Container>

<style>
	/* The two text oranges from the in-game server info screen. */
	:global(.tribes-page) {
		--tribes-gold: #d88e00;
		--tribes-gold-light: #ffd07b;
	}

	/* Section titles styled like the in-game menus: the green play arrow, then a frame line that fades out. */
	:global(.tribes-page section > h2) {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.25rem 0;
		border-radius: 0;
		background: none;
		color: var(--tribes-gold-light);
		font-size: 1.125rem;
		text-transform: uppercase;
		letter-spacing: 0.12em;
		text-shadow:
			1px 1px 1px #000,
			0 0 10px color-mix(in srgb, var(--tribes-gold) 45%, transparent);
	}

	:global(.tribes-page section > h2)::before {
		content: '';
		flex: none;
		width: 1.1rem;
		height: 1.25rem;
		background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 20'%3E%3Cpolygon points='2,1.5 16,10 2,18.5' fill='%23002800' stroke='%233cec07' stroke-width='1.5' stroke-linejoin='round'/%3E%3Cpolygon points='5,7 10,10 5,13' fill='%233cec07'/%3E%3C/svg%3E")
			center / contain no-repeat;
		filter: drop-shadow(0 0 4px rgba(60, 236, 7, 0.45));
	}

	:global(.tribes-page section > h2)::after {
		content: '';
		flex: 1;
		min-width: 2rem;
		height: 0.5rem;
		border-top: 1px solid #3cec07;
		background: linear-gradient(#3cec07, #3cec07) left top / 1px 100% no-repeat;
		box-shadow: 0 -1px 4px -2px rgba(60, 236, 7, 0.6);
		mask-image: linear-gradient(to right, #000 70%, transparent);
		align-self: flex-end;
		margin-bottom: 0.55rem;
	}

	:global(.tribes-page .badge-primary) {
		border-color: color-mix(in srgb, var(--tribes-gold) 60%, transparent);
		color: var(--tribes-gold-light);
	}

	/* Holds roughly a typical day's list while loading, then eases to the real height once the table has slid in. */
	.server-list {
		min-height: 55rem;
		transition: min-height 0.5s ease 0.8s;
	}

	.server-list:has(:global(#tribesMasterList)) {
		min-height: 0;
	}

	:global(.tribes-brackets) {
		position: relative;
	}

	:global(.tribes-brackets)::before,
	:global(.tribes-brackets)::after {
		content: '';
		position: absolute;
		top: -4px;
		bottom: -4px;
		width: 10px;
		border-block: 1px solid #0f0;
		pointer-events: none;
		z-index: 1;
	}

	:global(.tribes-brackets)::before {
		left: -4px;
		border-left: 1px solid #0f0;
	}

	:global(.tribes-brackets)::after {
		right: -4px;
		border-right: 1px solid #0f0;
	}
</style>
