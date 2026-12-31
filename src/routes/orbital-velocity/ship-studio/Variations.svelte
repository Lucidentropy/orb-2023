<script lang="ts">
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type { ShipClassId } from '$lib/types/orbitalVelocity';
	import { randomShipLook } from '../randomize';
	import ControlField from './ControlField.svelte';
	import Section from './Section.svelte';

	interface Props {
		ship: ShipClassId;
		values: Record<string, number>;
		onchange: (values: Record<string, number> | null) => void;
	}

	let { ship, values, onchange }: Props = $props();

	const details = $derived(Object.entries(SHIPS[ship].model.details));
	const own = $derived(details.every(([key]) => values[key] === SHIPS[ship].look.details[key]));
</script>

<Section title="Variations">
	{#if details.length}
		<div class="mb-1 flex gap-1.5">
			<button
				class="game-btn-secondary game-btn-small flex-1"
				onclick={() => onchange(randomShipLook(SHIPS[ship]).details)}>Randomize</button
			>
			<button
				class="game-btn-secondary game-btn-small flex-1"
				disabled={own}
				onclick={() => onchange(null)}>Usual look</button
			>
		</div>
		{#each details as [key, control] (key)}
			<ControlField
				{control}
				value={values[key]}
				onchange={(value) =>
					onchange({ ...values, [key]: control.step === 1 ? Math.round(value) : value })}
			/>
		{/each}
		<p class="m-0 mt-1 text-xs text-orb-muted">Only changes the view. Nothing here is saved.</p>
	{:else}
		<p class="m-0 text-xs text-orb-muted">This ship has none.</p>
	{/if}
</Section>
