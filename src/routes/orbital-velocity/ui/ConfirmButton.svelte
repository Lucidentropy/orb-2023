<script lang="ts">
	interface Props {
		label: string;
		/** What happens, asked before it does. */
		question: string;
		/** The button that goes ahead. The label if left out. */
		yes?: string;
		disabled?: boolean;
		onconfirm: () => void;
	}

	let { label, question, yes = label, disabled = false, onconfirm }: Props = $props();

	let asking = $state(false);
</script>

{#if asking}
	<span class="flex flex-wrap items-center gap-2" role="group" aria-label={question}>
		<span class="text-(--orb-warning)">{question}</span>
		<button
			type="button"
			class="game-btn-danger game-btn-small"
			{disabled}
			onclick={() => {
				asking = false;
				onconfirm();
			}}
			{@attach (node) => node.focus({ preventScroll: true })}>{yes}</button
		>
		<button type="button" class="game-btn-secondary game-btn-small" onclick={() => (asking = false)}
			>No</button
		>
	</span>
{:else}
	<button
		type="button"
		class="game-btn-secondary game-btn-small"
		{disabled}
		onclick={() => (asking = true)}>{label}</button
	>
{/if}
