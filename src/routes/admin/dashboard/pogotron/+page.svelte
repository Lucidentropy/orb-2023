<PageMeta title="Pogotron" description="The clips the homepage Pogotron plays, by game." noindex />

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import PogotronEditor from './PogotronEditor.svelte';

	let { data, form } = $props();
</script>

<PogotronEditor clips={data.clips} games={data.games} {form} />
