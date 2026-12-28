<script lang="ts">
	import { desktop, exclamationTriangle, history, idCard, key, rocket, user } from 'svelte-awesome/icons';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { profileGames } from '$lib/data/members/games';
	import { ASSIGNABLE_ROLES, FLAG_NAMES, FLAGS } from '$lib/types/auth';
	import UserFlagInput from '$lib/components/admin/UserFlagInput.svelte';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import AuditTable from '$lib/components/admin/AuditTable.svelte';
	import type { AdminUserDetail, AuditEntry, PilotCopy } from '$lib/types/admin';
	import { describeAgent } from '$lib/userAgent';
	import { canManageAdmin } from '$lib/admin';

	let {
		account,
		activity,
		pilotCopies,
		currentSessionId,
		form
	}: { account: AdminUserDetail; activity: AuditEntry[]; pilotCopies: PilotCopy[]; currentSessionId: string | null; form: { message?: string; done?: string } | null } = $props();

	const isOwner = $derived(account.role === 'owner');
	const isSelf = $derived(account.id === page.data.user?.id);
	// Other admins can look at the owner's account but not change it.
	const locked = $derived(isOwner && !isSelf);
	const lastSeen = $derived(account.sessions.reduce<string | null>((latest, s) => (!latest || s.lastSeenAt > latest ? s.lastSeenAt : latest), null));

	let confirmDelete = $state('');


	const BUTTON = 'btn-secondary btn-lg';
	const BUTTON_PRIMARY = 'btn-primary btn-lg';
	const BUTTON_DANGER = 'btn-danger btn-lg';

	const keep = () => async ({ update }: { update: (opts?: { reset?: boolean }) => Promise<void> }) => update({ reset: false });

	function when(value: string | null): string {
		return value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : 'Never';
	}

	function providerName(provider: string): string {
		return provider === 'battlenet' ? 'Battle.net' : provider[0].toUpperCase() + provider.slice(1);
	}

	const readOnly = $derived(!canManageAdmin());

</script>


{#snippet row(label: string, value: string, empty = false)}
	<div class="admin-row">
		<dt>{label}</dt>
		<dd class={empty ? 'text-orb-subtle' : ''}>{value}</dd>
	</div>
{/snippet}

{#snippet fieldLabel(id: string, text: string)}
	<label for={id} class="admin-field-label">{text}</label>
{/snippet}

<div class="flex flex-col">
	<header class="flex flex-col gap-5 pb-8">
		<nav aria-label="Breadcrumb" class="flex min-w-0 items-center gap-2 text-sm">
			<a href="/admin/dashboard/users" class="inline-flex items-center gap-1.5 text-orb-muted no-underline hover:text-white">
				<span aria-hidden="true">←</span> Users
			</a>
			<span class="text-orb-subtle" aria-hidden="true">/</span>
			<span class="truncate text-white" aria-current="page">{account.displayName}</span>
		</nav>
		<div class="flex flex-wrap items-center gap-4">
			<span class="flex size-14 shrink-0 items-center justify-center rounded-full border border-border-default bg-bg-deep text-xl font-semibold text-white" aria-hidden="true">
				{account.displayName[0]?.toUpperCase()}
			</span>
			<div class="min-w-0">
				<p class="m-0 truncate text-2xl font-semibold text-white" role="heading" aria-level="2">{account.displayName}</p>
				<p class="m-0 text-sm text-orb-muted">
					{#if isSelf}This is you · {/if}{account.anonymous ? 'Guest account' : 'Account'} made {when(account.createdAt)}
				</p>
			</div>
		</div>
		<dl class="admin-facts admin-facts-small">
			{#each [
				{ label: 'Role', value: account.role, tone: 'text-white capitalize' },
				{ label: 'Flags', value: Object.entries(account.flags).filter(([, on]) => on).map(([flag]) => flag).join(', ') || 'None', tone: 'text-white' },
				{ label: 'Status', value: account.disabledAt ? 'Disabled' : 'Active', tone: account.disabledAt ? 'text-danger' : 'text-success' },
				{ label: 'Email', value: !account.email ? 'None' : account.emailVerified ? 'Confirmed' : 'Unconfirmed', tone: !account.email ? 'text-orb-subtle' : account.emailVerified ? 'text-success' : 'text-warning' },
				{ label: 'Last seen', value: lastSeen ? when(lastSeen) : 'Not signed in', tone: lastSeen ? 'text-white' : 'text-orb-subtle' }
			] as fact (fact.label)}
				<div>
					<dt>{fact.label}</dt>
					<dd class={fact.tone}>{fact.value}</dd>
				</div>
			{/each}
		</dl>
	</header>

	{#if account.disabledAt}
		<div class="alert-danger mb-6" role="status">
			Disabled on {when(account.disabledAt)}{account.disabledReason ? `: ${account.disabledReason.replace(/([^.!?])$/, '$1.')}` : '.'} This account can't sign in.
		</div>
	{/if}
	{#if form?.message}
		<div class="alert-danger mb-6" role="alert">{form.message}</div>
	{:else if form?.done}
		<div class="alert-success mb-6" role="status">{form.done}</div>
	{/if}

		<section class="admin-section">
			<AdminSectionTitle icon={user} title="Account details" about={locked ? "Only the owner can change the owner's details." : 'Name and email, and what this account can do.'} />
			<div class="flex max-w-xl flex-col gap-6">
				<form method="POST" action="?/account" use:enhance={keep}>
					<fieldset disabled={readOnly} class="contents">
						<fieldset class="m-0 flex flex-col gap-5 border-0 p-0 disabled:opacity-60" disabled={locked}>
							<div>
								{@render fieldLabel('detail-name', 'Display name')}
								<input id="detail-name" name="displayName" class="field-input" required minlength="3" maxlength="24" value={account.displayName} />
							</div>
							<div>
								{@render fieldLabel('detail-email', 'Email')}
								<input id="detail-email" name="email" type="email" class="field-input" value={account.email ?? ''} />
								<p class="m-0 mt-1.5 text-sm text-orb-muted">
									{#if account.email}
										Changing it means it has to be confirmed again.
									{:else}
										No email on this account.
									{/if}
								</p>
							</div>
							<div><button class={BUTTON_PRIMARY}>Save details</button></div>
						</fieldset>
					</fieldset>
				</form>

				<div class="border-t border-border-faint pt-6">
					{#if isOwner}
						<p class="m-0 text-sm font-medium text-white">Role</p>
						<p class="m-0 mt-1.5 text-sm text-white">Owner <span class="text-orb-muted">· can't be given or changed on the site</span></p>
					{:else}
						<form method="POST" action="?/role" use:enhance={keep}>
							<fieldset disabled={readOnly} class="contents">
								{@render fieldLabel('detail-role', 'Role')}
								<div class="flex gap-2">
									<select id="detail-role" name="role" class="field-input w-44 capitalize" value={account.role}>
										{#each ASSIGNABLE_ROLES as role (role)}
											<option value={role}>{role}</option>
										{/each}
									</select>
									<button class="{BUTTON} shrink-0">Change role</button>
								</div>
							</fieldset>
						</form>
					{/if}
				</div>

				<div class="border-t border-border-faint pt-6">
					<p class="m-0 text-sm font-medium text-white">Flags</p>
					{#if isOwner}
						<p class="m-0 mt-1.5 text-sm text-orb-muted">The owner can already do everything flags give.</p>
					{:else}
						<p class="m-0 mt-1.5 text-sm text-orb-muted">Extra rights on top of the role. Admins have them all already.</p>
						<ul class="m-0 mt-4 flex list-none flex-col gap-4 p-0">
							{#each FLAG_NAMES as flag (flag)}
								{@const info = FLAGS[flag]}
								<li>
									<form method="POST" action="?/flag" use:enhance={keep} class="flex flex-wrap items-center justify-between gap-3">
										<div class="min-w-0 flex-1">
											<p class="m-0 text-sm text-white">{info.label} <span class="text-xs text-orb-subtle">{flag}</span></p>
											<p class="m-0 text-sm text-orb-muted">{info.description}</p>
										</div>
										<UserFlagInput {flag} value={account.flags[flag]} />
									</form>
								</li>
							{/each}
						</ul>
					{/if}
				</div>
			</div>
		</section>

		<section class="admin-section">
			<AdminSectionTitle icon={key} title="Sign-in" about="How this account signs in, and its two-step authentication." />
			<dl class="admin-rows">
				{@render row('Password', account.hasPassword ? 'Set' : 'None', !account.hasPassword)}
				{#each account.linked as link (link.provider)}
					<div class="admin-row py-2">
						<dt>{providerName(link.provider)}</dt>
						<dd class="flex flex-wrap items-center justify-between gap-3">
							<span class="text-white">{link.username ?? 'Linked'} <span class="text-orb-muted">· linked {when(link.linkedAt)}</span></span>
							{#if !locked}
								<form
									method="POST"
									action="?/unlink"
									use:enhance={({ cancel }) => {
										if (!confirm(`Unlink ${providerName(link.provider)} from ${account.displayName}?${link.provider === 'battlenet' ? ' Their WoW characters come off their profile.' : ''}`)) cancel();
										return keep();
									}}
								>
									<fieldset disabled={readOnly} class="contents">
										<input type="hidden" name="provider" value={link.provider} />
										<button class={BUTTON}>Unlink</button>
									</fieldset>
								</form>
							{/if}
						</dd>
					</div>
				{:else}
					{@render row('Linked accounts', 'None', true)}
				{/each}
				<div class="admin-row">
					<dt>Two-step</dt>
					<dd class="flex flex-wrap items-center gap-x-4 gap-y-2">
						{#if account.twoFactor}
							<span class="font-medium text-success">On</span>
							<span class="text-orb-muted">{account.recoveryCodesLeft} recovery codes left</span>
							{#if !locked}
								<form
									method="POST"
									action="?/resetTwoFactor"
									use:enhance={({ cancel }) => {
										if (!confirm(`Turn off two-step authentication for ${account.displayName}?`)) cancel();
										return keep();
									}}
								>
									<fieldset disabled={readOnly} class="contents">
										<button class="{BUTTON} text-danger">Reset 2FA</button>
									</fieldset>
								</form>
							{/if}
						{:else}
							<span class="text-orb-subtle">Off</span>
						{/if}
					</dd>
				</div>
			</dl>
		</section>

	<section class="admin-section">
		<div class="flex flex-col items-start gap-4">
			<AdminSectionTitle
				icon={desktop}
				title="Signed-in devices"
				about={account.sessions.length
					? `${account.sessions.length} ${account.sessions.length === 1 ? 'device' : 'devices'} signed in.`
					: 'Not signed in anywhere.'}
			/>
			{#if account.sessions.length && !locked}
				<form method="POST" action="?/revokeAll" use:enhance={keep}>
					<fieldset disabled={readOnly} class="contents">
						<button class={BUTTON}>{isSelf ? 'Sign out other devices' : 'Sign out everywhere'}</button>
					</fieldset>
				</form>
			{/if}
		</div>
		{#if account.sessions.length}
			<div class="min-w-0 overflow-x-auto">
				<table class="admin-table min-w-[36rem]">
					<thead>
						<tr class="border-b border-border-faint text-left text-xs uppercase tracking-wider text-orb-muted">
							<th class="py-3 pr-4 font-normal">Device</th>
							<th class="px-4 py-3 font-normal">IP address</th>
							<th class="px-4 py-3 font-normal">Signed in</th>
							<th class="px-4 py-3 font-normal">Last used</th>
							<th class="py-3 font-normal"><span class="sr-only">Actions</span></th>
						</tr>
					</thead>
					<tbody>
						{#each account.sessions as s (s.id)}
							<tr class="border-b border-border-faint last:border-b-0">
								<td class="py-3 pr-4 font-medium text-white">{describeAgent(s.userAgent)}</td>
								<td class="px-4 py-3 font-mono text-orb-highlight">{s.ip ?? '—'}</td>
								<td class="px-4 py-3 whitespace-nowrap text-white">{when(s.createdAt)}</td>
								<td class="px-4 py-3 whitespace-nowrap text-white">{when(s.lastSeenAt)}</td>
								<td class="py-3 text-right">
									{#if locked}
										<span></span>
									{:else if s.id === currentSessionId}
										<span class="text-sm text-orb-muted">This device</span>
									{:else}
										<form method="POST" action="?/revokeSession" use:enhance={keep}>
											<fieldset disabled={readOnly} class="contents">
												<input type="hidden" name="session" value={s.id} />
												<button class={BUTTON}>Sign out</button>
											</fieldset>
										</form>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</section>

	<section class="admin-section">
		<div class="flex flex-col items-start gap-3">
			<AdminSectionTitle
				icon={idCard}
				title="Profile"
				about={locked ? "Only the owner can change the owner's profile." : 'Their games, in-game names and who can see their profile. WoW characters come from Battle.net.'}
			/>
			{#if !account.anonymous}<a href="/members/{account.handle}" class="text-sm">View public profile →</a>{/if}
		</div>
		<div class="flex max-w-xl flex-col gap-6">
			{#if account.anonymous}
				<p class="m-0 text-sm text-orb-muted">Guest accounts don't have a profile.</p>
			{:else}
				<form method="POST" action="?/profile" use:enhance={keep}>
					<fieldset disabled={readOnly} class="contents">
						<fieldset class="m-0 flex flex-col gap-5 border-0 p-0 disabled:opacity-60" disabled={locked}>
							<fieldset class="m-0 border-0 p-0">
								<legend class="mb-2 text-sm font-medium text-white">Games they play</legend>
								<div class="grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
									{#each profileGames as game (game.id)}
										<label class="check">
											<input type="checkbox" class="check-input" name="games" value={game.id} checked={account.profile.games.includes(game.id)} />
											{game.name}
										</label>
									{/each}
								</div>
							</fieldset>
							<div class="grid gap-4 sm:grid-cols-2">
								<div>
									{@render fieldLabel('detail-tribes', 'Tribes name')}
									<input id="detail-tribes" name="tribesName" class="field-input" maxlength="40" value={account.profile.tribesName ?? ''} />
								</div>
								<div>
									{@render fieldLabel('detail-gta', 'GTA Online crew')}
									<input id="detail-gta" name="gtaCrew" class="field-input" maxlength="40" value={account.profile.gtaCrew ?? ''} />
								</div>
							</div>
							<fieldset class="m-0 border-0 p-0">
								<legend class="mb-2 text-sm font-medium text-white">Who can see it</legend>
								<div class="flex flex-wrap gap-x-6 gap-y-1.5">
									<label class="check"><input type="radio" class="check-input" name="visibility" value="public" checked={account.profile.visibility === 'public'} /> Anyone</label>
									<label class="check"><input type="radio" class="check-input" name="visibility" value="members" checked={account.profile.visibility === 'members'} /> Signed-in people only</label>
									<label class="check"><input type="radio" class="check-input" name="visibility" value="private" checked={account.profile.visibility === 'private'} /> Invisible, only them and admins</label>
								</div>
							</fieldset>
							<div><button class={BUTTON_PRIMARY}>Save profile</button></div>
						</fieldset>
					</fieldset>
				</form>
			{/if}
			<dl class="m-0 border-t border-border-faint pt-2">
			{@render row(
				'WoW characters',
				account.characters.length
					? `${account.characters.length} · ${account.characters.slice(0, 6).map((c) => `${c.name} (${c.level})`).join(', ')}${account.characters.length > 6 ? '…' : ''}`
					: 'None',
				!account.characters.length
			)}
			</dl>
		</div>
	</section>

	{#if pilotCopies.length}
		<section class="admin-section">
			<AdminSectionTitle icon={rocket} title="Orbital Velocity pilot" about="Earlier copies of their save: the newest few, the last one of each day for two weeks, and one they sent in from their browser, if any." />
			<div class="min-w-0 overflow-x-auto">
				<table class="admin-table min-w-[40rem]">
					<thead>
						<tr>
							<th>Saved</th>
							<th>Day</th>
							<th>Credits</th>
							<th>Ship</th>
							<th>Where</th>
							<th>Played</th>
							<th><span class="sr-only">Actions</span></th>
						</tr>
					</thead>
					<tbody>
						{#each pilotCopies as copy (copy.id)}
							<tr>
								<td class="whitespace-nowrap text-white">
									{when(copy.createdAt)}
									{#if copy.replaced}<span class="block text-xs text-orb-muted">Before a restore</span>{/if}
									{#if copy.sentAt}
										<span class="block text-xs text-warning">Sent in by them {when(copy.sentAt)}</span>
										{#if copy.sentFrom}<span class="block text-xs text-orb-muted">From {copy.sentFrom}, an account that's gone</span>{/if}
									{/if}
								</td>
								<td class="text-white">{copy.day}</td>
								<td class="whitespace-nowrap text-white">{copy.credits.toLocaleString()}</td>
								<td class="text-white">{copy.ship}</td>
								<td class="text-white">{copy.place}</td>
								<td class="whitespace-nowrap text-white">{Math.floor(copy.minutes / 60)} h {copy.minutes % 60} min</td>
								<td class="text-right">
									{#if !locked}
										<form
											method="POST"
											action="?/restorePilot"
											use:enhance={({ cancel }) => {
												if (!confirm(`Put ${account.displayName}'s pilot back to ${when(copy.createdAt)}? What they have now is kept as a copy.`)) cancel();
												return keep();
											}}
										>
											<fieldset disabled={readOnly} class="contents">
												<input type="hidden" name="copy" value={copy.id} />
												<button class={BUTTON}>Restore</button>
											</fieldset>
										</form>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>
	{/if}

	<section class="admin-section-wide">
		<div class="flex flex-wrap items-end justify-between gap-3">
			<AdminSectionTitle icon={history} title="Recent activity" />
			<a href="/admin/dashboard/audit?q={encodeURIComponent(account.displayName)}" class="text-sm">Full history →</a>
		</div>
		<AuditTable entries={activity} />
	</section>

	{#if !isOwner && !isSelf}
		<section class="admin-section">
			<AdminSectionTitle icon={exclamationTriangle} title="Danger zone" about="These affect whether the person can use the site at all." danger />
			<div class="flex max-w-xl flex-col gap-8 border-l-2 border-danger/60 pl-6">
				{#if account.disabledAt}
					<form method="POST" action="?/enable" class="flex flex-wrap items-center justify-between gap-4" use:enhance={keep}>
						<fieldset disabled={readOnly} class="contents">
							<div>
								<p class="m-0 text-sm font-medium text-white">Enable account</p>
								<p class="m-0 mt-1 text-sm text-orb-muted">Let this account sign in again.</p>
							</div>
							<button class={BUTTON}>Enable account</button>
						</fieldset>
					</form>
				{:else}
					<form
						method="POST"
						action="?/disable"
						class="flex flex-col gap-3"
						use:enhance={({ cancel }) => {
							if (!confirm(`Disable ${account.displayName}? They'll be signed out everywhere and can't sign in until enabled again.`)) cancel();
							return keep();
						}}
					>
						<fieldset disabled={readOnly} class="contents">
							<div>
								<p class="m-0 text-sm font-medium text-white">Disable account</p>
								<p class="m-0 mt-1 text-sm text-orb-muted">Signs them out everywhere and blocks sign-in. Nothing is deleted, and it can be undone.</p>
							</div>
							<div class="flex flex-wrap gap-2">
								<label for="detail-reason" class="sr-only">Reason</label>
								<input id="detail-reason" name="reason" class="field-input max-w-md" maxlength="200" placeholder="Reason (only admins see this)" />
								<button class="{BUTTON_DANGER} shrink-0">Disable account</button>
							</div>
						</fieldset>
					</form>
				{/if}

				<form method="POST" action="?/delete" class="flex flex-col gap-3" use:enhance>
					<fieldset disabled={readOnly} class="contents">
						<div>
							<p class="m-0 text-sm font-medium text-white">Delete account</p>
							<p class="m-0 mt-1 text-sm text-orb-muted">
								Removes the account, its sign-ins, devices, profile and characters for good. Type
								<span class="font-medium text-white">{account.displayName}</span> to confirm.
							</p>
						</div>
						<div class="flex flex-wrap gap-2">
							<label for="detail-confirm" class="sr-only">Type the display name to confirm</label>
							<input id="detail-confirm" name="confirm" class="field-input max-w-md" autocomplete="off" bind:value={confirmDelete} />
							<button class="{BUTTON_DANGER} shrink-0" disabled={confirmDelete.trim().toLowerCase() !== account.displayName.toLowerCase()}>Delete account</button>
						</div>
					</fieldset>
				</form>
			</div>
		</section>
	{/if}
</div>
