<PageMeta title="Account" description="Your Clan Orb account." noindex />

<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import PageMeta from '$lib/components/PageMeta.svelte';

	let { data, form } = $props();

	const params = $derived(page.url.searchParams);
	const memberSince = $derived(
		new Date(data.account.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
	);
</script>

<div class="space-y-8">
	{#if params.has('welcome')}
		<div class="alert-success" role="status">Your account is ready. Check your email for a link to confirm your address.</div>
	{:else if params.has('reset')}
		<div class="alert-success" role="status">Your password is changed, and every other device is signed out.</div>
	{/if}

	{#if data.account.email && !data.account.emailVerified}
		<div class="alert-warning flex flex-wrap items-center justify-between gap-3" role="status">
			<span>{data.account.email} isn't confirmed yet.</span>
			<form method="POST" action="/verify-email?/resend" use:enhance>
				<button class="btn-secondary btn-sm">Send a new link</button>
			</form>
		</div>
	{/if}

	<section class="space-y-4">
		<h2>Profile</h2>
		<form method="POST" action="?/displayName" use:enhance={() => async ({ update }) => update({ reset: false })} class="space-y-3">
			<div>
				<label for="displayName" class="field-label">Display name</label>
				<div class="flex gap-2">
					<input id="displayName" name="displayName" class="field-input" required minlength="3" maxlength="24" value={data.account.displayName} />
					<button class="btn-primary shrink-0">Save</button>
				</div>
				{#if form?.nameError}
					<p class="field-hint text-danger">{form.nameError}</p>
				{:else if form?.nameSaved}
					<p class="field-hint">Saved.</p>
				{:else}
					<p class="field-hint">Shown on your profile and in games.</p>
				{/if}
			</div>
		</form>
	</section>

	<section class="space-y-2">
		<h2>Details</h2>
		<dl class="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
			<dt class="text-orb-muted">Email</dt>
			<dd>
				{data.account.email ?? 'None'}
				{#if data.account.email}
					<span class={data.account.emailVerified ? 'badge-success ml-2' : 'badge-warning ml-2'}>
						{data.account.emailVerified ? 'Confirmed' : 'Not confirmed'}
					</span>
				{/if}
			</dd>
			<dt class="text-orb-muted">Role</dt>
			<dd class="capitalize">{data.account.role}</dd>
			<dt class="text-orb-muted">Joined</dt>
			<dd>{memberSince}</dd>
		</dl>
	</section>
</div>
