<PageMeta
	title="Orbital Velocity"
	description="A small space-flight game in the browser. Fly around the home system and see other players' ships."
/>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import GameCanvas from './GameCanvas.svelte';
</script>

<Container>
	<PageHeader title="Orbital Velocity" effect="orbits" />
	<p class="text-orb-muted">
		Fly around the home system. Other players flying right now show up as ships with their names.
		Arrow keys or WASD to fly. Down or S turns you to face against your momentum, ready to thrust and
		slow down. On a phone, use the buttons under the map.
	</p>
	<GameCanvas />
</Container>
