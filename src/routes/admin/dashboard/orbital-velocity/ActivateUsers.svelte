<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import type { SubmitFunction } from '@sveltejs/kit';
	import { users } from 'svelte-awesome/icons';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import UserFlagInput from '$lib/components/admin/UserFlagInput.svelte';
	import Pagination from '$lib/components/Pagination.svelte';
	import { FLAG_MESSAGE_DELAY_SECONDS } from '$lib/data/admin/orbotFlagMessages';
	import { FLAGS } from '$lib/types/auth';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	let saving = $state(false);
	let notice = $state<{ id: string; text: string; error: boolean } | null>(null);

	function save(id: string): SubmitFunction<{ done: string }, { message: string }> {
		return () => {
			saving = true;
			return async ({ result, update }) => {
				try {
					if (result.type === 'success' && result.data) {
						notice = { id, text: result.data.done, error: false };
						await update({ reset: false });
					} else {
						const message = result.type === 'failure' && result.data?.message;
						notice = { id, text: message || "That didn't save. Try again.", error: true };
					}
				} finally {
					saving = false;
				}
			};
		};
	}
</script>

<div class="flex flex-col gap-5 pb-8">
	<AdminSectionTitle
		icon={users}
		title="Activate Users"
		about={`Orbot waits ${FLAG_MESSAGE_DELAY_SECONDS} seconds before messaging linked Discord accounts about OV access or tester controls. Turn the flag back off to cancel.`}
	/>

	<div class="flex flex-wrap items-center justify-between gap-3">
		<form method="GET" class="flex w-full gap-2 sm:max-w-md" data-sveltekit-keepfocus role="search">
			<input
				name="q"
				class="field-input py-2.5"
				type="search"
				placeholder="Search name or email"
				aria-label="Search users"
				value={data.q}
			/>
			<button class="btn-secondary btn-lg shrink-0">Search</button>
		</form>
		<p class="m-0 text-sm text-orb-muted">
			{data.total.toLocaleString()}
			{data.total === 1 ? 'account' : 'accounts'}
			{#if data.q}matching "{data.q}" · <a href="?">Clear</a>{/if}
		</p>
	</div>

	<div class="overflow-x-auto">
		<table class="admin-table">
			<thead>
				<tr>
					<th scope="col">Name</th>
					{#each data.ovFlags as flag (flag)}
						<th scope="col" title={FLAGS[flag].description}>{FLAGS[flag].label}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each data.users as user (user.id)}
					<tr>
						<td>
							<a
								href="/admin/dashboard/users/{user.id}"
								class="font-medium text-white no-underline hover:underline">{user.displayName}</a
							>
							{#if user.id === page.data.user?.id}<span class="text-orb-muted"> · you</span>{/if}
							{#if user.disabled}<div class="text-xs text-danger">Disabled</div>{/if}
							{#if user.anonymous}<div class="text-xs text-orb-muted">Guest account</div>{/if}
							{#if user.role === 'admin'}<div class="text-xs text-orb-muted">Site admin</div>{/if}
						</td>
						{#if user.role === 'owner'}
							<td colspan={data.ovFlags.length} class="text-orb-muted">Owner · full access</td>
						{:else}
							{#each data.ovFlags as flag (flag)}
								<td>
									<form
										method="POST"
										action="/admin/dashboard/users/{user.id}?/flag"
										use:enhance={save(user.id)}
									>
										{#key notice?.id === user.id && notice.error ? notice : null}
											<UserFlagInput
												{flag}
												value={user.flags[flag]}
												name={user.displayName}
												{saving}
											/>
										{/key}
									</form>
								</td>
							{/each}
						{/if}
					</tr>
					{#if notice?.id === user.id}
						<tr>
							<td
								colspan={data.ovFlags.length + 1}
								class={notice.error ? 'text-danger' : 'text-success'}
								role={notice.error ? 'alert' : 'status'}>{notice.text}</td
							>
						</tr>
					{/if}
				{:else}
					<tr>
						<td colspan={data.ovFlags.length + 1} class="py-10 text-center text-orb-muted">
							{data.q ? 'No accounts match that search.' : 'No accounts yet.'}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<Pagination
		page={data.page}
		totalPages={data.pages}
		label="User list pages"
		href={(p) => `?page=${p}&q=${encodeURIComponent(data.q)}`}
	/>
</div>
