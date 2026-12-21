<script lang="ts">
	import { toShown, toStored, type NumberControl } from '$lib/data/orbitalVelocity/tuning';

	interface Props {
		id: string;
		control: NumberControl;
		value: number;
		onchange: (value: number) => void;
		onrelease: () => void;
		/** Shown in small letters after the label. */
		note?: string;
	}

	let { id, control, value, onchange, onrelease, note }: Props = $props();

	let shown = $derived(toShown(control, value));
	/** A unit at the end of the label goes next to the number instead. */
	let [, label, unit] = $derived(/^(.*?)(?: \(([^)]+)\))?$/.exec(control.label)!);
	let filled = $derived(
		Math.min(1, Math.max(0, (shown - control.min) / (control.max - control.min || 1)))
	);
</script>

{#if control.names}
	<label class="tune-row">
		<span class="text-orb-muted">{control.label}</span>
		<select
			class="game-field w-40 px-2 py-1"
			{value}
			onchange={(e) => {
				onchange(Number(e.currentTarget.value));
				onrelease();
			}}
		>
			{#each control.names as name, value (name)}
				<option {value}>{name}</option>
			{/each}
		</select>
	</label>
{:else}
	<div class="tune">
		<div class="slider">
			<label for={id}>
				{label}{#if note}<span class="note">{note}</span>{/if}
			</label>
			<input
				{id}
				type="range"
				style:--filled={filled}
				min={control.min}
				max={control.max}
				step={control.step}
				value={shown}
				oninput={(e) => onchange(toStored(control, e.currentTarget.valueAsNumber))}
				onpointerup={onrelease}
			/>
			<span class="amount">
				<input
					type="number"
					aria-label="{control.label}, exact"
					min={control.min}
					max={control.max}
					step={control.step}
					value={shown}
					onfocus={(e) => e.currentTarget.select()}
					onchange={(e) => {
						const { valueAsNumber } = e.currentTarget;
						if (Number.isFinite(valueAsNumber)) onchange(toStored(control, valueAsNumber));
						e.currentTarget.value = String(shown);
					}}
				/>
				<span class="unit">{unit ?? ''}</span>
			</span>
		</div>
	</div>
{/if}

<style>
	.tune {
		container-type: inline-size;
	}

	.slider {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: center;
		column-gap: 0.75rem;
		padding: 0.125rem 0;
	}

	label {
		color: var(--orb-muted);
		line-height: 1.25;
	}

	.slider:is(:hover, :focus-within) label {
		color: white;
	}

	.note {
		display: block;
		color: var(--orb-subtle);
		font-size: 0.75rem;
	}

	.amount {
		display: flex;
		align-items: baseline;
		gap: 0.25rem;
	}

	.unit {
		width: 2.25rem;
		color: var(--orb-subtle);
		font-size: 0.75rem;
	}

	input[type='number'] {
		width: 4rem;
		margin: 0;
		padding: 0.125rem 0.25rem;
		border: 0;
		border-bottom: 1px solid transparent;
		border-radius: 0;
		background: none;
		color: white;
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
		text-align: right;
		appearance: textfield;
	}

	input[type='number']::-webkit-inner-spin-button,
	input[type='number']::-webkit-outer-spin-button {
		margin: 0;
		appearance: none;
	}

	input[type='number']:hover {
		border-bottom-color: var(--orb-border-strong);
	}

	input[type='number']:focus {
		border-bottom-color: var(--orb-highlight);
		background: rgb(0 0 0 / 0.5);
		outline: none;
	}

	input[type='range'] {
		--thumb: 0.5rem;
		grid-column: 1 / -1;
		width: 100%;
		height: 1.25rem;
		margin: 0;
		appearance: none;
		background:
			linear-gradient(var(--orb-highlight), var(--orb-highlight)) no-repeat left center /
				calc(var(--filled) * (100% - var(--thumb)) + var(--thumb) / 2) 3px,
			linear-gradient(var(--orb-border-faint), var(--orb-border-faint)) no-repeat center / 100% 3px;
		cursor: ew-resize;
		outline: none;
	}

	input[type='range']::-webkit-slider-thumb {
		width: var(--thumb);
		height: 1rem;
		border: 0;
		border-radius: 0;
		appearance: none;
		background: var(--orb-highlight);
	}

	input[type='range']::-moz-range-thumb {
		width: var(--thumb);
		height: 1rem;
		border: 0;
		border-radius: 0;
		background: var(--orb-highlight);
	}

	input[type='range']:is(:hover, :focus-visible)::-webkit-slider-thumb {
		background: white;
	}

	input[type='range']:is(:hover, :focus-visible)::-moz-range-thumb {
		background: white;
	}

	/* Side by side, so that a list of them lines up in columns. */
	@container (width >= 21rem) {
		.slider {
			grid-template-columns: 9.5rem 1fr auto;
		}

		input[type='range'] {
			grid-column: auto;
		}
	}
</style>
