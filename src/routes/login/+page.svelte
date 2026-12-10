<PageMeta title="Login" description="Sign in to your Clan Orb account." />

<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { envelope } from 'svelte-awesome/icons';
	import AuthShell from '$lib/components/AuthShell.svelte';

	let { data, form } = $props();
	let pending = $state(false);
	let launching = $state('');
	let panel = $state<'email' | 'penguin' | 'help' | null>(null);
	const open = $derived(form?.message && !panel ? 'email' : panel);
	const emailOpen = $derived(open === 'email');

	function toggle(name: 'email' | 'penguin' | 'help') {
		panel = open === name ? null : name;
	}

	const TILE =
		'btn-ghost flex w-full border-0 flex-col items-center justify-center gap-2 px-2 py-5 text-center text-sm normal-case no-underline';

	const redirectTo = $derived(page.url.searchParams.get('redirectTo'));
	const discordHref = $derived(
		redirectTo ? `/auth/discord?redirectTo=${encodeURIComponent(redirectTo)}` : '/auth/discord'
	);
	const steamHref = $derived(
		redirectTo ? `/auth/steam?redirectTo=${encodeURIComponent(redirectTo)}` : '/auth/steam'
	);
	const battleNetHref = $derived(
		redirectTo ? `/auth/battlenet?redirectTo=${encodeURIComponent(redirectTo)}` : '/auth/battlenet'
	);
</script>

<svelte:window onpageshow={() => (launching = '')} />

<AuthShell heading="Sign in">
	{#if form?.message ?? data.error}
		<div class="alert-danger mb-4" role="alert">{form?.message ?? data.error}</div>
	{/if}

	<p class="mb-4 text-center text-sm text-orb-muted">Choose how to log in or sign up</p>

	<div class="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
		<button type="button" class={TILE} aria-expanded={emailOpen} aria-controls="email-login" onclick={() => toggle('email')}>
			<span class="text-orb-highlight" aria-hidden="true"><Icon data={envelope} scale={2.5} /></span>
			<span>Email</span>
		</button>

		{#if data.discordEnabled}
			<a class={TILE} href={discordHref} data-sveltekit-reload onclick={() => (launching = 'discord')}>
				<img src="/images/discord-color.svg" alt="" class="launch-icon size-10" class:launched={launching === 'discord'} />
				<span>Discord</span>
			</a>
		{:else}
			<button type="button" class={TILE} disabled title="Discord sign-in isn't set up on this server">
				<img src="/images/discord-color.svg" alt="" class="size-10" />
				<span>Discord</span>
			</button>
		{/if}

		{#if data.battleNetEnabled}
			<a class={TILE} href={battleNetHref} data-sveltekit-reload onclick={() => (launching = 'battlenet')}>
				<img src="/images/battlenet.svg" alt="" class="launch-icon size-10" class:launched={launching === 'battlenet'} />
				<span>Battle.net</span>
			</a>
		{:else}
			<button type="button" class={TILE} disabled title="Battle.net sign-in isn't set up on this server">
				<img src="/images/battlenet.svg" alt="" class="size-10" />
				<span>Battle.net</span>
			</button>
		{/if}

		{#if data.steamEnabled}
			<a class={TILE} href={steamHref} data-sveltekit-reload onclick={() => (launching = 'steam')}>
				<img src="/images/steam.svg" alt="" class="launch-icon size-10" class:launched={launching === 'steam'} />
				<span>Steam</span>
			</a>
		{:else}
			<button type="button" class={TILE} disabled title="Steam sign-in isn't set up on this server">
				<img src="/images/steam.svg" alt="" class="size-10" />
				<span>Steam</span>
			</button>
		{/if}

		<button type="button" class={TILE} aria-expanded={open === 'penguin'} aria-controls="penguin-login" onclick={() => toggle('penguin')}>
			<svg class="size-10" viewBox="0 0 100 100" fill="none" aria-hidden="true">
				<ellipse cx="50" cy="62" rx="28" ry="32" fill="#111" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
				<ellipse cx="50" cy="68" rx="16" ry="22" fill="#fff"/>
				<circle cx="50" cy="32" r="20" fill="#111" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
				<circle cx="43" cy="27" r="4" fill="#fff"/>
				<circle cx="57" cy="27" r="4" fill="#fff"/>
				<circle cx="44" cy="27" r="2" fill="#111"/>
				<circle cx="58" cy="27" r="2" fill="#111"/>
				<ellipse cx="50" cy="36" rx="6" ry="4" fill="#f90"/>
				<ellipse cx="40" cy="93" rx="10" ry="5" fill="#f90" transform="rotate(-15 40 93)"/>
				<ellipse cx="60" cy="93" rx="10" ry="5" fill="#f90" transform="rotate(15 60 93)"/>
			</svg>
			<span>Club Penguin</span>
		</button>
	</div>

	{#if open === 'penguin'}
		<p id="penguin-login" class="panel-in m-0 text-center text-sm text-orb-muted">The penguins are not ready.</p>
	{:else if emailOpen}
		<form
			id="email-login"
			class="panel-in"
			method="POST"
			use:enhance={() => {
				pending = true;
				return async ({ update }) => {
					await update({ reset: false });
					pending = false;
				};
			}}
		>
			<div class="mb-4">
				<label class="field-label" for="email">Email</label>
				<!-- svelte-ignore a11y_autofocus -->
				<input id="email" name="email" class="field-input" type="email" autocomplete="email" required autofocus value={form?.email ?? ''} />
			</div>
			<div class="mb-2">
				<label class="field-label" for="password">Password</label>
				<input id="password" name="password" class="field-input" type="password" autocomplete="current-password" required />
			</div>
			<div class="mb-5 text-right text-sm">
				{#if page.data.emailEnabled}<a href="/forgot-password">Forgot your password?</a>{:else}<span class="text-orb-subtle" title="Email services are not available.">Forgot your password?</span>{/if}
			</div>

			<button class="btn-primary mb-4 w-full" disabled={pending}>{pending ? 'Signing in…' : 'Login'}</button>
			{#if page.data.emailEnabled}
				<p class="m-0 text-center text-sm text-orb-muted">No account yet? <a href="/signup">Sign up with email</a></p>
			{:else}
				<p class="m-0 text-center text-sm text-orb-muted">Note: Email service is disabled, sign up by mail not available currently.</p>
			{/if}
		</form>
	{:else}
		<div class="text-center text-sm">
			<button type="button" class="btn-link" aria-expanded={open === 'help'} aria-controls="login-help" onclick={() => toggle('help')}>How it works</button>
		</div>
		{#if open === 'help'}
			<div id="login-help" class="panel-in orb-card mt-3 space-y-2 text-sm text-orb-muted">
				<p class="m-0">Pick Discord, Battle.net or Steam and you'll be sent to that site to sign in. We never see your password there; it just tells us who you are.</p>
				<p class="m-0">If it's your first time, that creates a Clan Orb account for you, named after your name on that service. Next time the same button logs you straight back in, and you can link more sign-ins later from your user CP.</p>
			</div>
		{/if}
	{/if}
</AuthShell>

<style>
	.launch-icon {
		transition: transform 1.2s cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.launched {
		transform: scale(1.6);
	}

	.panel-in {
		animation: panel-in 0.2s ease-out;
	}

	@keyframes panel-in {
		from {
			opacity: 0;
			transform: translateY(-6px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.panel-in {
			animation: none;
		}

		.launch-icon {
			transition: none;
		}
	}
</style>
