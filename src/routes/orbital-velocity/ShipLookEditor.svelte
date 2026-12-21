<script lang="ts">
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { LOOK_NUMBERS, shipColors } from '$lib/data/orbitalVelocity/shipTuning';
	import type { FactionId, ShipClassId, ShipLook } from '$lib/types/orbitalVelocity';
	import TuneColor from './TuneColor.svelte';
	import TuneSlider from './TuneSlider.svelte';

	interface Props {
		shipClass: ShipClassId;
		look: ShipLook;
		/** Whose markings the ship is shown with while tuning. Null is none. */
		faction: FactionId | null;
		onfaction: (id: FactionId | null) => void;
		onchange: (changes: Partial<ShipLook>) => void;
		/** Called when a control is let go. */
		onrelease: () => void;
	}

	let { shipClass, look, faction, onfaction, onchange, onrelease }: Props = $props();
</script>

<label class="flex items-center justify-between gap-2 text-orb-highlight">
	Try faction markings
	<select
		class="game-field w-40 px-2 py-1"
		value={faction ?? ''}
		onchange={(e) => {
			onfaction((e.currentTarget.value || null) as FactionId | null);
			onrelease();
		}}
	>
		<option value="">None</option>
		{#each Object.values(FACTIONS) as { id, name } (id)}
			<option value={id}>{name}</option>
		{/each}
	</select>
</label>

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

<label class="game-check text-white">
	<input
		type="checkbox"
		class="game-check-box"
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
