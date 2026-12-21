<script lang="ts">
	interface Props {
		value: number;
		most: number;
		/** Draws a white mark at this value, to compare against. */
		was?: number;
	}

	let { value, most, was }: Props = $props();

	const share = (amount: number) =>
		`${most ? Math.min(100, Math.max(0, amount / most) * 100) : 0}%`;
</script>

<div class="game-progress" aria-hidden="true">
	<div class="game-progress-bar" style:width={share(value)}></div>
	{#if was !== undefined && was !== value}
		<div class="game-progress-mark" style:left={share(was)}></div>
	{/if}
</div>
