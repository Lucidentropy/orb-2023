<script module lang="ts">
	/** How wide each icon is, with the gap beside it. */
	export const EFFECT_ICON = 42;
</script>

<script lang="ts">
	import type { EffectNow } from '$lib/data/orbitalVelocity/ailments';
	import HoverTip from './ui/HoverTip.svelte';

	interface Props {
		effects: EffectNow[];
	}

	let { effects }: Props = $props();

	const time = (seconds: number) =>
		seconds >= 60 ? `${Math.ceil(seconds / 60)} m` : `${Math.ceil(seconds)} s`;
</script>

<ul
	class="m-0 flex max-w-20 list-none flex-row-reverse flex-wrap gap-x-1.5 gap-y-1 p-0 sm:max-w-64"
	aria-label="What’s affecting your ship"
>
	{#each effects as { id, name, about, shape, tone, good, left, full, note } (id)}
		<li class="m-0 w-9" style:--tone={tone}>
			<HoverTip class="flex cursor-help flex-col items-center">
				<span class={['effect relative size-9', good ? 'effect-good' : 'effect-bad']}>
					<svg viewBox="0 0 24 24" class="absolute inset-1.5" aria-hidden="true">
						<path d={shape} fill="currentColor" fill-rule="evenodd" />
					</svg>
					{#if left !== null && full}
						<span class="effect-spent absolute inset-0" style:--spent="{(1 - left / full) * 360}deg"
						></span>
					{/if}
				</span>
				<span class="effect-time text-sm whitespace-nowrap text-white tabular-nums">
					<span class="sr-only">{name}: {about}</span>
					{left === null ? (note ?? '') : time(left)}
				</span>
				{#snippet tip()}
					<span class="block border border-border bg-bg-deep px-3 py-1.5 text-orb-highlight">
						<span class="block text-white">{name}</span>
						{about}
					</span>
				{/snippet}
			</HoverTip>
		</li>
	{/each}
</ul>

<style>
	.effect {
		border: 2px solid;
		background: rgb(4 8 14 / 0.82);
		color: var(--tone);
	}
	.effect-bad {
		border-color: var(--orb-warning);
	}
	.effect-good {
		border-color: var(--orb-highlight);
	}
	/* The part of its time that has gone by, swept clockwise over the icon. */
	.effect-spent {
		background: conic-gradient(rgb(0 0 0 / 0.62) var(--spent), transparent 0);
	}
	.effect-time {
		text-shadow:
			0 0 3px #000,
			0 1px 2px #000;
	}
</style>
