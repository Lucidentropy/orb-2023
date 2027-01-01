<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ItemRow } from './outfitRows';
	import Blocks from './ui/Blocks.svelte';
	import HoverTip from './ui/HoverTip.svelte';

	interface Props {
		rows: ItemRow[];
		/** Fills in the tooltips that take more than a few lines. */
		about?: Snippet<[ItemRow]>;
		/** For where there's little height: leaves the bars out, so nearly everything goes two to a line. */
		tight?: boolean;
		/** In a bigger font. */
		large?: boolean;
	}

	let { rows, about, tight = false, large = false }: Props = $props();

	/** The most letters in a row that goes beside another one. */
	let half = $derived(large ? 19 : 21);

	const short = ({ label, value }: ItemRow) => label.length + value.length <= half;
	let shown = $derived(tight ? rows.map((row) => ({ ...row, bar: undefined })) : rows);
	/** The rows with a bar, then the short ones two to a line, then the ones that need a whole line. */
	let groups = $derived(
		[
			{ kind: 'barred', rows: shown.filter(({ bar }) => bar) },
			{ kind: 'pairs', rows: shown.filter((row) => !row.bar && short(row)) },
			{ kind: 'long', rows: shown.filter((row) => !row.bar && !short(row)) }
		].filter(({ rows }) => rows.length)
	);

	const tells = ({ notes, about: more }: ItemRow) => !!notes?.length || !!(more && about);
</script>

{#snippet cells({ label, value, bar }: ItemRow, dotted: boolean)}
	<span class={['label', dotted && 'dotted']}>{label}</span>
	{#if bar}<Blocks {...bar} />{/if}
	<span class="value">{value}</span>
{/snippet}

<div>
	{#each groups as { kind, rows: all } (kind)}
		<ul class="rows {kind} m-0 list-none p-0 text-sm tabular-nums" class:large>
			{#each all as row, at (at)}
				<li class="row m-0">
					{#if tells(row)}
						<HoverTip reachable class="row">
							<button type="button" class="row">{@render cells(row, true)}</button>
							{#snippet tip()}
								<span class="tip">
									{#each row.notes ?? [] as note, at (at)}<span class="block">{note}</span>{/each}
									{#if row.about}{@render about?.(row)}{/if}
								</span>
							{/snippet}
						</HoverTip>
					{:else}
						{@render cells(row, false)}
					{/if}
				</li>
			{/each}
		</ul>
	{/each}
</div>

<style>
	.rows {
		display: grid;
		column-gap: 0.75rem;
	}

	.rows :global(.row) {
		display: grid;
		grid-column: 1 / -1;
		grid-template-columns: subgrid;
		align-items: center;
		line-height: 1.25rem;
	}

	.large {
		font-size: 1rem;
	}

	.large :global(.row) {
		line-height: var(--row, 1.5rem);
	}

	.barred {
		grid-template-columns: minmax(7.5rem, auto) minmax(3rem, 1fr) auto;
	}

	.pairs {
		grid-template-columns: repeat(var(--across, 2), minmax(0, 1fr));
	}

	.pairs :global(.row),
	.long :global(.row) {
		display: flex;
		min-width: 0;
		grid-column: auto;
		justify-content: var(--spread, space-between);
		gap: 0.5rem;
	}

	.long :global(.row) {
		align-items: baseline;
		justify-content: start;
	}

	/* With nothing beside it, the value would stand in the middle of the line. */
	.pairs > :last-child:nth-child(odd) {
		--spread: start;
	}

	.rows :global(:is(span, button).row) {
		width: 100%;
	}

	button.row {
		min-height: 0;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		cursor: help;
		font: inherit;
		letter-spacing: inherit;
		text-align: left;
		text-transform: none;
	}

	.label {
		align-self: start;
		color: var(--orb-highlight);
		white-space: nowrap;
	}

	.dotted {
		text-decoration: underline dotted;
		text-decoration-color: var(--orb-subtle);
		text-underline-offset: 0.25em;
	}

	.value {
		color: white;
		text-align: right;
		white-space: nowrap;
	}

	.long .value {
		text-align: left;
		white-space: normal;
	}

	.tip {
		display: block;
		padding: 0.375rem 0.75rem;
		border: 1px solid var(--orb-border);
		background: var(--orb-bg-deep);
		font-size: 1rem;
		letter-spacing: normal;
		text-transform: none;
		white-space: normal;
	}
</style>
