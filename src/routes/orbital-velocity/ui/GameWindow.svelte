<script lang="ts">
	import type { Snippet } from 'svelte';
	import { isCalm } from '../graphics';
	import { toneClass, type Tone } from './tone';

	interface Props {
		title: string;
		/** The color of the title, where it's a name that has one of its own. */
		titleColor?: string;
		/** A larger title, for the name of a place. */
		prominent?: boolean;
		/** The head is as high as any other however tall its tools are, and keeps its height on a phone. */
		steady?: boolean;
		/** A small title, for a window with a headline of its own inside. */
		caption?: boolean;
		/** A short line over the title. */
		kicker?: string;
		/** Colors the kicker and the streak of a window that only testers or admins have. */
		tone?: Tone;
		/**
		 * `small` is as high as what's inside, `medium` always has the same height, and `full` takes
		 * all the room there is.
		 */
		size?: 'small' | 'medium' | 'full';
		/** A tool's sidebar is open, so the window moves over, or less for a narrow list beside it. */
		aside?: boolean | 'narrow';
		/** What's inside reaches the edges and scrolls by itself, such as a map. */
		flush?: boolean;
		/** Whether it covers the whole view. Setting it adds a button for it beside the cross, except on phones. */
		maximized?: boolean;
		/** The pilot goes on flying, so it leaves the keys to the game. In combat it moves clear of the ship, gets narrower and dims nothing. */
		flying?: 'calm' | 'combat';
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
		titleColor,
		prominent = false,
		steady = false,
		caption = false,
		kicker,
		tone,
		size = 'medium',
		aside = false,
		flush = false,
		maximized = $bindable(),
		flying,
		onclose,
		children,
		beside,
		tools,
		status,
		actions
	}: Props = $props();

	const id = $props.id();

	/** Clicks in the window don't take the focus, which would let go of every key the ship is flown with. */
	function keepFocus(node: HTMLElement) {
		const stay = (event: MouseEvent) => event.preventDefault();
		node.addEventListener('mousedown', stay);
		return () => node.removeEventListener('mousedown', stay);
	}

	const MORPH: KeyframeAnimationOptions = {
		duration: 450,
		easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
	};
	let frame: HTMLElement;
	/** Where the window was just before `flying` changed. */
	let was: DOMRect | undefined;
	let morph: Animation | undefined;

	$effect.pre(() => {
		void flying;
		was = frame?.getBoundingClientRect();
	});

	/** Moves and scales the window from where it was to its new place and size. */
	$effect(() => {
		void flying;
		if (!was || isCalm()) return;
		morph?.cancel();
		const now = frame.getBoundingClientRect();
		const from = `translate(${was.x - now.x}px, ${was.y - now.y}px) scale(${was.width / now.width}, ${was.height / now.height})`;
		morph = frame.animate({ transformOrigin: ['0 0', '0 0'], transform: [from, 'none'] }, MORPH);
		// The text breaks into other lines at the new size, so it fades in rather than jumping.
		for (const part of frame.querySelectorAll(':scope > :not(.surface)'))
			part.animate({ opacity: [0, 1] }, MORPH);
	});
</script>

<div
	class={[
		'game-window-layer pointer-events-none! absolute inset-0 z-30 flex',
		maximized ? 'p-2 sm:p-0' : 'p-2 sm:p-6',
		flying === 'combat'
			? 'items-end justify-center lg:items-start lg:justify-start'
			: 'items-center justify-center',
		aside === 'narrow' ? 'sm:pl-82' : aside && 'sm:pl-126',
		beside && '@container'
	]}
>
	<div
		class={[
			'game-window-back scrim',
			flying === 'combat' && 'opacity-0',
			flying && !isCalm() && 'transition-opacity duration-450'
		]}
		aria-hidden="true"
	></div>
	<section
		bind:this={frame}
		{@attach flying && keepFocus}
		class={[
			'game-frame window pointer-events-auto isolate m-0 max-h-full w-full rounded-none',
			flying === 'combat' && 'sm:max-lg:max-h-1/2 lg:max-w-md',
			{
				small: 'max-w-2xl',
				medium: 'h-[min(100%,53rem)] max-w-5xl',
				full: ['h-full', !maximized && 'max-w-[112rem]']
			}[size]
		]}
		aria-labelledby={id}
	>
		<div class="game-window-back surface" aria-hidden="true"></div>
		<header
			class={[
				'game-window-head px-4 sm:px-5',
				caption ? 'pt-2' : 'pt-4',
				steady &&
					'steady max-sm:h-36 max-sm:flex-col max-sm:items-stretch max-sm:gap-2 sm:items-center'
			]}
		>
			<div class="min-w-0">
				{#if kicker}
					<p class={['game-kicker', toneClass(tone)]}>{kicker}</p>
				{/if}
				<h2
					{id}
					class={caption
						? 'game-label m-0 bg-none p-0'
						: ['game-title', prominent && 'game-title-large']}
					style:color={titleColor}
				>
					{title}
				</h2>
			</div>
			{#if tools || onclose || maximized !== undefined}
				<div class={['game-window-tools', steady && 'sm:-my-2 sm:self-center']}>
					{@render tools?.()}
					{#if maximized !== undefined}
						<button
							class="game-btn-secondary game-btn-icon max-sm:hidden"
							aria-label={maximized ? 'Restore size' : 'Maximize'}
							title={maximized ? 'Restore size' : 'Maximize'}
							onclick={() => (maximized = !maximized)}
						>
							<svg
								viewBox="0 0 16 16"
								class="size-4 fill-none stroke-current stroke-2"
								aria-hidden="true"
							>
								<path d={maximized ? 'M5.5 5V2.5h8v8H11M2.5 5.5h8v8h-8z' : 'M2.5 2.5h11v11h-11z'} />
							</svg>
						</button>
					{/if}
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
		<div
			class={['game-streak mx-4 sm:mx-5', caption && 'mt-2!', toneClass(tone)]}
			aria-hidden="true"
		></div>
		<div
			class={[
				'min-h-0',
				flush
					? ['flex flex-1 flex-col', !caption && 'mt-3']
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

	@media (width < 40rem) {
		.steady .game-title {
			max-width: 100%;
			overflow: hidden;
			font-size: 1.375rem;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
	}

	.window {
		background: none;
	}

	.surface {
		z-index: -1;
		background: var(--game-panel);
	}
</style>
