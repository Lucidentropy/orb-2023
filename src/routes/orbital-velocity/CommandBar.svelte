<script lang="ts">
	import { keyName } from './controls.svelte';
	import { flightName, pad } from './gamepad.svelte';

	interface Props {
		open: boolean;
		/** The ship has no power, so the grid doesn't open. */
		dead?: boolean;
		ontoggle: () => void;
	}

	let { open, dead = false, ontoggle }: Props = $props();

	let toggleKey = $derived(pad.active ? flightName('rt') : keyName('fire'));
</script>

<div class="flex justify-center select-none *:pointer-events-auto">
	<button
		class="game-btn-secondary inline-flex items-center gap-3"
		disabled={dead}
		aria-expanded={open}
		onmousedown={(event) => event.preventDefault()}
		onclick={ontoggle}
	>
		<kbd class="font-[inherit] text-white">{toggleKey}</kbd>
		{open ? 'Back to the ship' : 'Command grid'}
	</button>
</div>
