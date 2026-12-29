<script lang="ts">
	import { onDestroy } from 'svelte';
	import { dateText } from '$lib/data/orbitalVelocity/dates';
	import type { CodexComment } from '$lib/types/ovComments';
	import { changeComment } from './comments';
	import { NAME_TOKENS } from './names';
	import ConfirmButton from './ui/ConfirmButton.svelte';
	import HelmetView from './ui/HelmetView.svelte';

	interface Props {
		comment: CodexComment;
		/** Shows the tools for anyone's comments. */
		admin: boolean;
		/** Shows the text of spoilers right away, marked as such. */
		open?: boolean;
		/** The page it's under, and what opens that. */
		under?: { name: string; onopen: () => void };
		/** Called once it's gone for good. */
		ongone: () => void;
	}

	let { comment, admin, open = false, under, ongone }: Props = $props();

	/** How long a removed one can be brought back, in ms. */
	const UNDO_MS = 10_000;

	let changed = $state<boolean>();
	const spoiler = $derived(changed ?? comment.spoiler);
	let shown = $state(false);
	let removed = $state(false);
	let busy = $state(false);
	let trouble = $state('');
	let leaving: ReturnType<typeof setTimeout> | undefined;
	onDestroy(() => clearTimeout(leaving));

	async function change(what: { removed: boolean } | { spoiler: boolean }, then: () => void) {
		busy = true;
		trouble = '';
		try {
			await changeComment(comment.id, what);
			then();
		} catch (err) {
			trouble = err instanceof Error ? err.message : String(err);
		} finally {
			busy = false;
		}
	}

	const remove = () =>
		change({ removed: true }, () => {
			if (!admin) return ongone();
			removed = true;
			leaving = setTimeout(ongone, UNDO_MS);
		});

	function undo() {
		clearTimeout(leaving);
		void change({ removed: false }, () => (removed = false));
	}
</script>

<li class="m-0 flex gap-3 border-t border-border-faint py-3">
	{#if removed}
		<p class="game-text m-0 text-orb-muted">Removed.</p>
		<span class="game-tone-admin">
			<button class="game-btn-secondary game-btn-small" disabled={busy} onclick={undo}>Undo</button>
		</span>
		{#if trouble}<p class="m-0 text-(--orb-warning)" role="alert">{trouble}</p>{/if}
	{:else}
		<div class="size-12 shrink-0">
			{#if comment.helmet}<HelmetView helmet={comment.helmet} class="size-full" />{/if}
		</div>
		<div class="flex min-w-0 flex-1 flex-col gap-1">
			<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
				<span class="game-text wrap-anywhere" style:color={comment.name && NAME_TOKENS.player}>
					{comment.name ?? 'Former pilot'}
				</span>
				<time class="text-sm text-orb-subtle" datetime={comment.at}>{dateText(comment.at)}</time>
				{#if under}
					<button class="game-btn-secondary game-btn-small" onclick={under.onopen}>
						{under.name}
					</button>
				{/if}
				{#if open && spoiler}<span class="text-sm text-(--orb-warning)">Spoilers</span>{/if}
			</div>
			{#if spoiler && !shown && !open}
				<button class="game-btn-secondary game-btn-small self-start" onclick={() => (shown = true)}>
					Spoilers, click to show
				</button>
			{:else}
				<p class="m-0 max-w-3xl text-lg wrap-anywhere whitespace-pre-line text-white">
					{comment.text}
				</p>
			{/if}
			{#if trouble}<p class="m-0 text-(--orb-warning)" role="alert">{trouble}</p>{/if}
		</div>
		{#if admin}
			<div class="game-tone-admin flex shrink-0 items-start gap-2 max-sm:flex-col">
				<button
					class="game-btn-secondary game-btn-small"
					aria-pressed={spoiler}
					disabled={busy}
					onclick={() => change({ spoiler: !spoiler }, () => (changed = !spoiler))}
				>
					Spoilers
				</button>
				<button class="game-btn-secondary game-btn-small" disabled={busy} onclick={remove}>
					Remove
				</button>
			</div>
		{:else if comment.mine}
			<div class="shrink-0">
				<ConfirmButton
					label="Remove"
					question="Remove your comment?"
					disabled={busy}
					onconfirm={remove}
				/>
			</div>
		{/if}
	{/if}
</li>
