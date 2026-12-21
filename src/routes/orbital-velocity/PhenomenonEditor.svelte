<script lang="ts">
	import { PHENOMENA, startingPhenomenon } from '$lib/data/orbitalVelocity/phenomena';
	import type { PhenomenonColors, PhenomenonId, PhenomenonLook } from '$lib/types/orbitalVelocity';
	import TuneColor from './ui/TuneColor.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	interface Props {
		look: PhenomenonLook;
		onchange: (look: PhenomenonLook) => void;
		/** Called when a control is let go. */
		onrelease: () => void;
	}

	let { look, onchange, onrelease }: Props = $props();

	let kind = $derived(PHENOMENA[look.phenomenon]);
	let labels = $derived(Object.entries(kind.colors) as [keyof PhenomenonColors, string][]);
</script>

<p class="m-0 text-white">{kind.name}</p>
<button
	class="game-btn-secondary self-start"
	onclick={() => {
		onchange(startingPhenomenon(look.phenomenon as PhenomenonId));
		onrelease();
	}}>Back to how they start out</button
>
{#each labels as [key, label] (key)}
	<TuneColor
		id="phenomenon-{key}"
		{label}
		value={look.colors[key] ?? look.colors.primary}
		onchange={(color) => onchange({ ...look, colors: { ...look.colors, [key]: color } })}
		{onrelease}
	/>
{/each}
{#each Object.entries(kind.controls) as [key, control] (key)}
	<TuneSlider
		id="phenomenon-{key}"
		{control}
		value={look.settings[key]}
		onchange={(value) => onchange({ ...look, settings: { ...look.settings, [key]: value } })}
		{onrelease}
	/>
{/each}
