<script lang="ts">
	import { CHAPTERS } from '$lib/data/orbitalVelocity/codex';
	import type { CodexLinks, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexSection } from '$lib/data/orbitalVelocity/codexTypes';
	import { CHAPTER_ICONS, sectionIcon } from './codexIcons';
	import CodexRecent from './CodexRecent.svelte';
	import CodexThumb from './CodexThumb.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';

	const COLUMNS = [1, 2, 3] as const;
	/** Pictures that are drawn small, so they'd look odd blown up and cut off. */
	const ICONS = ['maker', 'ammo', 'drawing', 'color'];

	interface Props {
		sections: CodexSection[];
		links: CodexLinks;
		comments: boolean;
		onopen: (page: CodexPage) => void;
	}

	let { sections, links, comments, onopen }: Props = $props();

	/** The entry whose picture stands for its section, another one each time the Codex is opened. */
	const luck = Math.random();
	function shownFor({ entries }: CodexSection) {
		const pictured = entries.filter(({ picture, secret }) => picture && !secret);
		return pictured[Math.floor(luck * pictured.length)]?.picture;
	}

	const columns = $derived(
		COLUMNS.map((at) =>
			CHAPTERS.filter(({ column }) => column === at).map(({ id, title, cover }) => {
				const covering = sections.find((section) => section.id === cover);
				return {
					id,
					title,
					picture: covering && shownFor(covering),
					pages: sections.filter(({ chapter }) => chapter === id)
				};
			})
		)
	);
</script>

<div class="home flex flex-col gap-6">
	{#if comments}<CodexRecent {links} {onopen} />{/if}
	<div class="columns">
		{#each columns as chapters, at (at)}
			<div class="column">
				{#each chapters as { id, title, picture, pages } (id)}
					<section class="panel" style:--pages={pages.length}>
						<h3 class="game-heading head m-0">
							<span
								class={['cover', (!picture || ICONS.includes(picture.kind)) && 'small']}
								aria-hidden="true"
							>
								<CodexThumb {picture} icon={CHAPTER_ICONS[id]} />
							</span>
							<StatusIcon icon={CHAPTER_ICONS[id]} class="size-6 shrink-0" />
							<span class="title">{title}</span>
						</h3>
						<ul class="pages m-0 list-none p-0">
							{#each pages as section (section.id)}
								<li class="m-0">
									<button class="game-tile page" onclick={() => onopen({ section: section.id })}>
										<span class="w-11 shrink-0">
											<CodexThumb picture={shownFor(section)} icon={sectionIcon(section.id)} />
										</span>
										<span class="min-w-0 flex-1">
											<span class="game-text block text-lg leading-tight text-white">
												{section.title}
											</span>
											<span class="block text-sm leading-tight text-orb-muted">
												{section.about}
											</span>
										</span>
									</button>
								</li>
							{/each}
						</ul>
					</section>
				{/each}
			</div>
		{/each}
	</div>
</div>

<style>
	.home {
		container-type: inline-size;
	}

	.columns {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: stretch;
		gap: 0.75rem;
	}

	.column {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 0.75rem;
	}

	.panel {
		display: flex;
		min-width: 0;
		flex: var(--pages) 0 auto;
		flex-direction: column;
		margin: 0;
		padding: 0;
		overflow: hidden;
		border: 1px solid var(--orb-border-faint);
		border-top: 2px solid var(--game-heading);
		border-radius: 0;
		background: rgb(0 0 0 / 0.35);
	}

	.head {
		position: relative;
		height: 6.5rem;
		flex-shrink: 0;
		align-items: flex-end;
		gap: 0.625rem;
		overflow: hidden;
		padding: 0.625rem 0.75rem;
		background: linear-gradient(
			90deg,
			transparent,
			color-mix(in srgb, var(--game-solid) 22%, transparent)
		);
		font-size: 1.5rem;
		line-height: 1;
		text-shadow:
			0 0 0.25rem var(--orb-bg-deep),
			0 0 0.5rem var(--orb-bg-deep),
			0 0 1rem var(--orb-bg-deep);
	}

	.head::after {
		content: none;
	}

	.head > :global(svg),
	.title {
		position: relative;
	}

	.cover {
		position: absolute;
		top: -3rem;
		right: -1rem;
		width: 13rem;
	}

	.cover.small {
		top: 0.5rem;
		right: 0.5rem;
		width: 5.5rem;
		opacity: 0.5;
	}

	.cover > :global(.thumb) {
		background: none;
	}

	.pages {
		display: flex;
		flex: 1;
		flex-direction: column;
	}

	.pages > li {
		flex: 1 0 auto;
		display: flex;
	}

	.pages .page.page {
		height: auto;
		border-width: 1px 0 0;
	}

	@container (width >= 42rem) {
		.columns {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.column:last-child {
			flex-direction: row;
			grid-column: span 2;
		}

		.column:last-child > .panel {
			flex: 1 1 0;
		}
	}

	@container (width >= 68rem) {
		.columns {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}

		.column:last-child {
			flex-direction: column;
			grid-column: auto;
		}

		.column:last-child > .panel {
			flex: var(--pages) 0 auto;
		}
	}
</style>
