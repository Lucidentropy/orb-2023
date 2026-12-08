<script lang="ts">
	import type { Snippet } from 'svelte';
	import Container from '$lib/ThemeHandler.svelte';

	let { heading, children }: { heading: string; children: Snippet } = $props();
</script>

<Container>
	<div class="flex justify-center px-4 py-10">
		<div class="orb-card w-full max-w-md">
			<h3 class="m-0 text-xl text-white">{heading}</h3>
			<div class="mt-4 border-t border-border-faint pt-5">
				{@render children()}
			</div>
		</div>
	</div>
</Container>
