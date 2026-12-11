<PageMeta title="Members" description="People with accounts on the Clan Orb site, and the games they play." />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { profileGames } from '$lib/data/members/games';

	let { data } = $props();

	const gameName = new Map(profileGames.map((g) => [g.id, g.name]));
</script>

<Container>
	<PageHeader title="Members" subtitle="Everyone with an account on the site" effect="constellation" />

	{#if data.members.length === 0}
		<p class="body-secondary">No members on this page.</p>
	{:else}
		<ul class="m-0 grid list-none gap-x-8 p-0 md:grid-cols-2">
			{#each data.members as member (member.handle)}
				<li class="border-b border-border-faint/50">
					<a href="/members/{member.handle}" class="group flex items-center gap-3 px-1 py-3 no-underline">
						{#if member.avatarUrl}
							<img src={member.avatarUrl} alt="" class="size-10 shrink-0 rounded" loading="lazy" />
						{:else}
							<span class="flex size-10 shrink-0 items-center justify-center rounded bg-bg-deep font-bold text-orb-highlight">
								{member.displayName[0]?.toUpperCase()}
							</span>
						{/if}
						<div class="min-w-0 flex-1">
							<div class="flex items-baseline gap-2">
								<span class="truncate font-semibold text-white group-hover:text-orb-highlight">{member.displayName}</span>
								{#if member.role !== 'guest'}<span class="text-xs text-orb-subtle capitalize">{member.role}</span>{/if}
							</div>
							<div class="truncate text-sm text-orb-muted">
								{member.games.map((id) => gameName.get(id)).filter(Boolean).join(' · ') || 'No games listed'}
							</div>
						</div>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
	{#if data.page > 1 || data.hasMore}
		<nav aria-label="Member pages" class="pager mt-6">
			{#if data.page > 1}<a class="pager-btn" href="?page={data.page - 1}">Previous</a>{/if}
			<span class="pager-gap">Page {data.page}</span>
			{#if data.hasMore}<a class="pager-btn" href="?page={data.page + 1}">Next</a>{/if}
		</nav>
	{/if}
</Container>
