<script lang="ts">
	import { DEAD_LINK, pageItems } from './format';
	import PageLinks from './PageLinks.svelte';

	type Props = {
		total: number;
		perPage: number;
		start: number;
		href: (start: number) => string;
		label?: string;
	};

	let { total, perPage, start, href, label = '' }: Props = $props();

	const items = $derived(pageItems(total, perPage, start));
	const pages = $derived(Math.max(1, Math.ceil(total / perPage)));
	const on = $derived(Math.floor(start / perPage) + 1);
</script>

<div class="pagination">
	{label}{#if items.length}{label ? ' • ' : ''}<a href={DEAD_LINK} title="Click to jump to page…"
			>Page <strong>{on}</strong> of <strong>{pages}</strong></a
		>
		•
		<span
			>{#if start > 0}<a href={href(Math.max(0, start - perPage))} class="page-prev">Previous</a
				>{/if}<PageLinks {items} {href} />{#if start + perPage < total}<a
					href={href(start + perPage)}
					class="page-next">Next</a
				>{/if}</span
		>{:else}{label ? ' • ' : ''}Page <strong>1</strong> of
		<strong>1</strong>{/if}
</div>
