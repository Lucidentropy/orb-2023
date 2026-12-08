<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { database } from 'svelte-awesome/icons';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import type { CacheTable } from '$lib/types/admin';
	import CacheTree from './CacheTree.svelte';

	let {
		data,
		form
	}: {
		data: { table: CacheTable; totals: { table: CacheTable; entries: number; bytes: number }[] };
		form: { message?: string; done?: string } | null;
	} = $props();

	const TABLE_LABELS: Record<CacheTable, string> = { wow_cache: 'WoW cache', json_cache: 'Other APIs' };

	function size(bytes: number): string {
		if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
		if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
		return `${bytes} B`;
	}
</script>

<div class="flex flex-col gap-6">
	<AdminSectionTitle icon={database} title="Cache" />
	<div class="flex flex-wrap items-end justify-between gap-4">
		<dl class="admin-facts">
			{#each data.totals as t (t.table)}
				<div>
					<dt>{TABLE_LABELS[t.table]}</dt>
					<dd>
						{t.entries.toLocaleString()} <span class="text-sm font-normal text-orb-muted">entries · {size(t.bytes)}</span>
					</dd>
				</div>
			{/each}
		</dl>
		<form
			method="POST"
			action="?/clear"
			use:enhance={({ cancel }) => {
				if (!confirm(`Clear the whole ${TABLE_LABELS[data.table]}? Every page using it will fetch fresh data from the APIs, which can be slow and uses up API limits.`)) cancel();
				return async ({ update }) => update({ reset: false });
			}}
		>
			<input type="hidden" name="table" value={data.table} />
			<input type="hidden" name="all" value="1" />
			<button class="btn-secondary btn-lg text-danger">Clear all of {TABLE_LABELS[data.table]}</button>
		</form>
	</div>

	{#if form?.message}
		<div class="alert-danger" role="alert">{form.message}</div>
	{:else if form?.done}
		<div class="alert-success" role="status">{form.done}</div>
	{/if}

	<nav class="tabs border-t border-border-faint pt-6" aria-label="Cache table">
		{#each data.totals as t (t.table)}
			<a href="?table={t.table}" class="tab no-underline" class:active={data.table === t.table} data-sveltekit-noscroll data-sveltekit-replacestate>
				{TABLE_LABELS[t.table]}
			</a>
		{/each}
	</nav>

	<p class="m-0 text-sm text-orb-muted">
		Keys are split into folders at each <code>:</code>, and at each <code>-</code> for keys with a single <code>:</code>. Open a folder to
		see what's inside; folders with more than 50 items load them 50 at a time.
	</p>

	{#key data.table}
		<CacheTree table={data.table} label={TABLE_LABELS[data.table]} onCleared={() => invalidateAll()} />
	{/key}
</div>
