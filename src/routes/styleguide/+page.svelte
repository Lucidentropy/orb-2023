<PageMeta
	title="Style Guide"
	description="Shared classes, color tokens and UI patterns used across the Orb website."
	noindex
/>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import { contrastRatio } from '$lib/client/contrast';
	import { activeTheme, activeLayout } from '$lib/stores/themeStore';
	import { themes } from '$lib/data/themes/themes';
	import AdminSectionTitle from '$lib/components/admin/AdminSectionTitle.svelte';
	import { history, user } from 'svelte-awesome/icons';
	import Modal from '$lib/components/Modal.svelte';
	import Combobox from '$lib/components/Combobox.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import Pagination from '$lib/components/Pagination.svelte';
	import { HEADER_EFFECTS } from '$lib/data/pageHeader/effects';
	import type { HeaderEffectName, PageHeaderEffect } from '$lib/types/pageHeader';
	import { page as appPage } from '$app/state';
	import { invalidate } from '$app/navigation';

	let disabledEffects = $state<HeaderEffectName[]>([...(appPage.data.disabledHeaderEffects ?? [])]);
	const rotation = $derived(HEADER_EFFECTS.filter((e) => !disabledEffects.includes(e)));
	const benched = $derived(HEADER_EFFECTS.filter((e) => disabledEffects.includes(e)));
	let headerEffect = $state<PageHeaderEffect>('random');
	let headerRoll = $state(0);
	const headerDefaults = { speed: 1, intensity: 1, density: 1, size: 1 };
	let headerTuning = $state({ ...headerDefaults });
	const headerSliders = [
		{ key: 'speed', min: 0, max: 5 },
		{ key: 'intensity', min: 0.2, max: 3 },
		{ key: 'density', min: 0.25, max: 4 },
		{ key: 'size', min: 0.3, max: 3 }
	] as const;
	const headerCode = $derived(
		`<PageHeader ${[
			`title="Style Guide"`,
			headerEffect === 'random' ? '' : `effect="${headerEffect}"`,
			...Object.entries(headerTuning)
				.filter(([k, v]) => v !== headerDefaults[k as keyof typeof headerDefaults])
				.map(([k, v]) => `${k}={${v}}`)
		]
			.filter(Boolean)
			.join(' ')} />`
	);

	function previewEffect(e: PageHeaderEffect) {
		headerEffect = e;
		headerRoll++;
	}

	/** Moves an effect in or out of the site-wide random rotation. */
	async function toggleRotation(e: HeaderEffectName) {
		const previous = disabledEffects;
		const next = previous.includes(e) ? previous.filter((d) => d !== e) : [...previous, e];
		disabledEffects = next;
		try {
			const res = await fetch('/api/styleguide/header-effects', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ disabled: next })
			});
			if (!res.ok) throw new Error(String(res.status));
			disabledEffects = (await res.json()).disabled;
			await invalidate('site:header-effects');
		} catch {
			disabledEffects = previous;
			showToast("Couldn't save the rotation", 'error');
		}
	}

	type ToastType = 'success' | 'error' | 'info' | 'warning';

	let modalOpen = $state(false);
	let confirmOpen = $state(false);
	let toastVisible = $state(false);
	let toastMessage = $state('');
	let toastType = $state<ToastType>('success');
	let checkA = $state(true);
	let checkB = $state(false);
	let switchOn = $state(true);
	let radioValue = $state('eu');
	let selectValue = $state('');
	let comboValue = $state('');
	const comboOptions = [
		{ value: 'Rocket League', hint: 12 },
		{ value: 'Satisfactory', hint: 5 },
		{ value: 'Starsiege: Tribes', hint: 31 },
		{ value: 'Warframe', hint: 4 },
		{ value: 'World of Warcraft', hint: 8 }
	];
	let rangeValue = $state(50);
	let accordionOpen = $state<number | null>(null);
	let activeTab = $state('gear');
	let activeFilter = $state('all');
	let page = $state(3);

	const totalPages = 9;


	const layouts = [
		{ value: '', label: 'Page Default' },
		{ value: 'classic', label: 'Classic' },
		{ value: 'wide', label: 'Default' },
		{ value: 'centeredNarrow', label: 'No-Panel Classic' },
		{ value: 'centeredWide', label: 'No-Panel Default' },
		{ value: 'fullWidth', label: 'No-Panel Full Width' }
	];

	const contents = [
		['rules', 'Rules'],
		['color', 'Color'],
		['contrast', 'Contrast'],
		['type', 'Type'],
		['decoration', 'Decoration'],
		['buttons', 'Buttons'],
		['tabs', 'Tabs'],
		['filters', 'Filters'],
		['pagination', 'Pagination'],
		['checks', 'Checkboxes'],
		['fields', 'Fields'],
		['badges', 'Badges'],
		['feedback', 'Feedback'],
		['loading', 'Loading'],
		['cards', 'Cards'],
		['tables', 'Tables'],
		['accordion', 'Accordion'],
		['scroll-panel', 'Scroll panel'],
		['empty', 'Empty state'],
		['admin', 'Admin pages'],
		['game-pages', 'Game pages']
	];

	const swatches = [
		{ name: 'orb-highlight', css: '--orb-highlight', cls: 'bg-orb-highlight', use: 'Main text, active borders' },
		{ name: 'orb-link', css: '--orb-link', cls: 'bg-orb-link', use: 'Links' },
		{ name: 'orb-accent', css: '--orb-accent', cls: 'bg-orb-accent', use: 'Fills and active states, not text' },
		{ name: 'orb-muted', css: 'derived', cls: 'bg-orb-muted', use: 'Secondary text, labels' },
		{ name: 'orb-subtle', css: 'derived', cls: 'bg-orb-subtle', use: 'Metadata, hints' },
		{ name: 'success', css: '--orb-success', cls: 'bg-success', use: 'Online, done' },
		{ name: 'warning', css: '--orb-warning', cls: 'bg-warning', use: 'Stale, caution' },
		{ name: 'danger', css: '--orb-danger', cls: 'bg-danger', use: 'Errors, offline' },
		{ name: 'bg-base', css: '--orb-bg-base', cls: 'bg-bg-base', use: 'Page black' },
		{ name: 'bg-deep', css: '--orb-bg-deep', cls: 'bg-bg-deep', use: 'Panels, sections' },
		{ name: 'bg-mid', css: '--orb-bg-mid', cls: 'bg-bg-mid', use: 'Raised areas, h2 bar' },
		{ name: 'bg-800', css: '--orb-bg-800', cls: 'bg-bg-800', use: 'Neutral wells' },
		{ name: 'border-faint', css: '--orb-border-faint', cls: 'bg-bg-base border-2 border-border-faint', use: 'Default control and divider border' },
		{ name: 'border-default', css: '--orb-border', cls: 'bg-bg-base border-2 border-border-default', use: 'Panels, hover' },
		{ name: 'border-strong', css: '--orb-border-strong', cls: 'bg-bg-base border-2 border-border-strong', use: 'Selected, focus' }
	];

	const textSamples = [
		{ cls: 'text-white', use: 'Headings, selected items' },
		{ cls: 'text-orb-link', use: 'Links' },
		{ cls: 'text-orb-highlight', use: 'Body text' },
		{ cls: 'text-orb-muted', use: 'Secondary text, field labels' },
		{ cls: 'text-orb-subtle', use: 'Metadata, hints, timestamps' },
		{ cls: 'text-orb-highlight/50', use: 'Avoid for text: use orb-subtle' },
		{ cls: 'text-orb-accent', use: 'Avoid for text' },
		{ cls: 'text-success', use: 'Status' },
		{ cls: 'text-warning', use: 'Status' },
		{ cls: 'text-danger', use: 'Status, short errors' },
		{ cls: 'text-danger-muted', use: 'Error copy' }
	];

	const contrastBgs = ['bg-bg-deep', 'bg-bg-mid', 'bg-bg-base'];

	let sampleEls = $state<HTMLElement[][]>(textSamples.map(() => []));
	let ratios = $state<number[][]>([]);

	$effect(() => {
		void $activeTheme;
		const frame = requestAnimationFrame(() => {
			ratios = sampleEls.map((row) =>
				row.map((el) =>
					el
						? contrastRatio(
								getComputedStyle(el).color,
								getComputedStyle(el.parentElement ?? el).backgroundColor
							)
						: 0
				)
			);
		});
		return () => cancelAnimationFrame(frame);
	});

	function grade(ratio: number) {
		if (ratio >= 7) return { label: 'AAA', cls: 'badge-success' };
		if (ratio >= 4.5) return { label: 'AA', cls: 'badge-success' };
		if (ratio >= 3) return { label: 'Large', cls: 'badge-warning' };
		return { label: 'Fail', cls: 'badge-danger' };
	}

	const tabs = [
		{ id: 'gear', label: 'Gear' },
		{ id: 'stats', label: 'Stats', count: 12 },
		{ id: 'alts', label: 'Alts', count: 4 },
		{ id: 'model', label: '3D Model' }
	];

	const filters = [
		{ id: 'all', label: 'All' },
		{ id: 'online', label: 'Online' },
		{ id: 'recent', label: 'Recent' },
		{ id: 'top', label: 'Top' }
	];

	const toastVariant: Record<ToastType, string> = {
		success: 'toast-success',
		error: 'toast-error',
		info: 'toast-info',
		warning: 'toast-warning'
	};

	const toastIcons: Record<ToastType, string> = {
		success: '✓',
		error: '✕',
		info: 'ℹ',
		warning: '⚠'
	};

	function showToast(message: string, type: ToastType) {
		toastMessage = message;
		toastType = type;
		toastVisible = true;
		setTimeout(() => (toastVisible = false), 3000);
	}

	const code = {
		buttons: `<button class="btn-primary">Save</button>
<button class="btn-ghost btn-sm">Edit</button>
<button class="btn-primary btn-marker">Refresh roster</button>
<a class="btn btn-primary" href="/tribes">Download</a>
<button class="btn-link">Show more</button>
<button class="btn-row">…whole row is clickable…</button>`,
		scrollPanel: `<ul class="scroll-panel max-h-96">…</ul>`,
		tabs: `<div class="tabs" role="tablist">
  {#each tabs as tab (tab.id)}
    <button class="tab" role="tab" aria-selected={active === tab.id}
      onclick={() => (active = tab.id)}>{tab.label}</button>
  {/each}
</div>`,
		filters: `<div class="flex flex-wrap gap-1">
  <button class="btn-filter" aria-pressed={filter === 'all'}>All</button>
  <button class="btn-filter" aria-pressed={filter === 'online'}>Online</button>
</div>`,
		pagination: `<Pagination bind:page {totalPages} />
<Pagination page={current} {totalPages} href={(p) => \`?page=\${p}\`} />`,
		checks: `<label class="check">
  <input type="checkbox" class="check-input" bind:checked={showDlc} />
  Include DLC
</label>
<label class="check">
  <input type="radio" class="check-input" bind:group={region} value="eu" /> EU
</label>
<label class="check">
  <input type="checkbox" role="switch" class="switch-input" bind:checked={on} />
  Show offline
</label>`,
		fields: `<label class="field-label" for="name">Character</label>
<input id="name" class="field-input" />
<p class="field-hint">Name-realm, e.g. Lucid-Stormrage</p>`,
		combobox: `<label class="field-label" for="game">Game</label>
<Combobox id="game" name="game" placeholder="Pick or type a game" newLabel="New game"
	options={games.map((g) => ({ value: g.name, hint: g.clips }))} bind:value={game} />`,
		badges: `<span class="badge-primary">Map</span>
<span class="badge-success">Online</span>
<span class="badge-warning">Stale</span>
<span class="badge-neutral">RPG</span>`,
		decoration: `<PageHeader title="Page Title" subtitle="Plain subtitle saying what is here" />
<h2>Panel heading</h2>
<p class="section-label">Section</p>
<p class="subsection-label">Sub-section</p>`,
		gamePage: `<div class="wow-page text-orb-highlight" style="--orb-highlight: #f8b700; --orb-border: rgba(248,183,0,.4);">
  <!-- shared classes and token utilities follow these values -->
</div>`
	};
</script>

{#snippet snippet(source: string)}
	<pre class="code-block !px-4 !py-3 text-xs">{source}</pre>
{/snippet}

<Container>
	{#if toastVisible}
		<div class="toast {toastVariant[toastType]}">
			<span class="font-mono font-bold">{toastIcons[toastType]}</span>
			<span class="text-sm">{toastMessage}</span>
			<button onclick={() => (toastVisible = false)} class="btn-link ml-auto" aria-label="Dismiss">✕</button>
		</div>
	{/if}

	<Modal open={modalOpen} onclose={() => (modalOpen = false)} labelledby="styleguide-modal-title">
		<h3 id="styleguide-modal-title" class="mb-1 text-xl">Modal title</h3>
		<p class="body-secondary mb-6">A standard dialog for forms, confirmations or details.</p>
		<div class="flex justify-end gap-3">
			<button class="btn-secondary" onclick={() => (modalOpen = false)}>Cancel</button>
			<button class="btn-primary" onclick={() => (modalOpen = false)}>Confirm</button>
		</div>
	</Modal>

	{#if confirmOpen}
		<div class="fixed inset-0 z-40 flex items-center justify-center p-4">
			<div class="overlay"></div>
			<div class="orb-card panel-danger relative z-10 w-full max-w-sm">
				<div class="mb-4 flex items-start gap-4">
					<div class="icon-well icon-well-danger">⚠</div>
					<div>
						<h3 class="text-xl">Delete item?</h3>
						<p class="mt-1 text-sm text-danger-muted">This can't be undone.</p>
					</div>
				</div>
				<div class="flex justify-end gap-3">
					<button class="btn-secondary" onclick={() => (confirmOpen = false)}>Cancel</button>
					<button
						class="btn-danger"
						onclick={() => {
							confirmOpen = false;
							showToast('Item deleted', 'success');
						}}>Delete</button
					>
				</div>
			</div>
		</div>
	{/if}

	{#key `${headerEffect}-${headerRoll}`}
		<PageHeader
			title="Style Guide"
			subtitle="Shared classes, tokens and patterns used across the site"
			effect={headerEffect}
			{...headerTuning}
		/>
	{/key}

	<div class="orb-card mb-4 flex flex-col gap-4">
		<p class="section-label mb-0">Header effects</p>
		<p class="mb-0 text-sm text-orb-muted">
			Page headers pick one of the effects in rotation at random. Click a name to preview it, and the − or + beside it to move it between the lists. Double-click a header to step to the next effect.
		</p>
		{#snippet effectChip(e: HeaderEffectName, inRotation: boolean)}
			<span class="inline-flex">
				<button class="btn-filter" aria-pressed={headerEffect === e} onclick={() => previewEffect(e)}>
					{e}
				</button>
				<button
					class="btn-filter px-2"
					title={inRotation ? 'Take out of the rotation' : 'Put back in the rotation'}
					aria-label={inRotation ? `Take ${e} out of the rotation` : `Put ${e} back in the rotation`}
					onclick={() => toggleRotation(e)}
				>
					{inRotation ? '−' : '+'}
				</button>
			</span>
		{/snippet}
		<p class="subsection-label mb-0">In rotation</p>
		<div class="flex flex-wrap gap-2">
			{#each rotation as e (e)}
				{@render effectChip(e, true)}
			{/each}
		</div>
		<p class="subsection-label mb-0">Not in rotation</p>
		<div class="flex flex-wrap gap-2">
			{#each benched as e (e)}
				{@render effectChip(e, false)}
			{:else}
				<p class="mb-0 text-sm text-orb-subtle">Every effect is in the rotation.</p>
			{/each}
		</div>
		<hr class="my-1 border-border-faint" />
		<div class="flex flex-wrap items-center gap-2">
			{#each ['random', 'none'] as const as e (e)}
				<button class="btn-filter" aria-pressed={headerEffect === e} onclick={() => previewEffect(e)}>
					{e}
				</button>
			{/each}
			<button class="btn-secondary ml-auto" onclick={() => (headerTuning = { ...headerDefaults })}>
				Reset
			</button>
		</div>
		<div class="grid gap-3 sm:grid-cols-2">
			{#each headerSliders as s (s.key)}
				<label class="flex flex-col gap-1 text-sm text-orb-muted">
					<span>{s.key}: <span class="text-orb-highlight">{headerTuning[s.key]}</span></span>
					<input
						type="range"
						min={s.min}
						max={s.max}
						step="0.05"
						bind:value={headerTuning[s.key]}
						class="accent-orb-highlight"
					/>
				</label>
			{/each}
		</div>
		<code class="text-xs break-all text-orb-subtle">{headerCode}</code>
	</div>

	<div class="mb-4 flex flex-col gap-4 rounded border border-border-faint bg-black/30 p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
		<nav aria-label="Style guide sections" class="flex flex-wrap gap-x-4 gap-y-2 font-mono text-xs uppercase tracking-wider">
			{#each contents as [id, label] (id)}
				<a href="#{id}">{label}</a>
			{/each}
		</nav>
		<div class="flex shrink-0 flex-wrap gap-4">
			<div class="flex items-center gap-2">
				<label for="theme-select" class="field-label mb-0">Theme</label>
				<select id="theme-select" class="field-input w-36 py-1.5" bind:value={$activeTheme}>
					{#each themes as option (option.value)}
						<option value={option.value}>{option.label}</option>
					{/each}
				</select>
			</div>
			<div class="flex items-center gap-2">
				<label for="layout-select" class="field-label mb-0">Layout</label>
				<select id="layout-select" class="field-input w-44 py-1.5" bind:value={$activeLayout}>
					{#each layouts as option (option.value)}
						<option value={option.value}>{option.label}</option>
					{/each}
				</select>
			</div>
		</div>
	</div>

	<section id="rules">
		<p class="section-label">Rules</p>
		<ul class="grid gap-x-8 gap-y-2 text-sm md:grid-cols-2">
			<li><strong class="text-white">Tokens, not hex.</strong> Use <code>text-orb-*</code>, <code>bg-bg-*</code>, <code>border-border-*</code> and <code>shadow-*</code>, or the <code>--orb-*</code> variables in a <code>&lt;style&gt;</code> block. Hard-coded colors belong only in game pages.</li>
			<li><strong class="text-white">Controls are flat.</strong> No gradients on buttons, tabs, inputs or badges. Gradients are kept for decoration: the page header, panel backgrounds and label rules.</li>
			<li><strong class="text-white">Small corners.</strong> <code>rounded</code> (0.25rem) is the largest radius for controls and panels; <code>rounded-xs</code> for badges, checkboxes and switches. Circles are only for avatars, status dots and radios.</li>
			<li><strong class="text-white">No pills.</strong> Badges are square tags: a colored border and colored text over a dark background, no colored fill.</li>
			<li><strong class="text-white">Badges are for tags, not stats.</strong> Don't line up rows of small boxed labels for counts or summaries ("71 Members", "23 Online"). Write them as plain text, colored if useful, separated by spacing or a <code>·</code>. If a box is truly needed, give it generous padding and gaps.</li>
			<li><strong class="text-white">No boxes in boxes.</strong> Inside a <code>section</code> or <code>orb-card</code>, lay items out with spacing, dividers or images rather than another bordered panel.</li>
			<li><strong class="text-white">Readable text.</strong> Secondary text is <code>text-orb-muted</code>, metadata is <code>text-orb-subtle</code>. Don't fade <code>text-orb-highlight</code> below /70 for text, and don't use <code>orb-accent</code> for text.</li>
			<li><strong class="text-white">Nothing below text-xs.</strong> 12px (<code>text-xs</code>) is the smallest text on the site, including badges, labels, table headers and chart axes. Use the Tailwind scale rather than arbitrary sizes like <code>text-[10px]</code> or <code>text-[0.65rem]</code>, and don't shrink a badge with a size override. Uppercase mono reads smaller than it measures, so give it <code>text-xs</code> or more. Body copy is <code>text-sm</code> or larger.</li>
			<li><strong class="text-white">Pick-or-type fields use Combobox.</strong> When a field takes a value from a known list but may take a new one, use <code>Combobox</code> rather than a <code>&lt;datalist&gt;</code> or a select next to a text input. See <a href="#fields">Form fields</a>.</li>
			<li><strong class="text-white">Previous and next use triangles.</strong> Buttons that step back and forth (pagers, clip or slide controls) show <code>◀</code> and <code>▶</code> rather than arrows, with an <code>aria-label</code> such as "Previous page". <code>Pagination</code> already does this.</li>
			<li><strong class="text-white">Decoration is opt-in.</strong> The <code>::</code> button marker comes from <code>btn-marker</code>. Pick a <code>btn-*</code> class for every button rather than relying on the bare <code>&lt;button&gt;</code> look.</li>
			<li><strong class="text-white">Bare elements are styled.</strong> <code>h1</code>–<code>h5</code>, <code>section</code>, <code>a</code>, <code>ul</code> and <code>button</code> already have a look. Check before adding classes to them.</li>
			<li><strong class="text-white">Game pages can differ.</strong> WoW, Tribes, GTA and the other game pages may match their game's look. Override the <code>--orb-*</code> variables on a wrapper first, then add page styles. See <a href="#game-pages">Game pages</a>.</li>
		</ul>
	</section>

	<section id="color">
		<p class="section-label">Color tokens</p>
		<p class="body-secondary">
			Defined in <code>src/lib/themes/orb-default.css</code>; the themes in the same folder redefine the <code>--orb-*</code> values. Muted and subtle are mixed from the highlight color, so they follow the theme.
		</p>
		<div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
			{#each swatches as swatch (swatch.name)}
				<div class="overflow-hidden rounded border border-border-faint">
					<div class="h-12 {swatch.cls}"></div>
					<div class="space-y-0.5 bg-black/40 px-3 py-2">
						<p class="mb-0 font-mono text-xs text-white">{swatch.name}</p>
						<p class="mb-0 font-mono text-xs text-orb-subtle">{swatch.css}</p>
						<p class="mb-0 text-xs text-orb-muted">{swatch.use}</p>
					</div>
				</div>
			{/each}
		</div>
	</section>

	<section id="contrast">
		<p class="section-label">Text contrast</p>
		<p class="body-secondary">
			Measured live for the selected theme. Body text needs AA (4.5:1); AAA is 7:1. "Large" passes only for text 18px and up or bold 14px and up.
		</p>
		<div class="overflow-x-auto">
			<table class="w-full min-w-[36rem] text-sm">
				<thead>
					<tr class="border-b border-border-faint">
						<th class="px-3 py-2 text-left font-mono text-xs uppercase tracking-widest text-orb-muted">Class</th>
						{#each contrastBgs as bg (bg)}
							<th class="px-3 py-2 text-left font-mono text-xs uppercase tracking-widest text-orb-muted">on {bg}</th>
						{/each}
						<th class="px-3 py-2 text-left font-mono text-xs uppercase tracking-widest text-orb-muted">Use</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-border-faint">
					{#each textSamples as sample, i (sample.cls)}
						<tr>
							<td class="px-3 py-2 font-mono text-xs whitespace-nowrap text-white">{sample.cls}</td>
							{#each contrastBgs as bg, j (bg)}
								{@const ratio = ratios[i]?.[j] ?? 0}
								<td class="{bg} px-3 py-2 whitespace-nowrap">
									<span bind:this={sampleEls[i][j]} class={sample.cls}>Aa {ratio.toFixed(1)}</span>
									{#if ratio}
										<span class="{grade(ratio).cls} ml-2">{grade(ratio).label}</span>
									{/if}
								</td>
							{/each}
							<td class="px-3 py-2 text-xs text-orb-muted">{sample.use}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section id="type">
		<p class="section-label">Typography</p>
		<div class="grid gap-6 md:grid-cols-2">
			<div class="space-y-2">
				<h2>h2: panel heading bar</h2>
				<h3>h3: Ropa Sans, 2xl</h3>
				<h4>h4: Ropa Sans, xl</h4>
				<h5>h5: Ropa Sans, lg</h5>
			</div>
			<div class="space-y-2">
				<p class="text-base text-orb-highlight">Body: text-orb-highlight, the default inside main.</p>
				<p class="body-secondary">Secondary: body-secondary or text-orb-muted.</p>
				<p class="text-xs text-orb-subtle">Metadata: text-orb-subtle. Updated 3 hours ago.</p>
				<p class="text-sm">
					<a href="#type">Link</a> inside text. Links are <code>orb-link</code>, white on hover.
				</p>
				<p class="text-sm">
					Inline <code>code</code> and <kbd class="rounded-xs border border-border-default bg-black/60 px-1.5 py-0.5 font-mono text-xs text-white">F1</kbd> keys use Fira Mono.
				</p>
			</div>
		</div>
	</section>

	<section id="decoration">
		<p class="section-label">Decorative elements</p>
		<p class="body-secondary">
			These carry the site's look. They're applied automatically (h2), by a component (PageHeader) or with one class, so pages don't rebuild them.
		</p>
		<div class="grid gap-6 lg:grid-cols-2">
			<div class="space-y-4">
				<p class="subsection-label">Page header</p>
				<p class="text-sm text-orb-muted">
					Every page opens with <code>PageHeader</code> rather than a bare h1: layered gradients, an animated canvas effect picked at random, and a glowing Ropa Sans title. Pass <code>effect</code> or <code>pool</code> to choose, <code>icon</code> for a leading icon, and keep <code>subtitle</code> plain or leave it out.
				</p>
				<p class="subsection-label">Section and sub-section labels</p>
				<p class="section-label">Section label</p>
				<p class="subsection-label">Sub-section label</p>
				<p class="text-sm text-orb-muted">
					Mono uppercase with a fading rule. <code>section-label</code> opens a block, <code>subsection-label</code> splits one.
				</p>
				<p class="subsection-label">Button marker</p>
				<div class="flex flex-wrap gap-3">
					<button class="btn-primary btn-marker">Refresh roster</button>
					<button class="btn-ghost btn-marker">Retry</button>
				</div>
			</div>
			<div class="space-y-4">
				<p class="subsection-label">Glows</p>
				<div class="flex flex-wrap gap-5 p-2">
					{#each ['shadow-glow-highlight', 'shadow-glow-success', 'shadow-glow-danger', 'shadow-panel'] as glow (glow)}
						<div class="flex min-h-16 min-w-40 items-center justify-center rounded border border-border-faint bg-bg-deep px-4 py-3 text-center font-mono text-xs whitespace-nowrap text-orb-muted {glow}">{glow}</div>
					{/each}
				</div>
				<p class="subsection-label">Framed image</p>
				<div class="flex items-center gap-4">
					<div class="rounded border border-border-faint/60 bg-bg-deep/40 p-1 shadow-panel">
						<img src="/images/orb-embed.png" alt="" class="h-16 w-16 rounded object-cover" />
					</div>
					<p class="mb-0 text-sm text-orb-muted">Avatars, box art and screenshots sit in a thin bordered frame with the panel glow.</p>
				</div>
				<p class="subsection-label">Dividers</p>
				<hr class="border-border-faint" />
				<div class="flex items-center gap-4">
					<hr class="flex-1 border-border-faint" />
					<span class="font-mono text-xs uppercase tracking-widest text-orb-subtle">or</span>
					<hr class="flex-1 border-border-faint" />
				</div>
				<p class="subsection-label">Icon well</p>
				<div class="flex gap-3">
					<div class="icon-well border-border-default bg-bg-mid/40 text-orb-highlight">★</div>
					<div class="icon-well icon-well-danger">⚠</div>
				</div>
			</div>
		</div>
		{@render snippet(code.decoration)}
	</section>

	<section id="buttons">
		<p class="section-label">Buttons</p>
		<p class="body-secondary">
			Flat fill, 1px border, 0.25rem corners. Every button should name a variant. <code>.btn</code> gives a link the same look.
		</p>
		<div class="grid gap-6 lg:grid-cols-2">
			<div class="space-y-4">
				<p class="subsection-label">Variants</p>
				<div class="flex flex-wrap gap-3">
					<button class="btn-primary">Primary</button>
					<button class="btn-secondary">Secondary</button>
					<button class="btn-ghost">Ghost</button>
					<button class="btn-success">Success</button>
					<button class="btn-warning">Warning</button>
					<button class="btn-danger">Danger</button>
				</div>
				<p class="subsection-label">Sizes</p>
				<div class="flex flex-wrap items-center gap-3">
					<button class="btn-primary btn-sm">btn-sm</button>
					<button class="btn-primary">Default</button>
					<button class="btn-primary btn-lg">btn-lg</button>
				</div>
				<p class="subsection-label">States</p>
				<div class="flex flex-wrap items-center gap-3">
					<button class="btn-primary">Default</button>
					<button class="btn-primary" disabled>Disabled</button>
					<button class="btn-primary items-center gap-2">
						<svg class="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
							<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
							<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z" />
						</svg>
						Loading
					</button>
				</div>
			</div>
			<div class="space-y-4">
				<p class="subsection-label">With icons</p>
				<div class="flex flex-wrap items-center gap-3">
					<button class="btn-primary items-center gap-2">
						<svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
						</svg>
						Add
					</button>
					<button class="btn-secondary items-center justify-center p-2 leading-none" aria-label="Delete">
						<svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
						</svg>
					</button>
					<a class="btn btn-primary" href="#buttons">Link as button</a>
				</div>
				<p class="subsection-label">Unstyled</p>
				<div class="flex flex-wrap items-center gap-6 text-sm">
					<button class="btn-link">btn-link</button>
					<button class="btn-link uppercase tracking-wide" disabled>btn-link disabled</button>
				</div>
				<p class="text-sm text-orb-muted">
					<code>btn-link</code> looks like a link. <code>btn-row</code> strips everything (<code>display: contents</code>) so a whole row or card can be the button.
				</p>
			</div>
		</div>
		{@render snippet(code.buttons)}
	</section>

	<div class="section-row">
		<section id="tabs">
			<p class="section-label">Tabs</p>
			<p class="body-secondary">
				Switch views within one panel. The active tab gets a highlight background as well as the underline, so it reads at a glance;
				mark it with <code>aria-selected</code> on buttons or the <code>active</code> class on links. Keep the active tab's weight and
				size the same as the others so the row doesn't shift. Scrolls sideways on narrow screens.
			</p>
			<div>
				<div class="tabs" role="tablist">
					{#each tabs as tab (tab.id)}
						<button
							class="tab"
							role="tab"
							aria-selected={activeTab === tab.id}
							onclick={() => (activeTab = tab.id)}
						>
							{tab.label}
							{#if tab.count}<span class="ml-1 text-orb-subtle">({tab.count})</span>{/if}
						</button>
					{/each}
				</div>
				<p class="pt-3 text-sm text-orb-muted">Showing {tabs.find((t) => t.id === activeTab)?.label}.</p>
			</div>
			{@render snippet(code.tabs)}
		</section>

		<section id="filters">
			<p class="section-label">Filters</p>
			<p class="body-secondary">Pick one option that narrows a list, such as sort order or status.</p>
			<div class="flex flex-wrap gap-1">
				{#each filters as f (f.id)}
					<button class="btn-filter" aria-pressed={activeFilter === f.id} onclick={() => (activeFilter = f.id)}>{f.label}</button>
				{/each}
			</div>
			{@render snippet(code.filters)}
		</section>
	</div>

	<div class="section-row">
		<section id="pagination">
			<p class="section-label">Pagination</p>
			<p class="body-secondary">Use <code>Pagination</code> (<code>$lib/components/Pagination.svelte</code>) rather than building the pager by hand. Bind <code>page</code> for client-side paging, or pass <code>href</code> to render links. It hides itself when there is only one page.</p>
			<Pagination bind:page {totalPages} label="Example pages" />
			{@render snippet(code.pagination)}
		</section>

		<section id="checks">
			<p class="section-label">Checkboxes, radios, switches</p>
			<p class="body-secondary">Wrap the input and its text in <code>label.check</code> so the whole line is clickable.</p>
			<div class="grid gap-4 sm:grid-cols-3">
				<div class="flex flex-col gap-2">
					<p class="field-label">Checkbox</p>
					<label class="check"><input type="checkbox" class="check-input" bind:checked={checkA} /> Include DLC</label>
					<label class="check"><input type="checkbox" class="check-input" bind:checked={checkB} /> Hide alts</label>
					<label class="check"><input type="checkbox" class="check-input" disabled /> Disabled</label>
				</div>
				<div class="flex flex-col gap-2">
					<p class="field-label">Radio</p>
					{#each [['us', 'US'], ['eu', 'EU'], ['oce', 'OCE']] as [val, label] (val)}
						<label class="check"><input type="radio" class="check-input" bind:group={radioValue} value={val} /> {label}</label>
					{/each}
				</div>
				<div class="flex flex-col gap-2">
					<p class="field-label">Switch</p>
					<label class="check"><input type="checkbox" role="switch" class="switch-input" bind:checked={switchOn} /> {switchOn ? 'On' : 'Off'}</label>
					<label class="check"><input type="checkbox" role="switch" class="switch-input" disabled /> Disabled</label>
				</div>
			</div>
			{@render snippet(code.checks)}
		</section>
	</div>

	<section id="fields">
		<p class="section-label">Form fields</p>
		<div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
			<div>
				<label class="field-label" for="sg-text">Text input</label>
				<input id="sg-text" type="text" placeholder="Placeholder…" class="field-input" />
				<p class="field-hint">Helper text below the input.</p>
			</div>
			<div>
				<label class="field-label" for="sg-error">Error state</label>
				<input id="sg-error" type="text" value="bad@value" class="field-input field-input-error" />
				<p class="mt-1 text-xs text-danger-muted">This field has a problem.</p>
			</div>
			<div>
				<label class="field-label" for="sg-select">Select</label>
				<select id="sg-select" bind:value={selectValue} class="field-input">
					<option value="">Choose one…</option>
					<option value="a">Alpha</option>
					<option value="b">Beta</option>
				</select>
			</div>
			<div>
				<label class="field-label" for="sg-disabled">Disabled</label>
				<input id="sg-disabled" type="text" value="Can't edit this" disabled class="field-input cursor-not-allowed opacity-40" />
			</div>
			<div>
				<label class="field-label" for="sg-range">Range: {rangeValue}</label>
				<input id="sg-range" type="range" bind:value={rangeValue} min="0" max="100" class="w-full accent-orb-highlight" />
			</div>
			<div>
				<label class="field-label" for="sg-textarea">Textarea</label>
				<textarea id="sg-textarea" rows="2" placeholder="Longer text…" class="field-input resize-none"></textarea>
			</div>
		</div>
		{@render snippet(code.fields)}

		<div class="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
			<div>
				<label class="field-label" for="sg-combo">Combobox</label>
				<Combobox id="sg-combo" placeholder="Pick or type a game" newLabel="New game" options={comboOptions} bind:value={comboValue} />
				<p class="field-hint">Pick from the list or type a new value.</p>
			</div>
			<p class="m-0 self-center text-sm text-orb-muted">
				Use <code>Combobox</code> when a value is usually picked from a known list but a new one can be typed, such as a game name.
				The full list shows on click or ▼ even when a value is filled in, typing filters it, and arrow keys, Enter and Escape work.
				Hints such as counts show faintly on the right. The list opens in the top layer, so modals and scrolling panels never clip it.
				Pass <code>allowNew={false}</code> when only listed values are allowed.
			</p>
		</div>
		{@render snippet(code.combobox)}
	</section>

	<section id="badges">
		<p class="section-label">Badges and status</p>
		<p class="body-secondary">Short labels for type, state or role. Square, bordered, no colored fill.</p>
		<div class="flex flex-wrap items-center gap-3">
			<span class="badge-primary">Primary</span>
			<span class="badge-success">Success</span>
			<span class="badge-warning">Stale</span>
			<span class="badge-danger">Error</span>
			<span class="badge-neutral">Neutral</span>
			<span class="badge-solid-primary">Officer</span>
			<span class="badge-solid-danger">Banned</span>
			<span class="badge-success"><span class="size-1.5 animate-pulse rounded-full bg-success"></span>Online</span>
			<span class="badge-neutral"><span class="size-1.5 rounded-full bg-orb-subtle"></span>Offline</span>
		</div>
		<div class="flex flex-wrap items-center gap-4 text-sm text-orb-muted">
			<span class="inline-flex items-center gap-1.5"><span class="size-2 rounded-full bg-success"></span>online</span>
			<span class="inline-flex items-center gap-1.5"><span class="size-2 rounded-full bg-warning"></span>idle</span>
			<span class="inline-flex items-center gap-1.5"><span class="size-2 rounded-full bg-danger"></span>busy</span>
		</div>
		{@render snippet(code.badges)}
	</section>

	<section id="feedback">
		<p class="section-label">Alerts, toasts and dialogs</p>
		<div class="grid gap-6 lg:grid-cols-2">
			<div class="space-y-3">
				<div class="alert-info"><span class="font-mono">ℹ</span><div><p class="mb-0 font-semibold">Info</p><p class="mb-0 opacity-80">Something worth knowing.</p></div></div>
				<div class="alert-success"><span class="font-mono">✓</span><div><p class="mb-0 font-semibold text-success-muted">Saved</p><p class="mb-0 opacity-80">Your changes are in.</p></div></div>
				<div class="alert-warning"><span class="font-mono">⚠</span><div><p class="mb-0 font-semibold text-warning-muted">Heads up</p><p class="mb-0 opacity-80">This data is a few hours old.</p></div></div>
				<div class="alert-danger"><span class="font-mono">✕</span><div><p class="mb-0 font-semibold">Couldn't load</p><p class="mb-0 opacity-80">The API didn't answer. Try again in a bit.</p></div></div>
			</div>
			<div class="space-y-4">
				<p class="subsection-label">Toasts</p>
				<div class="flex flex-wrap gap-3">
					{#each ['success', 'error', 'info', 'warning'] as const as type (type)}
						<button class="btn-secondary capitalize" onclick={() => showToast(`This is a ${type} toast`, type)}>{type}</button>
					{/each}
				</div>
				<p class="subsection-label">Dialogs</p>
				<p class="body-secondary">Site-wide modals use <code>Modal</code> (<code>$lib/components/Modal.svelte</code>): pass <code>open</code>, <code>onclose</code> and the heading's id as <code>labelledby</code>. It brings the overlay, close button, Escape key and the pop-in and fold-out animation. Width defaults to <code>max-w-md</code>; pass <code>class</code> to change it.</p>
				<div class="flex flex-wrap gap-3">
					<button class="btn-primary" onclick={() => (modalOpen = true)}>Open modal</button>
					<button class="btn-danger" onclick={() => (confirmOpen = true)}>Destructive confirm</button>
				</div>
			</div>
		</div>
	</section>

	<section id="loading">
		<p class="section-label">Loading</p>
		<div class="flex flex-wrap items-start gap-10">
			<div class="flex flex-col items-center gap-2">
				<svg class="h-8 w-8 animate-spin text-orb-highlight" fill="none" viewBox="0 0 24 24">
					<circle class="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
					<path class="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z" />
				</svg>
				<span class="font-mono text-xs text-orb-muted">Spinner</span>
			</div>
			<div class="flex w-48 flex-col gap-2">
				<div class="h-2.5 animate-pulse rounded-xs bg-orb-highlight/10"></div>
				<div class="h-2.5 w-3/4 animate-pulse rounded-xs bg-orb-highlight/10"></div>
				<div class="h-2.5 w-1/2 animate-pulse rounded-xs bg-orb-highlight/10"></div>
				<span class="mt-1 font-mono text-xs text-orb-muted">Skeleton</span>
			</div>
			<div class="flex w-48 flex-col gap-2">
				<div class="progress"><div class="progress-bar" style="width: {rangeValue}%"></div></div>
				<span class="font-mono text-xs text-orb-muted">progress / progress-bar</span>
			</div>
		</div>
	</section>

	<section id="cards">
		<p class="section-label">Cards</p>
		<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
			<div class="orb-card">
				<h3 class="mb-1 text-xl">orb-card</h3>
				<p class="body-secondary mb-0">The main panel: gradient background, border and glow.</p>
			</div>
			<div class="orb-card overflow-hidden !p-0">
				<div class="border-b border-border-faint bg-black/30 px-5 py-3">
					<p class="mb-0 font-mono text-xs uppercase tracking-widest text-white">Card header</p>
				</div>
				<div class="p-5">
					<p class="body-secondary mb-0">A card with a header strip.</p>
				</div>
			</div>
			<a href="#cards" class="orb-card block no-underline hover:border-border-strong hover:no-underline hover:shadow-glow-highlight">
				<h3 class="mb-1 text-xl">Linked card</h3>
				<p class="body-secondary mb-0">Glows on hover. Make the whole card the link.</p>
			</a>
		</div>
	</section>

	<section id="tables">
		<p class="section-label">Tables</p>
		<div class="overflow-x-auto rounded border border-border-default">
			<table class="w-full min-w-[28rem] text-sm">
				<thead>
					<tr class="border-b border-border-faint bg-black/50">
						{#each ['Name', 'Status', 'Rank', ''] as col, i (i)}
							<th class="px-4 py-3 font-mono text-xs uppercase tracking-widest text-orb-muted {i === 3 ? 'text-right' : 'text-left'}">{col}</th>
						{/each}
					</tr>
				</thead>
				<tbody class="divide-y divide-border-faint">
					{#each [['Nyx', 'online', 'Officer'], ['Vex', 'offline', 'Member'], ['Kael', 'online', 'Alt']] as [name, status, rank] (name)}
						<tr class="transition-colors hover:bg-orb-highlight/[0.04]">
							<td class="px-4 py-3 font-medium text-white">{name}</td>
							<td class="px-4 py-3">
								<span class={status === 'online' ? 'badge-success' : 'badge-neutral'}>{status}</span>
							</td>
							<td class="px-4 py-3 text-orb-muted">{rank}</td>
							<td class="px-4 py-3 text-right"><button class="btn-ghost btn-sm">Edit</button></td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section id="accordion">
		<p class="section-label">Accordion</p>
		<div class="divide-y divide-border-faint overflow-hidden rounded border border-border-default">
			{#each [['Who is Orb?', 'A gaming community going since 2000. The about page has the history.'], ['How do I join?', 'Joining is by referral through Discord. Ask someone you know in Orb.'], ['Which games?', 'Mostly WoW, Tribes and GTA Online, plus whatever we are into this month.']] as [q, a], i (q)}
				<div>
					<button
						onclick={() => (accordionOpen = accordionOpen === i ? null : i)}
						aria-expanded={accordionOpen === i}
						class="flex w-full items-center justify-between rounded-none border-0 bg-transparent px-5 py-4 text-left text-sm text-orb-highlight hover:bg-white/5"
					>
						{q}
						<svg class="h-4 w-4 shrink-0 transition-transform {accordionOpen === i ? 'rotate-180' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
						</svg>
					</button>
					{#if accordionOpen === i}
						<div class="border-t border-border-faint px-5 py-4 text-sm text-orb-muted">{a}</div>
					{/if}
				</div>
			{/each}
		</div>
	</section>

	<section id="scroll-panel">
		<p class="section-label">Scroll panel</p>
		<p class="body-secondary">A box with a height limit that scrolls inside itself, using the thin themed scrollbar.</p>
		<ul class="scroll-panel max-h-32 list-none space-y-1 pl-0 pr-1 text-sm text-orb-muted">
			{#each Array.from({ length: 12 }, (_, i) => i + 1) as n (n)}
				<li>Row {n}</li>
			{/each}
		</ul>
		{@render snippet(code.scrollPanel)}
	</section>

	<section id="empty">
		<p class="section-label">Empty state</p>
		<div class="rounded border border-dashed border-border-faint bg-black/30 px-6 py-12 text-center">
			<div class="icon-well mx-auto mb-4 border-border-faint bg-bg-mid/30 text-orb-subtle">∅</div>
			<h3 class="text-xl">Nothing here yet</h3>
			<p class="body-secondary mt-1">Nobody has posted screenshots for this game.</p>
		</div>
	</section>

	<section id="admin">
		<p class="section-label">Admin pages</p>
		<p class="body-secondary">
			The admin dashboard uses open sections instead of boxes: a thin line between sections, the title on the left with an icon,
			and the content on the right. Labels are grey, values are white, and colour only marks meaning (green on or confirmed,
			yellow unconfirmed, red disabled or danger). Buttons use <code>btn-lg</code>. Use <code>AdminSectionTitle</code>
			(<code>$lib/components/admin</code>) for the title; leave its description off when it would only restate the title.
		</p>
		<div>
			<dl class="admin-facts admin-facts-small pb-6">
				<div><dt>Role</dt><dd>Member</dd></div>
				<div><dt>Status</dt><dd class="text-success">Active</dd></div>
				<div><dt>Email</dt><dd class="text-warning">Unconfirmed</dd></div>
			</dl>
			<div class="admin-section">
				<AdminSectionTitle icon={user} title="Account details" about="Name and email." />
				<div class="flex max-w-xl flex-col gap-4">
					<div>
						<label for="sg-admin-name" class="admin-field-label">Display name</label>
						<input id="sg-admin-name" class="field-input" value="Test Orbling" />
					</div>
					<dl class="admin-rows">
						<div class="admin-row"><dt>Password</dt><dd>Set</dd></div>
						<div class="admin-row"><dt>Two-step</dt><dd class="text-success">On</dd></div>
					</dl>
					<div><button type="button" class="btn-primary btn-lg">Save details</button></div>
				</div>
			</div>
			<div class="admin-section-wide">
				<AdminSectionTitle icon={history} title="Recent activity" />
				<div class="overflow-x-auto">
					<table class="admin-table min-w-[28rem]">
						<thead><tr><th>When</th><th>Action</th><th>By</th></tr></thead>
						<tbody>
							<tr><td class="text-white">Dec 8, 10:14 AM</td><td class="text-white">Changed role</td><td class="text-orb-muted">Lucid</td></tr>
							<tr><td class="text-white">Dec 8, 10:13 AM</td><td class="text-warning">Failed sign-in</td><td class="text-orb-muted">—</td></tr>
						</tbody>
					</table>
				</div>
			</div>
		</div>
		<pre class="overflow-x-auto rounded bg-black/40 p-4 text-xs"><code>{`<div class="admin-section">
  <AdminSectionTitle icon={user} title="Account details" about="Name and email." />
  <dl class="admin-rows">
    <div class="admin-row"><dt>Password</dt><dd>Set</dd></div>
  </dl>
</div>
<div class="admin-section-wide">  <!-- full width, for tables -->
  <table class="admin-table">…</table>
</div>`}</code></pre>
	</section>

	<section id="game-pages">
		<p class="section-label">Game pages</p>
		<p class="body-secondary">
			Game pages can look like their game. Start by overriding the <code>--orb-*</code> variables on the page wrapper: every token utility and shared class above reads them where it's used, so buttons, tabs and badges pick up the new colors without new classes. Put anything game-specific (fonts, frames, textures) in that page's <code>&lt;style&gt;</code> block.
		</p>
		<div
			class="space-y-4 rounded border border-border-default bg-bg-deep p-4 text-orb-highlight"
			style="--orb-highlight: #ff9b2f; --orb-link: #ffd2a1; --orb-accent: #ff6a00; --orb-bg-deep: #120902; --orb-bg-mid: #2b1405; --orb-border: rgba(255, 155, 47, 0.4); --orb-border-faint: rgba(255, 155, 47, 0.15); --orb-border-strong: rgba(255, 155, 47, 0.8);"
		>
			<p class="subsection-label">Same markup, overridden tokens</p>
			<div class="flex flex-wrap items-center gap-3">
				<button class="btn-primary">Primary</button>
				<button class="btn-ghost">Ghost</button>
				<span class="badge-primary">Badge</span>
				<label class="check"><input type="checkbox" class="check-input" checked /> Checkbox</label>
				<label class="check"><input type="checkbox" role="switch" class="switch-input" checked /> Switch</label>
			</div>
			<div class="tabs" role="tablist">
				<button class="tab" role="tab" aria-selected="true">Overview</button>
				<button class="tab" role="tab" aria-selected="false">Servers</button>
			</div>
			<p class="mb-0 text-sm">Body text, <span class="text-orb-muted">muted text</span>, <a href="#game-pages">a link</a>.</p>
		</div>
		{@render snippet(code.gamePage)}
	</section>
</Container>
