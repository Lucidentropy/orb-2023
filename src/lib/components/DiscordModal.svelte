<script lang="ts">
	import { fade, scale } from 'svelte/transition';
	import { untrack } from 'svelte';
	import { discord, loadDiscord, DISCORD_INVITE } from '$lib/stores/discord.svelte';
	import VoiceChannels from './VoiceChannels.svelte';

	const rules = ['Be a nice person', "Don't talk politics"];

	const joinUrl = $derived(discord.data?.instant_invite ?? DISCORD_INVITE);
	const faces = $derived(discord.data?.members.slice(0, 12) ?? []);

	const games = $derived.by(() => {
		const counts: Record<string, number> = {};
		for (const m of discord.data?.members ?? []) {
			if (m.game?.name) counts[m.game.name] = (counts[m.game.name] ?? 0) + 1;
		}
		return Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0]));
	});

	let joinButton = $state<HTMLAnchorElement>();

	function close() {
		discord.modalOpen = false;
		if (location.hash === '#discord') history.replaceState(history.state, '', location.pathname + location.search);
	}

	function onKeydown(event: KeyboardEvent) {
		if (discord.modalOpen && event.key === 'Escape') close();
	}

	function checkHash() {
		if (location.hash === '#discord') discord.modalOpen = true;
	}

	$effect(() => {
		checkHash();
	});

	$effect(() => {
		if (!discord.modalOpen) return;
		untrack(() => loadDiscord());
		joinButton?.focus();
	});
</script>

<svelte:window onkeydown={onKeydown} onhashchange={checkHash} />

{#if discord.modalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4" transition:fade={{ duration: 150 }}>
		<div class="overlay" role="presentation" onclick={close}></div>
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="discord-modal-title"
			class="orb-card relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto"
			transition:scale={{ start: 0.96, duration: 150 }}
		>
			<button type="button" class="btn-link absolute top-3 right-3 text-orb-muted hover:text-white" aria-label="Close" onclick={close}>✕</button>

			<div class="flex items-center gap-3">
				<img src="/images/discord.svg" alt="" class="size-9" />
				<h3 id="discord-modal-title" class="m-0 text-xl text-white">Orb Discord server</h3>
			</div>

			<div class="mt-4 min-h-14 border-y border-border-faint py-3">
				{#if discord.data}
					<div class="flex items-center gap-3 text-sm text-orb-muted">
						<span class="inline-flex shrink-0 items-center gap-1.5">
							<span class="size-2 rounded-full bg-success"></span>
							<span class="font-display text-lg text-white">{discord.data.presence_count}</span> online
						</span>
						{#if faces.length}
							<div class="flex min-w-0 -space-x-2 overflow-hidden">
								{#each faces as member (member.id)}
									<img src={member.avatar_url} alt={member.username} title={member.username} class="size-6 shrink-0 rounded-full ring-2 ring-bg-deep" />
								{/each}
							</div>
						{/if}
					</div>
					{#if discord.data.channels.length}
						<div class="mt-3">
							<VoiceChannels data={discord.data} />
						</div>
					{/if}
					{#if games.length}
						<p class="section-label mt-4 mb-2">Being played now</p>
						<ul class="m-0 list-none space-y-1 p-0">
							{#each games as [game, count] (game)}
								{@const icon = discord.data.game_icons?.[game]}
								<li class="flex items-center gap-2 text-sm text-orb-highlight">
									{#if icon}
										<img src={icon} alt="" loading="lazy" class="size-5 shrink-0 rounded-sm" />
									{:else}
										<span class="size-5 shrink-0"></span>
									{/if}
									<span class="truncate">{game}</span>
									{#if count > 1}<span class="ml-auto text-xs text-orb-subtle">{count}</span>{/if}
								</li>
							{/each}
						</ul>
					{/if}
				{:else if discord.loading}
					<p class="m-0 text-sm text-orb-subtle">Checking who's online ...</p>
				{:else}
					<p class="m-0 text-sm text-orb-subtle">Couldn't load who's online right now.</p>
				{/if}
			</div>

			<p class="section-label mt-4 mb-2">Orb Discord Rules</p>
			<div class="flex flex-wrap items-center gap-4">
				<ol class="m-0 flex-1 list-decimal whitespace-nowrap space-y-1 pl-5 text-orb-highlight">
					{#each rules as rule (rule)}
						<li>{rule}</li>
					{/each}
				</ol>

				<a bind:this={joinButton} href={joinUrl} target="_blank" rel="noopener noreferrer" class="btn btn-primary grow justify-center gap-2 px-4 py-3 text-sm sm:grow-0" onclick={close}>
					<img src="/images/discord.svg" alt="" class="size-5" />
					Join Discord server
				</a>
			</div>
		</div>
	</div>
{/if}
