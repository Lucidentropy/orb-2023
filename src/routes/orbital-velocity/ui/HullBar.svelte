<script lang="ts">
	import { untrack } from 'svelte';

	interface Props {
		value: number;
		most: number;
		/** Changes right away, without the part that's lost or gained standing out. */
		calm?: boolean;
		/** Empties toward the left. */
		mirrored?: boolean;
	}

	let { value, most, calm = false, mirrored = false }: Props = $props();

	const share = (hull: number) => Math.min(1, Math.max(0, hull / most)) * 100;

	/** The part that was just lost or gained, from the left edge of the bar. */
	let change = $state.raw<{ key: number; from: number; to: number; lost: boolean } | null>(null);
	let before = untrack(() => value);

	$effect.pre(() => {
		const [was, now] = [before, value];
		before = now;
		if (was === now) return;
		change = {
			key: (untrack(() => change)?.key ?? 0) + 1,
			from: share(Math.min(was, now)),
			to: share(Math.max(was, now)),
			lost: now < was
		};
	});
</script>

<div class={['bar', mirrored && 'mirrored']} aria-hidden="true">
	<i class="fill" style:width="{share(value)}%"></i>
	{#if change && !calm}
		{#key change.key}
			<i
				class={change.lost ? 'lost' : 'gained'}
				style:left="{change.from}%"
				style:width="{change.to - change.from}%"
			></i>
		{/key}
	{/if}
</div>

<style>
	.bar {
		position: relative;
		height: 0.875rem;
		margin: 0 0.25rem;
		background: color-mix(in srgb, var(--tone, var(--game-hull)) 22%, var(--orb-bg-deep));
		box-shadow: 0 0 0.625rem color-mix(in srgb, var(--tone, var(--game-hull)) 35%, transparent);
		transform: skewX(15deg);
	}

	.mirrored {
		transform: skewX(-15deg) scaleX(-1);
	}

	.bar::after {
		position: absolute;
		background: repeating-linear-gradient(
			90deg,
			transparent 0 calc(100% / 12 - 2px),
			var(--orb-bg-deep) calc(100% / 12 - 2px) calc(100% / 12)
		);
		content: '';
		inset: 0;
	}

	.bar i {
		position: absolute;
		top: 0;
		bottom: 0;
	}

	.fill {
		left: 0;
		background: linear-gradient(
			color-mix(in srgb, var(--tone, var(--game-hull)) 85%, white),
			color-mix(in srgb, var(--tone, var(--game-hull)) 75%, black)
		);
	}

	.lost {
		z-index: 1;
		background: white;
		box-shadow: 0 0 0.75rem 0.125rem var(--orb-danger);
		animation: fall 1.1s 0.45s ease-in both;
	}

	.gained {
		z-index: 1;
		background: var(--game-fuel);
		box-shadow: 0 0 0.75rem 0.125rem var(--game-fuel);
		animation: settle 1s both;
	}

	@keyframes fall {
		0%,
		45% {
			opacity: 1;
			transform: none;
		}

		100% {
			opacity: 0;
			transform: translateY(1.75rem) rotate(4deg);
		}
	}

	@keyframes settle {
		0%,
		50% {
			opacity: 1;
		}

		100% {
			opacity: 0;
		}
	}
</style>
