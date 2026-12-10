<script lang="ts">
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { caretDown, check, desktop, envelope, eye, gamepad, idCard, link, shield, signOut, trash, unlink, user } from 'svelte-awesome/icons';
	import { fade, scale } from 'svelte/transition';
	import { afterNavigate, goto, invalidate, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { ACCOUNT_TABS, accountModal, tabFromHash } from '$lib/stores/account.svelte';
	import { profileGames } from '$lib/data/members/games';
	import { describeAgent } from '$lib/userAgent';
	import type { AccountData } from '$lib/types/auth';
	import type { ProfileSettings } from '$lib/types/members';

	const NOTICES: Record<string, { ok: boolean; text: string }> = {
		sign_in_again: { ok: false, text: 'Sign out and sign in again before changing linked accounts.' },
		verification_failed: { ok: false, text: 'Your account is ready. Email delivery failed. Use Resend verification to try again.' },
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
	let showKey = $state(false);
	let recoveryCodes = $state<string[] | null>(null);
	let twoStepCode = $state('');
	let changingEmail = $state(false);
	let newEmail = $state('');
	let profileForm = $state<ProfileSettings>({ games: [], tribesName: null, gtaCrew: null, visibility: 'public' });

	const EMAIL_OFF = 'Email services are not available.';
	const HEADER_NOTICE_MAX = 40;

	const signedIn = $derived(!!page.data.user);
	const emailOn = $derived(page.data.emailEnabled !== false);
	const discord = $derived(data?.linked.find((a) => a.provider === 'discord'));
	const battleNet = $derived(data?.linked.find((a) => a.provider === 'battlenet'));
	const steam = $derived(data?.linked.find((a) => a.provider === 'steam'));
	const steamHref = $derived(`/auth/steam?redirectTo=${encodeURIComponent(page.url.pathname)}`);
	const battleNetHref = $derived(`/auth/battlenet?redirectTo=${encodeURIComponent(page.url.pathname)}`);
	const headerNotice = $derived(message?.ok && message.text.length <= HEADER_NOTICE_MAX ? message : null);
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

	let profileSaveTimer: ReturnType<typeof setTimeout> | undefined;

	/** Saves profile settings shortly after the last change, so quick clicks share one save. */
	function queueProfileSave(delay = 600, closeAfter?: HTMLElement) {
		clearTimeout(profileSaveTimer);
		profileSaveTimer = setTimeout(async () => {
			if ((await act('profile', { ...profileForm }))?.ok && closeAfter) closeSection(closeAfter);
		}, delay);
	}

	/** Fades out the expanded section holding `el`, then collapses it. */
	function closeSection(el: HTMLElement) {
		const details = el.closest('details');
		if (!details) return;
		const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
		details.classList.add('closing');
		setTimeout(() => {
			details.open = false;
			details.classList.remove('closing');
		}, delay);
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
				if (data) {
					Object.assign(data, result.updated);
					if (action === 'displayName') displayName = data.displayName;
					if (['password', 'revokeOthers', 'twoFactorConfirm'].includes(action)) data.sessions = data.sessions.filter(s => s.current);
					if (action === 'revoke') data.sessions = data.sessions.filter(s => s.current || s.id !== fields.id);
					if (action.startsWith('unlink')) {
						const provider = action.slice('unlink'.length).toLowerCase();
						data.linked = data.linked.filter(a => a.provider !== provider);
						if (provider === 'battlenet') data.characterCount = 0;
					}
					if (Array.isArray(result.recoveryCodes)) {
						data.twoFactor = true;
						data.recoveryCodesLeft = result.recoveryCodes.length;
					}
					if (action === 'twoFactorDisable') { data.twoFactor = false; data.recoveryCodesLeft = 0; }
				}
				if (action === 'displayName') await invalidate('account:identity');
				if (['displayName', 'profile', 'unlinkBattleNet'].includes(action)) await invalidate('members:profiles');
			}
			return result;
		} finally {
			busy = false;
		}
	}

	async function startTwoStep() {
		const result = await act('twoFactorStart');
		if (result?.ok) {
			setup = { secret: String(result.secret), qr: String(result.qr) };
			showKey = false;
		}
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
		if (!headerNotice) return;
		const shown = headerNotice;
		const timer = setTimeout(() => {
			if (message === shown) message = null;
		}, 3000);
		return () => clearTimeout(timer);
	});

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
				<div class="relative flex items-center gap-3 pr-6">
					{#if page.data.user?.avatarUrl}
						<img src={page.data.user.avatarUrl} alt="" class="size-9 rounded-full" />
					{/if}
					<h3 id="account-modal-title" class="m-0 truncate text-2xl text-white">{page.data.user?.displayName}</h3>
					<div class="pointer-events-none absolute left-1/2 -translate-x-1/2 text-sm whitespace-nowrap text-success" role="status">
						{#if headerNotice}<span class="saved-glow" transition:fade={{ duration: 300 }}>{headerNotice.text}</span>{/if}
					</div>
				</div>

				<div class="tabs mt-4" role="tablist">
					{#each ACCOUNT_TABS as tab (tab.id)}
						<button type="button" class="tab" role="tab" aria-selected={accountModal.tab === tab.id} onclick={() => showTab(tab.id)}>
							{tab.label}
						</button>
					{/each}
					<form method="POST" action="/logout" class="ml-auto">
						<button class="tab inline-flex items-center gap-1.5 font-bold"><Icon data={signOut} scale={0.9} />Log out</button>
					</form>
				</div>

				<div class="mt-4 space-y-5">
					{#if message && !headerNotice}
						<div class={message.ok ? 'alert-success' : 'alert-danger'} role={message.ok ? 'status' : 'alert'}>{message.text}</div>
					{/if}

					{#if loadFailed}
						<div class="alert-danger" role="alert">Couldn't load your account. <button type="button" class="btn-link underline" onclick={() => load()}>Try again</button></div>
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

						{#if (data.hasPassword ? 1 : 0) + data.linked.length === 1}
							<p class="mb-3 text-sm text-orb-muted">It's your only way in, so link another below in case you lose access to it.</p>
						{/if}
						<ul class="m-0 list-none divide-y divide-border-faint p-0">
							{#if !data.anonymous}
								<li class="-mx-2 rounded px-2 py-3 transition-colors hover:bg-orb-highlight/5 has-[details[open]]:bg-orb-highlight/5">
									<details class="group" open={!!setup || !!recoveryCodes}>
										<summary class="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
											<div class="flex items-center gap-3">
												<span class="flex size-6 justify-center text-orb-highlight" aria-hidden="true"><Icon data={shield} scale={1.3} /></span>
												<div>
													<div class="flex items-center gap-1.5 font-bold text-white">Two-Step Authentication<span class="inline-flex transition-transform group-open:rotate-180" aria-hidden="true"><Icon data={caretDown} scale={0.8} /></span></div>
													<div class="text-sm text-orb-subtle group-open:hidden">{data.twoFactor ? 'On' : 'Off'}</div>
												</div>
											</div>
										</summary>
										<div class="mt-3 space-y-3">
											{#if recoveryCodes}
												<div class="alert-warning">
													Save these recovery codes somewhere safe. If you lose your phone, each one gets you in once. They won't be shown again.
												</div>
												<ul class="m-0 grid list-none grid-cols-2 gap-x-6 gap-y-1 p-0 font-mono text-white">
													{#each recoveryCodes as code (code)}<li>{code}</li>{/each}
												</ul>
												<div class="flex justify-center pt-3"><button type="button" class="btn-secondary" onclick={() => (recoveryCodes = null)}>I've saved them</button></div>
											{:else if setup}
												<p class="body-secondary">
													Scan this with an authenticator app such as Google Authenticator, Authy or 1Password, then enter the 6-digit code it shows.
												</p>
												<img src={setup.qr} alt="QR code for your authenticator app" class="qr-glow mx-auto block size-44 rounded" />
												{#if showKey}
													<p class="text-center text-sm text-orb-subtle">
														Can't scan it? Enter this key instead:
														<span class="font-mono whitespace-nowrap text-orb-highlight">{setup.secret.match(/.{1,4}/g)?.join(' ')}</span>
													</p>
												{/if}
												<form class="flex flex-wrap justify-center gap-2" onsubmit={(e) => { e.preventDefault(); twoStep('twoFactorConfirm'); }}>
													<input class="field-input w-36 font-mono tracking-widest" aria-label="Code from your app" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required bind:value={twoStepCode} oninput={(e) => { if (!busy && e.currentTarget.value.replace(/\D/g, '').length === 6) e.currentTarget.form?.requestSubmit(); }} />
													<div class="flex gap-2">
														<button class="btn-primary" disabled={busy}>Turn on</button>
														<button type="button" class="btn-ghost" onclick={() => { setup = null; twoStepCode = ''; }}>Cancel</button>
														{#if !showKey}<button type="button" class="btn-ghost" onclick={() => (showKey = true)}>Show Key</button>{/if}
													</div>
												</form>
											{:else if data.twoFactor}
												<p class="body-secondary">
													<span class="saved-glow mr-1 inline-flex items-center gap-1.5 font-bold text-success"><Icon data={check} scale={0.9} />Active.</span>
													{data.recoveryCodesLeft} recovery {data.recoveryCodesLeft === 1 ? 'code' : 'codes'} left.
												</p>
												<form class="flex flex-wrap justify-center gap-2" onsubmit={(e) => e.preventDefault()}>
													<input class="field-input w-36 font-mono tracking-widest" aria-label="Code from your app or a recovery code" autocomplete="one-time-code" maxlength="12" required bind:value={twoStepCode} />
													<div class="flex gap-2">
														<button type="button" class="btn-secondary" disabled={busy || !twoStepCode} onclick={() => twoStep('recoveryCodes')}>New recovery codes</button>
														<button type="button" class="btn-danger" disabled={busy || !twoStepCode} onclick={() => twoStep('twoFactorDisable')}>Turn off</button>
													</div>
												</form>
												<p class="field-hint">Enter a current code to make new recovery codes or turn this off.</p>
											{:else}
												<p class="body-secondary">Ask for a code from an authenticator app whenever you sign in.</p>
												<div class="flex justify-center"><button type="button" class="btn-primary" disabled={busy} onclick={startTwoStep}>Set up</button></div>
											{/if}
										</div>
									</details>
								</li>
							{/if}
							<li class="-mx-2 rounded px-2 py-3 transition-colors hover:bg-orb-highlight/5 has-[details[open]]:bg-orb-highlight/5">
								<details class="group">
									<summary class="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
										<div class="flex items-center gap-3">
											<span class="flex size-6 justify-center text-orb-highlight" aria-hidden="true"><Icon data={envelope} scale={1.3} /></span>
											<div>
												<div class="flex items-center gap-1.5 font-bold text-white">Email and Password<span class="inline-flex transition-transform group-open:rotate-180" aria-hidden="true"><Icon data={caretDown} scale={0.8} /></span></div>
												<div class="text-sm text-orb-subtle group-open:hidden">
													{#if data.email}{data.email}{#if data.emailVerified}<span class="ml-1 text-success" title="Confirmed"><Icon data={check} scale={0.8} /><span class="sr-only">Confirmed</span></span>{/if} · {data.hasPassword ? 'password' : 'no password'}{:else}No email added{/if}
												</div>
											</div>
										</div>
									</summary>
									{#if data.email}
										<fieldset class="mt-3 space-y-3 border-0 p-0 disabled:opacity-50" disabled={!emailOn}>
											{#if !emailOn}<p class="field-hint">Password cannot be updated while email services are offline.</p>{/if}
											{#if data.hasPassword}
												<form class="space-y-3" onsubmit={async (e) => { e.preventDefault(); const form = e.currentTarget; if ((await act('password', passwords))?.ok) closeSection(form); }}>
													<div>
														<label for="account-current" class="mb-1 block text-sm text-orb-muted">Current password</label>
														<input id="account-current" type="password" class="field-input" autocomplete="current-password" required bind:value={passwords.current} />
													</div>
													<div>
														<label for="account-new" class="mb-1 block text-sm text-orb-muted">New password</label>
														<input id="account-new" type="password" class="field-input" autocomplete="new-password" required minlength="8" bind:value={passwords.password} />
													</div>
													<div>
														<label for="account-confirm" class="mb-1 block text-sm text-orb-muted">New password again</label>
														<input id="account-confirm" type="password" class="field-input" autocomplete="new-password" required minlength="8" bind:value={passwords.confirm} />
													</div>
													<div class="flex justify-center"><button class="btn-primary" disabled={busy}>Change password</button></div>
												</form>
											{:else}
												<p class="body-secondary">Add a password to also sign in with {data.email}.</p>
												<div class="flex justify-center"><button type="button" class="btn-secondary" disabled={busy} onclick={() => act('setPassword')}>Email me a link to set a password</button></div>
											{/if}
										</fieldset>
									{:else}
										<p class="mt-3 text-sm text-orb-muted">Add an email above first.</p>
									{/if}
								</details>
							</li>
							<li class="-mx-2 rounded px-2 py-3 transition-colors hover:bg-orb-highlight/5 has-[details[open]]:bg-orb-highlight/5">
								<details class="group">
									<summary class="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
										<div class="flex items-center gap-3">
											<span class="flex size-6 justify-center text-orb-highlight" aria-hidden="true"><Icon data={link} scale={1.3} /></span>
											<div>
												<div class="flex items-center gap-1.5 font-bold text-white">Connected Services<span class="inline-flex transition-transform group-open:rotate-180" aria-hidden="true"><Icon data={caretDown} scale={0.8} /></span></div>
												<div class="text-sm text-orb-subtle group-open:hidden">Other ways to log in</div>
											</div>
										</div>
									</summary>
									<ul class="m-0 mt-3 list-none divide-y divide-border-faint p-0">
										<li class="flex flex-wrap items-center justify-between gap-3 py-3">
											<div class="flex items-center gap-3">
												<img src="/images/discord-color.svg" alt="" class="size-6" />
												<div>
													<div class="font-bold text-white">Discord</div>
													<div class="text-sm text-orb-subtle">{#if discord}Linked as <span class="text-white">{discord.username ?? 'unknown'}</span>{:else}Not linked{/if}</div>
												</div>
											</div>
											{#if discord}
												<button type="button" class="btn-ghost btn-sm inline-flex items-center gap-1.5" disabled={busy} onclick={() => act('unlinkDiscord')}><Icon data={unlink} scale={0.8} />Unlink</button>
											{:else if data.discordEnabled}
												<a href="/auth/discord?redirectTo={encodeURIComponent(page.url.pathname)}" class="btn btn-secondary btn-sm inline-flex items-center gap-1.5 no-underline" data-sveltekit-reload><Icon data={link} scale={0.8} />Link Discord</a>
											{:else}
												<span class="text-sm text-orb-subtle">Not set up on this server</span>
											{/if}
										</li>
										<li class="flex flex-wrap items-center justify-between gap-3 py-3">
											<div class="flex items-center gap-3">
												<img src="/images/battlenet.svg" alt="" class="size-6" />
												<div>
													<div class="text-white">
														<span class="font-bold">Battle.net</span>
														{#if battleNet}<a href={battleNetHref} class="ml-2 text-sm" title="Refresh your WoW characters" data-sveltekit-reload>Refresh</a>{/if}
													</div>
													<div class="text-sm text-orb-subtle">
														{#if battleNet}
															Linked as <span class="text-white">{battleNet.username ?? 'unknown'}</span> · {data.characterCount} WoW {data.characterCount === 1 ? 'character' : 'characters'}
														{:else}
															Sign in with it, and list your WoW characters on your profile
														{/if}
													</div>
												</div>
											</div>
											{#if battleNet}
												<button type="button" class="btn-ghost btn-sm inline-flex items-center gap-1.5" disabled={busy} onclick={() => act('unlinkBattleNet')}><Icon data={unlink} scale={0.8} />Unlink</button>
											{:else if data.battleNetEnabled}
												<a href={battleNetHref} class="btn btn-secondary btn-sm inline-flex items-center gap-1.5 no-underline" data-sveltekit-reload><Icon data={link} scale={0.8} />Link Battle.net</a>
											{:else}
												<span class="text-sm text-orb-subtle">Not set up on this server</span>
											{/if}
										</li>
										<li class="flex flex-wrap items-center justify-between gap-3 py-3">
											<div class="flex items-center gap-3">
												<img src="/images/steam.svg" alt="" class="size-6" />
												<div>
													<div class="font-bold text-white">Steam</div>
													<div class="text-sm text-orb-subtle">
														{#if steam}Linked as <span class="text-white">{steam.username ?? 'unknown'}</span>{:else}Sign in with it{/if}
													</div>
												</div>
											</div>
											{#if steam}
												<button type="button" class="btn-ghost btn-sm inline-flex items-center gap-1.5" disabled={busy} onclick={() => act('unlinkSteam')}><Icon data={unlink} scale={0.8} />Unlink</button>
											{:else if data.steamEnabled}
												<a href={steamHref} class="btn btn-secondary btn-sm inline-flex items-center gap-1.5 no-underline" data-sveltekit-reload><Icon data={link} scale={0.8} />Link Steam</a>
											{:else}
												<span class="text-sm text-orb-subtle">Not set up on this server</span>
											{/if}
										</li>
									</ul>
								</details>
							</li>
							<li class="-mx-2 rounded px-2 py-3 transition-colors hover:bg-orb-highlight/5 has-[details[open]]:bg-orb-highlight/5">
								<details class="group">
									<summary class="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
										<div class="flex items-center gap-3">
											<span class="flex size-6 justify-center text-orb-highlight" aria-hidden="true"><Icon data={desktop} scale={1.3} /></span>
											<div>
												<div class="flex items-center gap-1.5 font-bold text-white">Signed-In Devices<span class="inline-flex transition-transform group-open:rotate-180" aria-hidden="true"><Icon data={caretDown} scale={0.8} /></span></div>
												<div class="text-sm text-orb-subtle group-open:hidden">{data.sessions.length} {data.sessions.length === 1 ? 'device' : 'devices'}</div>
											</div>
										</div>
									</summary>
									<div class="mt-3 space-y-3">
										<ul class="m-0 list-none divide-y divide-border-faint p-0">
											{#each data.sessions as s (s.id)}
												<li class="flex flex-wrap items-center justify-between gap-3 py-2">
													<div>
														<div class="text-sm text-white">{describeAgent(s.userAgent)}</div>
														<div class="text-xs text-orb-subtle">
															Last active {when(s.lastSeenAt)}{s.ip ? ` · ${s.ip}` : ''}
														</div>
													</div>
													{#if !s.current}
														<button type="button" class="btn-ghost btn-sm" disabled={busy} onclick={() => act('revoke', { id: s.id })}>Sign out</button>
													{:else}
														<span class="text-sm text-orb-subtle">This device</span>
													{/if}
												</li>
											{/each}
										</ul>
										{#if data.sessions.length > 1}
											<div class="flex justify-center"><button type="button" class="btn-danger" disabled={busy} onclick={() => act('revokeOthers')}>Sign out everywhere else</button></div>
										{/if}
									</div>
								</details>
							</li>
							{#if data.role !== 'owner'}
								<li class="-mx-2 rounded px-2 py-3 transition-colors hover:bg-orb-highlight/5 has-[details[open]]:bg-orb-highlight/5">
									<details class="group" open={deleting}>
										<summary class="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
											<div class="flex items-center gap-3">
												<span class="flex size-6 justify-center text-orb-highlight" aria-hidden="true"><Icon data={trash} scale={1.3} /></span>
												<div>
													<div class="flex items-center gap-1.5 font-bold text-white">Delete Account<span class="inline-flex transition-transform group-open:rotate-180" aria-hidden="true"><Icon data={caretDown} scale={0.8} /></span></div>
												</div>
											</div>
										</summary>
										<div class="mt-3 space-y-3">
											{#if !deleting}
												<p class="body-secondary">Removes your account, sign-ins and devices for good.</p>
												<div class="flex justify-center"><button type="button" class="btn-danger" onclick={() => (deleting = true)}>Delete my account</button></div>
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
													<div class="flex justify-center gap-2">
														<button class="btn-danger" disabled={busy}>Delete my account</button>
														<button type="button" class="btn-ghost" onclick={() => { deleting = false; deleteConfirm = ''; }}>Cancel</button>
													</div>
												</form>
											{/if}
										</div>
									</details>
								</li>
							{/if}
						</ul>
					{:else}
						{#if data.anonymous}
							<p class="body-secondary">Guest accounts don't have a profile. <a href="/signup" onclick={close}>Sign up</a> or link Discord or Battle.net to get one.</p>
						{:else}
							<ul class="m-0 list-none divide-y divide-border-faint p-0">
								<li class="-mx-2 rounded transition-colors hover:bg-orb-highlight/5">
									<a href="/members/{data.handle}" class="flex items-center gap-3 px-2 py-3 no-underline" onclick={close}>
										<span class="flex size-6 justify-center text-orb-highlight" aria-hidden="true"><Icon data={idCard} scale={1.3} /></span>
										<div>
											<div class="font-bold text-white">View Your Profile</div>
											<div class="text-sm text-orb-subtle">View your public profile page</div>
										</div>
									</a>
								</li>
								<li class="-mx-2 rounded px-2 py-3 transition-colors hover:bg-orb-highlight/5 has-[details[open]]:bg-orb-highlight/5">
									<details class="group">
										<summary class="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
											<div class="flex items-center gap-3">
												<span class="flex size-6 justify-center text-orb-highlight" aria-hidden="true"><Icon data={user} scale={1.3} /></span>
												<div>
													<div class="flex items-center gap-1.5 font-bold text-white">Display Name<span class="inline-flex transition-transform group-open:rotate-180" aria-hidden="true"><Icon data={caretDown} scale={0.8} /></span></div>
													<div class="text-sm text-orb-subtle group-open:hidden">{page.data.user?.displayName}</div>
												</div>
											</div>
										</summary>
										<form class="mt-3" onsubmit={async (e) => { e.preventDefault(); const form = e.currentTarget; if ((await act('displayName', { displayName }))?.ok) closeSection(form); }}>
											<label for="account-display-name" class="sr-only">Display name</label>
											<div class="flex gap-2">
												<input id="account-display-name" class="field-input" required minlength="3" maxlength="24" bind:value={displayName} />
												<button class="btn-primary shrink-0" disabled={busy}>Save</button>
											</div>
											<p class="field-hint">Shown on your profile and in games.</p>
										</form>
									</details>
								</li>
								<li class="-mx-2 rounded px-2 py-3 transition-colors hover:bg-orb-highlight/5 has-[details[open]]:bg-orb-highlight/5">
									<details class="group">
										<summary class="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
											<div class="flex items-center gap-3">
												<span class="flex size-6 justify-center text-orb-highlight" aria-hidden="true"><Icon data={eye} scale={1.3} /></span>
												<div>
													<div class="flex items-center gap-1.5 font-bold text-white">Profile Visibility<span class="inline-flex transition-transform group-open:rotate-180" aria-hidden="true"><Icon data={caretDown} scale={0.8} /></span></div>
													<div class="text-sm text-orb-subtle group-open:hidden">{profileForm.visibility === 'members' ? 'Only people signed in to the site' : profileForm.visibility === 'private' ? 'Invisible, only you and admins' : 'Anyone'}</div>
												</div>
											</div>
										</summary>
										<form class="mt-3 space-y-4" onsubmit={(e) => e.preventDefault()} onchange={(e) => queueProfileSave(400, e.currentTarget)}>
											<fieldset class="flex flex-col gap-3 border-0 p-0">
												<legend class="sr-only">Who can see your profile</legend>
												<label class="check"><input type="radio" class="check-input" bind:group={profileForm.visibility} value="public" /> Anyone</label>
												<label class="check"><input type="radio" class="check-input" bind:group={profileForm.visibility} value="members" /> Only people signed in to the site</label>
												<label class="check"><input type="radio" class="check-input" bind:group={profileForm.visibility} value="private" /> Invisible, only you and admins</label>
											</fieldset>
										</form>
									</details>
								</li>
								<li class="-mx-2 rounded px-2 py-3 transition-colors hover:bg-orb-highlight/5 has-[details[open]]:bg-orb-highlight/5">
									<details class="group">
										<summary class="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
											<div class="flex items-center gap-3">
												<span class="flex size-6 justify-center text-orb-highlight" aria-hidden="true"><Icon data={gamepad} scale={1.3} /></span>
												<div>
													<div class="flex items-center gap-1.5 font-bold text-white">Games You Play<span class="inline-flex transition-transform group-open:rotate-180" aria-hidden="true"><Icon data={caretDown} scale={0.8} /></span></div>
													<div class="text-sm text-orb-subtle group-open:hidden">{profileForm.games.length} {profileForm.games.length === 1 ? 'game' : 'games'}</div>
												</div>
											</div>
										</summary>
										<form class="mt-3 space-y-3" onsubmit={(e) => { e.preventDefault(); queueProfileSave(0); }} onchange={() => queueProfileSave()}>
											<ul class="m-0 list-none divide-y divide-border-faint p-0">
												{#each profileGames as game (game.id)}
													<li class="grid min-h-10 grid-cols-[1fr_12rem] items-center gap-3 py-0.5">
														<label class="check"><input type="checkbox" class="check-input" bind:group={profileForm.games} value={game.id} /> {game.name}</label>
														{#if game.id === 'starsiege-tribes'}
															<input class="field-input py-1.5" maxlength="40" placeholder="Tribes name" aria-label="Tribes name" bind:value={profileForm.tribesName} />
														{:else if game.id === 'gta-5-online'}
															<input class="field-input py-1.5" maxlength="40" placeholder="Crew" aria-label="GTA Online crew" bind:value={profileForm.gtaCrew} />
														{/if}
													</li>
												{/each}
											</ul>
										</form>
									</details>
								</li>
							</ul>
						{/if}
					{/if}
				</div>

				{#if accountModal.tab === 'account'}
					<div class="mt-5 flex items-center justify-between gap-3 border-t border-border-faint pt-4 text-xs text-orb-subtle">
						<span>{#if memberSince}Joined {memberSince}{/if}</span>
						<span class="capitalize">{page.data.user?.role}</span>
					</div>
				{/if}
			{/if}
		</div>
	</div>
{/if}

<style>
	.qr-glow {
		box-shadow: 0 0 16px color-mix(in srgb, var(--orb-highlight) 40%, transparent);
	}

	.saved-glow {
		text-shadow: 0 0 8px currentColor;
	}

	details > :not(summary) {
		padding-left: 2.25rem;
	}

	details[open] > :not(summary) {
		animation: panel-in 0.2s ease-out;
	}

	details:global(.closing) > :not(summary) {
		animation: panel-out 0.2s ease-in forwards;
	}

	@keyframes panel-out {
		to {
			opacity: 0;
			transform: translateY(-6px);
		}
	}

	@keyframes panel-in {
		from {
			opacity: 0;
			transform: translateY(-6px);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		details[open] > :not(summary),
		details:global(.closing) > :not(summary) {
			animation: none;
		}
	}
</style>
