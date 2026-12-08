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
	let showEmail = $state(false);
	const emailOpen = $derived(showEmail || !!form?.message);

	const TILE =
		'btn-ghost flex w-full flex-col items-center justify-center gap-2 px-2 py-5 text-center text-sm normal-case no-underline';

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

<AuthShell heading="Sign in">
	{#if form?.message ?? data.error}
		<div class="alert-danger mb-4" role="alert">{form?.message ?? data.error}</div>
	{/if}

	<p class="mb-4 text-center text-sm text-orb-muted">Choose how to log in or sign up</p>

	<div class="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
		<button type="button" class="{TILE} {emailOpen ? 'border-orb-highlight' : ''}" aria-expanded={emailOpen} aria-controls="email-login" onclick={() => (showEmail = !emailOpen)}>
			<span class="text-orb-highlight" aria-hidden="true"><Icon data={envelope} scale={2.5} /></span>
			<span>Email</span>
		</button>

		{#if data.discordEnabled}
			<a class={TILE} href={discordHref} data-sveltekit-reload>
				<img src="/images/discord-color.svg" alt="" class="size-10" />
				<span>Discord</span>
			</a>
		{:else}
			<button type="button" class={TILE} disabled title="Discord sign-in isn't set up on this server">
				<img src="/images/discord-color.svg" alt="" class="size-10" />
				<span>Discord</span>
			</button>
		{/if}

		{#if data.battleNetEnabled}
			<a class={TILE} href={battleNetHref} data-sveltekit-reload>
				<img src="/images/battlenet.svg" alt="" class="size-10" />
				<span>Battle.net</span>
			</a>
		{:else}
			<button type="button" class={TILE} disabled title="Battle.net sign-in isn't set up on this server">
				<img src="/images/battlenet.svg" alt="" class="size-10" />
				<span>Battle.net</span>
			</button>
		{/if}

		{#if data.steamEnabled}
			<a class={TILE} href={steamHref} data-sveltekit-reload>
				<img src="/images/steam.svg" alt="" class="size-10" />
				<span>Steam</span>
			</a>
		{:else}
			<button type="button" class={TILE} disabled title="Steam sign-in isn't set up on this server">
				<img src="/images/steam.svg" alt="" class="size-10" />
				<span>Steam</span>
			</button>
		{/if}

		<a role="link" class="{TILE} cursor-not-allowed" aria-disabled="true" title="Club Penguin closed in 2017">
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
		</a>
	</div>

	{#if emailOpen}
		<form
			id="email-login"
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
			<p class="m-0 text-center text-sm text-orb-muted">No account yet? <a href="/signup">Sign up with email</a></p>
		</form>
	{/if}
</AuthShell>
