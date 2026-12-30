<script lang="ts">
	import type { CodexLinks, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexEntry, CodexSection } from '$lib/data/orbitalVelocity/codexTypes';
	import { recordsOn } from '$lib/data/orbitalVelocity/gameEdits';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { shipBars } from '$lib/data/orbitalVelocity/shipBars';
	import { ammoOf } from '$lib/data/orbitalVelocity/ammo';
	import { OUTFITS } from '$lib/data/orbitalVelocity/outfits';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
	import type { FactionId } from '$lib/types/orbitalVelocity';
	import CodexComments from './CodexComments.svelte';
	import CodexForm from './CodexForm.svelte';
	import CodexList from './CodexList.svelte';
	import CodexNotes from './CodexNotes.svelte';
	import CodexRange from './CodexRange.svelte';
	import CodexStage from './CodexStage.svelte';
	import CodexText from './CodexText.svelte';
	import LiveryEditor from './LiveryEditor.svelte';
	import { knownPilot, NAME_TOKENS } from './names';
	import { TOOLS } from './screens';
	import Late from './ui/Late.svelte';
	import StatBars from './ui/StatBars.svelte';
	import WeaponTuner from './WeaponTuner.svelte';
	import type { ComponentProps } from 'svelte';

	/** Kinds of pictures that are worth seeing large. */
	const LARGE = ['ship', 'weapon', 'helmet', 'pilot', 'place'];

	interface Props
		extends Pick<
			ComponentProps<typeof CodexStage>,
			'preview' | 'previewWeapon' | 'previewCaptain'
		> {
		section: CodexSection;
		entry: CodexEntry;
		links: CodexLinks;
		/** Its picture is behind the page, so the text stays on the left. */
		backdrop: boolean;
		/** Shows the tools for other pilots' comments. */
		admin: boolean;
		/** Shows the controls for changing its texts and numbers. */
		creator: boolean;
		/** Shows the tuners, which write the game's source files. */
		local: boolean;
		comments: boolean;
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
		backdrop,
		admin,
		creator,
		local,
		comments,
		preview,
		previewWeapon,
		previewCaptain,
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
	const facts = $derived(
		entry.facts
			.filter(([label]) => !barred.has(label))
			.map(([label, value]) => ({ label, value, list: links.listOf(value) }))
	);
	const brief = $derived(facts.filter(({ list }) => !list));
	const paragraphs = $derived(
		[entry.note, ...(entry.text ?? []), ...(entry.story ?? [])].filter(
			(line): line is string => !!line
		)
	);
	const known = $derived(section.id === 'pilots' ? knownPilot(entry.id) : undefined);
	/** What's shown at work, what it fires and the damage that does, other than this page itself. */
	const shot = $derived.by(() => {
		if (!entry.shows) return [];
		const { weapon } = OUTFITS[entry.shows];
		const ammo = weapon && ammoOf(WEAPONS[weapon]);
		return [
			links.find('weapons', entry.shows) ?? links.find('outfitting', entry.shows),
			ammo && links.find('ammunition', ammo),
			weapon && links.find('damage', WEAPONS[weapon].type)
		]
			.filter((one) => !!one)
			.filter((one) => one.entry.id !== entry.id || one.section !== section.id);
	});
	const flown = $derived(entry.flies && links.find('ships', entry.flies));
	const captains = $derived(
		(entry.captains ?? []).map((id) => links.find('pilots', id)).filter((one) => !!one)
	);
	const mentions = $derived(
		links.mentionsOf(page, entry).filter((found) => !captains.includes(found))
	);
	const tunable = $derived(
		!!ship || !!entry.weapon || (section.id === 'factions' && Object.hasOwn(FACTIONS, entry.id))
	);
</script>

<article class={['m-0 flex flex-col gap-6', backdrop && 'w-[52%]']}>
	<div class="flex flex-col gap-6 lg:flex-row lg:items-start">
		{#if (entry.picture || entry.shows) && !backdrop}
			<div
				class={[
					'flex shrink-0 flex-col gap-3',
					flown
						? 'pair'
						: entry.shows || LARGE.includes(entry.picture!.kind)
							? 'w-full max-w-sm lg:w-96 2xl:w-112 2xl:max-w-md'
							: 'w-48',
					tuning && 'lg:sticky lg:top-0'
				]}
			>
				{#if entry.shows}
					<CodexRange outfit={entry.shows} leads={shot} {onopen} />
				{/if}
				{#if !entry.shows || entry.weapon}
					<CodexStage {entry} section={section.id} {preview} {previewWeapon} {previewCaptain} />
				{/if}
				{#if flown}
					{@const open = () => onopen({ section: flown.section, id: flown.entry.id })}
					<div class="flex flex-col gap-2">
						<button class="ship" title="Read about the {flown.entry.name}" onclick={open}>
							<CodexStage
								{entry}
								section={section.id}
								aboard
								{preview}
								{previewWeapon}
								{previewCaptain}
							/>
						</button>
						<button class="game-btn-secondary game-btn-small self-start" onclick={open}>
							{flown.entry.name}
						</button>
					</div>
				{/if}
			</div>
		{/if}
		<div class="flex min-w-0 flex-1 flex-col gap-5">
			<header class="flex flex-wrap items-end gap-x-6 gap-y-3">
				<div>
					<p class="game-kicker" style:color={known && NAME_TOKENS[known]}>
						{entry.group ?? section.title}
					</p>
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
			{#if entry.notes?.length}
				<CodexNotes notes={entry.notes} {links} {page} {onopen} />
			{/if}
			{#each paragraphs as line, at (at)}
				<p class="body m-0 max-w-3xl text-lg leading-relaxed whitespace-pre-line">
					<CodexText parts={links.inText(line, page)} {onopen} />
				</p>
			{/each}
			{#if brief.length}
				<dl class="facts">
					{#each brief as { label, value }, at (at)}
						<div>
							<dt class="game-label">{label}</dt>
							<dd><CodexText parts={links.inList(value, page)} {onopen} /></dd>
						</div>
					{/each}
				</dl>
			{/if}
			{#if entry.science}
				<section class="m-0 flex max-w-3xl flex-col gap-3">
					<h4 class="game-heading m-0">The real thing</h4>
					<p class="body m-0 text-lg leading-relaxed">{entry.science.text}</p>
					<dl class="figures-grid m-0 grid gap-2">
						{#each entry.science.numbers.map( (line) => line.split(/: (.*)/) ) as [label, value] (label)}
							<div class="game-well px-3 py-2">
								{#if value}<dt class="text-orb-muted">{label}</dt>{/if}
								<dd class="m-0 text-white">{value || label}</dd>
							</div>
						{/each}
					</dl>
				</section>
			{/if}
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
		</div>
	</div>
	{#each facts as { label, list }, at (at)}
		{#if list}
			<CodexList title={label} found={list.found} rest={list.rest} {onopen} />
		{/if}
	{/each}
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
	{#if captains.length}
		<CodexList title="Captains who fly it" found={captains} {onopen} />
	{/if}
	{#if mentions.length}
		<CodexList title="Mentioned in" found={mentions} {onopen} />
	{/if}
	{#if comments}<CodexComments page="{section.id}:{entry.id}" {admin} />{/if}
</article>

<style>
	.body {
		color: color-mix(in srgb, white 80%, transparent);
	}

	.pair {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(14rem, 100%), 1fr));
		align-items: start;
		width: 100%;
	}

	@media (min-width: 64rem) {
		.pair {
			width: 56%;
		}
	}

	.ship {
		display: block;
		width: 100%;
		border: 0;
		padding: 0;
		cursor: pointer;
	}

	.ship:is(:hover, :focus-visible) {
		outline: 1px solid var(--orb-border-strong);
	}

	.facts {
		columns: 20rem;
		column-gap: 0.75rem;
		margin: 0;
	}

	.facts > div {
		display: grid;
		grid-template-columns: 9rem minmax(0, 1fr);
		align-items: baseline;
		gap: 0.75rem;
		break-inside: avoid;
		border-bottom: 1px solid var(--orb-border-faint);
		border-left: 2px solid var(--orb-border);
		background: var(--game-well);
		padding: 0.5rem 0.75rem;
	}

	.facts dd {
		margin: 0;
		color: white;
	}

	.figures-grid {
		grid-template-columns: repeat(auto-fill, minmax(min(14rem, 100%), 1fr));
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
