<script lang="ts" generics="Loaded">
	import type { Snippet } from 'svelte';
	import GameWindow from './GameWindow.svelte';

	interface Props {
		/** Downloads the screen. Only the first time takes a while. */
		load: () => Promise<{ default: Loaded }>;
		onclose?: () => void;
		children: Snippet<[Loaded]>;
	}

	let { load, onclose, children }: Props = $props();
</script>

{#await load()}
	<div class="absolute inset-x-4 top-1/2 flex justify-center">
		<p class="game-text m-0 bg-black px-4 py-2 text-white" role="status">Loading…</p>
	</div>
{:then { default: Screen }}
	{@render children(Screen)}
{:catch}
	<GameWindow title="This didn't load" size="small" {onclose}>
		<p class="m-0" role="alert">
			Your connection dropped, or the site was updated since you opened the game. Reload the page to
			fix it.
		</p>
		{#snippet actions()}
			<button class="game-btn-primary" onclick={() => location.reload()}>Reload</button>
		{/snippet}
	</GameWindow>
{/await}
