<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { sharedCredits } from '../creditCounter.svelte';

	const counter = sharedCredits();
</script>

<span
	class="tabular-nums"
	style:color={counter.glow
		? `color-mix(in srgb, var(${counter.gained ? '--orb-success' : '--orb-danger'}) ${counter.glow * 100}%, currentColor)`
		: undefined}
	aria-hidden="true">{formatCredits(counter.shown)}</span
><span class="sr-only">{formatCredits(counter.target)}</span>
