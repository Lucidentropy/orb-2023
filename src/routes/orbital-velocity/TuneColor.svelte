<script lang="ts">
	import type { LinearColor } from '$lib/types/orbitalVelocity';
	import { fromHex, toHex } from '$lib/orbitalVelocity/colors';

	interface Props {
		id: string;
		label: string;
		value: LinearColor;
		onchange: (value: LinearColor) => void;
		onrelease: () => void;
	}

	let { id, label, value, onchange, onrelease }: Props = $props();
</script>

<div class="tune-row">
	<label class="text-orb-muted" for={id}>{label}</label>
	<span class="ml-auto text-xs text-orb-subtle uppercase tabular-nums">{toHex(value)}</span>
	<input
		{id}
		type="color"
		class="swatch"
		value={toHex(value)}
		oninput={(e) => onchange(fromHex(e.currentTarget.value))}
		onchange={onrelease}
	/>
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
