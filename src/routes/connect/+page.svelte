<script lang="ts">
	import { page } from '$app/state';
	import AuthShell from '$lib/components/AuthShell.svelte';
	import PageMeta from '$lib/components/PageMeta.svelte';

	let { data } = $props();

	const action = (name: string) => `?/${name}&${page.url.searchParams}`;
</script>

<PageMeta
	title="Connect Claude"
	description="Let Claude see Orbital Velocity's server status."
	noindex
/>

<AuthShell heading="Connect Claude">
	<p class="mb-3">
		You're signed in as <strong class="text-white">{data.name}</strong>. Claude (claude.ai) wants to
		read these from Orbital Velocity:
	</p>
	<ul class="mb-4 list-disc pl-5">
		<li>Who's online, where they are and what they're doing</li>
		<li>Community goals, events and when pilots last played</li>
		<li>Issue reports from testers</li>
	</ul>
	<p class="body-secondary mb-5">It can't change anything.</p>
	<form method="POST" class="flex gap-3">
		<button class="btn-primary flex-1" formaction={action('allow')}>Allow</button>
		<button class="btn-secondary flex-1" formaction={action('cancel')}>Cancel</button>
	</form>
</AuthShell>
