<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** What was said or written. It goes in a button, so only spans. */
		children: Snippet;
		/** Whether it's in the pilot's notes. */
		kept: boolean;
		onkeep: () => void;
	}

	let { children, kept, onkeep }: Props = $props();
</script>

<div class="border-l-2 border-orb-highlight pl-4">
	<button class="game-keep" aria-disabled={kept} onclick={() => kept || onkeep()}>
		{@render children()}
		<span class={['mt-1 block text-base', kept ? 'text-orb-muted' : 'text-orb-highlight']}>
			{kept ? '✓ In your notes' : '+ Write it down'}
		</span>
	</button>
</div>
