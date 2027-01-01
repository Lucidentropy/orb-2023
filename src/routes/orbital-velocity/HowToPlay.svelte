<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import {
		ESCAPE_VELOCITY,
		FLIGHT_MANUAL,
		FOUR_X,
		type ManualStep
	} from '$lib/data/orbitalVelocity/howToPlay';
	import { inputNames, keyProse } from './controls.svelte';
	import ManualDemo from './ManualDemo.svelte';
	import type { ManualStage } from './manualScenes';
	import ShipPaths from './ShipPaths.svelte';
	import GameWindow from './ui/GameWindow.svelte';

	let { onclose }: { onclose: () => void } = $props();

	const chapters = FLIGHT_MANUAL.flatMap((group) => group.chapters);
	const id = $props.id();
	let selected = $state(0);
	let chapter = $derived(chapters[selected]);
	let heading: HTMLHeadingElement;
	let reader: HTMLElement;
	let contents: HTMLElement;
	let opening: Promise<ManualStage | null> | undefined;

	function openStage() {
		return (opening ??= import('./manualScenes').then(({ openManualStage }) => openManualStage()));
	}

	onDestroy(() => {
		void opening?.then((stage) => stage?.dispose()).catch(() => {});
	});

	async function open(index: number, focus = true) {
		if (index < 0 || index >= chapters.length || index === selected) return;
		selected = index;
		await tick();
		reader.scrollTop = 0;
		if (focus) heading.focus({ preventScroll: true });

		const button = contents.querySelector('[aria-current="page"]');
		if (!button) return;
		const row = button.getBoundingClientRect();
		const rail = contents.getBoundingClientRect();
		if (row.top < rail.top) contents.scrollTop += row.top - rail.top;
		if (row.bottom > rail.bottom) contents.scrollTop += row.bottom - rail.bottom;
	}
</script>

{#snippet entry(item: ManualStep)}
	<div class="manual-entry">
		<dt>
			<span>{item.title}</span>
			{#if item.input}
				<span class="flex flex-wrap gap-1">
					{#each inputNames(item.input) as key, index (index)}
						<kbd class="game-key">{key}</kbd>
					{/each}
				</span>
			{/if}
		</dt>
		<dd>{keyProse(item.text)}</dd>
	</div>
{/snippet}

<GameWindow title="How to Play" kicker="Orbital Velocity flight manual" size="full" flush {onclose}>
	<div class="manual">
		<div class="manual-spread">
			<nav class="contents-rail" aria-label="Manual chapters" bind:this={contents}>
				{#each FLIGHT_MANUAL as group (group.title)}
					<div class="contents-group">
						<h3 class="game-label m-0">{group.title}</h3>
						{#each group.chapters as item (item.id)}
							{@const index = chapters.indexOf(item)}
							<button
								type="button"
								aria-current={selected === index ? 'page' : undefined}
								onclick={() => open(index)}
							>
								{item.index}
							</button>
						{/each}
					</div>
				{/each}
			</nav>

			<div class="chapter-picker">
				<label class="game-label" for="{id}-chapter">Chapter</label>
				<select
					id="{id}-chapter"
					value={selected}
					onchange={(event) => open(Number(event.currentTarget.value), false)}
				>
					{#each FLIGHT_MANUAL as group (group.title)}
						<optgroup label={group.title}>
							{#each group.chapters as item (item.id)}
								<option value={chapters.indexOf(item)}>{item.index}</option>
							{/each}
						</optgroup>
					{/each}
				</select>
			</div>

			<section class="reader" bind:this={reader} aria-labelledby="{id}-title">
				<article class="chapter">
					<header class="chapter-head">
						<h3 id="{id}-title" class="game-title chapter-title" bind:this={heading} tabindex="-1">
							{chapter.title}
						</h3>
						<p>{chapter.intro}</p>
					</header>

					{#key chapter.id}
						{#if chapter.lesson}
							<ManualDemo lesson={chapter.lesson} {openStage} />
						{/if}

						{#if chapter.id === 'fleet'}
							<div class="section">
								<h4 class="game-heading m-0">Suggested ship paths</h4>
								<p class="m-0">
									Compare ships for different kinds of work. Prices are shown before any trade-in.
								</p>
								<ShipPaths />
							</div>
						{/if}

						{#each chapter.topics ?? [] as topic (topic.title)}
							<div class="section">
								<h4 class="game-heading m-0" class:mission-heading={chapter.id === 'missions'}>
									{topic.title}
								</h4>
								<dl>
									{#each topic.items as item (item.title)}{@render entry(item)}{/each}
								</dl>
							</div>
						{/each}

						{#if chapter.id === 'reference'}
							<div class="section">
								<h4 class="game-heading m-0">About the game</h4>
								<details>
									<summary>Is it like Escape Velocity?</summary>
									{#each ESCAPE_VELOCITY.intro as paragraph (paragraph)}
										<p>{paragraph}</p>
									{/each}
									{#each ESCAPE_VELOCITY.groups as group (group.title)}
										<h5 class="game-label">{group.title}</h5>
										<dl>
											{#each group.points as [title, text] (title)}{@render entry({
													title,
													text
												})}{/each}
										</dl>
									{/each}
								</details>
								<details>
									<summary>Is it a 4X game?</summary>
									<p>{FOUR_X.intro}</p>
									<dl>
										{#each FOUR_X.points as [title, text] (title)}{@render entry({
												title,
												text
											})}{/each}
									</dl>
									<p>{FOUR_X.after}</p>
								</details>
							</div>
						{/if}
					{/key}
				</article>
			</section>
		</div>
		<nav class="page-nav" aria-label="Turn manual pages">
			<button
				type="button"
				class="game-btn-secondary game-btn-small"
				disabled={selected === 0}
				onclick={() => open(selected - 1)}
			>
				<span aria-hidden="true">←</span> Previous
			</button>
			<span class="game-label">{selected + 1} / {chapters.length}</span>
			<button
				type="button"
				class="game-btn-primary game-btn-small"
				disabled={selected === chapters.length - 1}
				onclick={() => open(selected + 1)}
			>
				Next <span aria-hidden="true">→</span>
			</button>
		</nav>
	</div>
</GameWindow>

<style>
	.manual {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		container-type: inline-size;
	}

	.manual-spread {
		display: grid;
		flex: 1;
		grid-template-columns: minmax(11rem, 15rem) minmax(0, 1fr);
		min-height: 0;
	}

	.contents-rail {
		overflow-y: auto;
		padding: var(--game-gap-lg) var(--game-gap);
		border-inline-end: 1px solid var(--orb-border-faint);
		background: var(--game-bar);
	}

	.contents-group + .contents-group {
		margin-block-start: var(--game-gap-lg);
	}

	.contents-group h3 {
		margin-inline: var(--game-gap-sm);
		margin-block-end: var(--game-gap-xs);
		color: var(--game-heading);
	}

	.contents-group button {
		display: block;
		width: 100%;
		min-height: 2.125rem;
		padding: var(--game-gap-xs) var(--game-gap-sm);
		border-inline-start: 2px solid var(--orb-border-faint);
		text-align: start;
	}

	.contents-group button:hover,
	.contents-group button[aria-current] {
		border-color: var(--orb-highlight);
		background: var(--game-lit);
		color: var(--game-ink);
	}

	.chapter-picker {
		display: none;
	}

	.reader {
		overflow-y: auto;
		overscroll-behavior: contain;
		scrollbar-gutter: stable;
	}

	.chapter {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--game-gap-xl);
		max-width: 60rem;
		margin-inline: auto;
		padding: var(--game-gap-lg) clamp(1rem, 3cqw, 2.75rem) var(--game-gap-xl);
	}

	.chapter-head {
		display: grid;
		gap: var(--game-gap-sm);
	}

	.chapter-title {
		padding-inline-start: 0.08em;
		font-size: clamp(1.85rem, 4.2cqw, 3.3rem);
		line-height: 1.03;
		outline: none;
	}

	.chapter-head p {
		max-width: 65ch;
		margin: 0;
		color: var(--orb-link);
		font-size: 1.125rem;
	}

	.section {
		display: grid;
		gap: var(--game-gap);
	}

	dl {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--game-gap-sm);
		margin: 0;
	}

	.manual-entry {
		display: grid;
		align-content: start;
		gap: var(--game-gap-xs);
		padding: var(--game-gap-sm) var(--game-gap);
		border-inline-start: 2px solid var(--orb-border-faint);
		background: var(--game-bar);
	}

	.manual-entry:last-child:nth-child(odd) {
		grid-column: 1 / -1;
	}

	dt {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--game-gap-xs) var(--game-gap-sm);
		color: var(--game-ink);
		font-size: 1.0625rem;
	}

	dd {
		margin: 0;
		color: var(--orb-muted);
	}

	.mission-heading {
		--game-heading: color-mix(in srgb, var(--game-mission) 74%, var(--game-ink));
		--orb-border: color-mix(in srgb, var(--game-mission) 42%, transparent);
	}

	details {
		padding: var(--game-gap) var(--game-gap-lg);
		border: 1px solid var(--orb-border-faint);
	}

	summary {
		cursor: pointer;
		color: var(--orb-link);
	}

	details h5 {
		margin-block: var(--game-gap) var(--game-gap-xs);
	}

	.page-nav {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--game-gap-sm);
		padding: var(--game-gap-sm) var(--game-pad);
		border-block-start: 1px solid var(--orb-border-faint);
		background: var(--game-bar);
	}

	.page-nav > span {
		white-space: nowrap;
	}

	@container (max-width: 700px) {
		.manual-spread {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto minmax(0, 1fr);
		}

		.contents-rail {
			display: none;
		}

		.chapter-picker {
			display: flex;
			align-items: center;
			gap: var(--game-gap-sm);
			padding: 0 var(--game-gap-lg) var(--game-gap-sm);
			border-block-end: 1px solid var(--orb-border-faint);
		}

		.chapter-picker select {
			min-width: 0;
			flex: 1;
			padding: var(--game-gap-xs) var(--game-gap-sm);
			border: 1px solid var(--orb-border);
			background: var(--orb-bg-mid);
			color: var(--orb-link);
		}
	}

	@container (max-width: 520px) {
		dl {
			grid-template-columns: minmax(0, 1fr);
		}

		.chapter {
			gap: var(--game-gap-lg);
		}
	}

	@container (max-width: 360px) {
		.page-nav {
			gap: var(--game-gap-xs);
			padding-inline: var(--game-gap);
		}
	}
</style>
