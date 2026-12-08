<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import type { CacheTable, CacheTreeNode } from '$lib/types/admin';

	let { table, label, onCleared }: { table: CacheTable; label: string; onCleared: () => void } = $props();

	interface Folder {
		children: CacheTreeNode[];
		total: number;
		loading: boolean;
		error: boolean;
	}

	// Loaded folders and which are open, keyed by their path joined with "/".
	let folders = $state<Record<string, Folder>>({});
	let open = $state<Record<string, boolean>>({ '': true });

	const id = (path: string[]) => path.join('/');

	async function load(path: string[], append = false) {
		const key = id(path);
		const current = folders[key];
		folders[key] = { children: append ? (current?.children ?? []) : [], total: current?.total ?? 0, loading: true, error: false };
		try {
			const params = new URLSearchParams({ table, path: JSON.stringify(path), offset: String(append ? (current?.children.length ?? 0) : 0) });
			const res = await fetch(`/api/admin/cache/tree?${params}`);
			if (!res.ok) throw new Error(String(res.status));
			const level = (await res.json()) as { children: CacheTreeNode[]; total: number };
			folders[key] = { children: [...folders[key].children, ...level.children], total: level.total, loading: false, error: false };
		} catch {
			folders[key] = { ...folders[key], loading: false, error: true };
		}
	}

	function toggle(path: string[]) {
		const key = id(path);
		open[key] = !open[key];
		if (open[key] && !folders[key]) load(path);
	}

	/** Reloads every open folder after a clear, so counts and sizes are current. */
	async function reloadOpen() {
		const paths = Object.keys(open).filter((k) => open[k]);
		folders = {};
		await Promise.all(paths.map((k) => load(k ? k.split('/') : [])));
		onCleared();
	}

	// The page re-creates this component when the table changes, so the root loads once here.
	onMount(() => {
		load([]);
	});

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
				await update({ reset: false, invalidateAll: false });
				await reloadOpen();
			};
		};
	}
</script>

{#snippet clearButton(path: string[], key: string | null, text: string)}
	<form method="POST" action="?/clear" use:enhance={confirmClear(text)}>
		<input type="hidden" name="table" value={table} />
		{#if key}
			<input type="hidden" name="key" value={key} />
		{:else}
			<input type="hidden" name="path" value={JSON.stringify(path)} />
		{/if}
		<button class="btn-link text-xs text-danger">Clear</button>
	</form>
{/snippet}

{#snippet stats(node: CacheTreeNode)}
	<span class="w-20 shrink-0 text-right tabular-nums text-white">{node.key ? '' : node.entries.toLocaleString()}</span>
	<span class="w-20 shrink-0 text-right tabular-nums text-orb-muted">{size(node.bytes)}</span>
	<span class="hidden w-28 shrink-0 text-right whitespace-nowrap sm:block {node.expired ? 'text-warning' : 'text-orb-subtle'}">
		{#if node.key && node.ttlMs !== null}
			{ttl(node.ttlMs)}{node.expired ? ' · expired' : ''}
		{:else}
			{node.expired ? `${node.expired.toLocaleString()} expired` : ''}
		{/if}
	</span>
	<span class="hidden w-24 shrink-0 text-right whitespace-nowrap text-orb-subtle md:block">{age(node.fetchedAt)}</span>
{/snippet}

{#snippet level(path: string[], depth: number)}
	{@const folder = folders[id(path)]}
	{#if folder}
		<ul class="m-0 list-none p-0">
			{#each folder.children as node (node.segment)}
				{@const childPath = [...path, node.segment]}
				{@const isOpen = open[id(childPath)]}
				<li>
					<div class="flex items-center gap-3 border-b border-border-faint py-2.5 pr-3 hover:bg-orb-highlight/[0.03]" style="padding-left: {depth * 1.25}rem">
						{#if node.key}
							<span class="w-4 shrink-0 text-center text-orb-subtle" aria-hidden="true">·</span>
							<span class="min-w-0 flex-1 truncate font-mono text-sm text-orb-highlight" title={node.key}>{node.segment || '(this key)'}</span>
						{:else}
							<button
								type="button"
								class="btn-link flex min-w-0 flex-1 items-center gap-2 text-left no-underline"
								aria-expanded={!!isOpen}
								onclick={() => toggle(childPath)}
							>
								<span class="w-4 shrink-0 text-center text-orb-muted" aria-hidden="true">{isOpen ? '▾' : '▸'}</span>
								<span class="truncate font-mono text-sm text-white">{node.segment || '(empty)'}</span>
							</button>
						{/if}
						{@render stats(node)}
						<span class="w-12 shrink-0 text-right">
							{@render clearButton(
								childPath,
								node.key,
								node.key ? `Clear ${node.key}?` : `Clear all ${node.entries.toLocaleString()} entries under ${childPath.join(' › ')}? They'll be fetched again as pages need them.`
							)}
						</span>
					</div>
					{#if !node.key && isOpen}
						{@render level(childPath, depth + 1)}
					{/if}
				</li>
			{/each}
		</ul>
		{#if folder.loading}
			<p class="m-0 border-b border-border-faint py-2 text-xs text-orb-subtle" style="padding-left: {depth * 1.25 + 1.5}rem">Loading…</p>
		{:else if folder.error}
			<p class="m-0 border-b border-border-faint py-2 text-xs text-danger" style="padding-left: {depth * 1.25 + 1.5}rem">
				Couldn't load this folder. <button type="button" class="btn-link text-xs" onclick={() => load(path)}>Try again</button>
			</p>
		{:else if folder.children.length < folder.total}
			<div class="flex items-center gap-3 border-b border-border-faint py-2 text-xs" style="padding-left: {depth * 1.25 + 1.5}rem">
				<span class="text-orb-subtle">Showing {folder.children.length.toLocaleString()} of {folder.total.toLocaleString()}</span>
				<button type="button" class="btn-link text-xs" onclick={() => load(path, true)}>Show 50 more</button>
			</div>
		{/if}
	{/if}
{/snippet}

<div class="overflow-x-auto">
	<div class="flex min-w-[40rem] items-center gap-3 border-b border-border-default py-3 pr-3 text-xs uppercase tracking-wider text-orb-muted">
		<span class="flex-1">{label}</span>
		<span class="w-20 shrink-0 text-right">Entries</span>
		<span class="w-20 shrink-0 text-right">Size</span>
		<span class="hidden w-28 shrink-0 text-right sm:block">TTL / expired</span>
		<span class="hidden w-24 shrink-0 text-right md:block">Newest</span>
		<span class="w-12 shrink-0"></span>
	</div>
	<div class="min-w-[40rem]">
		{@render level([], 0)}
	</div>
</div>
