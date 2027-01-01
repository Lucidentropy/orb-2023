<script lang="ts">
	import type { CodexPage, CodexPart } from '$lib/data/orbitalVelocity/codexLinks';
	import { keyProse } from './controls.svelte';

	interface Props {
		parts: CodexPart[];
		onopen: (page: CodexPage) => void;
	}

	let { parts, onopen }: Props = $props();

	/** Punctuation right after a link goes with it, so that a line never starts with a comma. */
	const pieces = $derived.by(() => {
		const list: (CodexPart & { after: string })[] = [];
		for (const { text, to } of parts) {
			const last = list.at(-1);
			const after = (!to && last?.to && text.match(/^[^\s\p{L}\p{N}]+/u)?.[0]) || '';
			if (last && after) last.after = after;
			list.push({ text: text.slice(after.length), to, after: '' });
		}
		return list;
	});
</script>

{#each pieces as { text, to, after }, at (at)}{#if to}<span class="whitespace-nowrap"
			><button class="link" type="button" onclick={() => onopen(to)}>{keyProse(text)}</button
			>{after}</span
		>{:else}{keyProse(text)}{/if}{/each}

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
		white-space: normal;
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
