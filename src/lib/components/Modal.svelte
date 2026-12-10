<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';
	import { fade } from 'svelte/transition';
	import { panelIn, panelOut } from '$lib/transitions';

	interface Props {
		open: boolean;
		onclose: () => void;
		labelledby?: string;
		closeButton?: boolean;
		class?: ClassValue;
		children: Snippet;
	}

	let { open, onclose, labelledby, closeButton = true, class: className = 'max-w-md', children }: Props = $props();
</script>

<svelte:window onkeydown={(e) => open && e.key === 'Escape' && onclose()} />

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4" in:fade={{ duration: 150 }} out:fade={{ duration: 110, delay: 120 }}>
		<div class="overlay" role="presentation" onclick={onclose}></div>
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby={labelledby}
			class={['orb-card modal-panel relative z-10 max-h-[calc(100dvh-2rem)] w-full overflow-y-auto', className]}
			in:panelIn
			out:panelOut
		>
			{#if closeButton}
				<button type="button" class="btn-link absolute top-3 right-3 text-orb-muted hover:text-white" aria-label="Close" onclick={onclose}>✕</button>
			{/if}
			{@render children()}
		</div>
	</div>
{/if}
