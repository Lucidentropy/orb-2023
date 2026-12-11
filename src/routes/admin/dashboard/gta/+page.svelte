<PageMeta title="GTA crew" description="Update the GTA Online crew roster from Social Club." noindex />

<script lang="ts">
	import { enhance } from '$app/forms';
	import { car, externalLink, upload } from 'svelte-awesome/icons';
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import { canManageAdmin } from '$lib/admin';

	let { data, form } = $props();

	const CREW_URL = 'https://socialclub.rockstargames.com/crew/clan_orb';

	function when(value: string): string {
		return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	}

	const readOnly = $derived(!canManageAdmin());
</script>

<div class="flex flex-col gap-6">
	<AdminSectionTitle icon={car} title="GTA crew" />

	{#if form?.message}
		<div class="alert-danger" role="alert">{form.message}</div>
	{:else if form?.done}
		<div class="alert-success" role="status">{form.done}</div>
	{/if}

	<section class="admin-section">
		<AdminSectionTitle icon={car} title="Current roster" about="What the GTA crew page shows right now." />
		<p class="m-0 text-sm text-orb-muted">
			<span class="text-white tabular-nums">{data.members}</span> members ·
			{data.updatedAt ? `updated ${when(data.updatedAt)}` : 'never updated'}
		</p>
	</section>

	<section class="admin-section">
		<AdminSectionTitle
			icon={upload}
			title="Update from Social Club"
			about="Rockstar has no public API for crews, so the roster is copied from Social Club by hand."
		/>
		<div class="flex flex-col gap-4">
			<div>
				<a href={CREW_URL} target="_blank" rel="noopener" class="btn-secondary btn-lg inline-flex items-center gap-2 no-underline">
					Open crew on Social Club <Icon data={externalLink} aria-hidden="true" />
				</a>
			</div>
			<ol class="m-0 text-sm text-orb-muted">
				<li>Open the crew on Social Club and sign in if it asks.</li>
				<li>Open the browser's dev tools on the Network tab, then go to the crew's member list.</li>
				<li>Find the <code>rankMembership?crewId={data.crewId}</code> request and copy its response.</li>
				<li>Paste it below and save.</li>
			</ol>
			<form method="POST" action="?/save" use:enhance class="flex flex-col gap-3">
				<fieldset disabled={readOnly} class="contents">
					<label class="flex flex-col gap-1">
						<span class="admin-field-label mb-0">rankMembership response</span>
						<textarea name="json" rows="10" class="field-input font-mono text-xs" required></textarea>
					</label>
					<div><button type="submit" class="btn-primary btn-lg">Save roster</button></div>
				</fieldset>
			</form>
		</div>
	</section>
</div>
