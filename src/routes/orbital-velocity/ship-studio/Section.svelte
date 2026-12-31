<script lang="ts" module>
	import { SvelteSet } from 'svelte/reactivity';

	const shut = new SvelteSet<string>();
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		children: Snippet;
	}

	let { title, children }: Props = $props();
</script>

<details
	open={!shut.has(title)}
	ontoggle={(event) => {
		if (event.currentTarget.open) shut.delete(title);
		else shut.add(title);
	}}
>
	<summary>
		<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1l6 5-6 5z" /></svg>
		{title}
	</summary>
	<div class="inside">{@render children()}</div>
</details>

<style>
	details {
		border-radius: 4px;
		background: #0c2034;
	}

	summary {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		border-radius: 4px;
		padding: 0.3rem 0.5rem;
		color: #e8f5ff;
		list-style: none;
		cursor: default;
		user-select: none;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary:is(:hover, :focus-visible) {
		outline: none;
		background: #12304b;
	}

	summary svg {
		width: 0.625rem;
		fill: #a5bfd4;
	}

	details[open] summary svg {
		transform: rotate(90deg);
	}

	.inside {
		display: grid;
		gap: 1px;
		padding: 0.25rem 0.5rem 0.5rem;
	}
</style>
