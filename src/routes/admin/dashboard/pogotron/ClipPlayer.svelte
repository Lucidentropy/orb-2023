<script lang="ts">
	import { clipSources } from '$lib/data/pogotron/sources';

	let {
		domain,
		token,
		confirmedUrl = null,
		loop = true,
		onended,
		onfailed,
		onsource
	}: { domain: string; token: string; confirmedUrl?: string | null; loop?: boolean; onended?: () => void; onfailed?: () => void; onsource?: (url: string) => void } = $props();

	let currentTime = $state(0);
	let duration = $state(0);

	const sources = $derived(clipSources(domain, token, confirmedUrl));
	const progress = $derived(duration ? Math.min(100, (currentTime / duration) * 100) : 0);
</script>

<div class="flex flex-col gap-1.5">
	<video
		class="block aspect-video w-full rounded bg-bg-deep"
		autoplay
		muted
		{loop}
		playsinline
		controls
		bind:currentTime
		bind:duration
		{onended}
		onloadeddata={(e) => onsource?.(e.currentTarget.currentSrc)}
	>
		{#each sources as src, i (src)}
			<source {src} type="video/mp4" onerror={i === sources.length - 1 ? onfailed : undefined} />
		{/each}
	</video>
	<div class="h-1 overflow-hidden rounded bg-bg-deep" role="progressbar" aria-label="Clip progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
		<div class="progress-fill h-full" style="width: {progress}%"></div>
	</div>
</div>

<style>
	.progress-fill {
		background: var(--orb-highlight);
		box-shadow: 0 0 6px var(--orb-highlight);
	}
</style>
