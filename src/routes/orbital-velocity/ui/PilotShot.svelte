<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import type { PilotHelmet } from '$lib/types/orbitalVelocity';
	import HelmetView from './HelmetView.svelte';

	interface Props {
		helmet: PilotHelmet;
		/** Who it is, for screen readers. Left out where their name is beside it. */
		label?: string;
		class?: ClassValue;
	}

	let { helmet, label, class: extra }: Props = $props();

	const STARS = [
		[21, 9, 0.5],
		[30, 24, 0.35],
		[15, 31, 0.45],
		[38, 6, 0.4],
		[63, 12, 0.55],
		[72, 27, 0.35],
		[81, 8, 0.4],
		[86, 33, 0.5],
		[54, 4, 0.3],
		[25, 38, 0.3]
	];
	/** The lamps on the panels beside the seat, by place and how bright they are. */
	const LAMPS = [
		[5, 62, 1],
		[10, 62, 0.35],
		[5, 68, 0.35],
		[10, 68, 0.8],
		[5, 74, 0.6],
		[88, 62, 0.35],
		[93, 62, 0.9],
		[88, 68, 0.7],
		[93, 68, 0.35],
		[93, 74, 1]
	];
</script>

<!-- What the camera over the instruments sees: whoever is flying, in their seat, with space behind them. -->
<div class={['game-well relative overflow-hidden', extra]} style:--lamp={helmet.colors.visor}>
	<svg class="cabin absolute inset-0 size-full" viewBox="0 0 100 100" aria-hidden="true">
		<rect class="wall" width="100" height="100" />
		<path class="glass" d="M6 0H94L88 48H12Z" />
		{#each STARS as [cx, cy, r] (`${cx}-${cy}`)}
			<circle class="star" {cx} {cy} {r} />
		{/each}
		<path class="strut" d="M6 0L12 48H88L94 0M33 0L36 48M67 0L64 48" />
		<path class="panel" d="M0 56H15V100H0ZM85 56H100V100H85Z" />
		{#each LAMPS as [x, y, bright] (`${x}-${y}`)}
			<rect class="lamp" {x} {y} width="3" height="3" opacity={bright} />
		{/each}
		<path class="seat" d="M27 100V34Q27 24 37 24H63Q73 24 73 34V100Z" />
	</svg>
	<HelmetView {helmet} {label} live bare class="relative w-full" />
	<div class="scan pointer-events-none absolute inset-0" aria-hidden="true"></div>
</div>

<style>
	.wall {
		fill: color-mix(in srgb, var(--orb-highlight) 13%, var(--orb-bg-deep));
	}

	.glass {
		fill: var(--orb-bg-deep);
	}

	.star {
		fill: white;
	}

	.strut {
		fill: none;
		stroke: color-mix(in srgb, var(--orb-highlight) 26%, var(--orb-bg-deep));
		stroke-width: 2.4;
	}

	.panel {
		fill: color-mix(in srgb, var(--orb-highlight) 7%, var(--orb-bg-deep));
	}

	.lamp {
		fill: var(--lamp);
	}

	.seat {
		fill: color-mix(in srgb, var(--orb-highlight) 6%, var(--orb-bg-deep));
		stroke: color-mix(in srgb, var(--orb-highlight) 20%, var(--orb-bg-deep));
	}

	.scan {
		background: repeating-linear-gradient(
			color-mix(in srgb, var(--orb-bg-deep) 28%, transparent) 0 1px,
			transparent 1px 3px
		);
	}
</style>
