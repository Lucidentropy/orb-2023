<script lang="ts">
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		/** 1 to 6, as in `DICE_FACES`. */
		value: number;
		class?: ClassValue;
	}

	let { value, class: extra }: Props = $props();
</script>

<svg
	class={extra}
	viewBox="0 0 48 48"
	fill="none"
	stroke="currentColor"
	stroke-width="3"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	{#if value === 1}
		<circle cx="24" cy="24" r="16" stroke-dasharray="7 9.75" />
		<circle cx="24" cy="24" r="4" fill="currentColor" stroke="none" />
	{:else if value === 2}
		<path d="M30 7 A18 18 0 1 0 41 30 A14.5 14.5 0 0 1 30 7 Z" fill="currentColor" />
	{:else if value === 3}
		<circle cx="33" cy="15" r="7" fill="currentColor" />
		<path d="M23 15 L7 31 M27 22 L10 39 M34 26 L20 40" />
	{:else if value === 4}
		<circle cx="24" cy="24" r="10" fill="currentColor" stroke="none" />
		<path d="M14.5 27 C5 34 3 39 8 40 C16 41 41 21 40 11 C39 7 33 10 28.5 13.5" />
	{:else if value === 5}
		<circle cx="24" cy="24" r="8" fill="currentColor" stroke="none" />
		{#each [0, 45, 90, 135, 180, 225, 270, 315] as angle (angle)}
			<path d="M24 5 V11" transform="rotate({angle} 24 24)" />
		{/each}
	{:else}
		<circle cx="24" cy="24" r="6.5" />
		<path
			d="M13 24 H9 M35 24 H39 M13 9 C5 9 11 21 4 24 C11 27 5 39 13 39 M35 9 C43 9 37 21 44 24 C37 27 43 39 35 39"
		/>
	{/if}
</svg>
