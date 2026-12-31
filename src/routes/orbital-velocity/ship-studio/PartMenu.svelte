<script lang="ts">
	import { onMount } from 'svelte';

	export interface MenuItem {
		label: string;
		key?: string;
		disabled?: boolean;
		/** Starts a new group, under a line. */
		apart?: boolean;
		run: () => void;
	}

	interface Props {
		x: number;
		y: number;
		title: string;
		items: MenuItem[];
		onclose: () => void;
	}

	let { x, y, title, items, onclose }: Props = $props();

	let menu: HTMLDivElement;
	let place = $state.raw<[number, number] | null>(null);

	onMount(() => {
		const { width, height } = menu.getBoundingClientRect();
		place = [
			Math.max(4, Math.min(x, window.innerWidth - width - 4)),
			Math.max(4, Math.min(y, window.innerHeight - height - 4))
		];
		menu.querySelector<HTMLElement>('button:not(:disabled)')?.focus({ preventScroll: true });
	});

	function keydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			onclose();
			return;
		}
		const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
		if (!step) return;
		event.preventDefault();
		const buttons = [...menu.querySelectorAll<HTMLElement>('button:not(:disabled)')];
		const at = buttons.findIndex((button) => button === document.activeElement);
		buttons[(at + step + buttons.length) % buttons.length]?.focus();
	}
</script>

<svelte:window
	onpointerdown={(event) => {
		if (!menu.contains(event.target as Node)) onclose();
	}}
	onblur={onclose}
	onresize={onclose}
/>

<div
	bind:this={menu}
	class="menu"
	style:left="{place?.[0] ?? x}px"
	style:top="{place?.[1] ?? y}px"
	style:visibility={place ? 'visible' : 'hidden'}
	role="menu"
	tabindex="-1"
	aria-label={title}
	onkeydown={keydown}
	oncontextmenu={(event) => event.preventDefault()}
>
	<p>{title}</p>
	{#each items as { label, key, disabled, apart, run } (label)}
		{#if apart}<hr />{/if}
		<button
			role="menuitem"
			{disabled}
			onclick={() => {
				onclose();
				run();
			}}
		>
			<span>{label}</span>
			{#if key}<kbd>{key}</kbd>{/if}
		</button>
	{/each}
</div>

<style>
	.menu {
		position: fixed;
		z-index: 50;
		min-width: 14rem;
		border: 1px solid #143049;
		border-radius: 5px;
		background: #030a13;
		padding: 0.25rem;
		box-shadow: 0 6px 18px rgb(0 0 0 / 0.5);
		color: #e8f5ff;
		font: 0.8125rem/1.25 system-ui, sans-serif;
	}

	p {
		margin: 0;
		border-bottom: 1px solid #143049;
		padding: 0.25rem 0.625rem 0.375rem;
		color: #7f9bb3;
	}

	hr {
		margin: 0.25rem 0;
		border: 0;
		border-top: 1px solid #143049;
	}

	button {
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: space-between;
		gap: 2rem;
		border: 0;
		border-radius: 3px;
		background: none;
		padding: 0.25rem 0.625rem;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: default;
	}

	kbd {
		color: #7f9bb3;
		font: inherit;
	}

	button:is(:hover, :focus-visible):not(:disabled),
	button:is(:hover, :focus-visible):not(:disabled) kbd {
		outline: none;
		background: #66ccff;
		color: #04121f;
	}

	button:disabled {
		opacity: 0.4;
	}
</style>
