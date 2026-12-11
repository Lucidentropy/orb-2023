<PageMeta title="Steam Community" description="Orb's Steam group: who's online, who's playing what, and every member." />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { camera, square, steam, th, thLarge } from 'svelte-awesome/icons';
	import { onMount } from 'svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import type { SteamMember } from '$lib/types/steam';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const group = $derived(data.group);

	type AvatarSize = 'small' | 'medium' | 'large';
	const SIZE_KEY = 'steam-avatar-size';
	// Steam's full avatars are 184px; large scales them up past that.
	const SIZES: { id: AvatarSize; label: string; icon: typeof th; grid: string }[] = [
		{
			id: 'small',
			label: 'Small',
			icon: th,
			grid: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7'
		},
		{
			id: 'medium',
			label: 'Medium',
			icon: thLarge,
			grid: 'grid-cols-[repeat(auto-fill,minmax(min(194px,45%),1fr))]'
		},
		{
			id: 'large',
			label: 'Large',
			icon: square,
			grid: 'grid-cols-[repeat(auto-fill,minmax(min(280px,100%),1fr))]'
		}
	];

	let avatarSize = $state<AvatarSize>('medium');

	onMount(() => {
		const saved = localStorage.getItem(SIZE_KEY);
		if (SIZES.some((s) => s.id === saved)) avatarSize = saved as AvatarSize;
	});

	function setAvatarSize(size: AvatarSize) {
		avatarSize = size;
		localStorage.setItem(SIZE_KEY, size);
	}

	const regionNames =new Intl.DisplayNames(['en'], { type: 'region' });

	const playing = $derived.by(() => {
		const byGame = new Map<string, SteamMember[]>();
		for (const m of group?.members ?? []) {
			if (!m.gameextrainfo) continue;
			byGame.set(m.gameextrainfo, [...(byGame.get(m.gameextrainfo) ?? []), m]);
		}
		return [...byGame.entries()].sort((a, b) => b[1].length - a[1].length);
	});

	const playingCount = $derived(playing.reduce((n, [, members]) => n + members.length, 0));

	function countryFlag(code: string) {
		if (code.length !== 2) return '';
		return code
			.toUpperCase()
			.split('')
			.map((char) => String.fromCodePoint(127397 + char.charCodeAt(0)))
			.join('');
	}

	function countryName(code: string) {
		try {
			return regionNames.of(code.toUpperCase()) ?? code;
		} catch {
			return code;
		}
	}

	function personaLabel(state?: number) {
		switch (state) {
			case 1:
				return 'Online';
			case 2:
				return 'Busy';
			case 3:
				return 'Away';
			case 4:
				return 'Snooze';
			case 5:
				return 'Looking to Trade';
			case 6:
				return 'Looking to Play';
			default:
				return 'Offline';
		}
	}

	// Steam serves the same "?" image to everyone who hasn't set an avatar.
	const DEFAULT_AVATAR = 'fef49e7fa7e1997310d705b2a6158ff8dc1cdfeb';
	const hasDefaultAvatar = (m: SteamMember) => m.avatarfull?.includes(DEFAULT_AVATAR);
	const initial = (m: SteamMember) =>
		m.personaname.replace(/^\{-o-\}\s*/, '').charAt(0).toUpperCase() || '?';

	const isPublic =(m: SteamMember) => m.communityvisibilitystate === 3 && m.profilestate === 1;
	const sinceYear = (m: SteamMember) => (m.timecreated ? new Date(m.timecreated * 1000).getFullYear() : null);
</script>

{#snippet avatar(player: SteamMember)}
	{#if hasDefaultAvatar(player)}
		<div
			class="flex aspect-square w-full items-start justify-center rounded border border-border-faint bg-bg-mid pt-[18%] text-5xl text-orb-subtle"
			role="img"
			aria-label="{player.personaname} has no Steam avatar"
		>
			{initial(player)}
		</div>
	{:else}
		<img
			class="aspect-square w-full rounded object-cover"
			src={player.avatarfull}
			alt="{player.personaname}'s Steam avatar"
		/>
	{/if}
{/snippet}

<Container>
	<PageHeader title="Steam Community">
		{#snippet icon()}
			<Icon data={steam} scale={3} />
		{/snippet}
	</PageHeader>

	{#if group}
		<div class="space-y-6">
			<div class="orb-card border-transparent shadow-none">
				<div class="flex flex-col items-center gap-5 text-center md:flex-row md:text-left">
					<img
						class="w-[184px] shrink-0 rounded border border-border-faint bg-bg-deep p-1 shadow-panel"
						src={group.avatarFull}
						alt="{group.groupName} group avatar"
					/>

					<div class="min-w-0 flex-1 space-y-3">
						<a
							href="https://steamcommunity.com/groups/{group.groupURL}"
							target="_blank"
							rel="noopener noreferrer"
							class="inline-block break-all text-base text-white md:text-lg"
						>
							{group.groupName}
						</a>

						<p class="mx-auto max-w-4xl text-sm leading-relaxed whitespace-pre-line text-orb-highlight md:mx-0">
							{group.summary}
						</p>

						<p class="mb-0 flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm md:justify-start">
							<span class="text-orb-muted"><strong class="text-white">{group.memberCount}</strong> members</span>
							<span class="text-orb-muted"><strong class="text-orb-link">{group.status.membersOnline}</strong> online</span>
							<span class="text-orb-muted"><strong class="text-success">{playingCount}</strong> in game</span>
							<span class="text-orb-muted"><strong class="text-white">{group.status.membersInChat}</strong> in chat</span>
						</p>
					</div>
				</div>
			</div>

			{#if playing.length}
				<section>
					<h2 class="section-label">Playing now</h2>
					<ul class="grid list-none gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{#each playing as [game, members] (game)}
							{@const appId = Number(members[0].gameid)}
							{@const hasStoreLink = Number.isInteger(appId) && appId > 0 && appId < 2 ** 32}
							{@const art = data.art[appId]}
							{@const banner = art?.hero ?? art?.capsule}
							<li class="now-playing relative h-28 overflow-hidden rounded bg-bg-deep">
								{#if banner}
									<img
										class="absolute inset-0 size-full object-cover"
										src={banner}
										alt=""
										onerror={(e) => e.currentTarget.remove()}
									/>
								{/if}
								<div class="relative flex h-full flex-col justify-end gap-2 p-3">
									<div class="flex flex-wrap gap-x-3 gap-y-1">
										{#each members as m (m.steamid)}
											<span class="flex min-w-0 items-center gap-1.5 text-xs text-white">
												<img class="size-6 rounded" src={m.avatarfull} alt="" />
												<span class="truncate">{m.personaname}</span>
											</span>
										{/each}
									</div>
									<p class="game-title mb-0 truncate text-lg font-semibold text-white" class:pr-7={hasStoreLink}>
										{game}
									</p>
								</div>
								{#if hasStoreLink}
									<a
										href="https://store.steampowered.com/app/{appId}/"
										target="_blank"
										rel="noopener noreferrer"
										aria-label="View {game} on Steam (opens in a new tab)"
										class="absolute inset-0 z-10 flex items-end justify-end rounded p-3 text-white hover:text-orb-link focus-visible:ring-2 focus-visible:ring-orb-link focus-visible:ring-inset"
									>
										<span class="mb-1 inline-flex" aria-hidden="true"><Icon data={steam} /></span>
									</a>
								{/if}
							</li>
						{/each}
					</ul>
				</section>
			{/if}

			<section>
				<div class="section-label">
					<span role="heading" aria-level="2">Members</span>
					<div class="order-last flex gap-1" role="group" aria-label="Avatar size">
						{#each SIZES as size (size.id)}
							<button
								class="btn-filter px-2 py-1"
								aria-pressed={avatarSize === size.id}
								aria-label="{size.label} avatars"
								title="{size.label} avatars"
								onclick={() => setAvatarSize(size.id)}
							>
								<Icon data={size.icon} scale={0.8} />
							</button>
						{/each}
					</div>
				</div>
				<div class="grid gap-3 {SIZES.find((s) => s.id === avatarSize)?.grid}">
					{#each group.members as player (player.steamid)}
						{@const shots = data.shots[player.steamid] ?? 0}
						{@const since = sinceYear(player)}
						<div class="group relative overflow-hidden rounded border border-border-faint bg-bg-deep p-1 shadow-panel">
							{#if isPublic(player)}
								<a href={player.profileurl} target="_blank" rel="noopener noreferrer" class="block">
									{@render avatar(player)}
								</a>
							{:else}
								{@render avatar(player)}
							{/if}

							{#if player.personastate}
								<span
									class="absolute top-2 left-2 size-3 rounded-full border-2 border-bg-deep {player.personastate === 1 || player.gameextrainfo ? 'bg-success' : 'bg-warning'}"
									role="img"
									aria-label={personaLabel(player.personastate)}
									title={personaLabel(player.personastate)}
								></span>
							{/if}

							{#if shots}
								<a
									href="/gallery/all?member={player.steamid}"
									class="absolute top-2 right-2 flex items-center gap-1 rounded bg-bg-deep/85 px-1.5 py-0.5 text-[11px] text-orb-highlight"
									title="{shots} screenshot{shots === 1 ? '' : 's'} in the gallery"
								>
									<Icon data={camera} scale={0.65} />
									{shots}
								</a>
							{/if}

							<div class="nameplate absolute inset-x-1 bottom-1 rounded bg-bg-deep/90 px-2 pt-2 pb-1 text-center">
								<p class="mb-0 truncate text-sm {player.personastate ? 'text-orb-link' : 'text-orb-highlight'}">
									{player.personaname}
								</p>

								<div class="max-h-0 overflow-hidden opacity-0 transition-all duration-200 group-hover:max-h-12 group-hover:opacity-100 group-focus-within:max-h-12 group-focus-within:opacity-100">
									{#if player.realname}
										<p class="mb-0 truncate text-[10px] tracking-wide text-orb-muted uppercase italic">
											{player.realname}
										</p>
									{/if}
									{#if since}
										<p class="mb-0 text-[10px] tracking-wide text-orb-subtle uppercase">On Steam since {since}</p>
									{/if}
								</div>

								{#if player.loccountrycode}
									<p class="mb-0 truncate text-[10px] tracking-wide text-orb-subtle uppercase">
										<span class="mr-1">{countryFlag(player.loccountrycode)}</span>
										{countryName(player.loccountrycode)}
									</p>
								{/if}

								{#if player.gameextrainfo}
									<p class="mb-0 truncate text-[10px] tracking-wide text-success uppercase">
										Playing {player.gameextrainfo}
									</p>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</section>
		</div>
	{:else}
		<div class="space-y-4">
			<h2 class="text-center">API Failure</h2>

			<p class="mx-auto max-w-3xl text-center text-orb-muted">
				No Steam Data to work with. There was a local API error, a compiler error, or Steam made a breaking change to their API.
			</p>

			<img
				src="/images/layout/troubleshooting.jpg"
				alt="Various dudes trying to figure this computer out."
				class="w-full rounded border border-border-faint bg-bg-deep p-1.5 shadow-panel"
			/>
		</div>
	{/if}
</Container>

<style>
	.now-playing::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(to top, var(--orb-bg-deep) 15%, transparent 85%);
	}

	.now-playing > div {
		z-index: 1;
	}

	.game-title {
		text-shadow: 0 1px 3px var(--orb-bg-deep);
	}

	.nameplate {
		box-shadow: 0 0 24px var(--orb-bg-deep);
	}
</style>
