<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		/** What can be done here, or what went wrong. Empty shows nothing. */
		hint: string;
		/** The hint is an error. */
		alert?: boolean;
		onclose: () => void;
		/** Controls under the hint. */
		children?: Snippet;
		/** Buttons beside the close button. */
		tools?: Snippet;
		/** Its height in pixels, with the fade under it. */
		height?: number;
	}

	let {
		title,
		hint,
		alert = false,
		onclose,
		children,
		tools,
		height = $bindable(0)
	}: Props = $props();
</script>

<header
	bind:offsetHeight={height}
	class="head pointer-events-none absolute inset-x-0 top-0 z-10 px-4 pt-4 pb-10 sm:px-5"
>
	<div class="game-window-head items-start! max-sm:flex-wrap max-sm:gap-2!">
		<div class="w-fit min-w-0 max-sm:contents">
			<h2 class="game-title max-sm:flex-1">{title}</h2>
			<div class="game-streak max-sm:order-2 max-sm:mt-0! max-sm:w-full" aria-hidden="true"></div>
			{#if hint}
				<p
					class="hint m-0 mt-2 text-orb-highlight max-sm:order-3 max-sm:mt-0 max-sm:w-full"
					role={alert ? 'alert' : undefined}
				>
					{hint}
				</p>
			{/if}
			{#if children}
				<div class="pointer-events-auto mt-3 flex w-fit flex-wrap gap-2 max-sm:order-4 max-sm:mt-0">
					{@render children()}
				</div>
			{/if}
		</div>
		<div class="game-window-tools pointer-events-auto max-sm:order-1">
			{@render tools?.()}
			<button
				class="game-btn-secondary game-btn-icon"
				aria-label="Close"
				title="Close (Esc)"
				onclick={onclose}>✕</button
			>
		</div>
	</div>
</header>

<style>
	.head {
		background: linear-gradient(rgb(0 0 0 / 0.95), rgb(0 0 0 / 0.8) var(--header-solid, 55%), transparent);
	}

	.hint {
		text-shadow: 0 0 4px black;
	}
</style>
