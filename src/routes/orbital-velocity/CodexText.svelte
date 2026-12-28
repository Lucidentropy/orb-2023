<script lang="ts">
	import type { CodexPage, CodexPart } from '$lib/data/orbitalVelocity/codexLinks';

	interface Props {
		parts: CodexPart[];
		onopen: (page: CodexPage) => void;
	}

	let { parts, onopen }: Props = $props();
</script>

{#each parts as { text, to }, at (at)}{#if to}<button
			class="link"
			type="button"
			onclick={() => onopen(to)}
		>
			{text}
		</button>{:else}{text}{/if}{/each}

<style>
	.link {
		display: inline;
		min-height: 0;
		padding: 0;
		border: 0;
		background: none;
		color: var(--orb-link);
		font: inherit;
		letter-spacing: inherit;
		text-align: inherit;
		text-decoration: underline;
		text-decoration-color: color-mix(in srgb, var(--orb-link) 40%, transparent);
		text-transform: none;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}

	.link:is(:hover, :focus-visible) {
		outline: none;
		color: white;
		text-decoration-color: white;
	}
</style>
