<script lang="ts">
	import type { CodexLinks, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexEntry, CodexSection } from '$lib/data/orbitalVelocity/codexTypes';
	import { recordsOn } from '$lib/data/orbitalVelocity/gameEdits';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { shipBars } from '$lib/data/orbitalVelocity/shipBars';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
	import type { FactionId } from '$lib/types/orbitalVelocity';
	import CodexForm from './CodexForm.svelte';
	import CodexStage from './CodexStage.svelte';
	import CodexText from './CodexText.svelte';
	import LiveryEditor from './LiveryEditor.svelte';
	import { TOOLS } from './screens';
	import Late from './ui/Late.svelte';
	import StatBars from './ui/StatBars.svelte';
	import WeaponTuner from './WeaponTuner.svelte';
	import type { ComponentProps } from 'svelte';

	/** The most pages listed under "Mentioned in" before the rest are only counted. */
	const MOST_MENTIONS = 40;

	interface Props extends Pick<ComponentProps<typeof CodexStage>, 'preview' | 'previewWeapon'> {
		section: CodexSection;
		entry: CodexEntry;
		links: CodexLinks;
		/** Shows the controls for changing its texts and numbers. */
		creator: boolean;
		/** Shows the tuners, which write the game's source files. */
		local: boolean;
		onopen: (page: CodexPage) => void;
		/** Called once a change is saved. */
		onchange: () => void;
		/** Called when a slider is let go. */
		onrelease: () => void;
	}

	let {
		section,
		entry,
		links,
		creator,
		local,
		preview,
		previewWeapon,
		onopen,
		onchange,
		onrelease
	}: Props = $props();

	let editing = $state(false);
	let tuning = $state(false);
	let faction = $state<FactionId | null>(null);
	/** Bumped as the tuner changes a ship in place, so the bars follow. */
	let version = $state(0);

	const page = $derived({ section: section.id, id: entry.id });
	const ship = $derived(
		section.id === 'ships' && entry.picture?.kind === 'ship' ? SHIPS[entry.picture.id] : null
	);
	const bars = $derived.by(() => {
		void version;
		return ship && shipBars(ship);
	});
	const barred = $derived(new Set(bars?.map(({ label }) => label)));
	const facts = $derived(entry.facts.filter(([label]) => !barred.has(label)));
	const paragraphs = $derived(
		[entry.note, ...(entry.text ?? []), ...(entry.story ?? [])].filter(
			(line): line is string => !!line
		)
	);
	const mentions = $derived(links.mentionsOf(page, entry));
	const tunable = $derived(
		!!ship || !!entry.weapon || (section.id === 'factions' && Object.hasOwn(FACTIONS, entry.id))
	);
</script>

<article class="m-0 flex flex-col gap-4">
	<div
		class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_24rem]"
	>
		<div class="flex min-w-0 flex-col gap-5">
			<header class="flex flex-wrap items-end justify-between gap-3">
				<div>
					<p class="game-kicker">{entry.group ?? section.title}</p>
					<h3 class="game-title">{entry.name}</h3>
					{#if entry.secret}
						<p class="game-tone-admin m-0 mt-2 text-orb-highlight">Players can’t see this page.</p>
					{/if}
				</div>
				{#if creator || (local && tunable)}
					<div class="game-tone-admin flex gap-2">
						{#if creator}
							<button
								class="game-btn-secondary game-btn-small"
								aria-pressed={editing}
								onclick={() => (editing = !editing)}
							>
								Edit
							</button>
						{/if}
						{#if local && tunable}
							<button
								class="game-btn-secondary game-btn-small"
								aria-pressed={tuning}
								onclick={() => (tuning = !tuning)}
							>
								Tune
							</button>
						{/if}
					</div>
				{/if}
			</header>
			{#if creator && editing}
				<CodexForm records={recordsOn(section.id, entry)} {onchange} />
			{/if}
			{#if entry.description}
				<p class="m-0 max-w-3xl text-xl leading-relaxed text-white">
					<CodexText parts={links.inText(entry.description, page)} {onopen} />
				</p>
			{/if}
			{#each paragraphs as line, at (at)}
				<p class="body m-0 max-w-3xl text-lg leading-relaxed whitespace-pre-line">
					<CodexText parts={links.inText(line, page)} {onopen} />
				</p>
			{/each}
			{#if local && tuning}
				<div class="game-tone-admin game-rule min-w-0" oninputcapture={() => version++}>
					{#if ship}
						<Late load={TOOLS.tuner}>
							{#snippet children(ShipTuner)}
								<ShipTuner
									inline
									shipClass={ship.id}
									onswap={(id) => onopen({ section: 'ships', id })}
									onrelease={() => {
										version++;
										onrelease();
									}}
									onburn={() => {}}
									{faction}
									onfaction={(id) => (faction = id)}
								/>
							{/snippet}
						</Late>
					{:else if entry.weapon}
						<WeaponTuner weapon={WEAPONS[entry.weapon]} name={entry.name} {onrelease} />
					{:else}
						<LiveryEditor faction={entry.id as FactionId} />
					{/if}
				</div>
			{/if}
			{#each entry.tables ?? [] as { title, head, rows, note } (title)}
				<section class="m-0 flex min-w-0 flex-col gap-2">
					<h4 class="game-heading m-0">{title}</h4>
					<div class="overflow-x-auto">
						<table class="figures">
							<thead>
								<tr>
									{#each head as label (label)}<th scope="col">{label}</th>{/each}
								</tr>
							</thead>
							<tbody>
								{#each rows as row, at (at)}
									<tr>
										{#each row as cell, column (column)}
											<td><CodexText parts={links.inList(cell, page)} {onopen} /></td>
										{/each}
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
					{#if note}<p class="m-0 text-orb-muted">{note}</p>{/if}
				</section>
			{/each}
			{#if bars}
				<section class="m-0 flex flex-col gap-3">
					<h4 class="game-heading m-0">Next to every other ship</h4>
					<StatBars stats={bars} />
				</section>
			{/if}
			{#if mentions.length}
				<section class="m-0 flex flex-col gap-3">
					<h4 class="game-heading m-0">Mentioned in</h4>
					<ul class="m-0 flex list-none flex-wrap gap-2 p-0">
						{#each mentions.slice(0, MOST_MENTIONS) as { page, name } (`${page.section}:${page.id}`)}
							<li class="m-0">
								<button class="game-btn-secondary game-btn-small" onclick={() => onopen(page)}>
									{name}
								</button>
							</li>
						{/each}
					</ul>
					{#if mentions.length > MOST_MENTIONS}
						<p class="m-0 text-orb-subtle">And {mentions.length - MOST_MENTIONS} more.</p>
					{/if}
				</section>
			{/if}
		</div>
		<aside
			class={[
				'flex min-w-0 flex-col gap-4 lg:sticky lg:top-0',
				!entry.picture && 'max-lg:order-first'
			]}
		>
			{#if entry.picture}
				{#key `${section.id}:${entry.id}`}
					<CodexStage {entry} section={section.id} {preview} {previewWeapon} />
				{/key}
			{/if}
			{#if facts.length}
				<dl class="facts">
					{#each facts as [label, value], at (at)}
						<div>
							<dt class="game-label">{label}</dt>
							<dd><CodexText parts={links.inList(value, page)} {onopen} /></dd>
						</div>
					{/each}
				</dl>
			{/if}
		</aside>
	</div>
</article>

<style>
	.body {
		color: color-mix(in srgb, white 80%, transparent);
	}

	.facts {
		display: flex;
		flex-direction: column;
		margin: 0;
		border: 1px solid var(--orb-border-faint);
		border-left: 2px solid var(--orb-border);
		background: var(--game-well);
	}

	.facts > div {
		display: grid;
		grid-template-columns: 9rem minmax(0, 1fr);
		align-items: baseline;
		gap: 0.75rem;
		padding: 0.5rem 0.75rem;
	}

	.facts > div + div {
		border-top: 1px solid var(--orb-border-faint);
	}

	.facts dd {
		margin: 0;
		color: white;
	}

	.figures {
		width: 100%;
		border-collapse: collapse;
		background: var(--game-well);
	}

	.figures :is(th, td) {
		padding: 0.5rem 0.75rem;
		border-bottom: 1px solid var(--orb-border-faint);
		text-align: left;
		vertical-align: baseline;
	}

	.figures th {
		border-bottom-color: var(--orb-border);
		color: var(--orb-muted);
		font-family: var(--font-display);
		font-size: 0.875rem;
		font-weight: 400;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.figures td {
		color: white;
		font-variant-numeric: tabular-nums;
	}

	.figures tbody tr:hover {
		background: var(--game-lit);
	}
</style>
