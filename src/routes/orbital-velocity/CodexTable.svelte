<script lang="ts">
	import type { CodexLinks, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexTable } from '$lib/data/orbitalVelocity/codexTypes';
	import CodexText from './CodexText.svelte';

	interface Props {
		table: CodexTable;
		links: CodexLinks;
		/** The page it's on, which it doesn't link to. */
		page?: CodexPage;
		/** Leaves out its box and lines. */
		plain?: boolean;
		onopen: (page: CodexPage) => void;
	}

	let { table, links, page, plain = false, onopen }: Props = $props();
</script>

<section class="m-0 flex min-w-0 flex-col gap-2">
	<h4 class="game-heading m-0">{table.title}</h4>
	<div class="overflow-x-auto">
		<table class={['figures', plain && 'plain']}>
			<thead>
				<tr>
					{#each table.head as label (label)}<th scope="col">{label}</th>{/each}
				</tr>
			</thead>
			<tbody>
				{#each table.rows as row, at (at)}
					<tr>
						{#each row as cell, column (column)}
							<td><CodexText parts={links.inList(cell, page)} {onopen} /></td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	{#if table.note}<p class="m-0 text-orb-muted">{table.note}</p>{/if}
</section>

<style>
	.figures {
		width: 100%;
		border-collapse: collapse;
		background: var(--game-well);
	}

	.figures :is(th, td) {
		padding: 0.5rem 0.75rem;
		border-bottom: 1px solid var(--orb-border-faint);
		text-align: left;
		vertical-align: baseline;
	}

	.figures th {
		border-bottom-color: var(--orb-border);
		color: var(--orb-highlight);
		font-family: var(--font-display);
		font-size: 0.875rem;
		font-weight: 400;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.figures td {
		color: white;
		font-variant-numeric: tabular-nums;
	}

	.figures tbody tr:hover {
		background: var(--game-lit);
	}

	.figures.plain {
		background: none;
	}

	.figures.plain :is(th, td) {
		padding: 0.375rem 1.25rem 0.375rem 0;
		border: 0;
		white-space: nowrap;
	}
</style>
