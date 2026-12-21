<script lang="ts">
	import { CHANGELOG } from '$lib/data/orbitalVelocity/changelog';
	import GameWindow from './GameWindow.svelte';

	interface Props {
		onclose: () => void;
	}

	let { onclose }: Props = $props();

	const formatDate = (date: string) =>
		new Date(`${date}T00:00`).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'long',
			day: 'numeric'
		});
</script>

<GameWindow title="Change log">
	{#each CHANGELOG as { version, date, changes } (version)}
		<div class="border-l-2 border-orb-highlight py-1 pl-4">
			<div class="mb-1 flex flex-wrap items-baseline justify-between gap-x-4">
				<h3 class="game-text m-0 text-xl font-normal text-white">{version}</h3>
				<time class="text-orb-subtle" datetime={date}>{formatDate(date)}</time>
			</div>
			<ul class="m-0 flex list-none flex-col gap-1 p-0 text-orb-muted">
				{#each changes as change (change)}
					<li class="m-0 p-0">{change}</li>
				{/each}
			</ul>
		</div>
	{/each}
	{#snippet actions()}
		<button class="game-btn-secondary" onclick={onclose}>Close</button>
	{/snippet}
</GameWindow>
