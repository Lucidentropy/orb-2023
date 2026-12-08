<PageMeta title="Security" description="Password and signed-in devices for your Clan Orb account." noindex />

<script lang="ts">
	import { enhance } from '$app/forms';
	import PageMeta from '$lib/components/PageMeta.svelte';

	let { data, form } = $props();

	function describeAgent(ua: string | null): string {
		if (!ua) return 'Unknown device';
		const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
		const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'unknown OS';
		return `${browser} on ${os}`;
	}

	function when(date: Date | string): string {
		return new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	}
</script>

<div class="space-y-10">
	<section class="space-y-4">
		<h2>Password</h2>
		{#if form?.passwordSaved}
			<div class="alert-success" role="status">Password changed. Your other devices are signed out.</div>
		{:else if form?.setLinkSent}
			<div class="alert-success" role="status">Check {data.account.email} for a link to set your password.</div>
		{:else if form?.passwordError}
			<div class="alert-danger" role="alert">{form.passwordError}</div>
		{/if}

		{#if data.account.hasPassword}
			<form method="POST" action="?/password" use:enhance class="max-w-sm space-y-3">
				<div>
					<label for="current" class="field-label">Current password</label>
					<input id="current" name="current" type="password" class="field-input" autocomplete="current-password" required />
				</div>
				<div>
					<label for="password" class="field-label">New password</label>
					<input id="password" name="password" type="password" class="field-input" autocomplete="new-password" required minlength="8" />
				</div>
				<div>
					<label for="confirm" class="field-label">New password again</label>
					<input id="confirm" name="confirm" type="password" class="field-input" autocomplete="new-password" required minlength="8" />
				</div>
				<button class="btn-primary">Change password</button>
			</form>
		{:else if data.account.email}
			<p class="body-secondary">You sign in with Discord. Add a password to also sign in with {data.account.email}.</p>
			<form method="POST" action="?/setPassword" use:enhance>
				<button class="btn-secondary">Email me a link to set a password</button>
			</form>
		{:else}
			<p class="body-secondary">You sign in with Discord. Your Discord account didn't share an email, so there's no password login.</p>
		{/if}
	</section>

	<section class="space-y-4">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<h2 class="mb-0">Signed-in devices</h2>
			{#if data.sessions.length > 1}
				<form method="POST" action="?/revokeOthers" use:enhance>
					<button class="btn-danger btn-sm">Sign out everywhere else</button>
				</form>
			{/if}
		</div>
		{#if form?.revokedOthers}
			<div class="alert-success" role="status">Every other device is signed out.</div>
		{/if}

		<ul class="m-0 list-none space-y-2 p-0">
			{#each data.sessions as s (s.id)}
				<li class="orb-card flex flex-wrap items-center justify-between gap-3 p-3">
					<div>
						<div class="text-white">
							{describeAgent(s.userAgent)}
							{#if s.current}<span class="badge-primary ml-2">This device</span>{/if}
						</div>
						<div class="text-sm text-orb-subtle">
							Last active {when(s.lastSeenAt)} · signed in {when(s.createdAt)}{s.ip ? ` · ${s.ip}` : ''}
						</div>
					</div>
					{#if !s.current}
						<form method="POST" action="?/revoke" use:enhance>
							<input type="hidden" name="id" value={s.id} />
							<button class="btn-ghost btn-sm">Sign out</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
</div>
