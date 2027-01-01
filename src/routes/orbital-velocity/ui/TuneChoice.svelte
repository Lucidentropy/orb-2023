<script lang="ts" generics="Id extends string">
	import { joinDice } from './dice';
	import RandomButton from './RandomButton.svelte';

	interface Props {
		id: string;
		label: string;
		options: [Id, string][];
		/** Null when it's none of them. */
		value: Id | null;
		onchange: (id: Id) => void;
	}

	let { id, label, options, value, onchange }: Props = $props();

	function roll() {
		const others = options.filter(([id]) => id !== value);
		onchange(others[Math.floor(Math.random() * others.length)][0]);
	}

	const dice = joinDice(roll);
</script>

<div class="game-row">
	<label class="mr-auto text-orb-highlight" for={id}>{label}</label>
	<select
		{id}
		class="game-field w-40"
		value={value ?? ''}
		onchange={(e) => onchange(e.currentTarget.value as Id)}
	>
		{#if !value}<option value="" disabled>Custom</option>{/if}
		{#each options as [id, name] (id)}
			<option value={id}>{name}</option>
		{/each}
	</select>
	{#if dice}<RandomButton {label} onclick={() => dice.one(roll)} />{/if}
</div>
