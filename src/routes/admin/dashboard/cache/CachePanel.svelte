<script lang="ts">
	import { enhance } from '$app/forms';
	import ApiSettings from './ApiSettings.svelte';
	import Donut from '../analytics/Donut.svelte';
	import type { PageData } from './$types';
	import { database } from 'svelte-awesome/icons';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import type { CacheTable } from '$lib/types/admin';
	import CacheTree from './CacheTree.svelte';
	import { canManageAdmin } from '$lib/admin';

	let {
		data,
		form
	}: {
		data: PageData;
		form: { message?: string; done?: string } | null;
	} = $props();

	const TABLE_LABELS: Record<CacheTable, string> = { wow_cache: 'WoW cache', json_cache: 'Other APIs' };
	const metrics = ['entries', 'bytes'] as const;
	const groups = $derived.by(() => {
		const totals = new Map<string, { name: string; entries: number; bytes: number }>();
		if (data.table !== 'wow_cache') return [];
		for (const row of data.rows) {
			const name = row.path[1] || '(empty)';
			const group = totals.get(name) ?? { name, entries: 0, bytes: 0 };
			group.entries++;
			group.bytes += row.bytes;
			totals.set(name, group);
		}
		return [...totals.values()].sort((a, b) => a.name.localeCompare(b.name));
	});
	const groupColor = (index: number) => `hsl(${(190 + index * 137.5) % 360} 68% 62%)`;

	function size(bytes: number): string {
		if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
		if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
		return `${bytes} B`;
	}

	const readOnly = $derived(!canManageAdmin());
</script>

<div class="flex flex-col gap-6">
	<AdminSectionTitle icon={database} title="Cache" />
	<nav class="tabs border-t border-border-faint pt-6" aria-label="Cache sections">
		{#each Object.entries(TABLE_LABELS) as [table, label] (table)}
			<a href="?table={table}" class="tab no-underline" class:active={!data.settings && data.table === table} aria-current={!data.settings && data.table === table ? 'page' : undefined} data-sveltekit-noscroll data-sveltekit-replacestate>
				{label}
			</a>
		{/each}
		<a class="tab no-underline" href="?tab=api-settings" class:active={!!data.settings} aria-current={data.settings ? 'page' : undefined} data-sveltekit-noscroll>API settings</a>
	</nav>

	{#if data.settings}
		<ApiSettings {...data.settings} />
	{:else}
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
				<fieldset disabled={readOnly} class="contents">
					<input type="hidden" name="table" value={data.table} />
					<input type="hidden" name="all" value="1" />
					<button class="btn-secondary btn-lg text-danger">Clear all of {TABLE_LABELS[data.table]}</button>
				</fieldset>
			</form>
		</div>

		{#if form?.message}
			<div class="alert-danger" role="alert">{form.message}</div>
		{:else if form?.done}
			<div class="alert-success" role="status">{form.done}</div>
		{/if}

		<p class="m-0 text-sm text-orb-muted">
			Open a folder to see its entries. Expired entries are past their refresh time and may still be served if the source is unavailable.
		</p>

		<div class={data.table === 'wow_cache' ? 'grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]' : 'min-w-0'}>
			<div class="min-w-0">
				{#key data.table}
					<CacheTree table={data.table} label={TABLE_LABELS[data.table]} rows={data.rows} />
				{/key}
			</div>
			{#if data.table === 'wow_cache'}
				<div class="grid min-w-0 gap-8">
					{#each metrics as metric (metric)}
						{@const ranked = groups.map((group, i) => ({ name: group.name, value: group[metric], color: groupColor(i) })).sort((a, b) => b.value - a.value)}
						<section class="min-w-0">
							<h2 class="mb-4 text-base font-semibold text-white">{metric === 'entries' ? 'Entries by cache group' : 'Storage by cache group'}</h2>
							<Donut rows={ranked} sideLegend hideZeroPercent
								unit={metric === 'entries' ? 'entries' : 'stored'} formatValue={metric === 'bytes' ? size : undefined}
								/>
						</section>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>
