<script module lang="ts">
	import type { MountKind } from '$lib/types/orbitalVelocity';

	/** The outline of each kind of hardpoint on a 32 by 32 grid, where its number goes and its color. */
	const SHAPES: Record<MountKind, { path: string; y: number; tone: string }> = {
		gun: { path: 'M16 1.5L30 14V30L16 25.5L2 30V14Z', y: 17.5, tone: 'var(--game-hull)' },
		turret: {
			path: 'M16 2A14 14 0 1 1 16 30A14 14 0 1 1 16 2Z',
			y: 16.5,
			tone: 'var(--game-shield)'
		},
		heavy: { path: 'M3 3H29V29H3Z', y: 16.5, tone: 'var(--game-fuel)' },
		secondary: { path: 'M16 1L31 16L16 31L1 16Z', y: 16.5, tone: 'var(--orb-highlight)' }
	};
</script>

<script lang="ts">
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		mount: MountKind;
		/** What it says inside. */
		number?: number;
		/** Nothing is on it, so it's only an outline. */
		empty?: boolean;
		picked?: boolean;
		class?: ClassValue;
	}

	let { mount, number, empty = false, picked = false, class: extra = 'size-7' }: Props = $props();

	let { path, y, tone } = $derived(SHAPES[mount]);
</script>

<svg
	viewBox="0 0 32 32"
	aria-hidden="true"
	class={['shrink-0 overflow-visible', extra]}
	style:--tone={picked ? 'white' : tone}
>
	<path d={path} class="edge" />
	<path d={path} class={['shape', empty && !picked && 'empty']} />
	{#if mount === 'turret'}
		<circle cx="16" cy="16" r="11" class={['ring', empty && !picked && 'empty']} />
	{/if}
	{#if number}
		<text x="16" {y} class={[empty && !picked && 'empty']}>{number}</text>
	{/if}
</svg>

<style>
	.edge {
		fill: none;
		stroke: rgb(0 0 0 / 0.85);
		stroke-width: 5;
		stroke-linejoin: round;
	}

	.shape {
		fill: var(--tone);
		stroke: var(--tone);
		stroke-width: 1.5;
	}

	.shape.empty {
		fill: rgb(0 0 0 / 0.75);
		stroke-width: 2;
		stroke-dasharray: 4 3;
	}

	.ring {
		fill: none;
		stroke: var(--game-solid-ink);
		stroke-width: 1.5;
	}

	.ring.empty {
		stroke: var(--tone);
		stroke-width: 1;
	}

	text {
		fill: var(--game-solid-ink);
		font-family: var(--font-display);
		font-size: 16px;
		text-anchor: middle;
		dominant-baseline: central;
	}

	text.empty {
		fill: white;
	}
</style>
