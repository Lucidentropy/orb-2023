<script lang="ts">
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		/** How many ratings up from the first it is. */
		level: number;
		class?: ClassValue;
	}

	let { level, class: extra = 'size-8' }: Props = $props();

	/** Levels to a star, which takes the place of the chevrons before it. */
	const CHEVRONS_TO_A_STAR = 4;
	let stars = $derived(Math.floor(level / CHEVRONS_TO_A_STAR));
	let chevrons = $derived(level % CHEVRONS_TO_A_STAR);
	let top = $derived(16 - (chevrons * 5 + (stars ? 9 : 0)) / 2);
</script>

<svg viewBox="0 0 32 32" class={['shrink-0', extra]} aria-hidden="true">
	<path d="M16 1l14 7v16l-14 7-14-7V8z" fill="none" stroke="currentColor" opacity="0.45" />
	{#if !level}
		<path d="M16 11l5 5-5 5-5-5z" fill="none" stroke="currentColor" stroke-width="1.5" />
	{/if}
	{#each { length: stars }, at (at)}
		<path
			transform="translate({16 + (at - (stars - 1) / 2) * 9} {top + 4})"
			d="M0-4.5L1.3-1.5 4.5-1.2 2.1 1 2.8 4.2 0 2.5-2.8 4.2-2.1 1-4.5-1.2-1.3-1.5z"
			fill="currentColor"
		/>
	{/each}
	{#each { length: chevrons }, at (at)}
		<path
			transform="translate(16 {top + (stars ? 9 : 0) + at * 5})"
			d="M0 0l7 3.5v2.5l-7-3.5-7 3.5V3.5z"
			fill="currentColor"
		/>
	{/each}
</svg>
