<script lang="ts">
	import { heroEmblemUrl, talentBackgroundUrl } from '$lib/wow/talentArt';
	import type { WowTalentData, WowTalentNode, WowTalentTree } from '$lib/types/wow';

	let {
		realm,
		name,
		loadoutCode = $bindable(null)
	}: {
		realm: string;
		name: string;
		/** The loaded loadout's import code, handed up for the buttons in the tab bar. */
		loadoutCode?: string | null;
	} = $props();

	// Tree units: Blizzard places neighbouring nodes 600 apart.
	const PAD = 280;
	const NODE = 400;

	let data = $state<WowTalentData | null>(null);
	let loading = $state(true);
	let error = $state('');
	let retry = $state(0);

	$effect(() => {
		void retry;
		if (!realm || !name) return;
		const ctrl = new AbortController();
		loading = true;
		error = '';
		(async () => {
			try {
				const res = await fetch(
					`/api/wow/character/talents?realm=${encodeURIComponent(realm)}&name=${encodeURIComponent(name)}`,
					{ signal: ctrl.signal }
				);
				const body = await res.json();
				if (!res.ok || body?.error) throw new Error(body?.message || 'Failed to load talents');
				data = body;
			} catch (err: unknown) {
				if (err instanceof Error && err.name === 'AbortError') return;
				error = err instanceof Error ? err.message : 'Unknown error';
			} finally {
				if (!ctrl.signal.aborted) loading = false;
			}
		})();
		return () => ctrl.abort();
	});

	// Width over height of the three trees side by side, so the row can be capped to fit the panel.
	const rowRatio = $derived.by(() => {
		const all = trees.map((t) => t.tree);
		const width = all.reduce((sum, t) => sum + t.width + PAD * 2, 0);
		const height = Math.max(...all.map((t) => t.height + PAD * 2));
		return all.length ? width / height : 1;
	});

	const trees = $derived(
		data
			? [
					{ tree: data.classTree, hero: false },
					...(data.heroTree ? [{ tree: data.heroTree, hero: true }] : []),
					{ tree: data.specTree, hero: false }
				]
			: []
	);

	$effect(() => {
		loadoutCode = data?.loadoutCode ?? null;
	});

	const shownChoices = (node: WowTalentNode) => {
		const pick = node.choices.find((c) => c.talentId === node.chosen);
		return node.rank && pick ? [pick] : node.choices;
	};
</script>

{#snippet treeView(tree: WowTalentTree, hero: boolean)}
	{@const w = tree.width + PAD * 2}
	{@const h = tree.height + PAD * 2}
	{@const byId = new Map(tree.nodes.map((n) => [n.id, n]))}
	<div
		class="tree-col mx-auto w-full min-w-0 space-y-1 md:[flex:var(--grow)_1_0]"
		style="--grow: {w};"
	>
		<p
			class="tree-head mb-0 border-b border-border-faint/40 px-2 pt-2 pb-2.5 text-center text-sm leading-tight font-semibold {hero
				? 'hero-name'
				: 'text-white'}"
		>
			{tree.name}
		</p>
		{#if hero && data}
			<img
				src={heroEmblemUrl(data.className, tree.name)}
				alt=""
				class="hero-emblem mx-auto mt-2 block aspect-square w-3/5 rounded-full"
				onerror={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
			/>
		{/if}
		<div
			class="tree relative w-full"
			style="aspect-ratio: {w} / {h}; --node: {(NODE / w) * 100}cqw;"
		>
			<svg
				class="absolute inset-0 h-full w-full"
				viewBox="{-PAD} {-PAD} {w} {h}"
				aria-hidden="true"
			>
				{#each tree.nodes as node (node.id)}
					{#each node.parents as parentId (parentId)}
						{@const parent = byId.get(parentId)}
						{#if parent}
							<line
								x1={parent.x}
								y1={parent.y}
								x2={node.x}
								y2={node.y}
								class="link"
								class:lit={parent.rank > 0 && node.rank > 0}
								vector-effect="non-scaling-stroke"
							/>
						{/if}
					{/each}
				{/each}
			</svg>

			{#each tree.nodes as node (node.id)}
				{@const shown = shownChoices(node)}
				{@const main = shown[0]}
				<a
					href="https://www.wowhead.com/spell={main.spellId}"
					data-wowhead="spell={main.spellId}"
					target="_blank"
					rel="noopener noreferrer"
					class="node node-{node.type.toLowerCase()}"
					class:taken={node.rank > 0}
					class:partial={node.rank > 0 && node.rank < node.maxRank}
					style="left: {((node.x + PAD) / w) * 100}%; top: {((node.y + PAD) / h) * 100}%;"
					aria-label="{shown.map((c) => c.name).join(' or ')}{node.rank
						? ` (${node.rank}/${node.maxRank})`
						: ''}"
				>
					<span class="face">
						{#each shown as choice, i (i)}
							{#if choice.icon}
								<img
									src={choice.icon}
									alt=""
									loading="lazy"
									class:half={shown.length > 1}
									class:right={i === 1}
								/>
							{/if}
						{/each}
					</span>
					{#if node.rank > 0}
						<span class="rank tabular-nums">{node.rank}/{node.maxRank}</span>
					{/if}
				</a>
			{/each}
		</div>
		{#if hero && data?.heroBlurb}
			<p class="blurb mx-auto mb-0 max-w-64 px-2 text-center text-xs leading-relaxed italic">
				{data.heroBlurb}
			</p>
		{:else if hero && data?.heroKeystone}
			<div class="keystone mx-auto max-w-64 rounded px-3 py-2 text-center text-xs leading-snug">
				<p class="mb-0.5 font-semibold text-white">{data.heroKeystone.name}</p>
				<p class="mb-0 whitespace-pre-line text-orb-muted">{data.heroKeystone.description}</p>
			</div>
		{/if}
	</div>
{/snippet}

<div
	class="talents min-h-full space-y-2 p-3 md:px-5 md:py-3"
	style={data ? `--art: url('${talentBackgroundUrl(data.className, data.specName)}');` : ''}
>
	{#if loading && !data}
		<p class="mb-0 text-xs uppercase tracking-widest text-orb-subtle">Loading talents...</p>
	{:else if error}
		<div class="flex flex-col items-start gap-3">
			<p class="mb-0 text-sm text-danger-muted">{error}</p>
			<button type="button" class="btn-primary text-xs" onclick={() => retry++}>Retry</button>
		</div>
	{:else if !data}
		<p class="mb-0 text-sm text-orb-muted">No talent loadout from Battle.net for this character.</p>
	{:else}
		<div
			class="tree-row mx-auto flex flex-col gap-6 md:flex-row md:items-start md:gap-4"
			style="--ratio: {rowRatio};"
		>
			{#each trees as { tree, hero } (tree.name)}
				{@render treeView(tree, hero)}
			{/each}
		</div>
	{/if}
</div>

<style>
	/* The panel is a size container, so the trees can shrink to fit its height */
	@media (min-width: 48rem) {
		.tree-row {
			max-width: calc((100cqh - 5rem) * var(--ratio) + 2rem);
		}
	}

	/* Stacked on a phone, each tree keeps the same scale rather than filling the width */
	@media (max-width: 47.99rem) {
		.tree-col {
			max-width: calc(var(--grow) * 0.062px);
		}
	}

	/* The in-game backdrop, darkened at the top where the headings sit */
	.talents {
		background:
			linear-gradient(to bottom, rgba(0, 0, 0, 0.75), rgba(0, 0, 0, 0.35) 30%, rgba(0, 0, 0, 0.55)),
			var(--art, none) top right / cover no-repeat;
	}

	.hero-emblem {
		border: 3px solid #e9b93c;
		box-shadow:
			0 0 0 1px #000,
			0 0 14px rgba(233, 185, 60, 0.45);
	}

	.tree {
		container-type: inline-size;
	}

	/* The same carved serif as the Progress tab's instance names */
	.tree-head {
		font-family: 'Cinzel', serif;
		font-size: 1rem;
		letter-spacing: 0.03em;
		text-shadow:
			0 1px 3px rgba(0, 0, 0, 0.95),
			0 0 8px rgba(0, 0, 0, 0.7);
	}

	/* Parchment-gold, like the hero talent screen's description */
	.blurb {
		color: #e8d5a6;
		text-shadow: 0 1px 3px rgba(0, 0, 0, 0.95);
	}

	.keystone {
		background: rgba(0, 0, 0, 0.55);
		border: 1px solid rgba(233, 185, 60, 0.35);
	}

	.hero-name {
		color: #f4c33f;
		text-shadow: 0 0 10px rgba(244, 195, 63, 0.35);
	}

	.link {
		stroke: rgba(150, 150, 150, 0.35);
		stroke-width: 2;
	}

	.link.lit {
		stroke: #e9b93c;
		filter: drop-shadow(0 0 2px rgba(233, 185, 60, 0.8));
	}

	.node {
		--ring: #3a3f47;
		position: absolute;
		width: var(--node);
		aspect-ratio: 1;
		transform: translate(-50%, -50%);
		text-decoration: none;
		transition: transform 120ms ease;
	}

	.node:hover {
		transform: translate(-50%, -50%) scale(1.1);
		z-index: 1;
	}

	.node.taken {
		--ring: linear-gradient(160deg, #fff0b0 0%, #e9b93c 40%, #8a5a12 100%);
		filter: drop-shadow(0 0 5px rgba(233, 185, 60, 0.55));
	}

	.node.partial {
		--ring: linear-gradient(160deg, #c8ffc0 0%, #4ccf3c 45%, #1d6b14 100%);
		filter: drop-shadow(0 0 5px rgba(76, 207, 60, 0.5));
	}

	/* The ring is the face's background showing around the icon */
	.face {
		position: absolute;
		inset: 0;
		display: block;
		padding: 7%;
		background: var(--ring);
		overflow: hidden;
	}

	.face img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		background: #0b0d12;
	}

	.node:not(.taken) .face img {
		filter: grayscale(1) brightness(0.5);
	}

	.node:not(.taken):hover .face img {
		filter: grayscale(0.4) brightness(0.8);
	}

	.node-passive .face,
	.node-passive .face img {
		border-radius: 50%;
	}

	.node-active .face {
		border-radius: 18%;
	}

	.node-active .face img {
		border-radius: 12%;
	}

	.node-choice .face,
	.node-choice .face img {
		clip-path: polygon(30% 0, 70% 0, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0 70%, 0 30%);
	}

	/* An unpicked choice node shows both options, split down the middle */
	.node-choice .face {
		display: flex;
	}

	.face img.half {
		width: 50%;
		object-position: left;
		clip-path: none;
	}

	.face img.half.right {
		object-position: right;
		border-left: 1px solid #000;
	}

	.rank {
		position: absolute;
		right: -22%;
		bottom: -14%;
		padding: 0 0.2rem;
		border-radius: 2px;
		background: rgba(0, 0, 0, 0.85);
		color: #f4c33f;
		font-size: 0.75rem;
		font-weight: 700;
		line-height: 1.15;
	}

	.node.partial .rank {
		color: #6be35a;
	}
</style>
