<script lang="ts">
	import type { KeyAction } from '$lib/types/orbitalVelocity';
	import { keyName } from '../controls.svelte';

	interface Props {
		action: KeyAction;
		/** What to show while the action has no key. Without it there's nothing. */
		unset?: string;
	}

	let { action, unset }: Props = $props();

	const name = $derived(keyName(action));
</script>

{#if name}<kbd class="game-key">{name}</kbd>{:else if unset}{unset}{/if}
