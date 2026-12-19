<PageMeta
	title="Orbital Velocity"
	description="A small space-flight game in the browser. Fly around, jump between systems and see other players' ships."
/>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import GameCanvas from './GameCanvas.svelte';
</script>

<main class="h-full">
	<h1 class="sr-only">Orbital Velocity</h1>
	<GameCanvas />
</main>
