<script module lang="ts">
	import type { CodexComment } from '$lib/types/ovComments';

	/** What was shown last, so coming back to the first page doesn't start empty. */
	let last: CodexComment[] | null = null;
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import type { CodexLinks, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import { sectionIcon } from './codexIcons';
	import CodexThumb from './CodexThumb.svelte';
	import { loadLatestComments, pageOf } from './comments';
	import { NAME_TOKENS } from './names';
	import HelmetView from './ui/HelmetView.svelte';

	interface Props {
		links: CodexLinks;
		onopen: (page: CodexPage) => void;
	}

	let { links, onopen }: Props = $props();

	const SHOWN = 6;
	const DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

	let comments = $state.raw(last);
	let failed = $state(false);
	onMount(async () => {
		try {
			comments = last = await loadLatestComments();
		} catch (err) {
			console.error('[orbital-velocity] loading the recent comments failed:', err);
			failed = !comments;
		}
	});

	/** Those under pages that this pilot can open. */
	const recent = $derived(
		(comments ?? [])
			.flatMap((comment) => {
				const page = pageOf(comment);
				const found = links.find(page.section, page.id);
				return found ? [{ comment, page, entry: found.entry }] : [];
			})
			.slice(0, SHOWN)
	);
</script>

{#if !failed}
	<section class="said m-0 mb-2 flex flex-col gap-4 p-4 sm:p-5">
		<div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
			<h3 class="m-0">Recent comments</h3>
			<p class="m-0 text-orb-muted">Leave yours at the bottom of any page.</p>
		</div>
		{#if !comments}
			<p class="m-0 min-h-20 text-orb-muted" role="status">Loading</p>
		{:else if recent.length}
			<ul class="m-0 grid list-none gap-x-5 gap-y-4 p-0 sm:grid-cols-2 xl:grid-cols-3">
				{#each recent as { comment, page, entry } (comment.id)}
					<li class="m-0 flex min-w-0 items-start gap-4 max-sm:nth-[n+4]:hidden">
						<span class="size-14 shrink-0">
							{#if comment.helmet}
								<HelmetView helmet={comment.helmet} class="size-full" />
							{:else}
								<CodexThumb icon={sectionIcon('pilots')} />
							{/if}
						</span>
						<button class="bubble" onclick={() => onopen(page)}>
							<span class="min-w-0 flex-1">
								<span class="words line-clamp-3 wrap-anywhere">
									{comment.spoiler ? 'Spoilers, click to read it on its page.' : comment.text}
								</span>
								<span class="game-text mt-1 flex flex-wrap items-baseline gap-x-2 text-sm">
									<span class="text-base wrap-anywhere" style:color={comment.name && NAME_TOKENS.player}>
										{comment.name ?? 'Former pilot'}
									</span>
									<span class="text-orb-muted">on {entry.name}</span>
									<time class="ml-auto text-orb-subtle" datetime={comment.at}>
										{DAY.format(new Date(comment.at))}
									</time>
								</span>
							</span>
							<span class="w-16 shrink-0">
								<CodexThumb picture={entry.picture} icon={sectionIcon(page.section)} />
							</span>
						</button>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="m-0 text-lg text-white">Nobody has said anything yet.</p>
		{/if}
	</section>
{/if}

<style>
	.said {
		border: 1px solid color-mix(in srgb, var(--game-radar-player) 40%, transparent);
		background: color-mix(in srgb, var(--game-radar-player) 7%, transparent);
	}

	.bubble {
		--line: color-mix(in srgb, var(--game-radar-player) 35%, transparent);
		position: relative;
		display: flex;
		min-width: 0;
		min-height: 3.5rem;
		flex: 1;
		align-items: center;
		gap: 0.75rem;
		padding: 0.75rem 1rem;
		border: 1px solid var(--line);
		border-radius: 0.25rem;
		background: var(--orb-bg-mid);
		color: white;
		letter-spacing: normal;
		text-align: left;
		text-transform: none;
	}

	.bubble::before {
		content: '';
		position: absolute;
		top: 1.25rem;
		left: -0.4375rem;
		width: 0.75rem;
		height: 0.75rem;
		border: solid var(--line);
		border-width: 0 0 1px 1px;
		background: inherit;
		transform: rotate(45deg);
	}

	.bubble:is(:hover, :focus-visible) {
		--line: var(--game-radar-player);
		outline: none;
	}

	.words {
		font-family: var(--font-sans);
		font-size: 1rem;
		line-height: 1.5;
	}
</style>
