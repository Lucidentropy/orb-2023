<script lang="ts">
	import { discoverClipSources, isClipSource } from '$lib/data/pogotron/sources';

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
	let failedConfirmed = $state<string | null>(null);

	const preferred = $derived(isClipSource(domain, token, confirmedUrl) ? confirmedUrl : null);
	const tryConfirmed = $derived(domain === 'reddit' && preferred !== null && preferred !== failedConfirmed);
	const sources = $derived(tryConfirmed && preferred
		? [preferred]
		: discoverClipSources(domain, token).then(({ sources }) => sources.filter((url) => url !== failedConfirmed))
	);
	const progress = $derived(duration ? Math.min(100, (currentTime / duration) * 100) : 0);

	function sourceFailed() {
		if (tryConfirmed) failedConfirmed = preferred;
		else onfailed?.();
	}
</script>

<div class="flex flex-col gap-1.5">
	{#await sources}
		<div class="aspect-video rounded bg-bg-deep" aria-busy="true"></div>
	{:then urls}
		{#key urls}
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
				{#each urls as src, i (src)}
					<source {src} type="video/mp4" onerror={i === urls.length - 1 ? sourceFailed : undefined} />
				{/each}
			</video>
		{/key}
	{/await}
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
