<script lang="ts">
	import { onMount } from 'svelte';
	import { openIssues } from './openIssues.svelte';

	interface Props {
		onclick: () => void;
	}

	let { onclick }: Props = $props();

	const CHECK_MS = 60_000;

	const label = $derived(
		`${openIssues.count} open ${openIssues.count === 1 ? 'issue' : 'issues'}` +
			(openIssues.fresh ? `, ${openIssues.fresh} new` : '')
	);

	function check() {
		if (!document.hidden) void openIssues.check();
	}

	onMount(() => {
		check();
		const timer = setInterval(check, CHECK_MS);
		return () => clearInterval(timer);
	});
</script>

<svelte:document onvisibilitychange={check} />

{#if openIssues.count !== null}
	<button
		class={[
			'game-btn-secondary game-tone-admin relative isolate inline-flex px-2.5! tabular-nums',
			openIssues.fresh && 'fresh'
		]}
		aria-label={label}
		title={label}
		{onclick}
	>
		<svg
			class="size-4"
			viewBox="0 0 16 16"
			fill="none"
			stroke="currentColor"
			stroke-width="1.4"
			stroke-linecap="round"
			aria-hidden="true"
		>
			<path
				d="M4.5 8.5a3.5 3.5 0 0 1 7 0V10a3.5 3.5 0 0 1-7 0zM8 5v8.5M5.8 5.2a2.2 2.2 0 0 1 4.4 0M6 3 4.8 1.6M10 3l1.2-1.4M4.5 7.5 2 6M4.5 9.5h-3M5 11.5l-2.5 2M11.5 7.5 14 6M11.5 9.5h3M11 11.5l2.5 2"
			/>
		</svg>
		{openIssues.count}
	</button>
{/if}

<style>
	.fresh {
		--orb-highlight: var(--orb-danger);
	}

	.fresh::before {
		position: absolute;
		inset: 0;
		z-index: -1;
		background: var(--orb-danger);
		box-shadow: 0 0 1rem 0.25rem var(--orb-danger);
		content: '';
		pointer-events: none;
		animation: fresh 2.4s ease-in-out infinite alternate;
	}

	@keyframes fresh {
		from {
			opacity: 0;
		}
		to {
			opacity: 0.85;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.fresh::before {
			opacity: 0.6;
			animation: none;
		}
	}
</style>
