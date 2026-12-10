<script lang="ts">
	import type { PageItem } from './format';

	let { items, href }: { items: PageItem[]; href: (start: number) => string } = $props();

	const SEP = ', ';
	const DOTS = ' ... ';
</script>

{#each items as item, i (i)}{#if item.kind === 'sep'}<span class="page-sep">{SEP}</span
		>{:else if item.kind === 'dots'}<span class="page-dots">{DOTS}</span
		>{:else if item.current}<strong>{item.page}</strong>{:else}<a href={href(item.start)}
			>{item.page}</a
		>{/if}{/each}
