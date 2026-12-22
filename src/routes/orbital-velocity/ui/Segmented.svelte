<script lang="ts" generics="Id extends string | number">
	interface Props {
		/** What the choice is about, for screen readers. */
		label: string;
		options: readonly { id: Id; label: string; title?: string }[];
		/** The one that's on, or null when none of them matches. */
		value: Id | null;
		onpick: (id: Id) => void;
	}

	let { label, options, value, onpick }: Props = $props();
</script>

<div class="game-segmented" role="group" aria-label={label}>
	{#each options as option (option.id)}
		<button
			type="button"
			class="game-btn-filter"
			title={option.title}
			aria-pressed={option.id === value}
			onclick={() => onpick(option.id)}>{option.label}</button
		>
	{/each}
</div>
