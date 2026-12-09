<script lang="ts">
	import { images as rawImages } from '$lib/client/eliteImages';

	const images = [...rawImages].sort(() => Math.random() - 0.5);

	const PAGE_SIZE = 16;

	let page = $state(0);
	let lightboxOpen = $state(false);
	let activeIndex = $state(0);

	const totalPages = $derived(Math.ceil(images.length / PAGE_SIZE));
	const paged = $derived(images.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE));

	function openLightbox(i: number) {
		activeIndex = page * PAGE_SIZE + i;
		lightboxOpen = true;
	}

	function lightboxPrev() {
		activeIndex = (activeIndex - 1 + images.length) % images.length;
	}

	function lightboxNext() {
		activeIndex = (activeIndex + 1) % images.length;
	}

	function onKeydown(e: KeyboardEvent) {
		if (!lightboxOpen) return;
		if (e.key === 'Escape') lightboxOpen = false;
		if (e.key === 'ArrowLeft') lightboxPrev();
		if (e.key === 'ArrowRight') lightboxNext();
	}
</script>

<svelte:window onkeydown={onKeydown} />

<div class="ed-panel flex h-full flex-col gap-3 p-4 sm:p-5">
	<div class="ed-title justify-between">
		<span>Screenshot archive</span>
		<span class="text-xs text-(--ed-accent-dim)">{images.length} images</span>
	</div>

	{#if images.length === 0}
		<div class="py-8 text-center text-sm tracking-widest uppercase">No images loaded</div>
	{:else}
		<div class="ed-scroll min-h-0 flex-1 overflow-y-auto">
			<div class="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:h-full lg:grid-cols-4 lg:grid-rows-4">
				{#each paged as img, i (img.url)}
					<button
						type="button"
						class="thumb group relative aspect-video overflow-hidden lg:aspect-auto"
						onclick={() => openLightbox(i)}
						title={img.caption ?? 'View screenshot'}
					>
						<img
							src={img.url}
							alt={img.caption ?? `Screenshot ${page * PAGE_SIZE + i + 1}`}
							class="h-full w-full object-cover brightness-[0.85] saturate-[0.75] transition duration-300 group-hover:scale-105 group-hover:brightness-100 group-hover:saturate-100"
							loading="lazy"
						/>
						<div class="pointer-events-none absolute inset-0 border border-(--ed-accent-faint) transition-colors group-hover:border-(--ed-accent)"></div>
					</button>
				{/each}
			</div>
		</div>

		<div class="flex items-center justify-between gap-2 border-t border-(--ed-accent-faint) pt-3">
			<button type="button" class="ed-btn" onclick={() => page--} disabled={page === 0}>← Prev</button>
			<span class="text-xs tracking-widest text-(--ed-accent-dim)">Page {page + 1} / {totalPages}</span>
			<button type="button" class="ed-btn" onclick={() => page++} disabled={page >= totalPages - 1}>Next →</button>
		</div>
	{/if}
</div>

{#if lightboxOpen}
	<div class="ed-root fixed inset-0 z-[9999] flex items-center justify-center bg-black/90! p-3" role="dialog" aria-modal="true" tabindex="-1">
		<button type="button" class="backdrop" onclick={() => (lightboxOpen = false)} aria-label="Close"></button>
		<div class="ed-panel relative z-10 flex w-full max-w-6xl flex-col gap-3 p-3">
			<div class="ed-title justify-between text-sm">
				<span class="truncate">{images[activeIndex].caption ?? 'Screenshot'}</span>
				<button type="button" class="ed-btn text-xs" onclick={() => (lightboxOpen = false)}>Close ✕</button>
			</div>
			<img
				src={images[activeIndex].url}
				alt={images[activeIndex].caption ?? `Screenshot ${activeIndex + 1}`}
				class="max-h-[75vh] w-full object-contain"
			/>
			<div class="flex items-center justify-between gap-2">
				<button type="button" class="ed-btn" onclick={lightboxPrev} disabled={images.length <= 1}>← Prev</button>
				<a href={images[activeIndex].url} target="_blank" rel="noopener noreferrer" class="text-xs tracking-widest text-(--ed-accent-dim) uppercase hover:text-(--ed-accent-bright)">
					{activeIndex + 1} / {images.length} · Full size ↗
				</a>
				<button type="button" class="ed-btn" onclick={lightboxNext} disabled={images.length <= 1}>Next →</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.thumb,
	.backdrop {
		display: block;
		padding: 0;
		background: #000;
		border: none;
		border-radius: 0;
		box-shadow: none;
	}
	.thumb::before,
	.backdrop::before {
		display: none;
	}
	.backdrop {
		position: fixed;
		inset: 0;
		background: transparent;
		cursor: pointer;
	}
</style>
