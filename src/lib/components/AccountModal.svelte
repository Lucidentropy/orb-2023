<script lang="ts">
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { envelope } from 'svelte-awesome/icons';
	import { fade, scale } from 'svelte/transition';
	import { afterNavigate, goto, invalidateAll, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { ACCOUNT_TABS, accountModal, tabFromHash } from '$lib/stores/account.svelte';
	import { profileGames } from '$lib/data/members/games';
	import { describeAgent } from '$lib/userAgent';
	import { roleAtLeast, type AccountData } from '$lib/types/auth';
	import type { ProfileSettings } from '$lib/types/members';

	const NOTICES: Record<string, { ok: boolean; text: string }> = {
		welcome: { ok: true, text: 'Your account is ready. Check your email for a link to confirm your address.' },
		reset: { ok: true, text: 'Your password is changed, and every other device is signed out.' },
		discord_linked: { ok: true, text: 'Discord is linked. You can sign in with it now.' },
		discord_failed: { ok: false, text: "Linking Discord didn't go through. Try again." },
		discord_linked_elsewhere: { ok: false, text: 'That Discord account is already linked to a different Orb account.' },
		steam_linked: { ok: true, text: 'Steam is linked.' },
		steam_failed: { ok: false, text: "Linking Steam didn't go through. Try again." },
		steam_linked_elsewhere: { ok: false, text: 'That Steam account is already linked to a different Orb account.' },
		battlenet_linked: { ok: true, text: 'Battle.net is linked, and your WoW characters are on your profile.' },
		battlenet_failed: { ok: false, text: "Linking Battle.net didn't go through. Try again." },
		battlenet_linked_elsewhere: { ok: false, text: 'That Battle.net account is already linked to a different Orb account.' },
		recovery_used: { ok: true, text: "You signed in with a recovery code. Each one works once, so make new ones if you're running low." }
	};

	let data = $state<AccountData | null>(null);
	let loadFailed = $state(false);
	let busy = $state(false);
	let message = $state<{ ok: boolean; text: string } | null>(null);
	let displayName = $state('');
	let passwords = $state({ current: '', password: '', confirm: '' });
	let deleting = $state(false);
	let deleteConfirm = $state('');
	let setup = $state<{ secret: string; qr: string } | null>(null);
	let recoveryCodes = $state<string[] | null>(null);
	let twoStepCode = $state('');
	let changingEmail = $state(false);
	let newEmail = $state('');
	let profileForm = $state<ProfileSettings>({ games: [], tribesName: null, gtaCrew: null, visibility: 'public' });

	const EMAIL_OFF = 'Email services are not available.';

	const signedIn = $derived(!!page.data.user);
	const emailOn = $derived(page.data.emailEnabled !== false);
	const discord = $derived(data?.linked.find((a) => a.provider === 'discord'));
	const battleNet = $derived(data?.linked.find((a) => a.provider === 'battlenet'));
	const providerLabel = (p: string) => (p === 'battlenet' ? 'Battle.net' : p[0].toUpperCase() + p.slice(1));
	const steam = $derived(data?.linked.find((a) => a.provider === 'steam'));
	const steamHref = $derived(`/auth/steam?redirectTo=${encodeURIComponent(page.url.pathname)}`);
	const battleNetHref = $derived(`/auth/battlenet?redirectTo=${encodeURIComponent(page.url.pathname)}`);
	const memberSince = $derived(
		data ? new Date(data.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : ''
	);

	async function load() {
		loadFailed = false;
		try {
			const res = await fetch('/api/account');
			if (!res.ok) throw new Error(`status ${res.status}`);
			data = (await res.json()) as AccountData;
			displayName = data.displayName;
			profileForm = { ...data.profile, games: [...data.profile.games] };
		} catch {
			loadFailed = true;
		}
	}

	async function act(action: string, fields: Record<string, unknown> = {}) {
		busy = true;
		try {
			const res = await fetch('/api/account', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ action, ...fields })
			});
			const result = (await res.json().catch(() => null)) as ({ ok: boolean; message: string } & Record<string, unknown>) | null;
			if (!result) message = { ok: false, text: 'Something went wrong. Try again.' };
			else message = result.message ? { ok: result.ok, text: result.message } : null;
			if (result?.ok && action === 'deleteAccount') {
				close();
				await goto('/', { invalidateAll: true });
				return result;
			}
			if (result?.ok) {
				if (action === 'password') passwords = { current: '', password: '', confirm: '' };
				await Promise.all([load(), invalidateAll()]);
			}
			return result;
		} finally {
			busy = false;
		}
	}

	async function startTwoStep() {
		const result = await act('twoFactorStart');
		if (result?.ok) setup = { secret: String(result.secret), qr: String(result.qr) };
	}

	async function twoStep(action: 'twoFactorConfirm' | 'recoveryCodes' | 'twoFactorDisable') {
		const result = await act(action, { code: twoStepCode });
		if (!result?.ok) return;
		twoStepCode = '';
		setup = null;
		if (Array.isArray(result.recoveryCodes)) recoveryCodes = result.recoveryCodes as string[];
	}

	function showTab(tab: (typeof ACCOUNT_TABS)[number]['id']) {
		accountModal.tab = tab;
		message = null;
	}

	function close() {
		accountModal.open = false;
		message = null;
		deleting = false;
		deleteConfirm = '';
		setup = null;
		recoveryCodes = null;
		twoStepCode = '';
		changingEmail = false;
		newEmail = '';
		if (tabFromHash(location.hash)) history.replaceState(history.state, '', location.pathname + location.search);
	}

	// Redirects after sign-up, a reset or Discord linking land on `?notice=…#account…`.
	function checkUrl() {
		const tab = tabFromHash(location.hash);
		if (!tab) return;
		accountModal.tab = tab;
		accountModal.open = true;
		const notice = NOTICES[page.url.searchParams.get('notice') ?? ''];
		if (notice) {
			message = notice;
			const url = new URL(page.url);
			url.searchParams.delete('notice');
			replaceState(url, page.state);
		}
	}

	afterNavigate(checkUrl);

	$effect(() => {
		if (accountModal.open && signedIn) load();
		if (!accountModal.open) data = null;
	});

	function when(date: string): string {
		return new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	}
</script>

<svelte:window onkeydown={(e) => accountModal.open && e.key === 'Escape' && close()} onhashchange={checkUrl} />

{#if accountModal.open}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4" transition:fade={{ duration: 150 }}>
		<div class="overlay" role="presentation" onclick={close}></div>
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="account-modal-title"
			class="orb-card relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto text-orb-highlight"
			transition:scale={{ start: 0.96, duration: 150 }}
		>
			<button type="button" class="btn-link absolute top-3 right-3 text-orb-muted hover:text-white" aria-label="Close" onclick={close}>✕</button>

			{#if !signedIn}
				<h3 id="account-modal-title" class="m-0 text-xl text-white">Your account</h3>
				<p class="body-secondary mt-4">You're not signed in.</p>
				<div class="flex gap-2">
					<a href="/login" class="btn btn-primary no-underline" onclick={close}>Log in</a>
					<a href="/signup" class="btn btn-secondary no-underline" onclick={close}>Sign up</a>
				</div>
			{:else}
				<div class="flex items-center gap-3 pr-6">
					{#if page.data.user?.avatarUrl}
						<img src={page.data.user.avatarUrl} alt="" class="size-9 rounded-full" />
					{/if}
					<h3 id="account-modal-title" class="m-0 truncate text-xl text-white">{page.data.user?.displayName}</h3>
				</div>

				<div class="tabs mt-4" role="tablist">
					{#each ACCOUNT_TABS as tab (tab.id)}
						<button type="button" class="tab" role="tab" aria-selected={accountModal.tab === tab.id} onclick={() => showTab(tab.id)}>
							{tab.label}
						</button>
					{/each}
				</div>

				<div class="mt-4 space-y-5">
					{#if message}
						<div class={message.ok ? 'alert-success' : 'alert-danger'} role={message.ok ? 'status' : 'alert'}>{message.text}</div>
					{/if}

					{#if loadFailed}
						<div class="alert-danger" role="alert">Couldn't load your account. <button type="button" class="btn-link underline" onclick={load}>Try again</button></div>
					{:else if !data}
						<p class="body-secondary">Loading…</p>
					{:else if accountModal.tab === 'account'}
						{#if data.anonymous}
							<div class="alert-info">
								This is a guest account. <a href="/signup" onclick={close}>Sign up</a> or link Discord or Battle.net to keep it.
							</div>
						{:else if data.email && !data.emailVerified && !changingEmail}
							<div class="alert-warning flex flex-wrap items-center justify-between gap-3">
								<span>{data.email} isn't confirmed yet.</span>
								<fieldset class="m-0 flex gap-2 border-0 p-0 disabled:opacity-50" disabled={!emailOn}>
									<button type="button" class="btn-secondary btn-sm" disabled={busy} onclick={() => act('resendVerification')}>Send a new link</button>
									<button type="button" class="btn-ghost btn-sm" onclick={() => { changingEmail = true; newEmail = ''; }}>Use a different email</button>
								</fieldset>
							</div>
						{/if}

						{#if !data.anonymous && (!data.email || changingEmail)}
							<form onsubmit={async (e) => { e.preventDefault(); if ((await act('addEmail', { email: newEmail }))?.ok) { changingEmail = false; newEmail = ''; } }}>
								<fieldset class="border-0 p-0 disabled:opacity-50" disabled={!emailOn}>
								<label for="account-add-email" class="field-label">{changingEmail ? 'New email' : 'Add an email'}</label>
								<div class="flex gap-2">
									<input id="account-add-email" type="email" class="field-input" autocomplete="email" required bind:value={newEmail} />
									<button class="btn-primary shrink-0" disabled={busy}>{changingEmail ? 'Send link' : 'Add'}</button>
									{#if changingEmail}<button type="button" class="btn-ghost shrink-0" onclick={() => (changingEmail = false)}>Cancel</button>{/if}
								</div>
								<p class="field-hint">
									{emailOn ? 'Lets you sign in with a password too, and get back in if you ever lose access to Discord or Battle.net.' : EMAIL_OFF}
								</p>
								</fieldset>
							</form>
						{/if}

						<dl class="grid grid-cols-[6rem_1fr] gap-y-2 border-t border-border-faint pt-4 text-sm">
							{#if data.email}
								<dt class="text-orb-muted">Email</dt>
								<dd>
									{data.email}
									<span class={data.emailVerified ? 'badge-success ml-2' : 'badge-warning ml-2'}>
										{data.emailVerified ? 'Confirmed' : 'Not confirmed'}
									</span>
								</dd>
							{/if}
							<dt class="text-orb-muted">Role</dt>
							<dd class="capitalize">{data.role}</dd>
							<dt class="text-orb-muted">Joined</dt>
							<dd>{memberSince}</dd>
							<dt class="text-orb-muted">Profile</dt>
							<dd><a href="/members/{data.handle}" onclick={close}>View your profile</a></dd>
						</dl>
					{:else if accountModal.tab === 'profile'}
						{#if data.anonymous}
							<p class="body-secondary">Guest accounts don't have a profile. <a href="/signup" onclick={close}>Sign up</a> or link Discord or Battle.net to get one.</p>
						{:else}
							<form class="mb-6 border-b border-border-faint pb-6" onsubmit={(e) => { e.preventDefault(); act('displayName', { displayName }); }}>
								<label for="account-display-name" class="field-label">Display name</label>
								<div class="flex gap-2">
									<input id="account-display-name" class="field-input" required minlength="3" maxlength="24" bind:value={displayName} />
									<button class="btn-primary shrink-0" disabled={busy}>Save</button>
								</div>
								<p class="field-hint">Shown on your profile and in games.</p>
							</form>
							<form class="space-y-4" onsubmit={(e) => { e.preventDefault(); act('profile', { ...profileForm }); }}>
								<fieldset class="border-0 p-0">
									<legend class="field-label">Who can see your profile</legend>
									<label class="check"><input type="radio" class="check-input" bind:group={profileForm.visibility} value="public" /> Anyone</label>
									<label class="check"><input type="radio" class="check-input" bind:group={profileForm.visibility} value="members" /> Only people signed in to the site</label>
								</fieldset>
								<fieldset class="border-0 p-0">
									<legend class="field-label">Games you play</legend>
									<ul class="m-0 list-none divide-y divide-border-faint p-0">
										{#each profileGames as game (game.id)}
											<li class="grid min-h-11 grid-cols-[1fr_12rem] items-center gap-3 py-1">
												<label class="check"><input type="checkbox" class="check-input" bind:group={profileForm.games} value={game.id} /> {game.name}</label>
												{#if game.id === 'starsiege-tribes'}
													<input class="field-input py-1.5" maxlength="40" placeholder="Tribes name" aria-label="Tribes name" bind:value={profileForm.tribesName} />
												{:else if game.id === 'gta-5-online'}
													<input class="field-input py-1.5" maxlength="40" placeholder="Crew" aria-label="GTA Online crew" bind:value={profileForm.gtaCrew} />
												{/if}
											</li>
										{/each}
									</ul>
								</fieldset>
								<div class="flex justify-end">
									<button class="btn-primary" disabled={busy}>Save profile</button>
								</div>
							</form>
						{/if}
					{:else if accountModal.tab === 'security'}
						{#if !data.anonymous}
							<div class="space-y-3 {data.email ? 'border-t border-border-faint pt-4' : ''}">
								<p class="section-label">Two-step sign-in</p>
								{#if recoveryCodes}
									<div class="alert-warning">
										Save these recovery codes somewhere safe. If you lose your phone, each one gets you in once. They won't be shown again.
									</div>
									<ul class="m-0 grid list-none grid-cols-2 gap-x-6 gap-y-1 p-0 font-mono text-white">
										{#each recoveryCodes as code (code)}<li>{code}</li>{/each}
									</ul>
									<button type="button" class="btn-secondary btn-sm" onclick={() => (recoveryCodes = null)}>I've saved them</button>
								{:else if setup}
									<p class="body-secondary">
										Scan this with an authenticator app such as Google Authenticator, Authy or 1Password, then enter the 6-digit code it shows.
									</p>
									<img src={setup.qr} alt="QR code for your authenticator app" class="size-44 rounded bg-white p-1" />
									<p class="text-sm text-orb-subtle">
										Can't scan it? Enter this key instead:
										<span class="font-mono text-orb-highlight">{setup.secret.match(/.{1,4}/g)?.join(' ')}</span>
									</p>
									<form class="flex flex-wrap gap-2" onsubmit={(e) => { e.preventDefault(); twoStep('twoFactorConfirm'); }}>
										<input class="field-input w-36 font-mono tracking-widest" aria-label="Code from your app" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required bind:value={twoStepCode} />
										<button class="btn-primary" disabled={busy}>Turn on</button>
										<button type="button" class="btn-ghost" onclick={() => { setup = null; twoStepCode = ''; }}>Cancel</button>
									</form>
								{:else if data.twoFactor}
									<p class="body-secondary">
										<span class="badge-success mr-2">On</span>
										Signing in asks for a code from your app. {data.recoveryCodesLeft} recovery {data.recoveryCodesLeft === 1 ? 'code' : 'codes'} left.
									</p>
									<form class="flex flex-wrap gap-2" onsubmit={(e) => e.preventDefault()}>
										<input class="field-input w-36 font-mono tracking-widest" aria-label="Code from your app or a recovery code" autocomplete="one-time-code" maxlength="12" required bind:value={twoStepCode} />
										<button type="button" class="btn-secondary" disabled={busy || !twoStepCode} onclick={() => twoStep('recoveryCodes')}>New recovery codes</button>
										<button type="button" class="btn-danger" disabled={busy || !twoStepCode} onclick={() => twoStep('twoFactorDisable')}>Turn off</button>
									</form>
									<p class="field-hint">Enter a current code to make new recovery codes or turn this off.</p>
								{:else}
									<p class="body-secondary">Also ask for a code from an authenticator app whenever you sign in.</p>
									<button type="button" class="btn-secondary btn-sm" disabled={busy} onclick={startTwoStep}>Set up</button>
								{/if}
							</div>
						{/if}

						<div class="space-y-2 border-t border-border-faint pt-4">
							<div class="flex flex-wrap items-center justify-between gap-3">
								<p class="section-label m-0">Signed-in devices</p>
								{#if data.sessions.length > 1}
									<button type="button" class="btn-danger btn-sm" disabled={busy} onclick={() => act('revokeOthers')}>Sign out everywhere else</button>
								{/if}
							</div>
							<ul class="m-0 list-none divide-y divide-border-faint p-0">
								{#each data.sessions as s (s.id)}
									<li class="flex flex-wrap items-center justify-between gap-3 py-2">
										<div>
											<div class="text-sm text-white">
												{describeAgent(s.userAgent)}
												{#if s.current}<span class="badge-primary ml-2">This device</span>{/if}
											</div>
											<div class="text-xs text-orb-subtle">
												Last active {when(s.lastSeenAt)}{s.ip ? ` · ${s.ip}` : ''}
											</div>
										</div>
										{#if !s.current}
											<button type="button" class="btn-ghost btn-sm" disabled={busy} onclick={() => act('revoke', { id: s.id })}>Sign out</button>
										{/if}
									</li>
								{/each}
							</ul>
						</div>

						<div class="space-y-3 border-t border-border-faint pt-4">
							<p class="section-label">Delete account</p>
							{#if !deleting}
								<p class="body-secondary">Removes your account, sign-ins and devices for good.</p>
								<button type="button" class="btn-danger btn-sm" onclick={() => (deleting = true)}>Delete my account</button>
							{:else}
								<form class="space-y-3" onsubmit={(e) => { e.preventDefault(); act('deleteAccount', { confirm: deleteConfirm }); }}>
									<div class="alert-danger">This can't be undone.</div>
									<div>
										<label for="account-delete-confirm" class="field-label">
											{data.hasPassword ? 'Your password' : 'Type your display name'}
										</label>
										<input
											id="account-delete-confirm"
											type={data.hasPassword ? 'password' : 'text'}
											class="field-input"
											autocomplete={data.hasPassword ? 'current-password' : 'off'}
											required
											bind:value={deleteConfirm}
										/>
									</div>
									<div class="flex gap-2">
										<button class="btn-danger" disabled={busy}>Delete my account</button>
										<button type="button" class="btn-ghost" onclick={() => { deleting = false; deleteConfirm = ''; }}>Cancel</button>
									</div>
								</form>
							{/if}
						</div>
					{:else}
						{#if data.hasPassword || data.linked.length}
							<p class="mb-3 text-sm text-orb-muted">
								Your primary login is via <span class="text-white">{data.hasPassword ? 'email and password' : providerLabel(data.linked[0].provider)}</span>.
								{#if (data.hasPassword ? 1 : 0) + data.linked.length === 1}It's your only way in, so link another below in case you lose access to it.{/if}
							</p>
						{/if}
						<ul class="m-0 list-none divide-y divide-border-faint p-0">
							<li class="py-3">
								<details>
									<summary class="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
										<div class="flex items-center gap-3">
											<span class="flex size-6 justify-center text-orb-highlight" aria-hidden="true"><Icon data={envelope} scale={1.3} /></span>
											<div>
												<div class="text-white">Email and password</div>
												<div class="text-sm text-orb-subtle">
													{#if data.email}{data.email} · {data.hasPassword ? 'password set' : 'no password'}{:else}No email added{/if}
												</div>
											</div>
										</div>
										<span class="btn-secondary btn-sm">Manage</span>
									</summary>
									{#if data.email}
										<fieldset class="mt-3 space-y-3 border-0 p-0 disabled:opacity-50" disabled={!emailOn}>
											{#if !emailOn}<p class="field-hint">{EMAIL_OFF}</p>{/if}
											{#if data.hasPassword}
												<form class="space-y-3" onsubmit={(e) => { e.preventDefault(); act('password', passwords); }}>
													<div>
														<label for="account-current" class="field-label">Current password</label>
														<input id="account-current" type="password" class="field-input" autocomplete="current-password" required bind:value={passwords.current} />
													</div>
													<div>
														<label for="account-new" class="field-label">New password</label>
														<input id="account-new" type="password" class="field-input" autocomplete="new-password" required minlength="8" bind:value={passwords.password} />
													</div>
													<div>
														<label for="account-confirm" class="field-label">New password again</label>
														<input id="account-confirm" type="password" class="field-input" autocomplete="new-password" required minlength="8" bind:value={passwords.confirm} />
													</div>
													<button class="btn-primary" disabled={busy}>Change password</button>
												</form>
											{:else}
												<p class="body-secondary">Add a password to also sign in with {data.email}.</p>
												<button type="button" class="btn-secondary" disabled={busy} onclick={() => act('setPassword')}>Email me a link to set a password</button>
											{/if}
										</fieldset>
													{:else}
										<p class="mt-3 text-sm text-orb-muted">Add an email on the Account tab first.</p>
									{/if}
								</details>
							</li>
							<li class="flex flex-wrap items-center justify-between gap-3 py-3">
								<div class="flex items-center gap-3">
									<img src="/images/discord-color.svg" alt="" class="size-6" />
									<div>
										<div class="text-white">Discord</div>
										<div class="text-sm text-orb-subtle">{discord ? `Linked as ${discord.username ?? 'unknown'}` : 'Not linked'}</div>
									</div>
								</div>
								{#if discord}
									<button type="button" class="btn-ghost btn-sm" disabled={busy} onclick={() => act('unlinkDiscord')}>Unlink</button>
								{:else if data.discordEnabled}
									<a href="/auth/discord?redirectTo={encodeURIComponent(page.url.pathname)}" class="btn btn-secondary btn-sm no-underline" data-sveltekit-reload>Link Discord</a>
								{:else}
									<span class="text-sm text-orb-subtle">Not set up on this server</span>
								{/if}
							</li>
							<li class="flex flex-wrap items-center justify-between gap-3 py-3">
								<div class="flex items-center gap-3">
									<img src="/images/battlenet.svg" alt="" class="size-6" />
									<div>
										<div class="text-white">Battle.net</div>
										<div class="text-sm text-orb-subtle">
											{#if battleNet}
												Linked as {battleNet.username ?? 'unknown'} · {data.characterCount} WoW {data.characterCount === 1 ? 'character' : 'characters'}
											{:else}
												Sign in with it, and list your WoW characters on your profile
											{/if}
										</div>
									</div>
								</div>
								{#if battleNet}
									<div class="flex gap-2">
										<a href={battleNetHref} class="btn btn-secondary btn-sm no-underline" data-sveltekit-reload>Refresh characters</a>
										<button type="button" class="btn-ghost btn-sm" disabled={busy} onclick={() => act('unlinkBattleNet')}>Unlink</button>
									</div>
								{:else if data.battleNetEnabled}
									<a href={battleNetHref} class="btn btn-secondary btn-sm no-underline" data-sveltekit-reload>Link Battle.net</a>
								{:else}
									<span class="text-sm text-orb-subtle">Not set up on this server</span>
								{/if}
							</li>
							<li class="flex flex-wrap items-center justify-between gap-3 py-3">
								<div class="flex items-center gap-3">
									<img src="/images/steam.svg" alt="" class="size-6" />
									<div>
										<div class="text-white">Steam</div>
										<div class="text-sm text-orb-subtle">
											{#if steam}Linked as {steam.username ?? 'unknown'}{:else}Sign in with it{/if}
										</div>
									</div>
								</div>
								{#if steam}
									<button type="button" class="btn-ghost btn-sm" disabled={busy} onclick={() => act('unlinkSteam')}>Unlink</button>
								{:else if data.steamEnabled}
									<a href={steamHref} class="btn btn-secondary btn-sm no-underline" data-sveltekit-reload>Link Steam</a>
								{:else}
									<span class="text-sm text-orb-subtle">Not set up on this server</span>
								{/if}
							</li>
						</ul>
					{/if}
				</div>

				{#if accountModal.tab === 'account'}
				<div class="mt-6 flex items-center justify-between gap-3 border-t border-border-faint pt-4">
					{#if roleAtLeast(page.data.user?.role, 'admin')}
						<a href="/admin/dashboard" class="text-sm" onclick={close}>Admin dashboard</a>
					{:else}
						<span></span>
					{/if}
					<form method="POST" action="/logout">
						<button class="btn-ghost btn-sm">Log out</button>
					</form>
				</div>
				{/if}
			{/if}
		</div>
	</div>
{/if}
