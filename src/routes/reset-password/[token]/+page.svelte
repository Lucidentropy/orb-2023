<PageMeta title="Reset password" description="Choose a new password for your Clan Orb account." noindex />

<script lang="ts">
	import { enhance } from '$app/forms';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import AuthShell from '$lib/components/AuthShell.svelte';

	let { data, form } = $props();
	let pending = $state(false);
</script>

<AuthShell heading="Choose a new password">
	{#if !data.valid}
		<div class="alert-danger mb-4" role="alert">This reset link has expired or was already used.</div>
		<p class="text-center text-sm"><a href="/forgot-password">Send a new link</a></p>
	{:else}
		{#if form?.message}
			<div class="alert-danger mb-4" role="alert">{form.message}</div>
		{/if}
		<p class="body-secondary mb-4">Picking a new password signs you out on every other device.</p>

		<form
			method="POST"
			use:enhance={() => {
				pending = true;
				return async ({ update }) => {
					await update();
					pending = false;
				};
			}}
		>
			<div class="mb-4">
				<label class="field-label" for="password">New password</label>
				<input id="password" name="password" class="field-input" type="password" autocomplete="new-password" required minlength="8" />
			</div>
			<div class="mb-5">
				<label class="field-label" for="confirm">New password again</label>
				<input id="confirm" name="confirm" class="field-input" type="password" autocomplete="new-password" required minlength="8" />
			</div>
			<button class="btn-primary w-full" disabled={pending}>{pending ? 'Saving…' : 'Save password'}</button>
		</form>
	{/if}
</AuthShell>
