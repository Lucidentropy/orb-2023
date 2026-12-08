<script lang="ts">
	import { page } from '$app/state';
	import { history } from 'svelte-awesome/icons';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import AuditTable from '$lib/components/admin/AuditTable.svelte';
	import { ADMIN_AUDIT_ACTIONS, AUDIT_ACTIONS, type AuditAction } from '$lib/data/admin/auditActions';
	import type { AuditEntry } from '$lib/types/admin';

	let {
		data
	}: {
		data: { entries: AuditEntry[]; total: number; action: string | null; q: string; page: number; pages: number; pageSize: number };
	} = $props();

	const accountActions = (Object.keys(AUDIT_ACTIONS) as AuditAction[]).filter((a) => !ADMIN_AUDIT_ACTIONS.includes(a));
	const first = $derived(data.total === 0 ? 0 : (data.page - 1) * data.pageSize + 1);
	const last = $derived(Math.min(data.page * data.pageSize, data.total));

	function withPage(p: number): string {
		const params = new URLSearchParams(page.url.searchParams);
		params.set('page', String(p));
		return `?${params}`;
	}
</script>

<div class="flex flex-col gap-6">
	<AdminSectionTitle icon={history} title="Audit log" />

	<form method="GET" class="flex flex-wrap items-center gap-2" data-sveltekit-keepfocus>
		<select name="action" class="field-input w-auto py-2.5" aria-label="Filter by action" value={data.action ?? ''} onchange={(e) => e.currentTarget.form?.requestSubmit()}>
			<option value="">All actions</option>
			<optgroup label="Admin actions">
				{#each ADMIN_AUDIT_ACTIONS as action (action)}<option value={action}>{AUDIT_ACTIONS[action]}</option>{/each}
			</optgroup>
			<optgroup label="Account events">
				{#each accountActions as action (action)}<option value={action}>{AUDIT_ACTIONS[action]}</option>{/each}
			</optgroup>
		</select>
		<input name="q" type="search" class="field-input w-full py-2.5 sm:max-w-xs" placeholder="Search name or IP" aria-label="Search the audit log" value={data.q} />
		<button class="btn-secondary btn-lg">Search</button>
		{#if data.action || data.q}<a href="?" class="ml-1 text-sm">Clear</a>{/if}
		<p class="m-0 ml-auto text-sm text-orb-muted">
			{#if data.total}
				<span class="text-white tabular-nums">{first}–{last}</span> of
				<span class="text-white tabular-nums">{data.total.toLocaleString()}</span>
			{:else}
				No entries
			{/if}
		</p>
	</form>

	<AuditTable entries={data.entries} />

	{#if data.pages > 1}
		<nav class="pager" aria-label="Audit log pages">
			<a class="pager-btn" href={withPage(data.page - 1)} aria-disabled={data.page === 1} aria-label="Previous page" data-sveltekit-noscroll>←</a>
			<span class="px-2 text-sm text-orb-muted">Page {data.page} of {data.pages}</span>
			<a class="pager-btn" href={withPage(data.page + 1)} aria-disabled={data.page === data.pages} aria-label="Next page" data-sveltekit-noscroll>→</a>
		</nav>
	{/if}
</div>
