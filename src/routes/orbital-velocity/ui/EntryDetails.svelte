<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		name: string;
		tags?: { label: string; warning?: boolean; community?: boolean }[];
		description?: string;
		/** A second, quieter paragraph, such as who built it. */
		note?: string;
		facts?: readonly (readonly (string | number)[])[];
		/** Goes between the text and the facts. */
		children?: Snippet;
	}

	let { name, tags = [], description, note, facts = [], children }: Props = $props();
</script>

<h3 class="game-title game-title-small">{name}</h3>
{#if tags.length}
	<div class="flex flex-wrap gap-2">
		{#each tags as { label, warning, community } (label)}
			<span class={['game-tag', warning && 'game-tag-warning', community && 'game-tag-community']}
				>{label}</span
			>
		{/each}
	</div>
{/if}
{#if description}
	<p class="m-0 text-orb-highlight">{description}</p>
{/if}
{#if note}
	<p class="m-0 text-orb-muted">{note}</p>
{/if}
{@render children?.()}
{#if facts.length}
	<dl class="game-facts">
		{#each facts as [label, value] (label)}
			<dt>{label}</dt>
			<dd>{value}</dd>
		{/each}
	</dl>
{/if}
