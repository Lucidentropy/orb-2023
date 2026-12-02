<script lang="ts">
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { volumeUp, microphoneSlash, volumeOff } from 'svelte-awesome/icons';
	import type { DiscordData } from '$lib/types/discord';

	let { data }: { data: DiscordData } = $props();

	const channels = $derived(
		data.channels
			.toSorted((a, b) => a.position - b.position)
			.map((channel) => ({
				...channel,
				members: data.members.filter((m) => m.channel_id === channel.id)
			}))
	);
</script>

<ul class="m-0 list-none space-y-0.5 p-0">
	{#each channels as channel (channel.id)}
		{@const active = channel.members.length > 0}
		<li>
			<div class="flex items-center gap-2 rounded px-1.5 py-1 {active ? 'text-white' : 'text-orb-muted'}">
				<span class="shrink-0 {active ? 'text-success' : 'text-orb-subtle'}"><Icon data={volumeUp} /></span>
				<span class="truncate {active ? 'font-semibold' : ''}">{channel.name}</span>
			</div>
			{#if active}
				<ul class="m-0 list-none space-y-1 py-1 pr-1.5 pl-7">
					{#each channel.members as member (member.id)}
						<li class="flex items-center gap-2 text-sm text-orb-highlight">
							<img src={member.avatar_url} alt="" class="size-6 rounded-full" />
							<span class="truncate">{member.username}</span>
							<span class="ml-auto flex gap-1.5 text-orb-muted">
								{#if member.self_mute || member.self_deaf}
									<span title="Muted"><Icon data={microphoneSlash} /></span>
								{/if}
								{#if member.self_deaf}
									<span title="Deafened"><Icon data={volumeOff} /></span>
								{/if}
							</span>
						</li>
					{/each}
				</ul>
			{/if}
		</li>
	{/each}
</ul>
