<script lang="ts">
	import { PHENOMENA, startingPhenomenon } from '$lib/data/orbitalVelocity/phenomena';
	import type { PhenomenonColors, PhenomenonId, PhenomenonLook } from '$lib/types/orbitalVelocity';
	import TuneColor from './ui/TuneColor.svelte';
	import TuneGroup from './ui/TuneGroup.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	interface Props {
		look: PhenomenonLook;
		onchange: (look: PhenomenonLook) => void;
		/** Called when a control is let go. */
		onrelease: () => void;
		fixedKind?: boolean;
	}

	let { look, onchange, onrelease, fixedKind = false }: Props = $props();

	let kind = $derived(PHENOMENA[look.phenomenon]);
	let labels = $derived(Object.entries(kind.colors) as [keyof PhenomenonColors, string][]);
</script>

{#if !fixedKind}
	<p class="m-0 text-white">{kind.name}</p>
	<button
		class="game-btn-secondary self-start"
		onclick={() => {
			onchange(startingPhenomenon(look.phenomenon as PhenomenonId));
			onrelease();
		}}
	>
		Back to how they start out
	</button>
{/if}
<TuneGroup title="Look">
	{#each labels as [key, label] (key)}
		<TuneColor
			id="phenomenon-{key}"
			{label}
			value={look.colors[key] ?? look.colors.primary}
			start={kind.start.colors[key]}
			onchange={(color) => onchange({ ...look, colors: { ...look.colors, [key]: color } })}
			{onrelease}
		/>
	{/each}
	{#each Object.entries(kind.controls) as [key, control] (key)}
		<TuneSlider
			id="phenomenon-{key}"
			{control}
			value={look.settings[key]}
			start={kind.start.settings[key]}
			onchange={(value) => onchange({ ...look, settings: { ...look.settings, [key]: value } })}
			{onrelease}
		/>
	{/each}
</TuneGroup>
