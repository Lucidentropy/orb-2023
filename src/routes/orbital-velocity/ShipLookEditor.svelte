<script lang="ts">
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { LOOK_NUMBERS, shipColors } from '$lib/data/orbitalVelocity/shipTuning';
	import type { ShipClassId, ShipLook } from '$lib/types/orbitalVelocity';
	import TuneColor from './TuneColor.svelte';
	import TuneSlider from './TuneSlider.svelte';

	interface Props {
		shipClass: ShipClassId;
		look: ShipLook;
		onchange: (changes: Partial<ShipLook>) => void;
		/** Called when a control is let go. */
		onrelease: () => void;
	}

	let { shipClass, look, onchange, onrelease }: Props = $props();
</script>

{#each shipColors(shipClass) as [key, label] (key)}
	<TuneColor
		id="ship-color-{key}"
		{label}
		value={look.colors[key]}
		onchange={(color) => onchange({ colors: { ...look.colors, [key]: color } })}
		{onrelease}
	/>
{/each}

{#each Object.entries(SHIPS[shipClass].model.details) as [key, control] (key)}
	<TuneSlider
		id="ship-detail-{key}"
		{control}
		value={look.details[key]}
		onchange={(value) =>
			onchange({
				details: { ...look.details, [key]: control.step === 1 ? Math.round(value) : value }
			})}
		{onrelease}
	/>
{/each}

<label class="check text-white">
	<input
		type="checkbox"
		class="check-input"
		checked={look.powered}
		onchange={(e) => {
			onchange({ powered: e.currentTarget.checked });
			onrelease();
		}}
	/>
	Lights on
</label>
{#each Object.entries(LOOK_NUMBERS) as [key, control] (key)}
	{#if key !== 'seed' || look.wear || look.damage}
		<TuneSlider
			id="ship-{key}"
			{control}
			value={look[key as keyof typeof LOOK_NUMBERS]}
			onchange={(value) => onchange({ [key]: value })}
			{onrelease}
		/>
	{/if}
{/each}
