<script lang="ts">
	import { indexCache } from './indexCache';
	import { enhance } from '$app/forms';
	import type { CacheSnapshotRow, CacheSortColumn, CacheSortDirection, CacheTable, CacheTreeNode } from '$lib/types/admin';
	import { canManageAdmin } from '$lib/admin';

	let { table, label, rows }: { table: CacheTable; label: string; rows: CacheSnapshotRow[] } = $props();
	let open = $state<Record<string, boolean>>({});
	let limits = $state<Record<string, number>>({});
	let sortColumn = $state<CacheSortColumn>('name');
	let sortDirection = $state<CacheSortDirection>('asc');
	const rootPath = $derived(table === 'wow_cache' ? ['wow'] : []);
	const levels = $derived(indexCache(rows, rootPath));
	const id = (path: string[]) => JSON.stringify(path);

	function sorted(path: string[]) {
		const name = (node: CacheTreeNode) => node.path.slice(path.length).join(':') || node.entry?.key || '';
		function value(node: CacheTreeNode) {
			switch (sortColumn) {
				case 'size': return node.bytes;
				case 'items': return node.entries > 1 ? node.entries : null;
				case 'ttl': return node.entry?.ttlMs ?? null;
				case 'expired': return node.entry ? Number(node.entry.expired) : null;
				case 'fetched': return node.entry ? Date.parse(node.entry.fetchedAt) : null;
				default: return 0;
			}
		}
		return [...(levels.get(id(path)) ?? [])].sort((a, b) => {
			const x = value(a), y = value(b);
			if ((x === null) !== (y === null)) {
				const nullOrder = sortColumn === 'items' ? 1 : -1;
				return x === null ? nullOrder : -nullOrder;
			}
			const order = sortColumn === 'name' ? name(a).localeCompare(name(b)) : Number(x) - Number(y);
			return order * (sortDirection === 'asc' ? 1 : -1) || name(a).localeCompare(name(b));
		});
	}

	function sortBy(column: CacheSortColumn) {
		sortDirection = sortColumn === column && sortDirection === 'asc' ? 'desc' : 'asc';
		sortColumn = column;
	}

	function size(bytes: number): string {
		if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
		if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
		return `${bytes} B`;
	}

	function age(value: Date | string): string {
		const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000);
		if (minutes < 60) return `${minutes} min ago`;
		if (minutes < 48 * 60) return `${Math.round(minutes / 60)} h ago`;
		return `${Math.round(minutes / 1440)} days ago`;
	}

	function ttl(ms: number): string {
		const minutes = ms / 60000;
		if (minutes < 1) return `${Math.round(ms / 1000)} s`;
		if (minutes < 120) return `${Math.round(minutes)} min`;
		if (minutes < 48 * 60) return `${Math.round(minutes / 60)} h`;
		return `${Math.round(minutes / 1440)} days`;
	}

	function confirmClear(text: string) {
		return ({ cancel }: { cancel: () => void }) => {
			if (!confirm(text)) cancel();
			return async ({ update }: { update: (o?: { reset?: boolean; invalidateAll?: boolean }) => Promise<void> }) => {
				await update({ reset: false });
			};
		};
	}

	const readOnly = $derived(!canManageAdmin());
</script>

{#snippet sortButton(column: CacheSortColumn, title: string, classes: string)}
	{@const sortLabel = column === 'name' ? 'Key' : title}
	<button
		type="button"
		class="btn-link uppercase tracking-wider {classes}"
		aria-label={sortColumn === column
			? `${sortLabel}, sorted ${sortDirection === 'asc' ? 'ascending' : 'descending'}. Reverse sort order`
			: `Sort by ${sortLabel}`}
		onclick={() => sortBy(column)}
	>
		{title}{#if sortColumn === column}<span aria-hidden="true"> {sortDirection === 'asc' ? '↑' : '↓'}</span>{/if}
	</button>
{/snippet}

{#snippet clearButton(path: string[], key: string | null, text: string)}
	{@const label = key ? `Clear ${key}` : `Clear folder ${path.join(' › ')}`}
	<form method="POST" action="?/clear" use:enhance={confirmClear(text)}>
		<fieldset disabled={readOnly} class="contents">
			<input type="hidden" name="table" value={table} />
			{#if key}
				<input type="hidden" name="key" value={key} />
			{:else}
				<input type="hidden" name="path" value={JSON.stringify(path)} />
			{/if}
			<button type="submit" class="btn-link size-6 text-lg leading-none text-danger" aria-label={label} title={label}>×</button>
		</fieldset>
	</form>
{/snippet}

{#snippet stats(entries: number, bytes: number, entry: CacheTreeNode['entry'])}
	<span class="w-16 shrink-0 text-right tabular-nums text-orb-muted">{entries > 1 ? entries.toLocaleString() : ''}</span>
	<span class="w-16 shrink-0 text-right tabular-nums text-orb-muted">{size(bytes)}</span>
	<span class="w-16 shrink-0 text-right whitespace-nowrap tabular-nums {entry?.expired ? 'text-warning' : 'text-orb-subtle'}" title={entry?.expired ? 'Expired' : undefined}>
		{entry ? ttl(entry.ttlMs) : ''}{#if entry?.expired}<span class="sr-only"> (expired)</span>{/if}
	</span>
	<span class="hidden w-20 shrink-0 text-right whitespace-nowrap text-orb-subtle md:block">{entry ? age(entry.fetchedAt) : ''}</span>
{/snippet}

{#snippet level(path: string[], depth: number)}
	{@const children = sorted(path)}
	{@const limit = limits[id(path)] ?? 50}
	<ul class="m-0 list-none p-0">
		{#each children.slice(0, limit) as { path: childPath, entry, entries, bytes } (JSON.stringify(entry?.key ?? childPath))}
			{@const name = childPath.slice(path.length).map((part) => part || '(empty)').join(':')}
			{@const isOpen = open[id(childPath)]}
			<li>
				<div class="flex items-center gap-2 border-b border-border-faint py-2.5 pr-3 hover:bg-orb-highlight/[0.03]" style="padding-left: {depth * 1.25}rem">
					{#if entry}
						<span class="w-4 shrink-0 text-center text-orb-subtle" aria-hidden="true">·</span>
						<span class="min-w-0 flex-1 truncate font-mono text-sm text-orb-highlight" title={entry.key}>{name || entry.key}</span>
					{:else}
						<button
							type="button"
							class="btn-link flex min-w-0 flex-1 items-center gap-2 text-left no-underline"
							aria-expanded={!!isOpen}
							onclick={() => (open[id(childPath)] = !isOpen)}
						>
							<span class="w-4 shrink-0 text-center text-orb-muted" aria-hidden="true">{isOpen ? '▾' : '▸'}</span>
							<span class="truncate font-mono text-sm text-white">{name}</span>
						</button>
					{/if}
					{@render stats(entries, bytes, entry)}
					<span class="w-6 shrink-0 text-right">
						{@render clearButton(
							childPath,
							entry?.key ?? null,
							entry ? `Clear ${entry.key}?` : `Clear all ${entries.toLocaleString()} entries under ${childPath.join(' › ')}? They'll be fetched again as pages need them.`
						)}
					</span>
				</div>
				{#if !entry && isOpen}
					{@render level(childPath, depth + 1)}
				{/if}
			</li>
		{/each}
	</ul>
	{#if depth === 0 && children.length === 0}
		<p class="m-0 border-b border-border-faint py-2 text-sm text-orb-subtle">No cached entries.</p>
	{:else if limit < children.length}
		<div class="flex items-center gap-2 border-b border-border-faint py-2 text-xs" style="padding-left: {depth * 1.25 + 1.5}rem">
			<span class="text-orb-subtle">Showing {limit.toLocaleString()} of {children.length.toLocaleString()}</span>
			<button type="button" class="btn-link text-xs" onclick={() => (limits[id(path)] = limit + 50)}>Show 50 more</button>
		</div>
	{/if}
{/snippet}

<div class="overflow-x-auto">
	<div class="flex min-w-[33rem] items-center gap-2 border-b border-border-default py-3 pr-3 text-xs uppercase tracking-wider text-orb-muted md:min-w-[38rem]">
		{@render sortButton('name', label, 'flex-1 text-left')}
		{@render sortButton('items', 'Items', 'w-16 shrink-0 text-right')}
		{@render sortButton('size', 'Size', 'w-16 shrink-0 text-right')}
		{@render sortButton('ttl', 'TTL', 'w-16 shrink-0 text-right')}
		{@render sortButton('fetched', 'Fetched', 'hidden w-20 shrink-0 text-right md:block')}
		<span class="w-6 shrink-0"></span>
	</div>
	<div class="min-w-[33rem] md:min-w-[38rem]">
		{@render level(rootPath, 0)}
	</div>
</div>
