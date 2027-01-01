<script lang="ts">
	import { joinDice, type Throw } from './dice';
	import RandomButton from './RandomButton.svelte';
	import { toShown, toStored, type NumberControl } from '$lib/data/orbitalVelocity/tuning';

	interface Props {
		id: string;
		control: NumberControl;
		value: number;
		onchange: (value: number) => void;
		onrelease: () => void;
		/** Shown in small letters after the label. */
		note?: string;
		/** Where it starts out, which randomizing its group stays near. */
		start?: number;
		/** Picks its random values, when the whole range is too much. */
		random?: () => number;
		/** Shows a range with this amount in place of the exact number field. */
		display?: string;
		disabled?: boolean;
	}

	let {
		id,
		control,
		value,
		onchange,
		onrelease,
		note,
		start,
		random,
		display,
		disabled = false
	}: Props = $props();

	const roll = (thrown: Throw) => onchange(random?.() ?? thrown.number(control, value, start));
	const dice = joinDice(roll);

	let shown = $derived(toShown(control, value));
	/** A unit at the end of the label goes next to the number instead. */
	let [, label, unit] = $derived(/^(.*?)(?: \(([^)]+)\))?$/.exec(control.label)!);
	let filled = $derived(
		Math.min(1, Math.max(0, (shown - control.min) / (control.max - control.min || 1)))
	);

	const nudge = $derived.by(() => {
		const steps = (control.max - control.min) / control.step / 100;
		if (!(steps > 1)) return control.step;
		const ten = 10 ** Math.floor(Math.log10(steps));
		return control.step * ten * [1, 2, 5, 10].find((one) => one * ten >= steps * 0.999)!;
	});

	function nudgeBy(way: number) {
		const next = Math.min(control.max, Math.max(control.min, shown + way * nudge));
		onchange(toStored(control, Number(next.toPrecision(10))));
		onrelease();
	}
</script>

{#snippet randomButton()}
	{#if dice && !disabled}<RandomButton {label} onclick={() => dice.one(roll)} />{/if}
{/snippet}

{#snippet nudgeButton(way: number)}
	<button
		class="nudge"
		type="button"
		tabindex="-1"
		aria-label="{label}, {way < 0 ? 'down' : 'up'} a little"
		disabled={disabled || (way < 0 ? shown <= control.min : shown >= control.max)}
		onclick={() => nudgeBy(way)}
	>
		<svg viewBox="0 0 8 12" aria-hidden="true"><path d={way < 0 ? 'M7 1v10L1 6z' : 'M1 1v10l6-5z'} /></svg>
	</button>
{/snippet}

{#if control.names && display === undefined}
	<div class="game-row">
		<label class="mr-auto text-orb-highlight" for={id}>{control.label}</label>
		<select
			{id}
			class="game-field w-40"
			{value}
			{disabled}
			onchange={(e) => {
				onchange(Number(e.currentTarget.value));
				onrelease();
			}}
		>
			{#each control.names as name, value (name)}
				<option {value}>{name}</option>
			{/each}
		</select>
		{@render randomButton()}
	</div>
{:else}
	<div class="flex items-center gap-2">
		<div class="tune">
			<div class="slider">
				<label for={id}>
					{label}{#if note}<span class="note">{note}</span>{/if}
				</label>
				<div class="track">
					{@render nudgeButton(-1)}
					<input
						{id}
						type="range"
						style:--filled={filled}
						min={control.min}
						max={control.max}
						step={control.step}
						value={shown}
						{disabled}
						aria-valuetext={display}
						oninput={(e) => onchange(toStored(control, e.currentTarget.valueAsNumber))}
						onpointerup={onrelease}
					/>
					{@render nudgeButton(1)}
				</div>
				{#if display !== undefined}
					<output for={id} class="amount text-sm text-white">{display}</output>
				{:else}
					<span class="amount">
						<input
							type="number"
							aria-label="{control.label}, exact"
							min={control.min}
							max={control.max}
							step={control.step}
							value={shown}
							{disabled}
							onfocus={(e) => e.currentTarget.select()}
							onchange={(e) => {
								const { valueAsNumber } = e.currentTarget;
								if (Number.isFinite(valueAsNumber)) onchange(toStored(control, valueAsNumber));
								e.currentTarget.value = String(shown);
							}}
						/>
						<span class="unit">{unit ?? ''}</span>
					</span>
				{/if}
			</div>
		</div>
		{@render randomButton()}
	</div>
{/if}

<style>
	.tune {
		min-width: 0;
		flex: 1;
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
		color: var(--orb-highlight);
		line-height: 1.25;
	}

	.slider:is(:hover, :focus-within) label {
		color: white;
	}

	.slider:has(input:disabled) {
		opacity: 0.54;
	}

	.note {
		display: block;
		color: var(--orb-subtle);
		font-size: 0.8125rem;
	}

	.amount {
		grid-area: 1 / -2 / auto / -1;
		display: flex;
		align-items: baseline;
		gap: 0.25rem;
	}

	.unit {
		width: 2.25rem;
		color: var(--orb-subtle);
		font-size: 0.8125rem;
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
		font-size: 1rem;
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
		background: var(--game-well);
		outline: none;
	}

	.track {
		display: flex;
		grid-column: 1 / -1;
		min-width: 0;
		align-items: center;
		gap: 0.125rem;
	}

	.nudge {
		display: grid;
		width: 1.25rem;
		height: 1.5rem;
		flex: none;
		place-items: center;
		border: 0;
		background: none;
		padding: 0;
		color: var(--orb-highlight);
		cursor: pointer;
	}

	.nudge:hover:not(:disabled) {
		color: white;
	}

	.nudge:disabled {
		opacity: 0.35;
		cursor: default;
	}

	.nudge svg {
		width: 0.5rem;
		fill: currentColor;
	}

	input[type='range'] {
		--thumb: 0.5rem;
		min-width: 0;
		flex: 1;
		height: 1.25rem;
		margin: 0;
		appearance: none;
		background:
			linear-gradient(var(--game-on), var(--game-on)) no-repeat left center /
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
		background: var(--game-on);
	}

	input[type='range']::-moz-range-thumb {
		width: var(--thumb);
		height: 1rem;
		border: 0;
		border-radius: 0;
		background: var(--game-on);
	}

	input[type='range']:is(:hover, :focus-visible)::-webkit-slider-thumb {
		background: white;
	}

	input[type='range']:is(:hover, :focus-visible)::-moz-range-thumb {
		background: white;
	}

	/* Side by side, so that a list of them lines up in columns. */
	@container (width >= 25rem) {
		.slider {
			grid-template-columns: 9.5rem 1fr auto;
		}

		.track {
			grid-column: auto;
		}
	}
</style>
