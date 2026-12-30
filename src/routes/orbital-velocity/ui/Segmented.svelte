<script lang="ts" generics="Id extends string | number">
	interface Props {
		/** What the choice is about, for screen readers. */
		label: string;
		/** One with a `color` has it in its line, and in its fill while it's on. */
		options: readonly { id: Id; label: string; title?: string; color?: string }[];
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
			class={['game-btn-filter', option.color && 'colored']}
			style:--game-on={option.color}
			title={option.title}
			aria-pressed={option.id === value}
			onclick={() => onpick(option.id)}>{option.label}</button
		>
	{/each}
</div>

<style>
	.colored:not([aria-pressed='true']) {
		box-shadow: inset 0 -2px color-mix(in srgb, var(--game-on) 45%, transparent);
	}
</style>
