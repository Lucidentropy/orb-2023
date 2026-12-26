<script lang="ts">
	interface Props {
		/** The server lost track of the ship, though the connection is fine. */
		astray: boolean;
		/** Why the connection is over for good, or null while it's still trying. */
		ended: string | null;
		onreconnect: () => void;
	}

	let { astray, ended, onreconnect }: Props = $props();
</script>

<!-- In the same spot as the notice about a new version. -->
<div
	class="pointer-events-none absolute inset-x-3 top-3 z-40 flex justify-center xl:top-auto xl:bottom-9"
>
	<div
		class="game-frame pointer-events-auto flex-row! flex-wrap items-center justify-end gap-x-4 gap-y-2 px-4 py-2"
		role="alert"
	>
		<p class="m-0 text-(--orb-warning)">
			{#if ended !== null}
				You’re offline. {ended} Nothing you do counts until you reload.
			{:else if astray}
				The server has lost track of your ship. Nothing you do counts until you reconnect.
			{:else}
				The connection dropped. Nothing you do counts until it’s back.
			{/if}
		</p>
		{#if ended !== null}
			<button class="game-btn-primary game-btn-small" onclick={() => location.reload()}>
				Reload
			</button>
		{:else}
			<button class="game-btn-primary game-btn-small" onclick={onreconnect}>Reconnect</button>
		{/if}
	</div>
</div>
