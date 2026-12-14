<script lang="ts">
	let { domain, token }: { domain: string; token: string } = $props();

	let currentTime = $state(0);
	let duration = $state(0);

	const sources = $derived(
		domain === 'imgur'
			? [`https://i.imgur.com/${token}.mp4`]
			: ['DASH_720', 'CMAF_720', 'DASH_480'].map((q) => `https://v.redd.it/${token}/${q}.mp4`)
	);
	const progress = $derived(duration ? Math.min(100, (currentTime / duration) * 100) : 0);
</script>

{#key token}
	<div class="flex flex-col gap-1.5">
		<video class="block aspect-video w-full rounded bg-bg-deep" autoplay muted loop playsinline controls bind:currentTime bind:duration>
			{#each sources as src (src)}<source {src} type="video/mp4" />{/each}
		</video>
		<div class="h-1 overflow-hidden rounded bg-bg-deep" role="progressbar" aria-label="Clip progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
			<div class="progress-fill h-full" style="width: {progress}%"></div>
		</div>
	</div>
{/key}

<style>
	.progress-fill {
		background: var(--orb-highlight);
		box-shadow: 0 0 6px var(--orb-highlight);
	}
</style>
