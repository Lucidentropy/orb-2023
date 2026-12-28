<script lang="ts">
	import type { Snippet } from 'svelte';
	import PageHeader from './PageHeader.svelte';

	let {
		title,
		small = false,
		children
	}: { title?: string; small?: boolean; children: Snippet } = $props();
</script>

<!-- The game stays in the same place in both sizes, so it keeps running when the size changes. -->
<main class={small ? 'mx-auto mt-2 max-w-[1440px] px-2 sm:px-4 md:px-6' : 'h-full'}>
	<div
		class={small
			? 'orb-theme-panel relative rounded-[4.5px] p-3 text-orb-highlight sm:p-6 md:p-10'
			: 'h-full'}
	>
		{#if small && title}
			<PageHeader {title} effect="orbits" />
		{:else if title}
			<h1 class="sr-only">{title}</h1>
		{/if}
		{@render children()}
	</div>
</main>
