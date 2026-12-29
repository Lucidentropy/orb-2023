<script lang="ts">
	interface Props {
		label: string;
		onclick: () => void;
	}

	let { label, onclick }: Props = $props();
</script>

<button
	type="button"
	class="game-btn-secondary game-btn-icon game-btn-small"
	aria-label="Randomize {label}"
	title="Randomize {label}"
	{onclick}
>
	<svg
		class="size-4"
		viewBox="0 0 16 16"
		fill="none"
		stroke="currentColor"
		stroke-width="1.5"
		aria-hidden="true"
	>
		<path
			d="M1.5 4.5H4l6 7h4M1.5 11.5H4l1.7-2M8.3 6.5l1.7-2h4M12 2.25l2.25 2.25L12 6.75M12 9.25l2.25 2.25L12 13.75"
		/>
	</svg>
</button>
