<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		/** What's being picked between, such as "ship". */
		noun: string;
		options: { id: string; name: string }[];
		selected: string;
		onselect: (id: string) => void;
		changed: boolean;
		/** Whether Reset has anything to undo, where it covers less than Save does. */
		resettable?: boolean;
		/** Why it can't be saved, if it can't. */
		problem?: string;
		onsave: () => Promise<void>;
		onreset: () => void;
		/** Leave out for no Randomize button. */
		onrandomize?: () => void;
		/** Part of the page around it, rather than a panel at the side of the game. */
		inline?: boolean;
		children: Snippet;
	}

	let {
		title,
		noun,
		options,
		selected,
		onselect,
		changed,
		resettable = changed,
		problem,
		onsave,
		onreset,
		onrandomize,
		inline = false,
		children
	}: Props = $props();

	let saving = $state(false);
	let failed = $state(false);

	function selectBy(steps: number) {
		const index = options.findIndex(({ id }) => id === selected);
		select(options[(index + steps + options.length) % options.length].id);
	}

	function select(id: string) {
		failed = false;
		onselect(id);
	}

	async function save() {
		saving = true;
		failed = false;
		try {
			await onsave();
		} catch (err) {
			console.error(`[orbital-velocity] saving a ${noun} failed:`, err);
			failed = true;
		} finally {
			saving = false;
		}
	}
</script>

<div
	class={inline
		? 'flex min-h-0 flex-col'
		: 'game-frame absolute! inset-y-0 left-0 z-10 w-120 max-w-[85%] p-4'}
	role="region"
	aria-label={title}
>
	{#if inline}
		<h3 class="game-heading mb-3">{title}</h3>
	{:else}
		<h2 class="game-title game-title-small">{title}</h2>
		<div class="game-streak mb-3" aria-hidden="true"></div>
	{/if}
	{#if options.length > 1}<div class="mb-3 flex gap-1">
			<button
				class="game-btn-secondary px-2 py-1"
				aria-label="Previous {noun}"
				onclick={() => selectBy(-1)}>◀</button
			>
			<select
				class="game-field min-w-0 flex-1 px-2 py-1"
				aria-label="Pick the {noun}"
				value={selected}
				onchange={(e) => select(e.currentTarget.value)}
			>
				{#each options as { id, name } (id)}
					<option value={id}>{name}</option>
				{/each}
			</select>
			<button
				class="game-btn-secondary px-2 py-1"
				aria-label="Next {noun}"
				onclick={() => selectBy(1)}>▶</button
			>
		</div>{/if}
	<div class="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-2">
		{@render children()}
	</div>
	<div class="mt-3 flex flex-wrap items-center gap-2 border-t border-border-faint pt-3">
		<button class="game-btn-primary" disabled={saving || !changed || !!problem} onclick={save}
			>Save</button
		>
		<button class="game-btn-secondary" disabled={saving || !resettable} onclick={onreset}
			>Reset</button
		>
		{#if onrandomize}
			<button class="game-btn-secondary" disabled={saving} onclick={onrandomize}>Randomize</button>
		{/if}
		<span class="ml-auto text-orb-muted" class:text-white={changed} role="status">
			{problem || (failed ? "Couldn't save" : changed ? 'Not saved' : 'Saved')}
		</span>
	</div>
</div>
