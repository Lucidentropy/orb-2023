<script lang="ts">
	import { clockText } from '$lib/data/orbitalVelocity/cargoTraits';
	import { portAt } from '$lib/data/orbitalVelocity/missions';
	import type { Mission } from '$lib/types/orbitalVelocity';

	/** Seconds left when the clock turns yellow. */
	const SHORT = 30;

	interface Props {
		/** The pilot's timed deliveries. The one with the least time left shows. */
		missions: Mission[];
	}

	let { missions }: Props = $props();

	let next = $derived(
		missions
			.filter(({ secondsLeft }) => secondsLeft)
			.toSorted((a, b) => a.secondsLeft! - b.secondsLeft!)[0]
	);
	let to = $derived(next && portAt(next.to)?.port.name);
</script>

{#if next}
	<div
		class="pointer-events-none absolute inset-x-0 top-16 flex justify-center px-4"
		role="timer"
		aria-label="Timed delivery"
	>
		<div class="game-frame px-3 py-1 text-center">
			<span class="text-orb-muted">{to}</span>
			<span
				class={[
					'ml-2 text-lg tabular-nums',
					next.secondsLeft! <= SHORT ? 'text-(--orb-warning)' : 'text-white'
				]}>{clockText(next.secondsLeft!)}</span
			>
		</div>
	</div>
{/if}
