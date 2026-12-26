<script lang="ts">
	import type { ArenaBout } from '$lib/types/orbitalVelocity';

	interface Props {
		bout: ArenaBout;
		/** Seconds until the next wave turns up, or 0 while one is out. */
		next: number;
		onleave: () => void;
	}

	let { bout, next, onleave }: Props = $props();
</script>

<div class="pointer-events-none absolute inset-x-0 top-38 flex justify-center px-4">
	<div class="game-frame flex-row! items-center gap-4 px-3 py-1" role="status">
		<span class="text-lg text-white tabular-nums">
			{next ? `Wave ${bout.wave + 1} starts in ${next}` : `Wave ${bout.wave + 1}`}
		</span>
		<span class="text-orb-muted tabular-nums">{bout.score.toLocaleString('en-GB')} points</span>
		<button class="game-btn-secondary game-btn-small pointer-events-auto" onclick={onleave}>
			Leave
		</button>
	</div>
</div>
