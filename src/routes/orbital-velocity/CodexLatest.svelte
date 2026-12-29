<script lang="ts">
	import { onMount } from 'svelte';
	import type { CodexLinks, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexComment as Comment } from '$lib/types/ovComments';
	import CodexComment from './CodexComment.svelte';
	import { loadLatestComments, pageOf } from './comments';

	interface Props {
		links: CodexLinks;
		onopen: (page: CodexPage) => void;
	}

	let { links, onopen }: Props = $props();

	let comments = $state.raw<Comment[] | null>(null);
	let failed = $state(false);
	onMount(async () => {
		try {
			comments = await loadLatestComments();
		} catch (err) {
			console.error('[orbital-velocity] loading the latest comments failed:', err);
			failed = true;
		}
	});

	function under(comment: Comment) {
		const page = pageOf(comment);
		const name = links.find(page.section, page.id)?.entry.name ?? comment.page;
		return { name, onopen: () => onopen(page) };
	}
</script>

{#if failed}
	<p class="game-empty">The comments couldn’t be loaded.</p>
{:else if !comments}
	<p class="m-0 text-orb-muted" role="status">Loading</p>
{:else}
	<p class="game-tone-admin m-0 text-orb-muted">
		The latest comments from every page. Only admins see this.
	</p>
	<ul class="m-0 flex list-none flex-col p-0">
		{#each comments as comment (comment.id)}
			<CodexComment
				{comment}
				admin
				open
				under={under(comment)}
				ongone={() => (comments = comments!.filter(({ id }) => id !== comment.id))}
			/>
		{:else}
			<li class="game-empty">Nobody has said anything yet.</li>
		{/each}
	</ul>
{/if}
