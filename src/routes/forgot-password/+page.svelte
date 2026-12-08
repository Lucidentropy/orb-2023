<PageMeta title="Forgot password" description="Reset the password for your Clan Orb account." />

<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import AuthShell from '$lib/components/AuthShell.svelte';

	let { form } = $props();
	let pending = $state(false);
</script>

<AuthShell heading="Forgot password">
	{#if !page.data.emailEnabled}
		<div class="alert-info mb-4">Email services are not available. <a href="/login">Sign in with Discord or Battle.net</a> instead.</div>
	{/if}
	{#if form?.sent}
		<div class="alert-success mb-4" role="status">
			If an account uses {form.email}, a reset link is on its way. It works for one hour.
		</div>
		<p class="text-center text-sm"><a href="/login">Back to login</a></p>
	{:else}
		{#if form?.message}
			<div class="alert-danger mb-4" role="alert">{form.message}</div>
		{/if}
		<p class="body-secondary mb-4">Enter your account's email and we'll send a link to pick a new password.</p>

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
				<div class="mb-5">
					<label class="field-label" for="email">Email</label>
					<input id="email" name="email" class="field-input" type="email" autocomplete="email" required value={form?.email ?? ''} />
				</div>
				<button class="btn-primary mb-4 w-full" disabled={pending}>{pending ? 'Sending…' : 'Send reset link'}</button>
			</fieldset>
		</form>

		<p class="text-center text-sm"><a href="/login">Back to login</a></p>
	{/if}
</AuthShell>
