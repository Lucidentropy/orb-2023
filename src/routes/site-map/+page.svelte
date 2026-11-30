<script lang="ts">
	import Container from '$lib/ThemeHandler.svelte';
	import type { SiteMapNode, SiteMapStatus } from '$lib/types/siteMap';

	let { data } = $props();

	const statusInfo: Record<SiteMapStatus, { label: string; text: string; dot: string }> = {
		nav: { label: 'In nav', text: 'text-success', dot: 'bg-success' },
		linked: { label: 'Linked', text: 'text-orb-highlight', dot: 'bg-orb-highlight' },
		unlinked: { label: 'Unlinked', text: 'text-danger', dot: 'bg-danger' },
		redirect: { label: 'Redirect', text: 'text-warning', dot: 'bg-warning' }
	};

	const filters: (SiteMapStatus | 'all')[] = ['all', 'unlinked', 'linked', 'nav', 'redirect'];
	let filter = $state<SiteMapStatus | 'all'>('all');

	const counts = $derived(
		Object.fromEntries(
			filters.map((f) => [f, f === 'all' ? data.routes.length : data.routes.filter((r) => r.status === f).length])
		)
	);

	const branch =
		"relative before:absolute before:top-[0.85em] before:-left-4 before:w-3 before:border-t before:border-border-faint before:content-['']";
</script>

<svelte:head>
	<title>Orb - Site Map</title>
	<meta name="description" content="Every page route on the site, with nav and link usage." />
	<meta name="robots" content="noindex" />
</svelte:head>

{#snippet treeNode(node: SiteMapNode, isRoot: boolean)}
	{@const route = node.route}
	{@const label = isRoot ? '/' : node.segment + (node.children.length ? '/' : '')}
	{#if route}
		<details class="group {filter !== 'all' && route.status !== filter ? 'opacity-30' : ''}">
			<summary class="flex cursor-pointer list-none flex-wrap items-baseline gap-x-2 py-0.5 [&::-webkit-details-marker]:hidden">
				{#if route.dynamic}
					<span class={statusInfo[route.status].text} title={statusInfo[route.status].label}>{label}</span>
				{:else}
					<a
						href={route.path}
						class="{statusInfo[route.status].text} no-underline hover:underline"
						title={statusInfo[route.status].label}>{label}</a
					>
				{/if}
				{#if route.title}
					<span class="font-sans text-sm opacity-60">{route.title}</span>
				{/if}
				{#if route.redirectTo}
					<span class="text-sm opacity-60">→ {route.redirectTo}</span>
				{/if}
				<span class="text-xs opacity-40 group-open:opacity-70">
					{route.referencedBy.length} ref{route.referencedBy.length === 1 ? '' : 's'}
				</span>
			</summary>
			<div class="mb-1 ml-2 border-l-2 border-orb-highlight/40 py-1 pl-3 text-xs break-all opacity-80">
				{#each route.files as file (file)}
					<div>{file}</div>
				{/each}
				{#if route.referencedBy.length}
					<div class="mt-1 font-sans opacity-60">Referenced by:</div>
					{#each route.referencedBy as file (file)}
						<div>{file}</div>
					{/each}
				{/if}
			</div>
		</details>
	{:else}
		<div class="py-0.5 opacity-40">{label}</div>
	{/if}
	{#if node.children.length}
		<ul class="m-0 ml-1.5 list-none border-l border-border-faint p-0 pl-4">
			{#each node.children as child (child.path)}
				<li class={branch}>{@render treeNode(child, false)}</li>
			{/each}
		</ul>
	{/if}
{/snippet}

<Container>
	<h1>Site Map</h1>
	<p class="opacity-70">
		Every page under <code>src/routes</code>. "Linked" means some other file references the path;
		"Unlinked" pages can only be reached by typing the URL. Click a row for its files.
	</p>

	<div class="my-4 flex flex-wrap gap-2">
		{#each filters as f (f)}
			<button type="button" class={filter === f ? 'btn-primary' : 'btn-ghost'} onclick={() => (filter = f)}>
				{#if f !== 'all'}
					<span class="mr-1 inline-block size-2.5 rounded-full {statusInfo[f].dot}"></span>
				{/if}
				{f === 'all' ? 'All' : statusInfo[f].label} ({counts[f]})
			</button>
		{/each}
	</div>

	<div class="orb-card overflow-x-auto font-mono">
		{@render treeNode(data.tree, true)}
	</div>
</Container>
