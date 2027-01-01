<script lang="ts">
	import { onMount } from 'svelte';
	import { newUsers } from './newUsers.svelte';

	interface Props {
		onclick: () => void;
	}

	let { onclick }: Props = $props();

	const CHECK_MS = 60_000;

	const label = $derived(`${newUsers.count} new ${newUsers.count === 1 ? 'user' : 'users'}`);

	function check() {
		if (!document.hidden) void newUsers.check();
	}

	onMount(() => {
		check();
		const timer = setInterval(check, CHECK_MS);
		return () => clearInterval(timer);
	});
</script>

<svelte:document onvisibilitychange={check} />

{#if newUsers.count}
	<button
		class="game-btn-secondary game-tone-admin inline-flex px-2.5! tabular-nums"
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
				d="M8.5 5a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1 5 0zM1.5 13.5c0-2.5 1.8-4 4.5-4s4.5 1.5 4.5 4M12.5 5.5v4M10.5 7.5h4"
			/>
		</svg>
		{newUsers.count}
	</button>
{/if}
