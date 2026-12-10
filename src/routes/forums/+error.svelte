<PageMeta
	title="Information | Forum Archive"
	description="Something on the Clan Orb forum archive could not be found."
	noindex
/>

<script lang="ts">
	import { page } from '$app/state';
	import PageMeta from '$lib/components/PageMeta.svelte';
</script>

<div class="panel" id="message">
	<div class="inner">
		<span class="corners-top"><span></span></span>
		<h2>Information</h2>
		<p>
			{page.status === 404 ? page.error?.message : 'The archive could not be loaded right now.'}
		</p>
		<p><a href="/forums">Return to the board index</a></p>
		<span class="corners-bottom"><span></span></span>
	</div>
</div>
