<script lang="ts">
	interface Props {
		/** The server couldn't read the pilot, so it won't save them until the game reconnects. */
		unread: boolean;
		/** Pixels at the bottom of the view that buttons take up. */
		foot: number;
		/** In port it's a row of the bar with the buttons, which the port's window makes room for. */
		docked: boolean;
		onreconnect: () => void;
	}

	let { unread, foot, docked, onreconnect }: Props = $props();
</script>

<!-- In flight it's at the top on smaller screens, and just above the buttons on wide ones. -->
<div
	class={[
		'pointer-events-none flex justify-center',
		docked
			? 'w-full'
			: 'absolute inset-x-3 top-3 z-40 xl:top-auto xl:bottom-[max(2.25rem,calc(var(--foot)+0.5rem))]'
	]}
	style:--foot="{foot}px"
>
	<div
		class="game-frame pointer-events-auto flex-row! flex-wrap items-center justify-end gap-x-4 gap-y-2 px-4 py-2"
		role="alert"
	>
		<p class="m-0 text-base text-(--orb-warning)">
			{#if unread}
				The server couldn’t load your pilot, so nothing you do is saved. Reconnect to try again.
			{:else}
				The server can’t save right now, but it keeps trying. Stay in the game until this goes away,
				or you’ll lose your latest progress.
			{/if}
		</p>
		{#if unread}
			<button class="game-btn-primary game-btn-small" onclick={onreconnect}>Reconnect</button>
		{/if}
	</div>
</div>
