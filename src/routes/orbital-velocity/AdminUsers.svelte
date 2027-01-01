<script lang="ts">
	import { deserialize } from '$app/forms';
	import { page } from '$app/state';
	import { canManageAdmin } from '$lib/admin';
	import { FLAG_MESSAGE_DELAY_SECONDS } from '$lib/data/admin/orbotFlagMessages';
	import { FLAGS, OV_FLAGS, type Flag } from '$lib/types/auth';
	import type { OvAccount, OvAccountPage } from '$lib/types/ovAccounts';
	import { newUsers } from './newUsers.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import LoadingBar from './ui/LoadingBar.svelte';
	import PrevNext from './ui/PrevNext.svelte';

	interface Props {
		onclose: () => void;
	}

	let { onclose }: Props = $props();

	const TIMEOUT_MS = 15_000;
	/** Labels on a pilot's page give no rights, so they aren't managed here. */
	const SHOWN_FLAGS = OV_FLAGS.filter((flag) => !('shown' in FLAGS[flag]));
	const COLUMNS = SHOWN_FLAGS.length + 1;

	let search = $state('');
	/** What the list was last searched for. */
	let searched = $state('');
	let list = $state.raw<OvAccountPage | null>(null);
	let loading = $state(false);
	let unavailable = $state(false);
	let saving = $state(false);
	let notice = $state.raw<{ id: string; text: string; error: boolean } | null>(null);
	/** Only the last question's answer counts. */
	let asked = 0;

	async function show(q: string, number: number) {
		const mine = ++asked;
		loading = true;
		unavailable = false;
		notice = null;
		try {
			const res = await fetch(
				`/api/orbital-velocity/users?${new URLSearchParams({ q, page: String(number) })}`,
				{ signal: AbortSignal.timeout(TIMEOUT_MS) }
			);
			if (!res.ok) throw new Error(`Status ${res.status}`);
			const answer: OvAccountPage = await res.json();
			if (mine !== asked) return;
			list = answer;
			searched = q;
		} catch {
			if (mine === asked) unavailable = true;
		} finally {
			if (mine === asked) loading = false;
		}
	}

	void show('', 1).then(() => {
		if (list) void newUsers.see();
	});

	function clear() {
		search = '';
		void show('', 1);
	}

	/** Sends the change to the account page's own form action, which also writes it in the audit log. */
	async function setFlag({ id }: OvAccount, flag: Flag, value: 'on' | 'off' | 'unset') {
		saving = true;
		const form = new FormData();
		form.set('flag', flag);
		form.set('value', value);
		try {
			const res = await fetch(`/admin/dashboard/users/${id}?/flag`, {
				method: 'POST',
				headers: { accept: 'application/json', 'x-sveltekit-action': 'true' },
				body: form,
				signal: AbortSignal.timeout(TIMEOUT_MS)
			});
			const result = deserialize<{ done: string }, { message: string }>(await res.text());
			if (result.type !== 'success')
				throw new Error(result.type === 'failure' ? result.data?.message : undefined);
			const to = value === 'unset' ? undefined : value === 'on';
			if (list)
				list = {
					...list,
					users: list.users.map((user) =>
						user.id === id ? { ...user, flags: { ...user.flags, [flag]: to } } : user
					)
				};
			notice = { id, text: result.data?.done ?? 'Saved.', error: false };
		} catch (err) {
			const known = err instanceof Error && err.name === 'Error' && err.message;
			notice = { id, text: known || 'That didn’t save. Try again.', error: true };
		} finally {
			saving = false;
		}
	}
</script>

{#snippet flagInput(user: OvAccount, flag: Flag)}
	{@const info = FLAGS[flag]}
	{@const value = user.flags[flag]}
	{@const label = `${info.label} for ${user.displayName}`}
	{@const disabled = saving || !canManageAdmin()}
	{#if 'states' in info}
		<select
			class="game-field w-40"
			aria-label={label}
			{disabled}
			value={value === undefined ? 'unset' : value ? 'on' : 'off'}
			onchange={(event) => setFlag(user, flag, event.currentTarget.value as 'on' | 'off' | 'unset')}
		>
			<option value="unset">{info.states.unset}</option>
			<option value="on">{info.states.on}</option>
			<option value="off">{info.states.off}</option>
		</select>
	{:else}
		<label class="game-check">
			<input
				type="checkbox"
				role="switch"
				class="game-switch"
				aria-label={label}
				checked={value === true}
				{disabled}
				onchange={(event) => setFlag(user, flag, event.currentTarget.checked ? 'on' : 'unset')}
			/>
			{value ? 'On' : 'Off'}
		</label>
	{/if}
{/snippet}

<GameWindow title="Users" kicker="Site owner only" tone="admin" {onclose}>
	<p class="m-0 text-orb-muted">
		Orbot waits {FLAG_MESSAGE_DELAY_SECONDS} seconds before messaging someone on Discord about a flag
		you gave them. Turn the flag back off to cancel. OV admin never sends one.
	</p>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<form
			class="flex w-full gap-2 sm:max-w-md"
			role="search"
			onsubmit={(event) => {
				event.preventDefault();
				void show(search.trim(), 1);
			}}
		>
			<input
				class="game-field"
				type="search"
				placeholder="Search name or email"
				aria-label="Search users"
				bind:value={search}
			/>
			<button class="game-btn-secondary game-btn-small shrink-0">Search</button>
		</form>
		{#if list}
			<p class="m-0 text-orb-muted" role="status">
				{list.total.toLocaleString()}
				{list.total === 1 ? 'account' : 'accounts'}
				{#if searched}
					matching “{searched}”
					<button class="game-btn-secondary game-btn-small ml-2" onclick={clear}>Clear</button>
				{/if}
			</p>
		{/if}
	</div>

	{#if unavailable}
		<p class="game-error m-0" role="alert">The accounts couldn’t be loaded. Try again.</p>
	{/if}
	{#if list}
		<div class={['shrink-0 overflow-x-auto', loading && 'opacity-60']} aria-busy={loading}>
			<table class="w-full border-collapse text-left">
				<thead>
					<tr class="border-b border-border-faint text-sm text-orb-subtle">
						<th class="py-1 pr-3 font-normal" scope="col">Name</th>
						{#each SHOWN_FLAGS as flag (flag)}
							<th class="py-1 pr-3 font-normal" scope="col" title={FLAGS[flag].description}>
								{FLAGS[flag].label}
							</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each list.users as user (user.id)}
						<tr class="border-b border-border-faint">
							<td class="py-2 pr-3">
								<a
									href="/admin/dashboard/users/{user.id}"
									target="_blank"
									title="Open their account in the site's admin"
									class="wrap-anywhere">{user.displayName}</a
								>
								{#if user.id === page.data.user?.id}
									<span class="text-sm text-orb-subtle">(you)</span>
								{/if}
								{#if user.disabled}
									<div class="text-sm text-(--orb-danger)">Disabled</div>
								{/if}
								{#if user.anonymous}
									<div class="text-sm text-orb-muted">Guest account</div>
								{/if}
								{#if user.role === 'admin'}
									<div class="text-sm text-orb-muted">Site admin</div>
								{/if}
							</td>
							{#if user.role === 'owner'}
								<td colspan={SHOWN_FLAGS.length} class="py-2 pr-3 text-orb-muted">
									Owner · full access
								</td>
							{:else}
								{#key notice?.id === user.id && notice.error ? notice : null}
									{#each SHOWN_FLAGS as flag (flag)}
										<td class="py-2 pr-3">{@render flagInput(user, flag)}</td>
									{/each}
								{/key}
							{/if}
						</tr>
						{#if notice?.id === user.id}
							<tr>
								<td
									colspan={COLUMNS}
									class={['py-2', notice.error ? 'text-(--orb-danger)' : 'text-(--orb-success)']}
									role={notice.error ? 'alert' : 'status'}>{notice.text}</td
								>
							</tr>
						{/if}
					{/each}
				</tbody>
			</table>
		</div>
		{#if !list.users.length}
			<p class="game-empty">
				{searched ? 'No accounts match that search' : 'No accounts yet'}
			</p>
		{/if}
		{#if list.pages > 1}
			<PrevNext
				index={list.page - 1}
				count={list.pages}
				noun="page"
				onpick={(index) => show(searched, index + 1)}
			/>
		{/if}
	{:else if !unavailable}
		<LoadingBar label="Loading the accounts" progress={null} />
	{/if}
</GameWindow>
