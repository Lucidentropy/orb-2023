<script lang="ts">
	interface Props {
		page: number;
		totalPages: number;
		href?: (page: number) => string;
		label?: string;
		onchange?: (page: number) => void;
	}

	let { page = $bindable(), totalPages, href, label = 'Pages', onchange }: Props = $props();

	const SLOTS = 7;

	/** Always SLOTS entries long, so the pager doesn't shift as you click through pages. */
	const pageNumbers = $derived.by((): (number | '...')[] => {
		const range = (from: number, to: number) =>
			Array.from({ length: to - from + 1 }, (_, i) => from + i);
		if (totalPages <= SLOTS) return range(1, totalPages);
		if (page <= 4) return [...range(1, 5), '...', totalPages];
		if (page >= totalPages - 3) return [1, '...', ...range(totalPages - 4, totalPages)];
		return [1, '...', page - 1, page, page + 1, '...', totalPages];
	});

	function go(p: number) {
		if (p < 1 || p > totalPages || p === page) return;
		page = p;
		onchange?.(p);
	}
</script>

{#snippet item(p: number, text: string, ariaLabel?: string)}
	{@const disabled = p < 1 || p > totalPages}
	{@const current = p === page && text === String(p) ? 'page' : undefined}
	{#if href && !disabled}
		<a
			class="pager-btn min-w-10 tabular-nums"
			href={href(p)}
			aria-label={ariaLabel}
			aria-current={current}
			onclick={() => go(p)}>{text}</a
		>
	{:else}
		<button
			type="button"
			class="pager-btn min-w-10 tabular-nums"
			{disabled}
			aria-label={ariaLabel}
			aria-current={current}
			onclick={() => go(p)}>{text}</button
		>
	{/if}
{/snippet}

{#if totalPages > 1}
	<nav class="pager" aria-label={label}>
		{@render item(page - 1, '◀', 'Previous page')}
		{#each pageNumbers as p, i (i)}
			{#if p === '...'}
				<span class="pager-gap inline-block min-w-10 text-center">…</span>
			{:else}
				{@render item(p, String(p))}
			{/if}
		{/each}
		{@render item(page + 1, '▶', 'Next page')}
	</nav>
{/if}
