<PageMeta title="GTA crew" description="Update the GTA Online crew roster from Social Club." noindex />

<script lang="ts">
	import { enhance } from '$app/forms';
	import PageMeta from '$lib/components/PageMeta.svelte';

	let { data, form } = $props();
</script>

<section class="flex flex-col gap-4">
	<div class="section-label">Crew roster</div>
	<p class="text-orb-highlight m-0">
		{data.members} members, last updated
		{data.updatedAt ? new Date(data.updatedAt).toLocaleString() : 'never'}.
	</p>
	<ol class="text-sm text-orb-muted m-0">
		<li>Sign in to Social Club and open the crew's member list.</li>
		<li>In the browser's dev tools Network tab, find the <code>rankMembership?crewId={data.crewId}</code> request.</li>
		<li>Copy its response and paste it below.</li>
	</ol>

	<form method="POST" action="?/save" use:enhance class="flex flex-col gap-3">
		<label class="flex flex-col gap-1">
			<span class="field-label">rankMembership response</span>
			<textarea name="json" rows="12" class="field-input font-mono text-xs" required></textarea>
		</label>
		{#if form?.message}<div class="alert-danger">{form.message}</div>{/if}
		{#if form?.done}<div class="alert-success">{form.done}</div>{/if}
		<div><button type="submit" class="btn-primary">Save roster</button></div>
	</form>
</section>
