<script lang="ts">
	interface Props {
		/** How many blocks are lit. */
		lit: number;
		/** How many there are. */
		of?: number;
		/** How many were lit on what it's compared to. Blocks gained are white, and blocks lost are hollow. */
		was?: number;
		/** The color of the lit blocks, for an instrument's own. */
		tone?: string;
	}

	let { lit, of = 20, was = lit, tone }: Props = $props();

	const state = (at: number) =>
		at < Math.min(lit, was) ? 'on' : at < lit ? 'gain' : at < was ? 'loss' : undefined;
</script>

<div class="game-blocks" style:--blocks-tone={tone} aria-hidden="true">
	{#each { length: of }, at (at)}
		<i class={state(at)}></i>
	{/each}
</div>
