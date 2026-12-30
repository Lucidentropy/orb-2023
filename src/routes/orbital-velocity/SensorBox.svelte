<script lang="ts">
	import { REAL_SENSORS, SENSOR_IDEAS, type SensorId } from '$lib/data/orbitalVelocity/sensors';

	interface Props {
		/** Whether the radar and the map show what a sensor does, fitted or simulated. */
		on: (id: SensorId) => boolean;
		/** There's static on the radar to try them under. */
		noisy: boolean;
		/** Something is simulated. */
		changed: boolean;
		onset: (id: SensorId, on: boolean) => void;
		onnoise: (on: boolean) => void;
		onreset: () => void;
	}

	let { on, noisy, changed, onset, onnoise, onreset }: Props = $props();

	const GROUPS = [
		{ title: 'In the game', sensors: REAL_SENSORS },
		{ title: 'Ideas', sensors: SENSOR_IDEAS }
	];
	const HINT = 'Only changes what your radar and this map show. Point at one to see what it does.';

	let hint = $state(HINT);
</script>

{#snippet box(name: string, about: string, checked: boolean, onchange: (on: boolean) => void)}
	<label
		class="game-check min-h-0! text-sm"
		onpointerenter={() => (hint = about)}
		onpointerleave={() => (hint = HINT)}
	>
		<input
			type="checkbox"
			class="game-check-box"
			{checked}
			onchange={({ currentTarget }) => onchange(currentTarget.checked)}
		/>
		{name}
	</label>
{/snippet}

<section
	class="game-frame game-tone-admin m-0 gap-2 rounded-none px-3 py-2"
	aria-label="Simulate sensors"
>
	{#each GROUPS as { title, sensors } (title)}
		<div class="grid grid-cols-[5.5rem_1fr] gap-2">
			<h3 class="game-label m-0">{title}</h3>
			<div class="grid grid-cols-[repeat(auto-fill,minmax(7.75rem,1fr))] gap-x-2 gap-y-1">
				{#each sensors as { id, name, about } (id)}
					{@render box(name, about, on(id), (checked) => onset(id, checked))}
				{/each}
			</div>
		</div>
	{/each}
	<div class="flex items-center gap-4">
		{@render box('Add static', 'Static as in an ion storm, to try them under.', noisy, onnoise)}
		<p class="m-0 min-w-0 flex-1 text-sm text-orb-muted">{hint}</p>
		<button class="game-btn-secondary game-btn-small" disabled={!changed} onclick={onreset}
			>Back to what’s fitted</button
		>
	</div>
</section>
