<script lang="ts" module>
	/** Lasts until the page is reloaded. */
	let maximized = $state(false);
</script>

<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import type { ComponentProps } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { dev } from '$app/environment';
	import { page as site } from '$app/state';
	import { codexSections } from '$lib/data/orbitalVelocity/codex';
	import { codexSearch, type CodexStart } from '$lib/data/orbitalVelocity/codexAddress';
	import { codexLinks, type CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexEntry } from '$lib/data/orbitalVelocity/codexTypes';
	import { hasEdits, recordsOn, setStories, STORIES } from '$lib/data/orbitalVelocity/gameEdits';
	import type { DateBook } from '$lib/data/orbitalVelocity/dates';
	import type { ShipClassId, StarSystem } from '$lib/types/orbitalVelocity';
	import CodexArticle from './CodexArticle.svelte';
	import CodexBackdrop from './CodexBackdrop.svelte';
	import CodexBrowser from './CodexBrowser.svelte';
	import CodexCards from './CodexCards.svelte';
	import CodexClass from './CodexClass.svelte';
	import CodexClasses from './CodexClasses.svelte';
	import CodexDates from './CodexDates.svelte';
	import CodexHome from './CodexHome.svelte';
	import CodexLatest from './CodexLatest.svelte';
	import CodexMap from './CodexMap.svelte';
	import CodexPlaces from './CodexPlaces.svelte';
	import CodexRail from './CodexRail.svelte';
	import CodexShip from './CodexShip.svelte';
	import CodexShips from './CodexShips.svelte';
	import CodexSizes from './CodexSizes.svelte';
	import type CodexStage from './CodexStage.svelte';
	import { loadStories } from './saveTuning';
	import { holdRange } from './sharedRange';
	import GameWindow from './ui/GameWindow.svelte';
	import PrevNext from './ui/PrevNext.svelte';

	const DATES = 'dates';
	const LATEST = 'comments';
	const MAP = 'systems';
	const CLASSES = 'classes';
	const SIZES = 'sizes';
	const SHIPS = 'ships';
	const PLACES = 'places';
	/** The most that a search shows. */
	const MOST_FOUND = 120;

	interface Props
		extends Pick<
			ComponentProps<typeof CodexStage>,
			'preview' | 'previewWeapon' | 'previewCaptain'
		> {
		/** Shows what players aren't told. */
		admin: boolean;
		/** Shows the controls for changing entries. */
		creator: boolean;
		/** Shows the tools that write the game's source files. */
		local: boolean;
		/** Shows what pilots wrote, which only those who can play may read. */
		comments: boolean;
		/** The section to open on, the entry in it, and how the ships are shown. */
		start?: CodexStart;
		/** Called with what the address needs to lead back to what's open. */
		onmove: (search: string) => void;
		/** Where the player is, and where they've been. */
		current: StarSystem;
		explored: string[];
		/** Who the player has beaten at cards. */
		beaten: string[];
		/** Called when a slider is let go. */
		onrelease: () => void;
		onclose: () => void;
	}

	let {
		admin,
		creator,
		local,
		comments,
		start,
		current,
		explored,
		beaten,
		preview,
		previewWeapon,
		previewCaptain,
		onrelease,
		onmove,
		onclose
	}: Props = $props();

	let changed = $state(0);
	let dates = $state.raw<DateBook | null>(null);
	onMount(holdRange);
	onMount(async () => {
		void showStories();
		if (admin) dates = (await import('$lib/data/orbitalVelocity/dates.json')).default as DateBook;
	});
	/** Shows the admin what a player would see. */
	let asPlayer = $state(true);
	let stories = $state.raw<Record<string, string>>({});
	const readStories = () =>
		(stories = Object.fromEntries(Object.entries(STORIES).map(([id, { story }]) => [id, story])));
	/** The Codex is fine without them, so a failure isn't shown. */
	async function showStories() {
		try {
			setStories(await loadStories());
			readStories();
		} catch (err) {
			console.error('Loading the stories failed:', err);
		}
	}
	const known = $derived([...new Set([...explored, current.id])]);
	const sections = $derived.by(() => {
		void changed;
		return codexSections({
			admin: admin && !asPlayer,
			dates: admin && !asPlayer ? dates : null,
			explored: known,
			beaten
		}).map((section) => ({
			...section,
			entries: section.entries.map((entry) => {
				const story = stories[`${section.id}:${entry.id}`];
				return story ? { ...entry, story: story.split(/\n\s*\n/) } : entry;
			})
		}));
	});
	const links = $derived(codexLinks(sections));

	/** The pages that led here, with how far down each was. The last one is open. */
	let trail = $state.raw<{ page: CodexPage | null; top: number }[]>([
		{ page: untrack(() => (start ? { section: start.tab, id: start.id } : null)), top: 0 }
	]);
	const page = $derived(trail.at(-1)!.page);
	let search = $state('');
	let shipSort = $state(untrack(() => start?.sort ?? 'class'));
	let shipDisplay = $state(untrack(() => start?.display ?? 'cards'));
	let lineupFrom = $state<ShipClassId | null>(null);
	/** Whether the open ship is being compared to a person. */
	let measuring = $state(false);
	$effect(() => {
		const ships = page?.section === SHIPS && !page.id;
		const ways = ships ? { sort: shipSort, display: shipDisplay } : {};
		onmove(codexSearch(page ? { tab: page.section, id: page.id, ...ways } : undefined));
	});
	const words = $derived(search.trim().toLowerCase());
	const section = $derived(sections.find(({ id }) => id === page?.section));
	const entry = $derived(page?.id ? section?.entries.find(({ id }) => id === page.id) : undefined);
	/** Whether the open page has anything this visitor may change. */
	const editable = $derived(
		creator &&
			!asPlayer &&
			!!section &&
			!!entry &&
			hasEdits(recordsOn(section.id, entry), site.data.rights)
	);
	let scroller = $state<HTMLElement>();
	const roomy = new MediaQuery('width >= 64rem');
	/** Whether the admins' tools fit beside the title. */
	const spacious = new MediaQuery('width >= 90rem');
	/** What's drawn large behind the page. */
	const behind = $derived(
		roomy.current && !words && page?.section !== MAP && entry?.picture?.kind === 'place'
			? entry.picture
			: null
	);

	function open(next: CodexPage | null) {
		const here = { ...trail.at(-1)!, top: scroller?.scrollTop ?? 0 };
		search = '';
		trail = [...trail.slice(0, -1), here, { page: next, top: 0 }];
		scroller?.scrollTo(0, 0);
	}

	/** Turns to the entry before or after, without a page to come back to for each. */
	function turn(id: string) {
		trail = [...trail.slice(0, -1), { page: { section: page!.section, id }, top: 0 }];
		scroller?.scrollTo(0, 0);
	}

	async function back() {
		if (words) {
			search = '';
			return;
		}
		if (trail.length < 2) return;
		trail = trail.slice(0, -1);
		await tick();
		scroller?.scrollTo(0, trail.at(-1)!.top);
	}

	/** The browser's Back arrives as an Escape that nobody pressed, and goes back a page before it closes the Codex. */
	function onkeydowncapture(event: KeyboardEvent) {
		if (event.key !== 'Escape' || event.isTrusted || event.defaultPrevented) return;
		if (trail.length < 2 && !words) return;
		if (measuring) return;
		event.preventDefault();
		event.stopImmediatePropagation();
		void back();
	}

	const found = $derived.by(() => {
		if (!words) return [];
		const rank = ({ name, description, note, text, story, science, facts }: CodexEntry) => {
			const title = name.toLowerCase();
			if (title.startsWith(words)) return 0;
			if (title.includes(words)) return 1;
			const real = science ? [science.text, ...science.numbers] : [];
			const rest = [description, note, ...(text ?? []), ...(story ?? []), ...real, ...facts.flat()]
				.join(' ')
				.toLowerCase();
			return rest.includes(words) ? 2 : -1;
		};
		return sections
			.flatMap(({ id, entries }) =>
				entries.map((entry) => ({ section: id, entry, rank: rank(entry) }))
			)
			.filter(({ rank }) => rank >= 0)
			.sort((a, b) => a.rank - b.rank);
	});
	const titleOf = (id: string) => sections.find((one) => one.id === id)?.title ?? '';
</script>

<svelte:window {onkeydowncapture} />

{#snippet extras()}
	{#if admin || creator}
		<div class={[admin ? 'game-tone-admin' : 'game-tone-creator', 'flex flex-wrap gap-2']}>
			<button
				class="game-btn-secondary"
				aria-pressed={asPlayer}
				title="Shows what a player who has been where you have would see"
				onclick={() => (asPlayer = !asPlayer)}
			>
				As a player
			</button>
			{#if dates && !asPlayer}
				<button
					class="game-btn-secondary"
					aria-pressed={page?.section === DATES && !words}
					onclick={() => open({ section: DATES })}
				>
					Added and changed
				</button>
			{/if}
			{#if admin && !asPlayer}
				<button
					class="game-btn-secondary"
					aria-pressed={page?.section === LATEST && !words}
					onclick={() => open({ section: LATEST })}
				>
					Comments
				</button>
			{/if}
			{#if dev && admin && !asPlayer}
				{#await import('./RebuildPictures.svelte') then { default: RebuildPictures }}
					<RebuildPictures />
				{/await}
			{/if}
		</div>
	{/if}
{/snippet}

<GameWindow title="Codex" size="full" flush bind:maximized {onclose}>
	{#snippet tools()}
		{#if spacious.current}{@render extras()}{/if}
		<input
			class="game-field w-36 sm:w-64"
			type="search"
			placeholder="Search everything"
			aria-label="Search the Codex"
			bind:value={search}
		/>
	{/snippet}
	{#if !spacious.current && (admin || creator)}
		<div class="shrink-0 px-4 pb-3 sm:px-5">{@render extras()}</div>
	{/if}
	<div class="flex min-h-0 flex-1 max-lg:flex-col">
		<CodexRail
			{sections}
			current={words ? '' : page?.section}
			onpick={(id) => open(id ? { section: id } : null)}
		/>
		<div class="relative flex min-h-0 min-w-0 flex-1 flex-col">
			{#if behind && entry}
				{#key entry.id}
					<CodexBackdrop picture={behind} name={entry.name} />
				{/key}
			{/if}
			{#if page || words}
				<div class="relative flex shrink-0 items-center gap-3 px-4 pb-3 sm:px-5">
					<button
						class="game-btn-secondary game-btn-small"
						disabled={trail.length < 2 && !words}
						onclick={back}
					>
						◀ Back
					</button>
					<nav
						class="game-text flex min-w-0 flex-wrap items-baseline gap-x-2"
						aria-label="Where you are"
					>
						{#if words}
							<span class="text-white">Search</span>
							<span class="text-orb-subtle">{found.length} found</span>
						{:else if section}
							{#if entry}
								<button class="crumb" onclick={() => open({ section: section.id })}>
									{section.title}
								</button>
								<span class="text-orb-subtle" aria-hidden="true">/</span>
								<span class="text-white">{entry.name}</span>
							{:else}
								<span class="text-white">{section.title}</span>
							{/if}
						{:else if page?.section === DATES}
							<span class="text-white">Added and changed</span>
						{:else if page?.section === LATEST}
							<span class="text-white">Comments</span>
						{/if}
					</nav>
					{#if section && entry && !words && section.id !== MAP}
						<div class="ml-auto shrink-0">
							<PrevNext
								index={section.entries.indexOf(entry)}
								count={section.entries.length}
								noun={section.noun}
								onpick={(at) => turn(section.entries[at].id)}
							/>
						</div>
					{/if}
				</div>
			{/if}
			<div class="relative min-h-0 flex-1 overflow-y-auto px-4 pb-5 sm:px-5" bind:this={scroller}>
				{#if words}
					{#if found.length}
						<CodexCards
							label="Found"
							entries={found.slice(0, MOST_FOUND)}
							subtitle={(_, id) => titleOf(id)}
							onopen={open}
						/>
					{:else}
						<p class="game-empty">Nothing matches that.</p>
					{/if}
				{:else if page?.section === DATES && dates}
					<CodexDates {dates} />
				{:else if page?.section === LATEST && admin && !asPlayer}
					<CodexLatest {links} onopen={open} />
				{:else if page?.section === MAP && section}
					{#key page}
						<CodexMap
							admin={admin && !asPlayer}
							local={local && !asPlayer}
							{current}
							{explored}
							start={page.id}
							entries={section.entries}
							{onrelease}
						/>
					{/key}
				{:else if section?.id === CLASSES && entry}
					{#key entry.id}
						<CodexClass
							{section}
							{entry}
							{links}
							admin={admin && !asPlayer}
							creator={editable}
							{comments}
							{preview}
							{previewWeapon}
							{previewCaptain}
							onopen={open}
							onchange={() => {
								readStories();
								changed++;
							}}
						/>
					{/key}
				{:else if section?.id === SHIPS && entry}
					{#key entry.id}
						<CodexShip
							bind:measuring
							{section}
							{entry}
							{links}
							admin={admin && !asPlayer}
							creator={editable}
							local={local && !asPlayer}
							{comments}
							{preview}
							{previewWeapon}
							{previewCaptain}
							onopen={open}
							onchange={() => {
								readStories();
								changed++;
							}}
							onrelease={() => {
								changed++;
								onrelease();
							}}
						/>
					{/key}
				{:else if section && entry}
					{#key `${section.id}:${entry.id}`}
						<CodexArticle
							{section}
							{entry}
							{links}
							backdrop={!!behind}
							admin={admin && !asPlayer}
							creator={editable}
							local={local && !asPlayer}
							{comments}
							{preview}
							{previewWeapon}
							{previewCaptain}
							onopen={open}
							onchange={() => {
								readStories();
								changed++;
							}}
							onrelease={() => {
								changed++;
								onrelease();
							}}
						/>
					{/key}
				{:else if section?.id === SHIPS}
					<CodexShips
						{section}
						bind:sort={shipSort}
						bind:display={shipDisplay}
						bind:from={lineupFrom}
						admin={admin && !asPlayer}
						onopen={open}
					/>
				{:else if section?.id === CLASSES}
					<CodexClasses {section} {links} onopen={open} />
				{:else if section?.id === SIZES}
					<CodexSizes {section} {sections} {links} {preview} onopen={open} />
				{:else if section?.id === PLACES}
					<CodexPlaces {section} onopen={open} />
				{:else if section}
					<CodexBrowser {section} onopen={open} />
				{:else if page}
					<p class="game-empty">You haven’t come across that yet.</p>
				{:else}
					<CodexHome {sections} {links} {comments} onopen={open} />
				{/if}
			</div>
		</div>
	</div>
</GameWindow>

<style>
	.crumb {
		display: inline;
		min-height: 0;
		padding: 0;
		border: 0;
		background: none;
		color: var(--orb-link);
		letter-spacing: inherit;
		text-transform: none;
	}

	.crumb:is(:hover, :focus-visible) {
		outline: none;
		color: white;
	}
</style>
