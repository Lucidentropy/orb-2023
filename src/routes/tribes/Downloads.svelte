<script lang="ts">
	// routes/tribes/Downloads.svelte
	import { onMount } from 'svelte';
	import Icon from 'svelte-awesome';
	import { faGithub } from '@fortawesome/free-brands-svg-icons';
	import {
		faArrowLeft,
		faArrowUpRightFromSquare,
		faCode,
		faCompactDisc,
		faCube,
		faFile,
		faFileAudio,
		faFileLines,
		faFilePdf,
		faFileVideo,
		faFileZipper,
		faFolder,
		faGears,
		faMap
	} from '@fortawesome/free-solid-svg-icons';
	import {
		TRIBES_BLOCKED_DOMAINS,
		TRIBES_BLOCKED_URLS,
		TRIBES_DOWNLOAD_CATEGORIES,
		TRIBES_GAME_DOWNLOADS,
		TRIBES_SOURCES
	} from '$lib/data/tribes/downloads';
	import type { TribesCatalog, TribesDownloadLink } from '$lib/types/tribes';
	import { showOrbArmors } from './orbArmor';

	const PAGE_SIZE = 15;

	const TYPE_ICONS = {
		ZIP: faFileZipper,
		RAR: faFileZipper,
		'7Z': faFileZipper,
		EXE: faGears,
		ISO: faCompactDisc,
		VOL: faCube,
		MIS: faMap,
		CS: faCode,
		SOURCE: faCode,
		PDF: faFilePdf,
		DOC: faFileLines,
		TXT: faFileLines,
		RTF: faFileLines,
		MP3: faFileAudio,
		AVI: faFileVideo
	};

	function isAllowed(href: string) {
		const { hostname } = new URL(href);
		return (
			!TRIBES_BLOCKED_URLS.includes(href) &&
			!TRIBES_BLOCKED_DOMAINS.some((d) => hostname === d || hostname.endsWith(`.${d}`))
		);
	}

	const allowedLinks = (links: TribesDownloadLink[]) => links.filter(([, href]) => isAllowed(href));

	const gameDownloads = TRIBES_GAME_DOWNLOADS.map((section) => ({
		...section,
		items: section.items
			.map((item) => ({ ...item, links: allowedLinks(item.links) }))
			.filter((item) => item.links.length > 0)
	})).filter((section) => section.items.length > 0);
	const [featured, ...otherDownloads] = gameDownloads;

	let catalog = $state.raw<TribesCatalog | null>(null);
	let failed = $state(false);
	let activeTab = $state(TRIBES_DOWNLOAD_CATEGORIES[0].id);
	let query = $state('');
	let group = $state('');
	let source = $state('');
	let page = $state(1);
	let armorCanvas: HTMLCanvasElement | undefined = $state();
	let armorShown = $state(false);

	onMount(() => {
		let stop: (() => void) | undefined;
		let gone = false;
		// On wide screens the download boxes cover the canvas's left side.
		const wide = matchMedia('(min-width: 1024px)');
		if (armorCanvas)
			showOrbArmors(
				armorCanvas,
				'/data/tribes/orb-armors.json',
				'/images/tribes/orb-armors.png',
				() => (wide.matches ? 0.25 : 0)
			)
				.then((s) => {
					if (gone) return s();
					stop = s;
					armorShown = true;
				})
				.catch(() => {});
		return () => {
			gone = true;
			stop?.();
		};
	});

	onMount(async () => {
		try {
			const response = await fetch('/data/tribes-downloads.json');
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const index: TribesCatalog = await response.json();
			catalog = Object.fromEntries(
				Object.entries(index).map(([id, items]) => [
					id,
					items.flatMap(([name, itemGroup, detail, links]) => {
						const allowed = allowedLinks(links);
						return allowed.length ? [[name, itemGroup, detail, allowed]] : [];
					})
				])
			) as TribesCatalog;
		} catch {
			failed = true;
		}
	});

	const category = $derived(TRIBES_DOWNLOAD_CATEGORIES.find((c) => c.id === activeTab)!);

	// Prefer the current folder's deep links, then credit remaining sites and repositories.
	function provider(href: string) {
		const { hostname, pathname } = new URL(href);
		return hostname === 'github.com'
			? hostname + pathname.split('/').slice(0, 3).join('/')
			: hostname;
	}

	const resourceLinks = $derived.by(() => {
		const links = category.collections.filter(([, href]) => isAllowed(href));
		const seen = new Set(links.map(([, href]) => provider(href)));
		function add(name: string, href: string) {
			const id = provider(href);
			if (seen.has(id) || !isAllowed(href)) return;
			seen.add(id);
			links.push([name, href]);
		}

		const downloads = gameDownloads.flatMap(({ items }) => items.flatMap(({ links }) => links));
		const keys = new Set([...catalogSources, ...downloads.map(([key]) => key)]);
		for (const key of keys) {
			if (key === 'github') continue;
			const { name, href } = TRIBES_SOURCES[key];
			add(name, href);
		}
		for (const [, href] of [
			...downloads,
			...Object.values(catalog ?? {}).flatMap((items) =>
				items.flatMap((item) => item[3].filter(([key]) => key === 'github'))
			)
		]) {
			if (href.startsWith('https://github.com/')) {
				const repo = provider(href);
				add(repo.slice('github.com/'.length), `https://${repo}`);
			}
		}
		for (const folder of TRIBES_DOWNLOAD_CATEGORIES) {
			for (const [name, href] of folder.collections) add(name, href);
		}
		return links;
	});
	const words = $derived(query.toLowerCase().split(/\s+/).filter(Boolean));

	// Search and source apply to every tab, so the tab counts show where matches are.
	const matches = $derived(
		Object.fromEntries(
			TRIBES_DOWNLOAD_CATEGORIES.map(({ id }) => [
				id,
				(catalog?.[id] ?? []).filter(([name, itemGroup, detail, links]) => {
					if (source && !links.some(([key]) => key === source)) return false;
					const text = `${name} ${itemGroup} ${detail}`.toLowerCase();
					return words.every((word) => text.includes(word));
				})
			])
		)
	);

	const groups = $derived.by(() => {
		const counts: Record<string, number> = {};
		for (const [, name] of matches[activeTab] ?? []) counts[name] = (counts[name] ?? 0) + 1;
		return Object.entries(counts).sort(([a], [b]) => a.localeCompare(b));
	});

	const hasGroups = $derived(new Set((catalog?.[activeTab] ?? []).map((item) => item[1])).size > 1);
	const showGroups = $derived(hasGroups && !group && words.length === 0);
	const rows = $derived((matches[activeTab] ?? []).filter((item) => !group || item[1] === group));

	const pageCount = $derived(Math.ceil(rows.length / PAGE_SIZE));
	const pageStart = $derived((page - 1) * PAGE_SIZE);
	const pageRows = $derived(rows.slice(pageStart, pageStart + PAGE_SIZE));

	// First, last and the pages around the current one; 0 marks a gap.
	const pageNumbers = $derived.by(() => {
		const shown = [...new Set([1, page - 1, page, page + 1, pageCount])]
			.filter((number) => number >= 1 && number <= pageCount)
			.sort((a, b) => a - b);
		return shown.flatMap((number, i) => (i && number - shown[i - 1] > 1 ? [0, number] : [number]));
	});

	const catalogSources = $derived(
		[
			...new Set(
				Object.values(catalog ?? {})
					.flat()
					.flatMap((item) => item[3].map(([key]) => key))
			)
		].sort((a, b) => TRIBES_SOURCES[a].name.localeCompare(TRIBES_SOURCES[b].name))
	);

	function typeIcon(type: string) {
		return TYPE_ICONS[type.toUpperCase() as keyof typeof TYPE_ICONS] ?? faFile;
	}

	/** Splits a catalog detail string into its file type, size and remaining notes. */
	function parseDetail(detail: string) {
		const parts = detail.split(' · ').filter(Boolean);
		const type = parts.find((part) => part in TYPE_ICONS) ?? '';
		const size = parts.find((part) => /^~?[\d.]+ [KMG]B$/.test(part)) ?? '';
		return { type, size, notes: parts.filter((part) => part !== type && part !== size) };
	}

	function selectTab(id: string) {
		activeTab = id;
		selectGroup('');
	}

	function selectGroup(name: string) {
		group = name;
		resetPage();
	}

	function resetPage() {
		page = 1;
	}
</script>

{#snippet mirrors(links: TribesDownloadLink[], plain = false)}
	<div class="flex flex-wrap gap-2">
		{#each links as [key, href, label] (href)}
			<a
				{href}
				target="_blank"
				rel="noopener noreferrer"
				class={[
					'btn-link inline-flex items-center gap-2 text-sm no-underline hover:no-underline',
					plain
						? 'py-1.5 pr-3'
						: 'rounded border border-border-faint bg-bg-deep/60 px-3 py-1.5 hover:border-border'
				]}
			>
				<Icon data={href.startsWith('https://github.com/') ? faGithub : faArrowUpRightFromSquare} />
				{TRIBES_SOURCES[key].name}{label ? ` (${label})` : ''}
			</a>
		{/each}
	</div>
{/snippet}

{#snippet card(
	name: string,
	type: string,
	size: string,
	notes: string,
	links: TribesDownloadLink[],
	open = false
)}
	<div
		class={[
			'flex gap-3',
			open
				? 'border-t border-border-faint py-4 last:border-b'
				: 'rounded border border-border-faint/60 bg-bg-deep/30 p-3'
		]}
	>
		<div class="flex w-20 shrink-0 flex-col items-center gap-1.5 pt-1 text-center">
			<span class="text-(--tribes-gold)" title={type || 'File'}>
				<Icon data={typeIcon(type)} scale={1.5} />
			</span>
			{#if type}
				<span class="badge-primary">{type}</span>
			{/if}
			{#if size}
				<span class="text-xs text-orb-highlight/80">{size}</span>
			{/if}
		</div>
		<div class="flex min-w-0 flex-1 flex-col gap-1.5">
			<div class="text-base leading-snug font-semibold text-white [overflow-wrap:anywhere]">
				{name}
			</div>
			{#if notes}
				<div class="text-sm leading-relaxed text-orb-highlight/60">{notes}</div>
			{/if}
			<div class="mt-auto pt-1">{@render mirrors(links, open)}</div>
		</div>
	</div>
{/snippet}

<section class="tribes-brackets space-y-4">
	<h2>Download the Game</h2>

	<div class="relative">
		<div class="relative z-10 flex flex-col lg:w-1/2">
			<p class="mb-4 text-sm leading-relaxed text-orb-highlight/60">
				These are old community uploads that we have not tested or virus checked. Scan anything you
				download, especially installers.
			</p>
			<div>
				{#each featured.items as item (item.name)}
					{@render card(item.name, item.type ?? '', item.size, item.note, item.links, true)}
				{/each}
			</div>
		</div>
		<div
			class="armor-glow pointer-events-none aspect-[4/3] w-full lg:absolute lg:-inset-x-6 lg:-top-16 lg:-bottom-10 lg:aspect-auto lg:w-auto"
		>
			<canvas
				bind:this={armorCanvas}
				class="pointer-events-auto block h-full w-full cursor-grab touch-pan-y transition-opacity duration-1000 active:cursor-grabbing motion-reduce:transition-none"
				class:opacity-0={!armorShown}
				role="img"
				aria-label="Orb's light and heavy armors running together in the clan skin"
			></canvas>
		</div>
		<a
			href="/downloads/tribes/orbskins.vol"
			download
			class="absolute right-0 bottom-0 z-10 text-xs text-orb-subtle hover:text-orb-highlight"
			>orbskins.vol</a
		>
	</div>

	{#each otherDownloads as section (section.title)}
		<details class="rounded border border-border-faint/60 bg-bg-deep/20">
			<summary class="cursor-pointer px-4 py-3 text-base font-semibold text-white">
				{section.title}
				<span class="ml-2 text-sm font-normal text-(--tribes-gold)">{section.items.length}</span>
			</summary>
			<div class="grid grid-cols-1 gap-3 px-3 pb-3 lg:grid-cols-2">
				{#each section.items as item (item.name)}
					{@render card(item.name, item.type ?? '', item.size, item.note, item.links)}
				{/each}
			</div>
		</details>
	{/each}
</section>

<section class="tribes-brackets space-y-4">
	<h2>Mods, Maps, Tools &amp; More</h2>

	<div
		class="flex flex-wrap gap-x-1 border-b border-border-faint"
		role="tablist"
		aria-label="Download categories"
	>
		{#each TRIBES_DOWNLOAD_CATEGORIES as tab (tab.id)}
			<button
				type="button"
				role="tab"
				id="tribes-tab-{tab.id}"
				aria-selected={activeTab === tab.id}
				aria-controls="tribes-tabpanel"
				class={[
					'btn-link border-b-2 px-3 py-2.5 text-sm',
					activeTab === tab.id
						? 'border-(--tribes-gold) bg-(--tribes-gold)/10 text-(--tribes-gold-light)'
						: 'border-transparent'
				]}
				onclick={() => selectTab(tab.id)}
			>
				{tab.label}
				{#if catalog}
					<span class="ml-1 text-xs opacity-60">{matches[tab.id].length}</span>
				{/if}
			</button>
		{/each}
	</div>

	<div
		id="tribes-tabpanel"
		role="tabpanel"
		aria-labelledby="tribes-tab-{activeTab}"
		class="space-y-5"
	>
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
			<input
				type="search"
				bind:value={query}
				oninput={resetPage}
				placeholder="Search all downloads, e.g. shifter, raindance, vol"
				aria-label="Search downloads"
				class="field-input"
			/>
			<select
				bind:value={source}
				onchange={resetPage}
				aria-label="Filter by source"
				class="field-input"
			>
				<option value="">All sources</option>
				{#each catalogSources as key (key)}
					<option value={key}>{TRIBES_SOURCES[key].name}</option>
				{/each}
			</select>
		</div>

		<div class="flex flex-col gap-4 lg:min-h-[800px]">
			{#if group}
				<div class="flex flex-wrap items-center gap-3 text-base">
					<button
						type="button"
						class="btn-link inline-flex items-center gap-2 rounded border border-border-faint px-3 py-1.5 text-sm"
						onclick={() => selectGroup('')}
					>
						<Icon data={faArrowLeft} />
						All groups
					</button>
					<span class="font-semibold text-white">{group}</span>
					<span class="text-sm text-orb-highlight/60">{rows.length} files</span>
				</div>
			{/if}

			{#if failed}
				<p>The file list could not be loaded. The collection links below still work.</p>
			{:else if !catalog}
				<p class="text-orb-highlight/60">Loading file list…</p>
			{:else if rows.length === 0}
				<p class="text-orb-highlight/60">
					Nothing here matches. Check the counts on the other tabs.
				</p>
			{:else if showGroups}
				<div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
					{#each groups as [name, count] (name)}
						<button
							type="button"
							class="btn-link flex items-center gap-3 rounded border border-border-faint/60 bg-bg-deep/30 px-4 py-3 text-left text-sm hover:border-border"
							onclick={() => selectGroup(name)}
						>
							<Icon data={faFolder} class="shrink-0 text-(--tribes-gold)" />
							<span class="min-w-0 flex-1 [overflow-wrap:anywhere]">{name}</span>
							<span class="text-xs text-orb-highlight/50">{count}</span>
						</button>
					{/each}
				</div>
			{:else}
				<div class="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
					{#each pageRows as [name, itemGroup, detail, links] (links[0][1])}
						{@const { type, size, notes } = parseDetail(detail)}
						{@render card(
							name,
							type,
							size,
							[...(hasGroups && !group ? [itemGroup] : []), ...notes].join(' · '),
							links
						)}
					{/each}
				</div>

				<div class="mt-auto flex flex-wrap items-center justify-between gap-3 text-sm">
					<span class="text-orb-highlight/60">
						{pageStart + 1}–{pageStart + pageRows.length} of {rows.length}
					</span>
					{#if pageCount > 1}
						<nav class="flex flex-wrap items-center gap-1" aria-label="File pages">
							<button
								type="button"
								class="btn-link rounded border border-border-faint px-3 py-1.5 text-sm"
								disabled={page === 1}
								onclick={() => page--}
							>
								Prev
							</button>
							{#each pageNumbers as number, index (index)}
								{#if number}
									<button
										type="button"
										class={[
											'btn-link min-w-9 rounded border px-2 py-1.5 text-sm',
											number === page
												? 'border-(--tribes-gold) bg-(--tribes-gold)/10 text-(--tribes-gold-light)'
												: 'border-border-faint'
										]}
										aria-current={number === page ? 'page' : undefined}
										onclick={() => (page = number)}
									>
										{number}
									</button>
								{:else}
									<span class="px-1 text-orb-highlight/50">…</span>
								{/if}
							{/each}
							<button
								type="button"
								class="btn-link rounded border border-border-faint px-3 py-1.5 text-sm"
								disabled={page === pageCount}
								onclick={() => page++}
							>
								Next
							</button>
						</nav>
					{/if}
				</div>
			{/if}
		</div>

		<div class="flex flex-wrap items-baseline gap-x-5 gap-y-2 text-sm leading-relaxed">
			<span class="text-orb-highlight/60">Resources provided by:</span>
			{#each resourceLinks as [label, href] (href)}
				<a {href} target="_blank" rel="noopener noreferrer">{label} ↗</a>
			{/each}
		</div>

		<p class="mb-0 text-xs text-orb-highlight/50">
			Entries with several sources were matched by file name only, so the copies may differ.
		</p>
	</div>
</section>

<style>
	.armor-glow {
		mask-image: linear-gradient(to bottom, black 70%, transparent);
		background: radial-gradient(
			ellipse 30% 50% at 75% 52%,
			color-mix(in srgb, var(--orb-highlight) 40%, transparent),
			color-mix(in srgb, var(--orb-highlight) 14%, transparent) 55%,
			transparent 100%
		);
	}
</style>
