<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		/** A larger title, for the name of a place. */
		prominent?: boolean;
		/** A short line over the title. */
		kicker?: string;
		/**
		 * `small` is as high as what's inside, `medium` always has the same height, and `full` takes
		 * all the room there is.
		 */
		size?: 'small' | 'medium' | 'full';
		/** A tool's sidebar is open, so the window moves over, or less for a narrow list beside it. */
		aside?: boolean | 'narrow';
		/** What's inside reaches the edges and scrolls by itself, such as a map. */
		flush?: boolean;
		/** Adds the cross in the corner. Esc is the caller's to handle. */
		onclose?: () => void;
		children: Snippet;
		/** Something 20rem wide to the right of the window, where there's room for both. */
		beside?: Snippet;
		/** Controls beside the cross. */
		tools?: Snippet;
		/** A line at the bottom left: what's picked, or whether it saved. */
		status?: Snippet;
		/** Buttons at the bottom right, the main one last. */
		actions?: Snippet;
	}

	let {
		title,
		prominent = false,
		kicker,
		size = 'medium',
		aside = false,
		flush = false,
		onclose,
		children,
		beside,
		tools,
		status,
		actions
	}: Props = $props();

	const id = $props.id();
</script>

<div
	class={[
		'game-window-layer pointer-events-none! absolute inset-0 z-30 flex items-center justify-center p-2 sm:p-6',
		aside === 'narrow' ? 'sm:pl-82' : aside && 'sm:pl-126',
		beside && '@container'
	]}
>
	<div class="game-window-back scrim" aria-hidden="true"></div>
	<section
		class={[
			'game-frame window pointer-events-auto isolate m-0 max-h-full w-full rounded-none',
			{
				small: 'max-w-2xl',
				medium: 'h-[min(100%,53rem)] max-w-5xl',
				full: 'h-full max-w-[112rem]'
			}[size]
		]}
		aria-labelledby={id}
	>
		<div class="game-window-back surface" aria-hidden="true"></div>
		<header class="game-window-head px-4 pt-4 sm:px-5">
			<div class="min-w-0">
				{#if kicker}
					<p class="game-kicker">{kicker}</p>
				{/if}
				<h2 {id} class={['game-title', prominent && 'game-title-large']}>{title}</h2>
			</div>
			{#if tools || onclose}
				<div class="game-window-tools">
					{@render tools?.()}
					{#if onclose}
						<button
							class="game-btn-secondary game-btn-icon"
							aria-label="Close"
							title="Close (Esc)"
							onclick={onclose}>✕</button
						>
					{/if}
				</div>
			{/if}
		</header>
		<div class="game-streak mx-4 sm:mx-5" aria-hidden="true"></div>
		<div
			class={[
				'min-h-0',
				flush
					? 'mt-3 flex flex-1 flex-col'
					: 'mt-4 flex flex-col gap-3 overflow-y-auto px-4 pb-4 sm:px-5',
				!flush && 'flex-1',
				size === 'medium' && '[scrollbar-gutter:stable]'
			]}
		>
			{@render children()}
		</div>
		{#if status || actions}
			<footer class="game-window-foot px-4 py-3 sm:px-5">
				{#if status}
					<div class="game-window-status" role="status">{@render status()}</div>
				{/if}
				{#if actions}
					<div class="game-window-actions">{@render actions()}</div>
				{/if}
			</footer>
		{/if}
	</section>
	{#if beside}
		<div class="relative ml-2 hidden h-[min(100%,53rem)] w-80 shrink-0 @6xl:block">
			{@render beside()}
		</div>
	{/if}
</div>

<style>
	/* What's behind a window and the window's own surface are boxes of their own, so that a showroom can cut its stage out of both. */
	.game-window-back {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	/* Goes on under the buttons at the bottom of the game, which stay in front of it. */
	.scrim {
		bottom: calc(-1 * var(--game-foot, 0px));
		background: var(--game-scrim);
	}

	:global(.game-ui:has(.game-window-layer) > .game-foot) {
		z-index: 31;
	}

	.window {
		background: none;
	}

	.surface {
		z-index: -1;
		background: var(--game-panel);
	}
</style>
