<script lang="ts">
	import type { CodexLinks, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexEntry, CodexSection } from '$lib/data/orbitalVelocity/codexTypes';
	import { page as site } from '$app/state';
	import { layFacts } from '$lib/data/orbitalVelocity/codexFacts';
	import { recordsOn } from '$lib/data/orbitalVelocity/gameEdits';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { ammoOf } from '$lib/data/orbitalVelocity/ammo';
	import { OUTFITS } from '$lib/data/orbitalVelocity/outfits';
	import { ammoPicture } from '$lib/data/orbitalVelocity/pictures';
	import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
	import type { FactionId } from '$lib/types/orbitalVelocity';
	import CodexComments from './CodexComments.svelte';
	import CodexDeck from './CodexDeck.svelte';
	import CodexForm from './CodexForm.svelte';
	import CodexList from './CodexList.svelte';
	import CodexNotes from './CodexNotes.svelte';
	import CodexRange from './CodexRange.svelte';
	import CodexStage from './CodexStage.svelte';
	import CodexThumb from './CodexThumb.svelte';
	import { sectionIcon } from './codexIcons';
	import CodexTable from './CodexTable.svelte';
	import CodexTalkButton from './CodexTalkButton.svelte';
	import CodexText from './CodexText.svelte';
	import LiveryEditor from './LiveryEditor.svelte';
	import { knownPilot, NAME_TOKENS } from './names';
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
	let talk = $state<HTMLElement>();
	let count = $state('');

	const page = $derived({ section: section.id, id: entry.id });
	const laid = $derived(layFacts(section.id, entry));
	/** Facts that name many other pages are lists of their own at the bottom. */
	const groups = $derived(
		laid.groups
			.map(({ title, facts }) => ({
				title,
				facts: facts.filter(({ value }) => !links.listOf(value))
			}))
			.filter(({ facts }) => facts.length)
	);
	const lists = $derived(
		laid.groups.flatMap(({ facts }) =>
			facts.flatMap(({ label, value }) => {
				const list = links.listOf(value);
				return list ? [{ label, ...list }] : [];
			})
		)
	);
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
	const viewed = $derived(
		!backdrop && !!(entry.shows || (entry.picture && LARGE.includes(entry.picture.kind)))
	);
	const round = $derived(entry.picture?.kind === 'ammo' && ammoPicture(entry.picture.id));
	/** A weapon firing and turning takes the whole width. Other views have the comments beside them. */
	const across = $derived(!!(entry.shows && (entry.weapon || round)));
	/** With only a line to say who can comment, they don't need a column. */
	const beside = $derived(comments && !!site.data.user && !backdrop);
	const mentions = $derived(links.mentionsOf(page, entry));
	const tunable = $derived(
		!!entry.weapon || (section.id === 'factions' && Object.hasOwn(FACTIONS, entry.id))
	);
</script>

{#snippet views()}
	<div class={['views', !across && !flown && 'max-w-5xl', tuning && 'tuning']}>
		{#if entry.shows}
			<div class="range">
				<CodexRange outfit={entry.shows} leads={shot} {onopen} />
			</div>
		{/if}
		{#if !entry.shows || across}
			<div class="square">
				<CodexStage {entry} section={section.id} {preview} {previewWeapon} {previewCaptain} />
			</div>
		{/if}
		{#if flown}
			<button
				class="square ship"
				title="Read about the {flown.entry.name}"
				onclick={() => onopen({ section: flown.section, id: flown.entry.id })}
			>
				<CodexStage
					{entry}
					section={section.id}
					aboard
					{preview}
					{previewWeapon}
					{previewCaptain}
				/>
			</button>
			<div class="min-w-56 flex-1 self-center pl-4">{@render keys()}</div>
		{/if}
	</div>
	{#if shot.length}
		<div class="flex flex-wrap gap-2">
			{#each shot as lead (`${lead.section}:${lead.entry.id}`)}
				<button
					class="game-btn-secondary game-btn-small"
					onclick={() => onopen({ section: lead.section, id: lead.entry.id })}
				>
					{lead.entry.name}
				</button>
			{/each}
		</div>
	{/if}
{/snippet}

{#snippet keys()}
	<dl class="m-0 flex flex-wrap gap-x-10 gap-y-4">
		{#each laid.keys as { label, value, tone } (label)}
			<div class="flex flex-col-reverse justify-end gap-1">
				<dt class="game-label">{label}</dt>
				<dd class="game-text m-0 text-2xl leading-tight text-white tabular-nums" style:color={tone}>
					{#if tone}{value}{:else}<CodexText parts={links.inList(value, page)} {onopen} />{/if}
				</dd>
			</div>
		{/each}
	</dl>
{/snippet}

<article class={['m-0 flex flex-col gap-6', backdrop && 'w-[52%]']}>
	<header class="flex items-start justify-between gap-x-8 gap-y-4 max-sm:flex-col">
		<div class="flex min-w-0 flex-col gap-4">
			<div>
				<p class="game-kicker" style:color={known && NAME_TOKENS[known]}>
					{entry.group ?? section.title}
				</p>
				<h3 class="game-title">{entry.name}</h3>
				{#if entry.secret}
					<p class="game-tone-admin m-0 mt-2 text-orb-highlight">Players can’t see this page.</p>
				{/if}
			</div>
			{#if entry.description}
				<p class="m-0 max-w-4xl text-xl leading-relaxed text-white">
					<CodexText parts={links.inText(entry.description, page)} {onopen} />
				</p>
			{/if}
		</div>
		<div class="flex shrink-0 flex-col gap-4 sm:items-end">
			<div class="flex flex-wrap gap-2">
				{#if comments}<CodexTalkButton {count} {talk} />{/if}
				{#if creator}
					<button
						class="game-tone-creator game-btn-secondary game-btn-small"
						aria-pressed={editing}
						onclick={() => (editing = !editing)}
					>
						Edit
					</button>
				{/if}
				{#if local && tunable}
					<button
						class="game-tone-admin game-btn-secondary game-btn-small"
						aria-pressed={tuning}
						onclick={() => (tuning = !tuning)}
					>
						Tune
					</button>
				{/if}
			</div>
			{#if entry.picture && !viewed && !backdrop}
				<div class="w-32">
					<CodexThumb picture={entry.picture} icon={sectionIcon(section.id)} />
				</div>
			{/if}
		</div>
	</header>
	{#if creator && editing}
		<CodexForm records={recordsOn(section.id, entry)} {onchange} />
	{/if}
	{#if viewed && across}
		{@render views()}
		{@render keys()}
	{/if}
	<div class={['grid gap-x-12 gap-y-8', beside && 'beside']}>
		<div class="flex min-w-0 flex-col gap-6">
			{#if viewed && !across}{@render views()}{/if}
			{#if laid.keys.length && !across && !flown}{@render keys()}{/if}
			{#if local && tuning}
				<div class="game-tone-admin min-w-0">
					{#if entry.weapon}
						<WeaponTuner weapon={WEAPONS[entry.weapon]} name={entry.name} {onrelease} />
					{:else}
						<LiveryEditor faction={entry.id as FactionId} />
					{/if}
				</div>
			{/if}
			{#if entry.notes?.length}
				<CodexNotes notes={entry.notes} {links} {page} {onopen} />
			{/if}
			{#each paragraphs as line, at (at)}
				<p class="body m-0 max-w-3xl text-lg leading-relaxed whitespace-pre-line">
					<CodexText parts={links.inText(line, page)} {onopen} />
				</p>
			{/each}
			{#if groups.length}
				<div class={['groups', groups.length === 1 && 'alone']}>
					{#each groups as { title, facts } (title)}
						<section class="m-0 flex flex-col gap-2">
							<h4 class="game-heading m-0">{title}</h4>
							<dl class="facts m-0">
								{#each facts as { label, value }, at (at)}
									<div>
										<dt class="text-orb-highlight">{label}</dt>
										<dd class="m-0 text-white">
											<CodexText parts={links.inList(value, page)} {onopen} />
										</dd>
									</div>
								{/each}
							</dl>
						</section>
					{/each}
				</div>
			{/if}
			{#if entry.cards}
				<CodexDeck cards={entry.cards} {links} {page} {onopen} />
			{/if}
			{#if entry.science}
				<section class="m-0 flex max-w-3xl flex-col gap-3">
					<h4 class="game-heading m-0">The real thing</h4>
					<p class="body m-0 text-lg leading-relaxed">{entry.science.text}</p>
					<dl class="facts m-0">
						{#each entry.science.numbers.map( (line) => line.split(/: (.*)/) ) as [label, value] (label)}
							<div>
								{#if value}<dt class="text-orb-highlight">{label}</dt>{/if}
								<dd class="m-0 text-white">{value || label}</dd>
							</div>
						{/each}
					</dl>
				</section>
			{/if}
			{#each entry.tables ?? [] as table (table.title)}
				<CodexTable {table} {links} {page} {onopen} />
			{/each}
		</div>
		{#if beside}{@render talking()}{/if}
	</div>
	{#each lists as { label, found, rest }, at (at)}
		<CodexList title={label} {found} {rest} {onopen} />
	{/each}
	{#if mentions.length}
		<CodexList title="Mentioned in" found={mentions} {onopen} />
	{/if}
	{#if comments && !beside}{@render talking()}{/if}
</article>

{#snippet talking()}
	<div class="min-w-0" bind:this={talk}>
		<CodexComments page="{section.id}:{entry.id}" {admin} bind:count />
	</div>
{/snippet}

<style>
	.body {
		color: color-mix(in srgb, white 80%, transparent);
	}

	.views {
		--tall: clamp(15rem, 36vh, 24rem);
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.views.tuning {
		--tall: 16rem;
		position: sticky;
		top: 0;
		z-index: 2;
		background: var(--orb-bg-deep);
	}

	.range {
		position: relative;
		height: var(--tall);
		flex: 1 1 24rem;
		border: 1px solid var(--orb-border-faint);
	}

	.square {
		width: min(100%, var(--tall));
	}

	.ship {
		display: block;
		border: 0;
		padding: 0;
		cursor: pointer;
	}

	.ship:is(:hover, :focus-visible) {
		outline: 1px solid var(--orb-border-strong);
	}

	.groups {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(20rem, 100%), 1fr));
		gap: 1.5rem 3rem;
	}

	.facts {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
	}

	.facts > div {
		display: grid;
		grid-template-columns: 9rem minmax(0, 1fr);
		align-items: baseline;
		gap: 0 1rem;
	}

	.alone {
		max-width: 48rem;
	}

	@media (min-width: 80rem) {
		.beside {
			grid-template-columns: minmax(0, 1fr) 24rem;
			align-items: start;
		}
	}
</style>
