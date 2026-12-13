<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import Modal from '$lib/components/Modal.svelte';
	import type { GameScreenshot } from '$lib/types/screenshots';

	interface Props {
		shots: GameScreenshot[];
		index: number | null;
		alt?: string;
		class?: ClassValue;
		buttonClass?: ClassValue;
	}

	let {
		shots,
		index = $bindable(),
		alt = 'Screenshot',
		class: className,
		buttonClass = 'btn-secondary btn-sm'
	}: Props = $props();

	const shot = $derived(index === null ? null : (shots[index] ?? null));

	function step(by: number) {
		if (index === null) return;
		index = (index + by + shots.length) % shots.length;
	}

	function onKeydown(e: KeyboardEvent) {
		if (index === null) return;
		if (e.key === 'ArrowLeft') step(-1);
		if (e.key === 'ArrowRight') step(1);
	}

	function shotDate(iso: string | null) {
		return iso
			? new Date(iso).toLocaleDateString('en-US', {
					year: 'numeric',
					month: 'short',
					day: 'numeric'
				})
			: '';
	}
</script>

<svelte:window onkeydown={onKeydown} />

<Modal
	open={shot !== null}
	onclose={() => (index = null)}
	class={['lightbox max-w-6xl', className]}
	closeButton={false}
>
	{#if shot && index !== null}
		<div class="lightbox-bar">
			<span class="truncate">
				{shot.title || [shot.steam_name, shotDate(shot.file_created_at)].filter(Boolean).join(' · ')}
			</span>
			<button type="button" class={buttonClass} onclick={() => (index = null)}>Close</button>
		</div>
		<img class="lightbox-image" src={shot.image_url ?? shot.preview_url} alt={shot.title || alt} />
		<div class="lightbox-bar">
			<button type="button" class={buttonClass} onclick={() => step(-1)}>Prev</button>
			<span class="lightbox-count text-sm text-orb-muted">{index + 1} / {shots.length}</span>
			<button type="button" class={buttonClass} onclick={() => step(1)}>Next</button>
		</div>
	{/if}
</Modal>

<style>
	:global(.lightbox) {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding: 0.75rem;
	}

	.lightbox-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.lightbox-image {
		width: 100%;
		max-height: 72vh;
		object-fit: contain;
		background: #000;
	}
</style>
