<script lang="ts">
	import { isCalm } from '../graphics';

	interface Props {
		label: string;
		/** From 0 to 1, or null when there's no telling. */
		progress: number | null;
	}

	let { label, progress }: Props = $props();

	const percent = $derived(progress === null ? undefined : Math.round(progress * 100));
</script>

<div class={['w-full', isCalm() && 'calm', progress === 1 && 'done']}>
	<div
		class="bar"
		role="progressbar"
		aria-label={label}
		aria-valuenow={percent}
		style:--left="{((progress ?? 1) - 1) * 100}%"
	>
		<div class="track">
			<div class={['fill moves', progress === null && 'unknown']}></div>
			<div class="moves absolute inset-0 overflow-hidden"><div class="sweep"></div></div>
		</div>
		{#if progress !== null}
			<div class="moves absolute inset-0"><div class="tip"></div></div>
		{/if}
	</div>
	<div class="game-text mt-3 flex justify-between gap-4 text-orb-muted">
		<span>{label}</span>
		{#if percent !== undefined}
			<span class="text-white tabular-nums" aria-hidden="true">{percent}%</span>
		{/if}
	</div>
</div>

<style>
	/* Only transform and opacity move, so the bar stays smooth while the page is busy loading. */
	.bar {
		position: relative;
		height: 3px;
	}

	.track {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: var(--orb-border-faint);
	}

	.moves {
		transform: translateX(var(--left));
		transition: transform 1.4s cubic-bezier(0.2, 0.6, 0.2, 1);
		will-change: transform;
	}

	.done .moves {
		transition-duration: 0.4s;
	}

	.fill {
		height: 100%;
		background: linear-gradient(
			90deg,
			color-mix(in srgb, var(--orb-highlight) 25%, transparent),
			var(--orb-highlight)
		);
	}

	.fill.unknown {
		opacity: 0.3;
	}

	.sweep {
		width: 40%;
		height: 100%;
		background: linear-gradient(90deg, transparent, white, transparent);
		animation: sweep 1.8s ease-in-out infinite;
	}

	.tip {
		position: absolute;
		top: 50%;
		right: -1px;
		width: 3px;
		height: 11px;
		margin-top: -5.5px;
		background: white;
		box-shadow:
			0 0 6px var(--orb-highlight),
			0 0 18px 2px var(--orb-highlight);
		animation: pulse 1.8s ease-in-out infinite;
	}

	@keyframes sweep {
		from {
			transform: translateX(-100%);
		}
		to {
			transform: translateX(250%);
		}
	}

	@keyframes pulse {
		50% {
			opacity: 0.55;
		}
	}

	.calm .moves {
		transition: none;
	}

	.calm .tip {
		animation: none;
	}

	.calm .sweep {
		display: none;
	}
</style>
