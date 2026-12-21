<script lang="ts">
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { key, users as usersIcon } from 'svelte-awesome/icons';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { ASSIGNABLE_ROLES, type AdminUserRow, type UserCounts, type UserSort } from '$lib/types/auth';
	import { canManageAdmin } from '$lib/admin';

	let {
		data,
		form
	}: {
		data: {
			q: string;
			sort: UserSort;
			dir: 'asc' | 'desc';
			page: number;
			pages: number;
			pageSize: number;
			total: number;
			users: AdminUserRow[];
			counts: UserCounts;
		};
		form: { message?: string; savedId?: string; resetId?: string } | null;
	} = $props();

	const COLUMNS: { label: string; sort?: UserSort; firstDir?: 'asc' | 'desc' }[] = [
		{ label: 'Name', sort: 'name', firstDir: 'asc' },
		{ label: 'Email', sort: 'email', firstDir: 'asc' },
		{ label: 'Primary sign-in' },
		{ label: '2FA' },
		{ label: 'Role', sort: 'role', firstDir: 'desc' },
		{ label: 'Joined', sort: 'joined', firstDir: 'desc' },
		{ label: 'Last seen', sort: 'seen', firstDir: 'desc' }
	];

	const stats = $derived([
		{ label: 'Accounts', value: data.counts.total },
		{ label: 'New today', value: data.counts.newToday },
		{ label: 'New this week', value: data.counts.newThisWeek },
		{ label: 'Active this week', value: data.counts.activeThisWeek },
		{ label: 'Guest accounts', value: data.counts.guests }
	]);

	const first = $derived(data.total === 0 ? 0 : (data.page - 1) * data.pageSize + 1);
	const last = $derived(Math.min(data.page * data.pageSize, data.total));

	/** Page numbers to show: the first, the last, and two either side of the current one. */
	const pageList = $derived.by(() => {
		const list: (number | null)[] = [];
		for (let p = 1; p <= data.pages; p++) {
			if (p === 1 || p === data.pages || Math.abs(p - data.page) <= 2) list.push(p);
			else if (list.at(-1) !== null) list.push(null);
		}
		return list;
	});

	function withParams(changes: Record<string, string | null>): string {
		const params = new URLSearchParams(page.url.searchParams);
		for (const [key, value] of Object.entries(changes)) {
			if (value === null) params.delete(key);
			else params.set(key, value);
		}
		const query = params.toString();
		return query ? `?${query}` : '?';
	}

	function sortHref(column: (typeof COLUMNS)[number]): string {
		const dir = data.sort === column.sort ? (data.dir === 'asc' ? 'desc' : 'asc') : (column.firstDir ?? 'asc');
		return withParams({ sort: column.sort ?? null, dir, page: null });
	}

	function date(value: Date | string | null): string {
		return value ? new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' }) : 'Never';
	}

	function fullDate(value: Date | string | null): string | undefined {
		return value ? new Date(value).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' }) : undefined;
	}

	const METHOD_ICONS: Record<string, string> = {
		Discord: '/images/discord-color.svg',
		'Battle.net': '/images/battlenet.svg',
		Steam: '/images/steam.svg'
	};

	/** Password first when set, then linked sign-ins in the order they were added, so the first entry is the primary. */
	function signInMethods(user: AdminUserRow): string[] {
		const providers = user.providers.map((p) => (p === 'battlenet' ? 'Battle.net' : p[0].toUpperCase() + p.slice(1)));
		return [...(user.hasPassword ? ['Password'] : []), ...providers];
	}

	const readOnly = $derived(!canManageAdmin());
</script>

<div class="flex flex-col gap-8">
	<div class="flex flex-col gap-6">
		<AdminSectionTitle icon={usersIcon} title="Accounts" />
		<dl class="admin-facts">
			{#each stats as stat (stat.label)}
				<div>
					<dt>{stat.label}</dt>
					<dd>{stat.value.toLocaleString()}</dd>
				</div>
			{/each}
		</dl>
	</div>

	<div class="flex flex-wrap items-center justify-between gap-3 border-t border-border-faint pt-8">
		<form method="GET" class="flex w-full gap-2 sm:max-w-md" data-sveltekit-keepfocus role="search">
			<input type="hidden" name="sort" value={data.sort} />
			<input type="hidden" name="dir" value={data.dir} />
			<input name="q" class="field-input py-2.5" type="search" placeholder="Search name or email" aria-label="Search users" value={data.q} />
			<button class="btn-secondary btn-lg shrink-0">Search</button>
		</form>
		<p class="m-0 text-sm text-orb-muted">
			{#if data.total}
				Showing <span class="text-white tabular-nums">{first}–{last}</span> of
				<span class="text-white tabular-nums">{data.total.toLocaleString()}</span>
			{:else}
				No accounts
			{/if}
			{#if data.q}matching "{data.q}" · <a href={withParams({ q: null, page: null })}>Clear</a>{/if}
		</p>
	</div>

	{#if form?.message}
		<div class="alert-danger" role="alert">{form.message}</div>
	{/if}

	<div class="-mt-2 overflow-x-auto">
		<table class="admin-table min-w-[60rem]">
			<thead>
				<tr>
					{#each COLUMNS as column (column.label)}
						{@const active = column.sort && data.sort === column.sort}
						<th
							scope="col"
							aria-sort={active ? (data.dir === 'asc' ? 'ascending' : 'descending') : undefined}
						>
							{#if column.sort}
								<a
									href={sortHref(column)}
									class="inline-flex items-center gap-1.5 no-underline {active ? 'text-white' : 'text-orb-muted hover:text-white'}"
									data-sveltekit-noscroll
									data-sveltekit-keepfocus
								>
									{column.label}
									<span aria-hidden="true" class={active ? '' : 'opacity-40'}>{active ? (data.dir === 'asc' ? '▲' : '▼') : '↕'}</span>
								</a>
							{:else}
								<span class="text-orb-muted">{column.label}</span>
							{/if}
						</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each data.users as user (user.id)}
					<tr>
						<td>
							<a href="/admin/dashboard/users/{user.id}" class="font-medium text-white no-underline hover:underline">{user.displayName}</a>
							{#if user.id === page.data.user?.id}<span class="text-orb-muted"> · you</span>{/if}
							{#if user.disabled}<div class="mt-0.5 text-xs text-danger">Disabled</div>{/if}
							{#if user.anonymous}<div class="mt-0.5 text-xs text-orb-muted">Guest account</div>{/if}
						</td>
						<td>
							{#if user.email}
								<span class="text-white">{user.email}</span>
								{#if !user.emailVerified}<div class="mt-0.5 text-xs text-warning">Unconfirmed</div>{/if}
							{:else}
								<span class="text-orb-subtle">No email</span>
							{/if}
						</td>
						<td class="whitespace-nowrap">
							{#if signInMethods(user).length}
								{@const methods = signInMethods(user)}
								<span class="inline-flex items-center gap-2 {methods.length > 1 ? 'text-success' : 'text-white'}" title={methods.join(', ')}>
									{#if METHOD_ICONS[methods[0]]}
										<img src={METHOD_ICONS[methods[0]]} alt="" class="size-4" />
									{:else}
										<Icon data={key} />
									{/if}
									{methods[0]}
									{#if methods.length > 1}<span class="text-orb-muted">+{methods.length - 1}</span>{/if}
								</span>
							{:else}
								<span class="text-orb-subtle">None</span>
							{/if}
						</td>
						<td class="whitespace-nowrap">
							{#if user.twoFactor && user.role === 'owner' && user.id !== page.data.user?.id}
								<span class="text-success">On</span>
							{:else if user.twoFactor}
								<form
									method="POST"
									action="?/resetTwoFactor"
									class="flex items-center gap-2"
									use:enhance={({ cancel }) => {
										if (!confirm(`Turn off two-step authentication for ${user.displayName}? They can sign in without a code until they set it up again.`)) cancel();
										return async ({ update }) => update({ reset: false });
									}}
								>
									<fieldset disabled={readOnly} class="contents">
										<input type="hidden" name="id" value={user.id} />
										<span class="text-success">On</span>
										<button class="btn-link text-sm text-danger">Reset</button>
									</fieldset>
								</form>
							{:else}
								<span class="text-orb-subtle">{form?.resetId === user.id ? 'Reset' : 'Off'}</span>
							{/if}
						</td>
						<td>
							{#if user.role === 'owner'}
								<span class="font-medium text-white" title="The owner role can't be given or changed on the site">Owner</span>
							{:else}
								<form method="POST" action="?/role" class="flex items-center gap-2" use:enhance={() => async ({ update }) => update({ reset: false })}>
									<fieldset disabled={readOnly} class="contents">
										<input type="hidden" name="id" value={user.id} />
										<select
											name="role"
											class="field-input w-32 py-1.5 capitalize"
											aria-label="Role for {user.displayName}"
											value={user.role}
											onchange={(e) => e.currentTarget.form?.requestSubmit()}
										>
											{#each ASSIGNABLE_ROLES as role (role)}
												<option value={role}>{role}</option>
											{/each}
										</select>
										{#if form?.savedId === user.id}<span class="text-xs text-success" role="status">Saved</span>{/if}
									</fieldset>
								</form>
							{/if}
							{#if Object.values(user.flags).some((on) => on !== undefined)}
								<span class="mt-1.5 flex flex-wrap gap-1">
									{#each Object.entries(user.flags) as [flag, on] (flag)}
										<span class={on ? 'badge-neutral' : 'badge-danger'} title={on ? undefined : 'Banned'}>{flag}</span>
									{/each}
								</span>
							{/if}
						</td>
						<td class="whitespace-nowrap text-white" title={fullDate(user.createdAt)}>{date(user.createdAt)}</td>
						<td class="whitespace-nowrap {user.lastSeenAt ? 'text-white' : 'text-orb-subtle'}" title={fullDate(user.lastSeenAt)}>{date(user.lastSeenAt)}</td>
					</tr>
				{:else}
					<tr>
						<td colspan={COLUMNS.length} class="py-10 text-center text-orb-muted">
							{data.q ? 'No accounts match that search.' : 'No accounts yet.'}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	{#if data.pages > 1}
		<nav class="pager" aria-label="User list pages">
			<a class="pager-btn" href={withParams({ page: String(data.page - 1) })} aria-disabled={data.page === 1} aria-label="Previous page" data-sveltekit-noscroll>◀</a>
			{#each pageList as p, i (p ?? `gap-${i}`)}
				{#if p === null}
					<span class="pager-gap">…</span>
				{:else}
					<a class="pager-btn" href={withParams({ page: String(p) })} aria-current={p === data.page ? 'page' : undefined} data-sveltekit-noscroll>{p}</a>
				{/if}
			{/each}
			<a class="pager-btn" href={withParams({ page: String(data.page + 1) })} aria-disabled={data.page === data.pages} aria-label="Next page" data-sveltekit-noscroll>▶</a>
		</nav>
	{/if}
</div>
