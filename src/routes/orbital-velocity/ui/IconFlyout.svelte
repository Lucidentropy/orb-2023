<script lang="ts" generics="Option extends { label: string; on: boolean; pick: () => void }">
	import { tick, type Snippet } from 'svelte';

	interface Props {
		label: string;
		options: readonly Option[];
		/** Draws an option's icon, or the one for when none is on. */
		icon: Snippet<[Option | null]>;
		/** What it's called when none of the options is on. */
		none?: string;
		/** Says more about an option on hover. */
		title?: (option: Option) => string;
	}

	let { label, options, icon, none = 'Custom', title }: Props = $props();

	let open = $state(false);
	let box: HTMLDivElement;
	let toggle: HTMLButtonElement;

	const chosen = $derived(options.find(({ on }) => on) ?? null);
	const summary = $derived(`${label}: ${chosen?.label ?? none}`);

	const buttons = () => [...box.querySelectorAll<HTMLElement>('.flyout button')];

	async function show() {
		open = true;
		await tick();
		buttons()[chosen ? options.indexOf(chosen) : 0]?.focus({ preventScroll: true });
	}

	function close() {
		open = false;
		toggle.focus({ preventScroll: true });
	}

	function onkeydown(event: KeyboardEvent) {
		if (!open) return;
		if (event.key === 'Tab') return close();
		const step = { ArrowDown: 1, ArrowUp: -1, ArrowLeft: 0, ArrowRight: 0 }[event.key];
		if (event.key !== 'Escape' && step === undefined) return;
		event.preventDefault();
		event.stopPropagation();
		if (step === undefined) return close();
		const all = buttons();
		const at = all.indexOf(document.activeElement as HTMLElement);
		all[(at + step + all.length) % all.length]?.focus({ preventScroll: true });
	}
</script>

<svelte:window
	onpointerdown={(event) => {
		if (open && !box.contains(event.target as Node)) open = false;
	}}
/>

<div bind:this={box} class="relative" role="presentation" {onkeydown}>
	<button
		bind:this={toggle}
		class="game-btn-secondary game-btn-icon game-btn-small"
		aria-label={summary}
		aria-expanded={open}
		title={summary}
		onclick={() => (open ? close() : void show())}
	>
		{@render icon(chosen)}
	</button>
	{#if open}
		<div
			class="flyout absolute top-full right-0 z-1 mt-1 flex flex-col border border-border-faint bg-bg-deep font-display shadow-(--game-shadow)"
			role="group"
			aria-label={label}
		>
			{#each options as option (option.label)}
				<button
					class="game-btn-filter"
					aria-pressed={option.on}
					title={title?.(option)}
					onclick={() => {
						close();
						option.pick();
					}}
				>
					{@render icon(option)}
					{option.label}
				</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.flyout button {
		justify-content: flex-start;
	}
</style>
