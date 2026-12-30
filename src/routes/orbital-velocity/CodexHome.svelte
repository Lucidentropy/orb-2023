<script lang="ts">
	import { CHAPTERS } from '$lib/data/orbitalVelocity/codex';
	import type { CodexLinks, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexSection } from '$lib/data/orbitalVelocity/codexTypes';
	import { CHAPTER_ICONS, sectionIcon } from './codexIcons';
	import CodexRecent from './CodexRecent.svelte';
	import CodexThumb from './CodexThumb.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';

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
</script>

<div class="flex flex-col gap-6">
	{#if comments}<CodexRecent {links} {onopen} />{/if}
	{#each CHAPTERS as { id, title } (id)}
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">
				<StatusIcon icon={CHAPTER_ICONS[id]} class="size-5" />
				{title}
			</h3>
			<ul class="tiles m-0 grid list-none gap-2 p-0">
				{#each sections.filter(({ chapter }) => chapter === id) as section (section.id)}
					<li class="m-0">
						<button class="game-tile h-full" onclick={() => onopen({ section: section.id })}>
							<span class="w-20 shrink-0 self-center">
								<CodexThumb picture={shownFor(section)} icon={sectionIcon(section.id)} />
							</span>
							<span class="min-w-0 flex-1 py-1">
								<span class="flex items-baseline justify-between gap-2">
									<span class="game-text text-xl leading-tight text-white">{section.title}</span>
									<span class="text-sm text-orb-subtle tabular-nums">{section.entries.length}</span>
								</span>
								<span class="block text-sm text-orb-muted">{section.about}</span>
							</span>
						</button>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>

<style>
	.tiles {
		grid-template-columns: repeat(auto-fill, minmax(min(17rem, 100%), 1fr));
	}
</style>
