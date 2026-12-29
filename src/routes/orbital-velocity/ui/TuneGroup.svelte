<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import { joinDice, startGroup, type Throw } from './dice';
	import RandomButton from './RandomButton.svelte';

	interface Props {
		title: string;
		/** For a part that can be switched off. */
		on?: boolean;
		ontoggle?: (on: boolean) => void;
		children: Snippet;
	}

	let { title, on = true, ontoggle, children }: Props = $props();

	const dice = joinDice((thrown) => {
		if (on) rollAll(thrown);
	});
	const members = startGroup();

	function rollAll(thrown: Throw) {
		for (const roll of [...members]) roll(thrown);
	}

	async function rollGroup(thrown: Throw) {
		if (!on) {
			ontoggle?.(true);
			await tick();
		}
		rollAll(thrown);
	}
</script>

<div class="mt-2 flex items-center justify-between gap-2 game-rule">
	{#if ontoggle}
		<label class="game-check text-white">
			<input
				type="checkbox"
				class="game-check-box"
				checked={on}
				onchange={(e) => ontoggle(e.currentTarget.checked)}
			/>
			{title}
		</label>
	{:else}
		<h3 class="game-heading flex-1">{title}</h3>
	{/if}
	{#if dice}
		<RandomButton label="everything under {title}" onclick={() => dice.group(rollGroup)} />
	{/if}
</div>
{#if on}
	{@render children()}
{/if}
