<PageMeta title="Two-step sign-in" description="Enter the code from your authenticator app." noindex />

<script lang="ts">
	import { enhance } from '$app/forms';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import AuthShell from '$lib/components/AuthShell.svelte';

	let { form } = $props();
	let pending = $state(false);
</script>

<AuthShell heading="Two-step sign-in">
	{#if form?.message}
		<div class="alert-danger mb-4" role="alert">{form.message}</div>
	{/if}
	<p class="body-secondary mb-4">Enter the 6-digit code from your authenticator app.</p>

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
		<div class="mb-5">
			<label class="field-label" for="code">Code</label>
			<input
				id="code"
				name="code"
				class="field-input font-mono tracking-widest"
				autocomplete="one-time-code"
				autocapitalize="off"
				spellcheck="false"
				maxlength="12"
				required
			/>
			<p class="field-hint">Lost your phone? Enter one of your recovery codes instead.</p>
		</div>
		<button class="btn-primary mb-4 w-full" disabled={pending}>{pending ? 'Checking…' : 'Sign in'}</button>
	</form>

	<p class="text-center text-sm"><a href="/login">Back to login</a></p>
</AuthShell>
