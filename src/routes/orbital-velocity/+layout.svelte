<svelte:head>
	<link
		href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;700&family=Rajdhani:wght@600&family=Ropa+Sans:ital@0;1&family=Saira+Extra+Condensed:wght@700&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

<script lang="ts">
	import './ov.css';

	let { children } = $props();
</script>

{@render children()}
