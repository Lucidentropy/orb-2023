<script lang="ts">
	import {
		STATION_NUMBERS,
		stationColors,
		stationCounts
	} from '$lib/data/orbitalVelocity/stationTuning';
	import type { StationClassId, StationLook } from '$lib/types/orbitalVelocity';
	import TuneColor from './ui/TuneColor.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	interface Props {
		stationClass: StationClassId;
		look: StationLook;
		onchange: (look: StationLook) => void;
		/** Called when a control is let go. */
		onrelease: () => void;
	}

	let { stationClass, look, onchange, onrelease }: Props = $props();

	const set = (changes: Partial<StationLook>) => onchange({ ...look, ...changes });
</script>

{#snippet number(key: keyof typeof STATION_NUMBERS)}
	<TuneSlider
		id="station-{key}"
		control={STATION_NUMBERS[key]}
		value={look[key]}
		onchange={(value) => set({ [key]: value })}
		{onrelease}
	/>
{/snippet}

<label class="game-check text-white">
	<input
		type="checkbox"
		class="game-check-box"
		checked={look.powered}
		onchange={(e) => set({ powered: e.currentTarget.checked })}
	/>
	Lights on
</label>
{#if look.powered}
	{@render number('litWindows')}
{/if}
{@render number('finish')}
{@render number('texture')}
{@render number('wear')}
{@render number('damage')}
{#if look.wear || look.damage}
	{@render number('seed')}
{/if}

{#each Object.entries(stationCounts(stationClass)) as [key, control] (key)}
	<TuneSlider
		id="station-count-{key}"
		{control}
		value={look.counts[key]}
		onchange={(value) => set({ counts: { ...look.counts, [key]: Math.round(value) } })}
		{onrelease}
	/>
{/each}

{#each stationColors(stationClass) as [key, label] (key)}
	<TuneColor
		id="station-color-{key}"
		{label}
		value={look.colors[key]}
		onchange={(color) => set({ colors: { ...look.colors, [key]: color } })}
		{onrelease}
	/>
{/each}
