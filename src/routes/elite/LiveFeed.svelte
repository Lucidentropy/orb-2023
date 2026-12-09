<script lang="ts">
	import type { GalNetArticle } from '$lib/types/elite';

	const { articles = [] }: { articles: GalNetArticle[] } = $props();

	let selectedArticle: GalNetArticle | null = $state(null);
	const activeArticle = $derived(selectedArticle ?? articles[0] ?? null);
	const activeIndex = $derived(activeArticle ? articles.findIndex((a) => a.id === activeArticle.id) : -1);
	const hasPrev = $derived(activeIndex > 0);
	const hasNext = $derived(activeIndex >= 0 && activeIndex < articles.length - 1);

	let articleEl: HTMLDivElement | undefined = $state();

	function select(article: GalNetArticle) {
		selectedArticle = article;
		articleEl?.scrollTo({ top: 0 });
		if (window.matchMedia('(max-width: 1023px)').matches) {
			articleEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		}
	}

	function stripHtml(html: string) {
		return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
	}

	function formatDate(iso: string) {
		return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
	}
</script>

<div class="grid h-full gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]">
	<div class="ed-panel flex max-h-80 flex-col overflow-hidden lg:max-h-none">
		<div class="ed-title m-3 mb-2">GalNet dispatches</div>
		{#if articles.length === 0}
			<div class="px-3 pb-3 text-sm tracking-widest uppercase">No articles available</div>
		{:else}
			<div class="ed-scroll flex flex-1 flex-col gap-1 overflow-y-auto px-3 pb-3">
				{#each articles as article (article.id)}
					<button
						class="ed-row flex-col gap-0.5 px-3 py-2 {activeArticle?.id === article.id ? 'active' : ''}"
						onclick={() => select(article)}
					>
						<span class="text-sm leading-snug tracking-wide uppercase">{article.attributes.title}</span>
						<span class="text-xs tracking-widest opacity-60">{formatDate(article.attributes.published_at)}</span>
					</button>
				{/each}
			</div>
		{/if}
	</div>

	<div bind:this={articleEl} class="ed-panel flex scroll-mt-4 flex-col overflow-hidden">
		{#if activeArticle}
			{#if activeArticle.attributes.field_galnet_image}
				<div class="relative h-40 shrink-0 overflow-hidden border-b border-(--ed-accent-dim) sm:h-52">
					<img
						src="https://hosting.zaonce.net/elite-dangerous/galnet/{activeArticle.attributes.field_galnet_image}.png"
						alt=""
						class="h-full w-full object-cover object-bottom brightness-[0.8] hue-rotate-180 saturate-[0.8]"
					/>
					<div class="ed-scanline pointer-events-none absolute inset-0"></div>
				</div>
			{/if}
			<div class="flex min-h-0 flex-1 flex-col gap-2 p-4">
				<div class="text-xs tracking-[0.2em] text-(--ed-accent-dim) uppercase">
					{formatDate(activeArticle.attributes.published_at)}
				</div>
				<div class="ed-title leading-snug">{activeArticle.attributes.title}</div>
				<div class="ed-scroll min-h-0 flex-1 overflow-y-auto pr-2 text-sm leading-relaxed text-[#d6efff]">
					{stripHtml(activeArticle.attributes.body?.value ?? '')}
				</div>
				<div class="flex items-center justify-between gap-2 border-t border-(--ed-accent-faint) pt-3">
					<button class="ed-btn" onclick={() => select(articles[activeIndex - 1])} disabled={!hasPrev}>
						← Prev
					</button>
					<span class="text-xs tracking-widest text-(--ed-accent-dim)">{activeIndex + 1} / {articles.length}</span>
					<button class="ed-btn" onclick={() => select(articles[activeIndex + 1])} disabled={!hasNext}>
						Next →
					</button>
				</div>
			</div>
		{:else}
			<div class="flex flex-1 items-center justify-center p-8 text-sm tracking-widest uppercase">
				No articles available
			</div>
		{/if}
	</div>
</div>
