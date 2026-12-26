<script lang="ts">
	interface Props {
		onlater: () => void;
	}

	let { onlater }: Props = $props();
</script>

<!-- Between the pilot's name and the buttons at the bottom, or at the top where there's no room for it. -->
<div
	class="pointer-events-none absolute inset-x-3 top-3 z-40 flex justify-center xl:top-auto xl:bottom-9"
>
	<div
		class="game-frame pointer-events-auto flex-row! flex-wrap items-center justify-end gap-x-4 gap-y-2 px-4 py-2"
		role="status"
	>
		<p class="m-0 text-white">There’s a new version of the game. Reload to get it.</p>
		<div class="flex gap-2">
			<button class="game-btn-secondary game-btn-small" onclick={onlater}>Later</button>
			<button class="game-btn-primary game-btn-small" onclick={() => location.reload()}>
				Reload
			</button>
		</div>
	</div>
</div>
