<script lang="ts" generics="Loaded">
	import { onDestroy, untrack, type Snippet } from 'svelte';
	import { loadingScreen, type Cover } from '../loadingScreen.svelte';
	import GameWindow from './GameWindow.svelte';
	import LoadingBar from './LoadingBar.svelte';

	interface Props {
		/** Downloads the screen. Only the first time takes a while. */
		load: () => Promise<{ default: Loaded }>;
		/** Shown on the loading screen, for a screen that fills the view and has more to load once it's there. */
		cover?: string;
		onclose?: () => void;
		/** With `cover`, the screen gets the loading screen's cover, and lifts it when it's ready to be seen. */
		children: Snippet<[Loaded, Cover | null]>;
	}

	let { load, cover, onclose, children }: Props = $props();

	const shade = untrack(() => (cover ? loadingScreen.cover(cover) : null));
	onDestroy(() => shade?.lift());

	async function open() {
		try {
			await shade?.black;
			return await load();
		} catch (err) {
			shade?.lift();
			throw err;
		}
	}
</script>

{#await open()}
	{#if !shade}
		<div class="late absolute inset-x-4 top-1/2 flex justify-center">
			<div class="w-64 bg-black p-4"><LoadingBar label="Loading…" progress={null} /></div>
		</div>
	{/if}
{:then { default: Screen }}
	{@render children(Screen, shade)}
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

<style>
	/* Most screens are there at once, so this only shows when one isn't. */
	.late {
		animation: appear 0.2s 0.25s backwards;
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}
</style>
