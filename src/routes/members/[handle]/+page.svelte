<PageMeta
	title={data.profile.displayName}
	description="{data.profile.displayName}'s Clan Orb profile: games, WoW characters and more."
	image={data.profile.avatarUrl ?? undefined}
	type="profile"
/>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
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
	<PageHeader
		title={p.displayName}
		subtitle="{p.role !== 'guest' ? `${p.role} · ` : ''}On the site since {memberSince}"
	/>

	<div class="mb-8 flex flex-wrap items-center gap-x-6 gap-y-4 border-b border-border-faint/50 px-1 pb-6">
		{#if p.avatarUrl}
			<img src={p.avatarUrl} alt="" class="size-20 shrink-0 rounded" />
		{:else}
			<span class="flex size-20 shrink-0 items-center justify-center rounded bg-bg-deep text-3xl font-bold text-orb-highlight">
				{p.displayName[0]?.toUpperCase()}
			</span>
		{/if}
		<dl class="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
			<dt class="text-orb-muted">Tribes</dt>
			<dd class="m-0 text-orb-highlight">{p.tribesName ?? '—'}</dd>
			<dt class="text-orb-muted">GTA Online crew</dt>
			<dd class="m-0 text-orb-highlight">{p.gtaCrew ?? '—'}</dd>
			<dt class="text-orb-muted">Battle.net</dt>
			<dd class="m-0 text-orb-highlight">{p.battleTag ?? '—'}</dd>
		</dl>
		{#if data.isOwner}
			<a href="#account-profile" class="btn btn-secondary btn-sm ml-auto no-underline" onclick={(e) => openAccountModal(e, 'profile')}>
				Edit profile
			</a>
		{/if}
	</div>

	<div class="mb-10">
		<p class="section-label">Games</p>
		{#if data.games.length}
			<ul class="m-0 grid list-none gap-x-6 gap-y-3 p-0 px-1 sm:grid-cols-2 lg:grid-cols-3">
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
	</div>

	<div>
		<p class="section-label">WoW characters <span class="tracking-normal text-orb-subtle">{p.characters.length}</span></p>
		{#if p.characters.length === 0}
			<p class="body-secondary">
				{data.isOwner ? 'Link Battle.net from your account to list your characters here.' : 'No Battle.net account linked.'}
			</p>
		{:else}
			<ul class="m-0 grid list-none gap-x-6 gap-y-3 p-0 px-1 sm:grid-cols-2 lg:grid-cols-3">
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
	</div>
</Container>
