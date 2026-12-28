<script lang="ts">
	import { BEACON_MS, BEACONS, readBeaconText } from '$lib/data/orbitalVelocity/beacons';
	import type { Beacon } from '$lib/types/orbitalVelocity';
	import GameWindow from './ui/GameWindow.svelte';

	interface Props {
		/** The one to read, or null to write one. */
		beacon: Beacon | null;
		/** The pilot left it. */
		mine: boolean;
		/** The pilot may remove what others left. */
		admin: boolean;
		onleave: (text: string) => void;
		onremove: (id: string) => void;
		onclose: () => void;
	}

	let { beacon, mine, admin, onleave, onremove, onclose }: Props = $props();

	let message = $state('');
	let text = $derived(readBeaconText(message));

	const day = (at: number) =>
		new Date(at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

	function leave() {
		if (text) onleave(text);
	}
</script>

<GameWindow
	title={!beacon ? 'Leave a message' : mine ? 'Your message' : `Message from ${beacon.name}`}
	kicker="Message beacon"
	size="small"
	{onclose}
>
	{#if beacon}
		<p class="m-0 text-xl wrap-anywhere text-white">“{beacon.text}”</p>
		<p class="m-0 text-sm text-orb-muted">
			Left on {day(beacon.at)}. Lasts until {day(beacon.at + BEACON_MS)}.
		</p>
	{:else}
		<label class="game-labelled">
			<span class="game-label">Message</span>
			<textarea
				class="game-field min-h-24 resize-y"
				maxlength={BEACONS.length}
				bind:value={message}
				{@attach (node) => node.focus({ preventScroll: true })}
				onkeydown={(event) => {
					if (event.key !== 'Enter' || event.isComposing) return;
					event.preventDefault();
					leave();
				}}
			></textarea>
		</label>
		<p class="m-0 text-sm text-orb-muted tabular-nums">
			{message.length} of {BEACONS.length} characters
		</p>
		<p class="m-0 text-sm text-orb-muted">
			Everyone who flies by can read it, with your name on it. It lasts {BEACONS.days} days. You can
			have {BEACONS.each} out at a time, and another one replaces your oldest.
		</p>
	{/if}
	{#snippet actions()}
		{#if !beacon}
			<button class="game-btn-secondary" onclick={onclose}>Cancel</button>
			<button class="game-btn-primary" disabled={!text} onclick={leave}>Leave it here</button>
		{:else}
			{#if mine || admin}
				<button
					class={['game-btn-secondary', !mine && 'game-tone-admin']}
					onclick={() => onremove(beacon.id)}
				>
					{mine ? 'Take it back' : 'Remove it'}
				</button>
			{/if}
			<button
				class="game-btn-primary"
				onclick={onclose}
				{@attach (node) => node.focus({ preventScroll: true })}>Close</button
			>
		{/if}
	{/snippet}
</GameWindow>
