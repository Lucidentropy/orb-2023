<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import SlotIcon, { type SlotShape } from './SlotIcon.svelte';

	interface Props extends Omit<HTMLButtonAttributes, 'class'> {
		/** The key or button that uses it. */
		key: number | string;
		/** What's in it, or null while it's empty. */
		shape: SlotShape | null;
		label: string;
		/** A second line under the label. */
		note?: string;
		/** How many it has left, or how many are out. */
		count?: string;
		/** The color of its box. */
		tone?: string;
		/** How far along it is to being ready again, 0 to 1. */
		ready?: number;
		/** Out of rounds, or switched off. */
		spent?: boolean;
	}

	let { key, shape, label, note, count, tone, ready = 1, spent = false, ...rest }: Props = $props();
</script>

<button
	{...rest}
	class={[
		'game-slot',
		!shape && 'game-slot-empty',
		spent && 'game-slot-spent',
		(!shape || (spent && count === '×0')) && 'game-slot-out'
	]}
	style:--slot-tone={shape ? tone : undefined}
>
	{#if ready < 1}
		<span class="game-slot-wait" style:height="{(1 - ready) * 100}%" aria-hidden="true"></span>
	{/if}
	{#if key !== ''}<kbd class="game-slot-key">{key}</kbd>{/if}
	<span class="game-slot-icon">
		{#if shape}
			<SlotIcon {shape} class="size-(--slot-icon)" />
		{:else}
			<span class="text-2xl leading-none" aria-hidden="true">+</span>
		{/if}
	</span>
	{#if count}<span class="game-slot-count">{count}</span>{/if}
	<span class="game-slot-name">
		<span class="line-clamp-2">{label}</span>
		{#if note}<span class="game-slot-note">{note}</span>{/if}
	</span>
</button>
