<PageMeta title="Verify email" description="Confirm the email address on your Clan Orb account." noindex />

<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import AuthShell from '$lib/components/AuthShell.svelte';

	let { data, form } = $props();
	const signedIn = $derived(!!page.data.user);
</script>

<AuthShell heading="Verify email">
	{#if data.status === 'verified'}
		<div class="alert-success mb-4" role="status">
			{data.email ?? 'Your email'} is confirmed. Thanks!
		</div>
		<p class="text-center text-sm"><a href={signedIn ? '/#account' : '/login'}>{signedIn ? 'Go to your account' : 'Log in'}</a></p>
	{:else}
		{#if data.status === 'invalid'}
			<div class="alert-danger mb-4" role="alert">This link has expired or was already used.</div>
		{:else if data.email}
			<p class="body-secondary mb-4">We sent a confirmation link to {data.email}. It works for one hour.</p>
		{/if}

		{#if form?.resent}
			<div class="alert-success mb-4" role="status">A new link is on its way.</div>
		{:else if form?.message}
			<div class="alert-danger mb-4" role="alert">{form.message}</div>
		{/if}

		{#if signedIn}
			<form method="POST" action="?/resend" use:enhance>
				<button class="btn-secondary w-full">Send a new link</button>
			</form>
		{:else}
			<p class="text-center text-sm"><a href="/login?redirectTo=%2Fverify-email">Log in</a> to get a new link.</p>
		{/if}
	{/if}
</AuthShell>
