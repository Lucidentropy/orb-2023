<PageMeta
	title={data.profile.displayName}
	description="{data.profile.displayName}'s Clan Orb profile: games, WoW characters and more."
	image={data.profile.avatarUrl ?? undefined}
	type="profile"
/>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import { openAccountModal } from '$lib/stores/account.svelte';
	import { armoryUrl, characterPath } from '$lib/wow/characters';
	import { wowClassColor, wowClassName, wowRaceName } from '$lib/wow/format';

	let { data } = $props();

	const p = $derived(data.profile);

	// Long alt lists start with the level 80+ characters; the rest are one click away.
	const MAIN_LEVEL = 80;
	let showAll = $state(false);
	const mainCount = $derived(p.characters.filter((c) => c.level >= MAIN_LEVEL).length);
	const shownCharacters = $derived(
		showAll || mainCount === 0 || mainCount === p.characters.length ? p.characters : p.characters.slice(0, mainCount)
	);
	const memberSince = $derived(new Date(p.memberSince).toLocaleDateString(undefined, { year: 'numeric', month: 'long' }));
</script>

<Container>
	<div class="flex flex-wrap items-center gap-4">
		{#if p.avatarUrl}
			<img src={p.avatarUrl} alt="" class="size-16 rounded" />
		{:else}
			<span class="flex size-16 items-center justify-center rounded bg-bg-deep text-2xl font-bold text-orb-highlight">
				{p.displayName[0]?.toUpperCase()}
			</span>
		{/if}
		<h1 class="m-0">
			{p.displayName}
			<p>
				{#if p.role !== 'guest'}<span class="capitalize">{p.role}</span> · {/if}On the site since {memberSince}
			</p>
		</h1>
		{#if data.isOwner}
			<a href="#account-profile" class="btn btn-secondary btn-sm ml-auto no-underline" onclick={(e) => openAccountModal(e, 'profile')}>
				Edit profile
			</a>
		{/if}
	</div>

	<div class="section-row">
		<section>
			<h2>Games</h2>
			{#if data.games.length}
				<ul class="m-0 grid list-none gap-2 p-0">
					{#each data.games as game (game.name)}
						<li class="flex items-center gap-3">
							{#if game.icon}
								<img src={game.icon} alt="" class="h-6 w-12 rounded object-cover" loading="lazy" />
							{:else}
								<span class="h-6 w-12 rounded bg-bg-deep"></span>
							{/if}
							{#if game.href}<a href={game.href}>{game.name}</a>{:else}<span class="text-orb-highlight">{game.name}</span>{/if}
						</li>
					{/each}
				</ul>
			{:else}
				<p class="body-secondary">No games listed yet.</p>
			{/if}
		</section>

		<section>
			<h2>Names in game</h2>
			<dl class="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
				<dt class="text-orb-muted">Tribes</dt>
				<dd class="text-orb-highlight">{p.tribesName ?? '—'}</dd>
				<dt class="text-orb-muted">GTA Online crew</dt>
				<dd class="text-orb-highlight">{p.gtaCrew ?? '—'}</dd>
				<dt class="text-orb-muted">Battle.net</dt>
				<dd class="text-orb-highlight">{p.battleTag ?? '—'}</dd>
			</dl>
		</section>
	</div>

	<section>
		<h2>WoW characters <span class="text-sm text-orb-subtle">{p.characters.length}</span></h2>
		{#if p.characters.length === 0}
			<p class="body-secondary">
				{data.isOwner ? 'Link Battle.net from your account to list your characters here.' : 'No Battle.net account linked.'}
			</p>
		{:else}
			<ul class="m-0 grid list-none gap-x-6 gap-y-2 p-0 sm:grid-cols-2 lg:grid-cols-3">
				{#each shownCharacters as c (`${c.realmSlug}/${c.slug}`)}
					<li class="flex items-center gap-3">
						{#if c.classId}
							<img src="/images/wow/icon_class_{c.classId}.jpg" alt="" class="size-8 rounded" loading="lazy" />
						{/if}
						<div class="min-w-0">
							<a
								href={c.inGuild ? characterPath(c.realmSlug, c.name) : armoryUrl(c.realmSlug, c.slug)}
								target={c.inGuild ? undefined : '_blank'}
								rel={c.inGuild ? undefined : 'noopener noreferrer'}
								class="font-semibold"
								style="color: {wowClassColor(c.classId ?? undefined)};"
							>
								{c.name}
							</a>
							<div class="truncate text-xs text-orb-subtle">
								{c.level} {wowRaceName(c.raceId ?? undefined)} {wowClassName(c.classId ?? undefined)} · {c.realmName}
							</div>
						</div>
					</li>
				{/each}
			</ul>
			{#if shownCharacters.length < p.characters.length}
				<button type="button" class="btn-ghost btn-sm mt-4" onclick={() => (showAll = true)}>
					Show all {p.characters.length} characters
				</button>
			{:else if showAll}
				<button type="button" class="btn-ghost btn-sm mt-4" onclick={() => (showAll = false)}>Show level {MAIN_LEVEL}+ only</button>
			{/if}
		{/if}
	</section>
</Container>
