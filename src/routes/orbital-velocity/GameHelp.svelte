<script lang="ts">
	import GameWindow from './GameWindow.svelte';

	interface Props {
		onclose: () => void;
	}

	let { onclose }: Props = $props();

	const CONTROLS = [
		['Arrows or WASD', 'Fly. Down or S turns you against your momentum, ready to slow down.'],
		['Tab or click', 'Target a planet or station.'],
		['L', "Target the closest place to land. Once you're there and flying slowly, land on it."],
		['M', 'Open the map and pick a system to jump to.'],
		['J', "Jump there, once you're well away from the middle of the system."],
		['O', 'Open or close the options.'],
		['H', 'Open or close this help.'],
		['Esc', 'Open the menu, or close whatever is in front.'],
		['Double-click', 'On empty space, go full screen.']
	];
</script>

<GameWindow title="How to fly">
	<p class="m-0 text-orb-muted">
		Fly around and jump between systems. Other players in the same system show up as ships with
		their names.
	</p>
	<dl class="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
		{#each CONTROLS as [keys, action] (keys)}
			<dt class="game-text text-base text-white">{keys}</dt>
			<dd class="m-0 text-orb-muted">{action}</dd>
		{/each}
	</dl>
	<p class="m-0 text-orb-muted sm:hidden">On a phone, use the buttons at the bottom.</p>
	{#snippet actions()}
		<button class="btn-secondary" onclick={onclose}>Close</button>
	{/snippet}
</GameWindow>
