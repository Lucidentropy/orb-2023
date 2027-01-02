<script lang="ts">
	import { ANIMATION_NAMES, type Animation } from './animations';
	import Section from './Section.svelte';

	interface Props {
		possible: readonly Animation[];
		chosen: readonly Animation[];
	}

	let { possible, chosen = $bindable() }: Props = $props();

	const NEEDS: Partial<Record<Animation, Animation>> = { boost: 'engines', wreck: 'gear' };

	function toggle(one: Animation) {
		if (chosen.includes(one))
			chosen = chosen.filter((other) => other !== one && NEEDS[other] !== one);
		else chosen = [...new Set([...chosen, one, NEEDS[one] ?? one])];
	}
</script>

<Section title="Animations">
	<div class="flex flex-wrap gap-1.5">
		{#each possible as one (one)}
			<button
				class="game-btn-secondary game-btn-small flex-auto"
				aria-pressed={chosen.includes(one)}
				onclick={() => toggle(one)}>{ANIMATION_NAMES[one]}</button
			>
		{/each}
	</div>
</Section>
