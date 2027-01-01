<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		children: Snippet;
		/** What shows next to it while the pointer is on it. It's in front of everything, so nothing cuts it off. */
		tip: Snippet;
		/** Shows it for a tap or keyboard focus too, for which `children` need a button. */
		reachable?: boolean;
		class?: ClassValue;
	}

	let { children, tip, reachable = false, class: extra }: Props = $props();

	const GAP = 8;
	let around: HTMLElement;
	let open = $state(false);

	function place(shown: HTMLElement) {
		shown.showPopover();
		const { left, top, bottom, width } = around.getBoundingClientRect();
		const { offsetWidth: wide, offsetHeight: tall } = shown;
		const x = Math.min(innerWidth - wide - GAP, Math.max(GAP, left + width / 2 - wide / 2));
		const below = bottom + GAP + tall <= innerHeight;
		shown.style.left = `${x}px`;
		shown.style.top = `${below ? bottom + GAP : Math.max(GAP, top - GAP - tall)}px`;
	}
</script>

<svelte:window
	onscrollcapture={() => (open = false)}
	onpointerdown={({ target }) => {
		if (reachable && !around.contains(target as Node)) open = false;
	}}
/>

<span
	bind:this={around}
	class={extra}
	role="presentation"
	onpointerenter={() => (open = true)}
	onpointerleave={({ pointerType }) => {
		if (!reachable || pointerType !== 'touch') open = false;
	}}
	onfocusin={() => (open ||= reachable)}
	onfocusout={() => (open = false)}
>
	{@render children()}
	{#if open}
		<span class="tip" popover="manual" role="tooltip" {@attach place}>{@render tip()}</span>
	{/if}
</span>

<style>
	.tip {
		position: fixed;
		width: max-content;
		max-width: 17rem;
		border: 0;
		border-radius: 0.5rem;
		background: none;
		box-shadow: var(--game-shadow);
		inset: auto;
		margin: 0;
		overflow: visible;
		padding: 0;
		color: var(--orb-highlight);
		pointer-events: none;
	}
</style>
