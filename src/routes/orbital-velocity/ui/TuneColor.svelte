<script lang="ts">
	import type { LinearColor } from '$lib/types/orbitalVelocity';
	import { fromHex, toHex } from '$lib/orbitalVelocity/colors';
	import { joinDice, type Throw } from './dice';
	import RandomButton from './RandomButton.svelte';

	interface Props {
		id: string;
		label: string;
		value: LinearColor;
		onchange: (value: LinearColor) => void;
		onrelease: () => void;
		/** What randomizing its group turns around the color wheel. */
		start?: LinearColor;
	}

	let { id, label, value, onchange, onrelease, start }: Props = $props();

	const roll = (thrown: Throw) => onchange(thrown.color(start ?? value));
	const dice = joinDice(roll);
</script>

<div class="game-row">
	<label class="text-orb-highlight" for={id}>{label}</label>
	<span class="ml-auto text-xs text-orb-subtle uppercase tabular-nums">{toHex(value)}</span>
	<input
		{id}
		type="color"
		class="swatch"
		value={toHex(value)}
		oninput={(e) => onchange(fromHex(e.currentTarget.value))}
		onchange={onrelease}
	/>
	{#if dice}<RandomButton {label} onclick={() => dice.one(roll)} />{/if}
</div>

<style>
	.swatch {
		width: 4.5rem;
		height: 1.5rem;
		padding: 0;
		border: 1px solid var(--orb-border);
		border-radius: 0;
		background: none;
		cursor: pointer;
	}

	.swatch:is(:hover, :focus-visible) {
		border-color: white;
		outline: none;
	}

	.swatch::-webkit-color-swatch-wrapper {
		padding: 0;
	}

	.swatch::-webkit-color-swatch,
	.swatch::-moz-color-swatch {
		border: 0;
		border-radius: 0;
	}
</style>
