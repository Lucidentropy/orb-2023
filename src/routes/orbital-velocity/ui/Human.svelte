<script lang="ts">
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		class?: ClassValue;
	}

	let { class: extra }: Props = $props();
</script>

<!-- A person waving, 100 tall, standing on the bottom edge. -->
<svg class={extra} viewBox="0 0 56 100" fill="none" stroke="currentColor" aria-hidden="true">
	<circle cx="24" cy="8.5" r="7.5" fill="currentColor" stroke="none" />
	<g stroke-linecap="round" stroke-linejoin="round">
		<path d="M24 22 V52" stroke-width="13" />
		<path d="M20 56 L17.5 96 M28 56 L30.5 96" stroke-width="8" />
		<path d="M18 23 L10 51" stroke-width="6" />
		<path d="M30 23 L44 31 L48 11" stroke-width="6" />
	</g>
	<circle cx="49" cy="7" r="4" fill="currentColor" stroke="none" />
</svg>
