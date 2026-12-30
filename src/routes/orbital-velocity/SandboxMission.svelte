<script lang="ts" module>
	/** What was picked last, kept while the window is closed. */
	const wanted = $state({ what: 'delivery', chased: false });
</script>

<script lang="ts">
	import { RANDOM_MISSIONS, SET_MISSIONS } from '$lib/data/orbitalVelocity/sandboxMissions';
	import type { ShownSandbox } from '$lib/types/orbitalVelocity';
	import Toggle from './ui/Toggle.svelte';

	interface Props {
		scene: ShownSandbox | null;
		/** Changes the Sandbox, here and in every other game that's there. */
		onsend: (command: { do: string } & Record<string, unknown>) => void;
	}

	let { scene, onsend }: Props = $props();

	const startMission = () =>
		onsend({ do: 'mission', what: wanted.what, ...(wanted.chased && { hunter: true }) });
</script>

<section class="sandbox-section">
	<h3 class="game-heading" id="sandbox-tool-mission" tabindex="-1">Mission setup</h3>
	<div class="flex gap-2">
		<select class="game-field min-w-0 grow" aria-label="Mission" bind:value={wanted.what}>
			<optgroup label="Generated">
				{#each Object.entries(RANDOM_MISSIONS) as [id, label] (id)}
					<option value={id}>{label}</option>
				{/each}
			</optgroup>
			<optgroup label="Authored">
				{#each Object.entries(SET_MISSIONS) as [id, label] (id)}
					<option value={id}>{label}</option>
				{/each}
			</optgroup>
		</select>
		<button
			class="game-btn-primary"
			title="Copies the mission’s places here, a screen apart, in place of whatever is here"
			onclick={startMission}>Set up</button
		>
	</div>
	<div class="flex flex-wrap items-center justify-between gap-2">
		<Toggle
			label="Pirates come after you"
			checked={wanted.chased}
			onchange={(on) => (wanted.chased = on)}
		/>
		<div class="flex gap-2">
			<button
				class="game-btn-secondary game-btn-small"
				title="The same mission from the beginning"
				disabled={!scene?.mission}
				onclick={() => onsend({ do: 'restart' })}>Restart</button
			>
			<button
				class="game-btn-secondary game-btn-small"
				title="Lets a day go by, for deadlines"
				onclick={() => onsend({ do: 'days', count: 1 })}>+1 day</button
			>
		</div>
	</div>
	{#if scene?.mission}
		<p class="m-0 truncate text-white" title={scene.mission.offer.title}>
			{scene.mission.offer.title}
		</p>
	{/if}
</section>
