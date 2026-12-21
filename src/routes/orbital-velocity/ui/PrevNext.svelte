<script lang="ts">
	interface Props {
		/** Where the shown one is in the list. */
		index: number;
		count: number;
		/** What's being stepped through, such as "ship". */
		noun: string;
		onpick: (index: number) => void;
	}

	let { index, count, noun, onpick }: Props = $props();

	const step = (by: number) => onpick((index + by + count) % count);
</script>

<div class="flex items-center gap-2">
	<button
		class="game-btn-secondary game-btn-small game-btn-icon"
		aria-label="Previous {noun}"
		onclick={() => step(-1)}>◀</button
	>
	<span class="min-w-16 text-center text-orb-muted tabular-nums">{index + 1} of {count}</span>
	<button
		class="game-btn-secondary game-btn-small game-btn-icon"
		aria-label="Next {noun}"
		onclick={() => step(1)}>▶</button
	>
</div>
