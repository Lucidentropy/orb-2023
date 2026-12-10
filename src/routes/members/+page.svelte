<PageMeta title="Members" description="People with accounts on the Clan Orb site, and the games they play." />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import { profileGames } from '$lib/data/members/games';

	let { data } = $props();

	const gameName = new Map(profileGames.map((g) => [g.id, g.name]));
</script>

<Container>
	<h1>
		Members
		<p>Everyone with an account on the site</p>
	</h1>

	{#if data.members.length === 0}
		<p class="body-secondary">No members on this page.</p>
	{:else}
		<ul class="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
			{#each data.members as member (member.handle)}
				<li>
					<a href="/members/{member.handle}" class="orb-card flex h-full items-start gap-3 no-underline transition-colors hover:border-orb-highlight/40">
						{#if member.avatarUrl}
							<img src={member.avatarUrl} alt="" class="size-10 shrink-0 rounded" />
						{:else}
							<span class="flex size-10 shrink-0 items-center justify-center rounded bg-bg-deep font-bold text-orb-highlight">
								{member.displayName[0]?.toUpperCase()}
							</span>
						{/if}
						<div class="min-w-0">
							<div class="flex items-center gap-2">
								<span class="truncate font-semibold text-white">{member.displayName}</span>
								{#if member.role !== 'guest'}<span class="badge-primary capitalize">{member.role}</span>{/if}
							</div>
							<div class="truncate text-sm text-orb-subtle">
								{member.games.map((id) => gameName.get(id)).filter(Boolean).join(', ') || 'No games listed'}
							</div>
						</div>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
	<nav aria-label="Member pages">
		{#if data.page > 1}<a href="?page={data.page - 1}">Previous page</a>{/if}
		{#if data.hasMore}<a href="?page={data.page + 1}">Next page</a>{/if}
	</nav>
</Container>
