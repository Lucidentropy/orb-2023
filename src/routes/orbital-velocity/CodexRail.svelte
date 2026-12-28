<script lang="ts">
	import { CHAPTERS } from '$lib/data/orbitalVelocity/codex';
	import type { CodexSection } from '$lib/data/orbitalVelocity/codexTypes';
	import { sectionIcon } from './codexIcons';
	import StatusIcon from './ui/StatusIcon.svelte';

	interface Props {
		sections: CodexSection[];
		/** The section that's open, if any. */
		current?: string;
		onpick: (section?: string) => void;
	}

	let { sections, current, onpick }: Props = $props();

	let list: HTMLElement;

	$effect(() => {
		void current;
		list
			.querySelector('[aria-current="true"]')
			?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	});
</script>

<nav class="rail" bind:this={list} aria-label="Codex">
	<button class="game-menu-item page" aria-current={!current} onclick={() => onpick()}>
		<StatusIcon icon="notes" class="size-4.5" />
		<span class="flex-1">Start page</span>
	</button>
	{#each CHAPTERS as { id, title } (id)}
		<h3 class="game-heading m-0 mt-3 max-lg:hidden">{title}</h3>
		{#each sections.filter(({ chapter }) => chapter === id) as section (section.id)}
			<button
				class="game-menu-item page"
				aria-current={current === section.id}
				onclick={() => onpick(section.id)}
			>
				<StatusIcon icon={sectionIcon(section.id)} class="size-4.5" />
				<span class="flex-1">{section.title}</span>
				<span class="text-sm text-orb-subtle tabular-nums">{section.entries.length}</span>
			</button>
		{/each}
	{/each}
</nav>

<style>
	.rail {
		display: flex;
		width: 15rem;
		flex-shrink: 0;
		flex-direction: column;
		gap: 0.125rem;
		overflow-y: auto;
		padding: 0.25rem 0.75rem 1rem 1rem;
		border-right: 1px solid var(--orb-border-faint);
	}

	.page {
		flex-shrink: 0;
		gap: 0.625rem;
	}

	.page[aria-current='true'] {
		border-left-color: var(--orb-highlight);
		background: var(--game-lit-strong);
		color: white;
	}

	@media (width < 64rem) {
		.rail {
			width: auto;
			flex-direction: row;
			overflow: auto hidden;
			padding: 0 1rem 0.5rem;
			border-right: 0;
			border-bottom: 1px solid var(--orb-border-faint);
		}

		.page.page {
			width: auto;
		}
	}
</style>
