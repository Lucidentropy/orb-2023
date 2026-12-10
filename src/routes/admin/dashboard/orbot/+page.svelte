<PageMeta title="Orbot" description="Orbot's connection to the Orb Discord server, and what it can see there." noindex />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import OrbotPanel from './OrbotPanel.svelte';

	let { data, form } = $props();
</script>

<OrbotPanel {data} {form} />
