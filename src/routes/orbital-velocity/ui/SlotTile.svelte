<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import AmmoIcon from './AmmoIcon.svelte';

	interface Props extends Omit<HTMLButtonAttributes, 'class'> {
		/** The key or button that uses it. */
		key: number | string;
		/** What's in it, or null while it's empty. */
		shape: ComponentProps<typeof AmmoIcon>['shape'] | null;
		label: string;
		/** A second line under the label. */
		note?: string;
		/** How many it has left, or how many are out. */
		count?: string;
		/** The color of its icon. */
		tone?: string;
		/** How far along it is to being ready again, 0 to 1. */
		ready?: number;
		/** Out of rounds, or switched off. */
		spent?: boolean;
	}

	let { key, shape, label, note, count, tone, ready = 1, spent = false, ...rest }: Props = $props();
</script>

<button {...rest} class={['game-slot', !shape && 'game-slot-empty', spent && 'game-slot-spent']}>
	{#if ready < 1}
		<span class="game-slot-wait" style:height="{(1 - ready) * 100}%" aria-hidden="true"></span>
	{/if}
	<span class="flex w-full items-start justify-between text-sm leading-none">
		<span class="text-white">{key}</span>
		{#if count}<span class="tabular-nums">{count}</span>{/if}
	</span>
	<span class="flex min-h-0 flex-1 items-center" style:color={shape ? tone : undefined}>
		{#if shape}
			<AmmoIcon {shape} class="size-7" />
		{:else}
			<span class="text-2xl leading-none" aria-hidden="true">+</span>
		{/if}
	</span>
	<span class="line-clamp-2 w-full text-center text-xs leading-tight">
		{label}{#if note}<span class="block text-orb-muted">{note}</span>{/if}
	</span>
</button>
