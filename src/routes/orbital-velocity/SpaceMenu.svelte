<script module lang="ts">
	export interface SpaceMenuItem {
		label: string;
		action: () => void;
	}
</script>

<script lang="ts">
	interface Props {
		/** Where it was opened, in pixels from the view's top left. */
		x: number;
		y: number;
		title: string;
		items: SpaceMenuItem[];
		/** Also called before an item's action. */
		onclose: () => void;
	}

	let { x, y, title, items, onclose }: Props = $props();

	const id = $props.id();
	let roomWidth = $state(0);
	let roomHeight = $state(0);
	let width = $state(0);
	let height = $state(0);
	let left = $derived(Math.max(8, Math.min(x, roomWidth - width - 8)));
	let top = $derived(Math.max(8, Math.min(y, roomHeight - height - 8)));

	function takeFocus(menu: HTMLElement) {
		menu.querySelector('button')?.focus({ preventScroll: true });
	}

	function onkeydown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
		if (event.key === 'Escape' || event.key === 'Tab') {
			event.preventDefault();
			onclose();
			return;
		}
		const buttons = [...event.currentTarget.querySelectorAll('button')];
		const at = buttons.findIndex((button) => button === document.activeElement);
		const next = {
			ArrowDown: at + 1,
			ArrowUp: at - 1 + buttons.length,
			Home: 0,
			End: buttons.length - 1
		}[event.key];
		if (next === undefined) return;
		event.preventDefault();
		buttons[next % buttons.length].focus({ preventScroll: true });
	}
</script>

<div
	class="absolute inset-0 z-20"
	role="presentation"
	bind:clientWidth={roomWidth}
	bind:clientHeight={roomHeight}
	onclick={onclose}
	oncontextmenu={(event) => {
		event.preventDefault();
		onclose();
	}}
>
	<div
		class="game-frame absolute! min-w-48 p-1"
		role="menu"
		tabindex="-1"
		aria-labelledby={id}
		style:left="{left}px"
		style:top="{top}px"
		bind:offsetWidth={width}
		bind:offsetHeight={height}
		{onkeydown}
		{@attach takeFocus}
	>
		<p {id} class="game-kicker px-3 pt-2">{title}</p>
		{#each items as { label, action } (label)}
			<button
				class="item game-text"
				role="menuitem"
				tabindex="-1"
				onclick={(event) => {
					event.stopPropagation();
					onclose();
					action();
				}}
				onpointerenter={(event) => event.currentTarget.focus({ preventScroll: true })}
			>
				{label}
			</button>
		{/each}
	</div>
</div>

<style>
	.item {
		width: 100%;
		justify-content: flex-start;
		padding: 0.375rem 0.75rem;
		border: 0;
		border-left: 2px solid transparent;
		border-radius: 0;
		outline: none;
		background: none;
		color: var(--orb-highlight);
		font-size: 1.125rem;
		text-align: left;
	}

	.item:focus {
		border-left-color: white;
		background: color-mix(in srgb, var(--orb-highlight) 24%, transparent);
		color: white;
	}
</style>
