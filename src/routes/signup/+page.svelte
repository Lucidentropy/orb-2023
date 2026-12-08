<PageMeta title="Sign up" description="Make a Clan Orb account." />

<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import AuthShell from '$lib/components/AuthShell.svelte';

	let { form } = $props();
	let pending = $state(false);
</script>

<AuthShell heading="Make an account">
	{#if !page.data.emailEnabled}
		<div class="alert-info mb-4">Email services are not available. <a href="/login">Sign in with Discord or Battle.net</a> instead.</div>
	{/if}
	{#if form?.message}
		<div class="alert-danger mb-4" role="alert">{form.message}</div>
	{/if}

	<form
		method="POST"
		use:enhance={() => {
			pending = true;
			return async ({ update }) => {
				await update({ reset: false });
				pending = false;
			};
		}}
	>
		<fieldset class="border-0 p-0 disabled:opacity-50" disabled={!page.data.emailEnabled}>
			<div class="mb-4">
				<label class="field-label" for="displayName">Display name</label>
				<input id="displayName" name="displayName" class="field-input" autocomplete="nickname" required minlength="3" maxlength="24" value={form?.displayName ?? ''} />
				<p class="field-hint">Shown on your profile and in games. You can change it later.</p>
			</div>
			<div class="mb-4">
				<label class="field-label" for="email">Email</label>
				<input id="email" name="email" class="field-input" type="email" autocomplete="email" required value={form?.email ?? ''} />
			</div>
			<div class="mb-4">
				<label class="field-label" for="password">Password</label>
				<input id="password" name="password" class="field-input" type="password" autocomplete="new-password" required minlength="8" />
			</div>
			<div class="mb-5">
				<label class="field-label" for="confirm">Password again</label>
				<input id="confirm" name="confirm" class="field-input" type="password" autocomplete="new-password" required minlength="8" />
			</div>

			<button class="btn-primary mb-4 w-full" disabled={pending}>{pending ? 'Making your account…' : 'Sign up'}</button>
		</fieldset>
	</form>

	<p class="text-center text-sm text-orb-muted">Already have one? <a href="/login">Log in</a></p>
</AuthShell>
