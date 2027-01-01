<script lang="ts">
	import StatusIcon from './ui/StatusIcon.svelte';

	interface Props {
		/** How many comments there are, such as "3" or "20+". Empty for none. */
		count: string;
		/** What the comments are in. */
		talk?: HTMLElement;
	}

	let { count, talk }: Props = $props();

	function jump() {
		talk?.scrollIntoView({ block: 'start' });
		talk?.querySelector<HTMLElement>('textarea, button')?.focus({ preventScroll: true });
	}
</script>

<button class="game-btn-secondary game-btn-small inline-flex items-center gap-2" onclick={jump}>
	<StatusIcon icon="talk" class="size-4" />
	Comments
	{#if count}<span class="text-white tabular-nums">{count}</span>{/if}
</button>
