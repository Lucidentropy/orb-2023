<script lang="ts">
	import { onMount } from 'svelte';
	import { page as site } from '$app/state';
	import { COMMENTS, readCommentText } from '$lib/data/orbitalVelocity/comments';
	import type { CodexComment as Comment } from '$lib/types/ovComments';
	import CodexComment from './CodexComment.svelte';
	import { loadComments, postComment } from './comments';

	interface Props {
		/** The page they're under, as `section:entry`. */
		page: string;
		/** Shows the tools for anyone's comments. */
		admin: boolean;
		/** Puts the comments beside the box to write in, where there's room. */
		wide?: boolean;
		/** Set to how many there are once they've loaded, or empty for none. */
		count?: string;
	}

	let { page, admin, wide = false, count = $bindable('') }: Props = $props();

	const signedIn = $derived(!!site.data.user);
	let comments = $state.raw<Comment[]>([]);
	let more = $state(false);
	let stage = $state<'loading' | 'ready' | 'failed' | 'closed'>('loading');
	let message = $state('');
	let spoiler = $state(false);
	let busy = $state(false);
	let trouble = $state('');
	const text = $derived(readCommentText(message));
	$effect(() => {
		count = comments.length ? `${comments.length}${more ? '+' : ''}` : '';
	});

	async function load(before?: string) {
		try {
			const found = await loadComments(page, before);
			comments = before ? [...comments, ...found.comments] : found.comments;
			more = found.more;
			stage = 'ready';
		} catch (err) {
			console.error('[orbital-velocity] loading the comments failed:', err);
			if (stage === 'ready') trouble = 'The comments couldn’t be loaded.';
			else stage = 'failed';
		}
	}
	onMount(() => {
		if (signedIn || admin) void load();
		else stage = 'closed';
	});

	async function older() {
		busy = true;
		trouble = '';
		await load(comments.at(-1)!.id);
		busy = false;
	}

	async function post() {
		if (!text || busy) return;
		busy = true;
		trouble = '';
		try {
			await postComment(page, text, spoiler);
			message = '';
			spoiler = false;
			await load();
		} catch (err) {
			trouble = err instanceof Error ? err.message : String(err);
		} finally {
			busy = false;
		}
	}
</script>

<section class={['m-0 flex flex-col gap-3', wide && signedIn && 'wide']}>
	<h4 class="game-heading m-0">Comments</h4>
	{#if signedIn}
		<form
			class="m-0 flex max-w-3xl flex-col gap-2"
			onsubmit={(event) => {
				event.preventDefault();
				void post();
			}}
		>
			<textarea
				class="game-field min-h-20 w-full resize-y"
				aria-label="Your comment"
				placeholder="Know something about this one?"
				maxlength={COMMENTS.length}
				bind:value={message}
			></textarea>
			<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
				<label class="game-check">
					<input type="checkbox" class="game-check-box" bind:checked={spoiler} />
					This has spoilers
				</label>
				<span class="ml-auto text-sm text-orb-muted tabular-nums">
					{message.length} of {COMMENTS.length}
				</span>
				<button class="game-btn-primary game-btn-small" disabled={!text || busy}>Post</button>
			</div>
		</form>
	{:else}
		<p class="m-0 text-orb-muted">Sign in to read and write comments.</p>
	{/if}
	{#if trouble}<p class="m-0 text-(--orb-warning)" role="alert">{trouble}</p>{/if}
	{#if stage === 'loading'}
		<p class="m-0 text-orb-muted" role="status">Loading</p>
	{:else if stage === 'failed'}
		<p class="m-0 text-orb-muted">The comments couldn’t be loaded.</p>
	{:else if stage === 'ready' && comments.length}
		<ul class="m-0 flex list-none flex-col p-0">
			{#each comments as comment (comment.id)}
				<CodexComment
					{comment}
					{admin}
					ongone={() => (comments = comments.filter(({ id }) => id !== comment.id))}
				/>
			{/each}
		</ul>
		{#if more}
			<button class="game-btn-secondary game-btn-small self-start" disabled={busy} onclick={older}>
				Show more
			</button>
		{/if}
	{:else if stage === 'ready' && signedIn}
		<p class="m-0 text-orb-muted">Nobody has said anything here yet.</p>
	{/if}
</section>

<style>
	@media (min-width: 80rem) {
		.wide {
			display: grid;
			grid-template-columns: 26rem minmax(0, 1fr);
			align-items: start;
			column-gap: 2rem;
		}

		.wide > :global(*) {
			grid-column: 2;
		}

		.wide > button {
			justify-self: start;
		}

		.wide > h4 {
			grid-column: 1 / -1;
		}

		.wide > form {
			grid-column: 1;
			grid-row: 2 / span 5;
		}
	}
</style>
