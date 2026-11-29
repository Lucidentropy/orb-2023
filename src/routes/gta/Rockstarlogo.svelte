<!-- Rockstar Games animated logo — source credit https://codepen.io/de-minov/pen/eYgLdKB -->
<script lang="ts">
	import type { SVGAttributes } from 'svelte/elements';

	let props: SVGAttributes<SVGSVGElement> = $props();
</script>

<svg viewBox="-1 -1 128 128" preserveAspectRatio="xMidYMid meet" {...props}>
	<defs>
		<path id="p" d="M 125.5 83.2 L 98.4 83.2 L 94.1 56.2 L 78.3 83 L 75.3 83 C 73.5 79.9 72.8 75.4 72.8 72.6 C 72.8 68 73.1 63.5 73.1 57.6 C 73.1 49.8 70.8 45.7 64.7 44.2 L 64.7 44 C 77.6 42.2 83.5 33.6 83.5 21.6 C 83.5 4.5 72.1 0.8 57.2 0.8 L 17.1 0.8 L 0.1 81.2 L 21.4 81.2 L 27.6 51.9 L 41.8 51.9 C 49.4 51.9 52.5 55.6 52.5 62.7 C 52.5 68.1 51.9 72.4 51.9 76.5 C 51.9 78 52.2 81.6 53.3 83 L 68.7 99.3 L 55.4 127.8 L 83.8 110.9 L 105 127.2 L 101.1 100.3 L 125.5 83.2 Z"/>
		<animate xlink:href="#a" attributeName="stroke-dashoffset" dur="3s" to="619.55" repeatCount="indefinite"/>
	</defs>
	<g fill="none" stroke-width="1.5" stroke="rgba(255,255,255,.45)">
		<path d="M48.2 36.9 L 31.2 36.9 L 35.3 17.5 L 51.1 17.5 C 56.7 17.5 62.6 19 62.6 25.8 C 62.6 34.5 55.9 36.9 48.2 36.9 Z"/>
		<use xlink:href="#p"/>
		<use id="a" xlink:href="#p" stroke="white" stroke-dasharray="20, 599.55" stroke-dashoffset="0"/>
	</g>
</svg>