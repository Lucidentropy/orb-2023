<script lang="ts">
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { volumeUp, microphoneSlash, volumeOff, videoCamera } from 'svelte-awesome/icons';
	import { fade } from 'svelte/transition';
	import { nameFontsHref, nameStyleCss } from '$lib/data/discord/nameStyles';
	import { listRow } from '$lib/transitions';
	import type { DiscordData } from '$lib/types/discord';

	let { data }: { data: DiscordData } = $props();

	const channels = $derived(
		data.channels
			.toSorted((a, b) => a.position - b.position)
			.map((channel) => ({
				...channel,
				members: data.members
					.filter((m) => m.channel_id === channel.id)
					.toSorted((a, b) => Number(!!b.streaming) - Number(!!a.streaming))
			}))
	);

	const fontsHref = $derived(
		nameFontsHref(channels.flatMap((c) => c.members.map((m) => m.name_style)))
	);

	// Like Discord, a channel's reaction GIF shows a still frame and only plays while hovered.
	let playing = $state<string | null>(null);
	let now = $state(Date.now());
	const timed = $derived(
		channels.some((c) => (c.members.length && c.active_since) || c.members.some((m) => m.game?.started_at))
	);

	$effect(() => {
		if (!timed) return;
		now = Date.now();
		const timer = setInterval(() => (now = Date.now()), 1000);
		return () => clearInterval(timer);
	});

	/** Time on the call, as Discord shows it: 6:01, or 1:06:01 past an hour. */
	function elapsed(since: string): string {
		const total = Math.max(0, Math.floor((now - new Date(since).getTime()) / 1000));
		const h = Math.floor(total / 3600);
		const m = Math.floor((total % 3600) / 60);
		const s = String(total % 60).padStart(2, '0');
		return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
	}
</script>

<svelte:head>
	{#if fontsHref}
		<link rel="stylesheet" href={fontsHref} />
	{/if}
</svelte:head>

<ul class="m-0 list-none space-y-0.5 p-0">
	{#each channels as channel (channel.id)}
		{@const active = channel.members.length > 0}
		{@const hangout = channel.hangout_url}
		<li>
			<div class="flex items-center gap-2 rounded px-1.5 py-1 {active ? 'text-white' : 'text-orb-muted'}">
				<span class="shrink-0 {active ? 'text-success' : 'text-orb-subtle'}"><Icon data={volumeUp} /></span>
				<span class="truncate">{channel.name}</span>
				{#if active && channel.active_since}
					<span class="ml-auto shrink-0 font-mono text-xs text-success tabular-nums">{elapsed(channel.active_since)}</span>
				{/if}
			</div>
			<div
				class={hangout
					? `flex flex-col gap-2 pr-1.5 sm:flex-row sm:items-start ${active ? 'pt-1' : ''}`
					: ''}
			>
				{#if active && hangout}
					<img
						transition:fade={{ duration: 200 }}
						src="{hangout}?size=480&format=webp{playing === channel.id ? '&animated=true' : ''}"
						alt=""
						class="block h-28 w-auto max-w-full self-start rounded-lg object-cover sm:min-w-0 sm:max-w-[45%]"
						onmouseenter={() => (playing = channel.id)}
						onmouseleave={() => (playing = null)}
					/>
				{/if}
				<ul class="m-0 min-w-0 flex-1 list-none space-y-1 py-1 empty:py-0 {hangout ? 'px-0 sm:min-w-44' : 'pr-1.5 pl-7'}">
					{#each channel.members as member (member.id)}
						{@const gameIcon = member.game ? data.game_icons?.[member.game.name] : undefined}
						{@const styled = member.name_style
							? nameStyleCss(member.name_style, member.username)
							: null}
						<li class="flex items-center gap-2 text-sm text-orb-highlight" transition:listRow>
							<img src={member.avatar_url} alt="" class="size-6 rounded-full" />
							<span class="truncate" style={styled?.css}>
								{#if styled?.letters}
									{#each styled.letters as letter, i (i)}<span style:color={letter.color}
											>{letter.char}</span
										>{/each}
								{:else}
									{member.username}
								{/if}
							</span>
							<span class="ml-auto flex items-center gap-1.5 text-orb-muted">
								{#if member.self_video}
									<span title="Camera on"><Icon data={videoCamera} /></span>
								{/if}
								{#if member.self_mute || member.self_deaf}
									<span title="Muted"><Icon data={microphoneSlash} /></span>
								{/if}
								{#if member.self_deaf}
									<span title="Deafened"><Icon data={volumeOff} /></span>
								{/if}
								{#if member.streaming}
									<span class="discord-live" title="Streaming">Live</span>
								{/if}
								{#if gameIcon}
									<img src={gameIcon} alt={member.game?.name} title={member.game?.name} class="size-4 rounded-sm" />
								{/if}
								{#if member.game?.started_at}
									<span class="font-mono text-xs text-success tabular-nums" title="Playing {member.game.name}"
										>{elapsed(member.game.started_at)}</span
									>
								{/if}
							</span>
						</li>
					{/each}
				</ul>
			</div>
		</li>
	{/each}
</ul>

<style>
	/* Discord's own LIVE tag, so it reads the same as in the app. */
	.discord-live {
		padding: 0 6px;
		border-radius: 16px;
		background: #da373c;
		color: #fff;
		font-family: var(--font-sans);
		font-size: 12px;
		font-weight: 700;
		line-height: 16px;
		text-transform: uppercase;
	}
</style>
