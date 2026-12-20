<script lang="ts">
	import { toShown, toStored, type NumberControl } from '$lib/data/orbitalVelocity/tuning';

	interface Props {
		id: string;
		control: NumberControl;
		value: number;
		onchange: (value: number) => void;
		onrelease: () => void;
	}

	let { id, control, value, onchange, onrelease }: Props = $props();

	let shown = $derived(toShown(control, value));
</script>

{#if control.names}
	<label class="flex items-center justify-between gap-2 text-orb-highlight">
		{control.label}
		<select
			class="field-input w-40 px-2 py-1"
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
	<div>
		<div class="flex items-center justify-between gap-2">
			<label class="text-orb-muted" for={id}>{control.label}</label>
			<input
				type="number"
				class="field-input w-20 px-2 py-0.5 text-right"
				aria-label="{control.label}, exact"
				min={control.min}
				max={control.max}
				step={control.step}
				value={shown}
				onchange={(e) => {
					const { valueAsNumber } = e.currentTarget;
					if (Number.isFinite(valueAsNumber)) onchange(toStored(control, valueAsNumber));
					e.currentTarget.value = String(shown);
				}}
			/>
		</div>
		<input
			{id}
			type="range"
			class="w-full accent-orb-highlight"
			min={control.min}
			max={control.max}
			step={control.step}
			value={shown}
			oninput={(e) => onchange(toStored(control, e.currentTarget.valueAsNumber))}
			onpointerup={onrelease}
		/>
	</div>
{/if}
